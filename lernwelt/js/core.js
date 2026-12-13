/* Kern: Speicher (lokal im Browser) und Lernmodell (Beherrschung, Schwächen, Gewichte). */
window.LWCore = (function () {
  'use strict';
  const C = window.LWCatalog;
  /* Die Testversion (siehe README) speichert getrennt von der echten Lernwelt,
     damit ein Ausprobieren nie die Lernstände der Kinder verändert. */
  const TEST = !!(window.LW_VERSION && window.LW_VERSION.channel === 'test');
  const PREFIX = TEST ? 'lernwelt-test.' : 'lernwelt.';
  const NS = TEST ? 'test.' : '';
  const saveKey = (name, id) => name + '@' + NS + id;
  const MAX_EVENTS = 20000;
  const DAY = 864e5;

  /* ---------- Speicher ---------- */
  const mem = {};
  let persistent = true;
  function rawGet(k) { try { const v = localStorage.getItem(k); return v; } catch (e) { persistent = false; return k in mem ? mem[k] : null; } }
  function rawSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { persistent = false; mem[k] = v; } }
  function rawDel(k) { try { localStorage.removeItem(k); } catch (e) { delete mem[k]; } }
  function get(k, def) { try { const v = rawGet(PREFIX + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } }
  function set(k, v) { rawSet(PREFIX + k, JSON.stringify(v)); }
  (function probe() { try { localStorage.setItem(PREFIX + 'probe', '1'); localStorage.removeItem(PREFIX + 'probe'); } catch (e) { persistent = false; } })();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* egal */ }

  let main = get('main', null) || { v: 1, profiles: [], pin: null, created: Date.now() };
  function saveMain() { set('main', main); }

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const Store = {
    get persistent() { return persistent; },
    profiles: () => main.profiles.slice(),
    profile: id => main.profiles.find(p => p.id === id) || null,
    addProfile(p) { const np = Object.assign({ id: uid(), created: Date.now() }, p); main.profiles.push(np); saveMain(); return np; },
    updateProfile(id, patch) { const p = Store.profile(id); if (p) { Object.assign(p, patch); saveMain(); } return p; },
    removeProfile(id) {
      main.profiles = main.profiles.filter(p => p.id !== id); saveMain();
      ['ev.', 'ss.', 'pg.'].forEach(k => rawDel(PREFIX + k + id));
      for (const g of C.GAMES) if (g.saves) rawDel(saveKey(g.saves, id));
      cache.delete(id);
    },
    get pin() { return main.pin; },
    setPin(h) { main.pin = h; saveMain(); },
    events(id) { if (!cache.has(id)) cache.set(id, get('ev.' + id, [])); return cache.get(id); },
    addEvent(id, ev) { const a = Store.events(id); a.push(ev); if (a.length > MAX_EVENTS) a.splice(0, a.length - MAX_EVENTS); set('ev.' + id, a); },
    sessions: id => get('ss.' + id, []),
    saveSessions: (id, a) => set('ss.' + id, a.slice(-2000)),
    progress: id => get('pg.' + id, {}),
    setProgress(id, game, data) { const p = Store.progress(id); p[game] = Object.assign({ t: Date.now() }, data); set('pg.' + id, p); },
    exportAll() {
      const out = { app: 'lernwelt', v: 1, exported: new Date().toISOString(), appVersion: (window.LW_VERSION || {}).version || null, main, data: {}, saves: {} };
      for (const p of main.profiles) {
        out.data[p.id] = { ev: Store.events(p.id), ss: Store.sessions(p.id), pg: Store.progress(p.id) };
        for (const g of C.GAMES) if (g.saves) { const v = rawGet(saveKey(g.saves, p.id)); if (v != null) out.saves[g.saves + '@' + p.id] = v; }
      }
      return out;
    },
    importAll(obj) {
      if (!obj || obj.app !== 'lernwelt' || !obj.main || !Array.isArray(obj.main.profiles)) throw new Error('Das ist keine Lernwelt-Sicherung.');
      main = obj.main; saveMain(); cache.clear();
      for (const id in obj.data || {}) { const d = obj.data[id]; set('ev.' + id, d.ev || []); set('ss.' + id, d.ss || []); set('pg.' + id, d.pg || {}); }
      for (const k in obj.saves || {}) { const i = k.lastIndexOf('@'); if (i > 0) rawSet(saveKey(k.slice(0, i), k.slice(i + 1)), obj.saves[k]); }
    }
  };
  const cache = new Map();

  /* ---------- Lernmodell ----------
     Beherrschung je Kompetenz: gewichteter Anteil richtiger Antworten mit Startwert 50 %.
     Ältere Antworten zählen weniger (Halbwertszeit 21 Tage), damit Fortschritt sichtbar wird. */
  const HALF = 21;
  function stats(events, now) {
    now = now || Date.now();
    const sk = {}, items = {};
    for (const e of events) {
      const w = Math.pow(0.5, (now - e.t) / DAY / HALF);
      const it = items[e.g + '|' + e.s + '|' + e.i] || (items[e.g + '|' + e.s + '|' + e.i] = { g: e.g, s: e.s, i: e.i, hist: [], n: 0, ok: 0, last: 0, wrongAns: {} });
      it.hist.push(e.ok ? 1 : 0); if (it.hist.length > 6) it.hist.shift();
      it.n++; if (e.ok) it.ok++; else if (e.a != null) it.wrongAns[e.a] = (it.wrongAns[e.a] || 0) + 1;
      it.last = e.t;
      for (const s of C.skillsOf(e)) {
        const st = sk[s] || (sk[s] = { id: s, w: 0, wok: 0, n: 0, ok: 0, ms: [], last: 0, first: e.t, recent: [] });
        st.w += w; if (e.ok) st.wok += w; st.n++; if (e.ok) st.ok++;
        if (e.ok && e.ms) { st.ms.push(e.ms); if (st.ms.length > 30) st.ms.shift(); }
        st.recent.push(e.ok ? 1 : 0); if (st.recent.length > 20) st.recent.shift();
        st.last = e.t;
      }
    }
    for (const s in sk) {
      const st = sk[s];
      st.mastery = (st.wok + 1) / (st.w + 2);
      const m = st.ms.slice().sort((a, b) => a - b); st.medMs = m.length ? m[m.length >> 1] : null;
      st.status = level(st);
    }
    return { skills: sk, items };
  }
  function level(st) {
    if (st.n < 4) return 'neu';
    if (st.mastery >= 0.85 && !(st.id.startsWith('mul') && st.medMs > 9000)) return 'sicher';
    if (st.mastery >= 0.65) return 'übt';
    return 'schwach';
  }
  const STATUS = {
    neu: { label: 'Noch wenig geübt', cls: 'st-neu' },
    sicher: { label: 'Sicher', cls: 'st-sicher' },
    'übt': { label: 'Wird sicherer', cls: 'st-uebt' },
    schwach: { label: 'Braucht Übung', cls: 'st-schwach' }
  };

  /* Gewicht einer einzelnen Aufgabe aus ihren letzten Ergebnissen */
  function itemWeight(it) {
    if (!it) return 1.3;
    const h = it.hist, last = h[h.length - 1];
    if (last === 0) return 4;
    if (h.slice(-3).includes(0)) return 2.5;
    if (h.length >= 3 && h.slice(-3).every(x => x === 1)) return 0.45;
    return 1;
  }
  const skillWeight = st => !st ? 1.5 : st.n < 4 ? 1.5 : 0.4 + 3 * (1 - st.mastery);

  /* Startkontext für ein Spiel: Gewichte für die Aufgabenauswahl und Vorschläge */
  function gameContext(profile, gameId) {
    const evs = Store.events(profile.id), S = stats(evs);
    const ctx = { profile: profile.id, ns: NS, game: gameId, name: profile.name, grade: profile.grade, weights: {}, items: {}, hints: {} };
    if (!profile.focus) { /* Schwächen-Fokus aus: Aufgaben wie im Original */ }
    else if (gameId === 'cosmos') {
      for (const key of C.MUL_ITEMS) {
        const [a, b] = key.split('x');
        const it = S.items['cosmos|mul|' + key];
        const rows = [S.skills['mul.r' + a], S.skills['mul.r' + b]];
        const rw = rows.reduce((x, st) => x + skillWeight(st), 0) / 2;
        ctx.items[key] = +(itemWeight(it) * rw).toFixed(2);
      }
    } else {
      const g = C.game(gameId);
      for (const s of g.skills) ctx.weights[s] = +skillWeight(S.skills[s]).toFixed(2);
      for (const k in S.items) { const it = S.items[k]; if (it.g === gameId) { const w = itemWeight(it); if (w > 1.3) ctx.items[it.i] = w; } }
    }
    if (gameId === 'oskar') {
      const lesen = Object.values(S.skills).filter(s => s.id.startsWith('lesen.'));
      const n = lesen.reduce((a, s) => a + s.n, 0), m = n ? lesen.reduce((a, s) => a + s.mastery * s.n, 0) / n : null;
      if (profile.syl) ctx.hints.syl = profile.syl;
      else if (profile.grade <= 1 || (m != null && n >= 5 && m < 0.7)) ctx.hints.syl = 'color';
    }
    return ctx;
  }

  /* Trainingsauftrag: schwächste Kompetenz, die ein Spiel übt */
  function recommend(profile) {
    const S = stats(Store.events(profile.id));
    const cand = [];
    if (profile.focus)
    for (const s in S.skills) {
      const st = S.skills[s];
      if (st.status !== 'schwach' && st.status !== 'übt') continue;
      const g = gameFor(profile, s); if (!g) continue;
      cand.push({ skill: s, st, game: g, score: (1 - st.mastery) * Math.min(1, st.n / 8) });
    }
    cand.sort((a, b) => b.score - a.score);
    if (cand.length) return Object.assign({ kind: 'weak' }, cand[0]);
    // noch nichts Schwaches: ein Spiel, das am längsten nicht gespielt wurde
    // sonst das Spiel mit den wenigsten gelösten Aufgaben in den letzten 7 Tagen
    const ss = Store.sessions(profile.id), from = Date.now() - 7 * DAY, nBy = {}, ever = {};
    for (const s of ss) { ever[s.g] = (ever[s.g] || 0) + (s.n || 0); if (s.start >= from) nBy[s.g] = (nBy[s.g] || 0) + (s.n || 0); }
    const g = C.GAMES.slice().sort((a, b) => (nBy[a.id] || 0) - (nBy[b.id] || 0))[0];
    return { kind: ever[g.id] ? 'variety' : 'new', game: g };
  }

  /* Spiel für eine Kompetenz: unter den passenden das, was das Kind zuletzt am meisten gespielt hat */
  function gameFor(profile, skill) {
    const fit = C.GAMES.filter(x => x.skills.includes(skill)); if (!fit.length) return null;
    const from = Date.now() - 14 * DAY, nBy = {};
    for (const s of Store.sessions(profile.id)) if (s.start >= from) nBy[s.g] = (nBy[s.g] || 0) + (s.n || 0) + 1;
    return fit.slice().sort((a, b) => (nBy[b.id] || 0) - (nBy[a.id] || 0))[0];
  }

  /* Lernfortschritt über die Zeit: geschätzte Beherrschung je Kompetenz und je Bereich am Ende jedes Tages.
     Spielübergreifend: jede Kompetenz sammelt die Ergebnisse aller Spiele, die sie üben. */
  function history(profile, maxDays) {
    const evs = Store.events(profile.id);
    if (!evs.length) return null;
    const today = startOfDay(Date.now());
    const first = startOfDay(evs[0].t);
    const n = Math.min(maxDays, Math.round((today - first) / DAY) + 1);
    const days = [], skills = {}, areas = {};
    for (let k = n - 1; k >= 0; k--) {
      const d0 = today - k * DAY, end = d0 + DAY, idx = days.length;
      days.push(d0);
      const S = stats(evs.filter(e => e.t < end), Math.min(end, Date.now())).skills;
      const acc = {};
      for (const id in S) {
        const def = C.SKILLS[id]; if (!def) continue;
        (skills[id] || (skills[id] = []))[idx] = Math.round(S[id].mastery * 100);
        const a = acc[def.area] || (acc[def.area] = { w: 0, m: 0 }); a.w += S[id].w; a.m += S[id].w * S[id].mastery;
      }
      for (const ar in acc) (areas[ar] || (areas[ar] = []))[idx] = Math.round(acc[ar].m / acc[ar].w * 100);
    }
    for (const o of [skills, areas]) for (const k in o) for (let i = 0; i < days.length; i++) if (o[k][i] === undefined) o[k][i] = null;
    return { days, skills, areas };
  }
  /* Woher die Daten kommen: Aufgaben je Spiel */
  function bySource(profile) { const c = {}; for (const e of Store.events(profile.id)) c[e.g] = (c[e.g] || 0) + 1; return c; }

  /* Häufige Fehler: Aufgaben mit mehreren falschen Antworten */
  function mistakes(profile, limit) {
    const S = stats(Store.events(profile.id));
    return Object.values(S.items).filter(it => it.n - it.ok > 0)
      .map(it => Object.assign({ wrong: it.n - it.ok, rate: it.ok / it.n, top: Object.entries(it.wrongAns).sort((a, b) => b[1] - a[1])[0] }, it))
      .sort((a, b) => (b.wrong - a.wrong) || (a.rate - b.rate) || (b.last - a.last)).slice(0, limit || 8);
  }

  /* Übersicht über einen Zeitraum */
  function summary(profile, days) {
    const from = Date.now() - days * DAY;
    const evs = Store.events(profile.id).filter(e => e.t >= from);
    const ss = Store.sessions(profile.id).filter(s => s.start >= from);
    const ms = ss.reduce((a, s) => a + Math.max(0, Math.min((s.end || s.last || s.start) - s.start, 2 * 3600e3)), 0);
    const perDay = [];
    for (let i = days - 1; i >= 0; i--) {
      const d0 = startOfDay(Date.now() - i * DAY), d1 = d0 + DAY;
      const de = evs.filter(e => e.t >= d0 && e.t < d1);
      perDay.push({ day: d0, n: de.length, ok: de.filter(e => e.ok).length, min: Math.round(ss.filter(s => s.start >= d0 && s.start < d1).reduce((a, s) => a + Math.max(0, (s.end || s.last || s.start) - s.start), 0) / 60000) });
    }
    return { n: evs.length, ok: evs.filter(e => e.ok).length, minutes: Math.round(ms / 60000), sessions: ss.length, perDay, activeDays: perDay.filter(d => d.n > 0 || d.min > 0).length };
  }
  function startOfDay(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }

  /* Verlauf der Beherrschung einer Kompetenz (je Woche) */
  function trend(profile, skill, weeks) {
    const evs = Store.events(profile.id), out = [];
    for (let i = weeks - 1; i >= 0; i--) {
      const end = startOfDay(Date.now()) + DAY - i * 7 * DAY;
      const st = stats(evs.filter(e => e.t < end), end).skills[skill];
      out.push(st ? Math.round(st.mastery * 100) : null);
    }
    return out;
  }

  /* Tempo-Analyse: Lösezeiten richtiger Antworten, robust gegen Ausreißer.
     Je Aufgabenfamilie (Einmaleins, Plus, Minus) werden die Zeiten logarithmiert; Zeiten, die mehr als
     3 robuste Standardabweichungen (MAD × 1,4826) vom Median abweichen, gelten als Ausreißer
     (z. B. abgelenkt) und zählen nicht. Danach wird nur mit Medianen gerechnet. */
  const median = a => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  const famOf = e => e.s === 'mul' ? 'mul' : /^add\./.test(e.s) ? 'add' : /^sub\./.test(e.s) ? 'sub' : null;
  function speed(profile) {
    const groups = {};
    for (const e of Store.events(profile.id)) { if (!e.ok || !(e.ms > 0)) continue; const f = famOf(e); if (f) (groups[f] || (groups[f] = [])).push(e); }
    const out = {};
    for (const f in groups) {
      const g = groups[f], logs = g.map(e => Math.log(e.ms)), m = median(logs);
      const mad = Math.max(0.15, 1.4826 * median(logs.map(x => Math.abs(x - m))));
      const hi = m + 3 * mad, lo = m - 3 * mad;
      const keep = g.filter(e => { const l = Math.log(e.ms); return l <= hi && l >= lo; });
      const famMed = median(keep.map(e => e.ms));
      const items = {}, skills = {};
      for (const e of keep) {
        (items[e.i] || (items[e.i] = { i: e.i, g: e.g, s: e.s, ms: [] })).ms.push(e.ms);
        for (const sk of C.skillsOf(e)) (skills[sk] || (skills[sk] = [])).push(e.ms);
      }
      const list = Object.values(items).map(x => { const r = x.ms.slice(-8), md = median(r); return Object.assign(x, { n: x.ms.length, med: md, rel: md / famMed }); });
      const sk = {};
      for (const k in skills) { const md = median(skills[k].slice(-30)); sk[k] = { n: skills[k].length, med: md, rel: md / famMed }; }
      out[f] = { n: g.length, kept: keep.length, outliers: g.length - keep.length, med: famMed, cutMs: Math.exp(hi), items: list, skills: sk };
    }
    return out;
  }

  async function hashPin(pin) {
    try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('lernwelt:' + pin)); return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join(''); }
    catch (e) { return 'p:' + pin; }
  }

  return { Store, speed, history, bySource, stats, gameContext, recommend, mistakes, summary, trend, STATUS, hashPin, startOfDay, DAY };
})();
