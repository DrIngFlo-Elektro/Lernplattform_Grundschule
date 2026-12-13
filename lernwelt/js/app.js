/* Oberfläche: Profile wählen, Spiele starten, Elternbereich mit Auswertung. */
{
  'use strict';
  const C = window.LWCatalog, K = window.LWCore, Store = K.Store;
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const app = $('#app');
  let cur = null;        // aktives Kind
  let parentOk = false;  // Elternbereich entsperrt
  let pTab = 'auswertung', pKid = null;

  /* ---------- Bilder ---------- */
  const AV = ['baer', 'katze', 'fuchs', 'hase', 'eule', 'pinguin'];
  const AVC = ['#ff8a2a', '#2fb5a8', '#ff5a36', '#8a6cf0', '#ffc83d', '#4f8ef7', '#e95c9c', '#46b35a'];
  function avatar(kind, col) {
    const L = '#14204a', st = `stroke="${L}" stroke-width="4"`;
    const eyes = `<circle cx="38" cy="50" r="5" fill="${L}"/><circle cx="62" cy="50" r="5" fill="${L}"/><circle cx="39.5" cy="48.5" r="1.6" fill="#fff"/><circle cx="63.5" cy="48.5" r="1.6" fill="#fff"/>`;
    const bg = `<circle cx="50" cy="50" r="48" fill="${col}"/>`;
    const f = {
      baer: `<circle cx="24" cy="26" r="11" fill="#b07a4a" ${st}/><circle cx="76" cy="26" r="11" fill="#b07a4a" ${st}/><circle cx="50" cy="54" r="30" fill="#b07a4a" ${st}/><ellipse cx="50" cy="66" rx="14" ry="10" fill="#f1d2a8" ${st}/><ellipse cx="50" cy="61" rx="5" ry="3.5" fill="${L}"/>${eyes}`,
      katze: `<path d="M22 40 L24 12 L44 28 Z M78 40 L76 12 L56 28 Z" fill="#9aa3b5" ${st} stroke-linejoin="round"/><circle cx="50" cy="54" r="30" fill="#9aa3b5" ${st}/><path d="M46 62 L54 62 L50 67 Z" fill="#f28b9b"/><path d="M28 62 H14 M28 66 H16 M72 62 H86 M72 66 H84" stroke="${L}" stroke-width="2.5"/>${eyes}`,
      fuchs: `<path d="M20 44 L26 12 L46 30 Z M80 44 L74 12 L54 30 Z" fill="#f07a2a" ${st} stroke-linejoin="round"/><path d="M20 44 Q22 24 50 24 Q78 24 80 44 Q78 70 50 84 Q22 70 20 44 Z" fill="#f07a2a" ${st}/><path d="M28 56 Q40 60 50 84 Q60 60 72 56 Q62 70 50 84 Q38 70 28 56 Z" fill="#fff"/><circle cx="50" cy="78" r="4.5" fill="${L}"/>${eyes}`,
      hase: `<ellipse cx="36" cy="20" rx="8" ry="20" fill="#f3efe6" ${st}/><ellipse cx="64" cy="20" rx="8" ry="20" fill="#f3efe6" ${st}/><circle cx="50" cy="58" r="28" fill="#f3efe6" ${st}/><ellipse cx="50" cy="64" rx="4" ry="3" fill="#f28b9b"/><path d="M50 67 V72" stroke="${L}" stroke-width="2.5"/>${eyes.replace(/cy="50"/g, 'cy="54"').replace(/cy="48.5"/g, 'cy="52.5"')}`,
      eule: `<path d="M22 30 L30 18 L40 28 M78 30 L70 18 L60 28" fill="none" ${st} stroke-linecap="round"/><ellipse cx="50" cy="56" rx="30" ry="32" fill="#8a6a4a" ${st}/><circle cx="38" cy="48" r="12" fill="#fff" ${st}/><circle cx="62" cy="48" r="12" fill="#fff" ${st}/><circle cx="38" cy="48" r="5" fill="${L}"/><circle cx="62" cy="48" r="5" fill="${L}"/><path d="M45 60 L55 60 L50 68 Z" fill="#ffc83d" ${st} stroke-width="2.5" stroke-linejoin="round"/>`,
      pinguin: `<ellipse cx="50" cy="54" rx="30" ry="34" fill="#26304f" ${st}/><ellipse cx="50" cy="60" rx="20" ry="24" fill="#fff"/><path d="M43 62 L57 62 L50 70 Z" fill="#ff9a2a" ${st} stroke-width="2.5" stroke-linejoin="round"/>${eyes.replace(/fill="#14204a"/g, 'fill="#14204a"')}`
    };
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${bg}${f[kind] || f.baer}</svg>`;
  }
  function art(kind) {
    const L = '#14204a';
    if (kind === 'train') return `<svg class="pic" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="150" fill="#8fd0f2"/><circle cx="262" cy="36" r="18" fill="#fff3b0"/><path d="M0 110 Q60 70 130 100 T320 92 V150 H0Z" fill="#6cbf4f"/><rect y="122" width="320" height="28" fill="#b9a78d"/><rect y="124" width="320" height="4" fill="#7b848f"/><g transform="translate(70 56)"><rect x="0" y="22" width="34" height="44" fill="#2f9e5b" stroke="${L}" stroke-width="3"/><rect x="34" y="34" width="70" height="32" rx="6" fill="#2f9e5b" stroke="${L}" stroke-width="3"/><rect x="84" y="12" width="12" height="22" fill="${L}"/><rect x="6" y="30" width="20" height="16" fill="#ffd56b" stroke="${L}" stroke-width="3"/><circle cx="24" cy="70" r="12" fill="#c23b2e" stroke="${L}" stroke-width="3"/><circle cx="60" cy="70" r="12" fill="#c23b2e" stroke="${L}" stroke-width="3"/><circle cx="92" cy="72" r="8" fill="#c23b2e" stroke="${L}" stroke-width="3"/><circle cx="92" cy="2" r="9" fill="#fff" opacity=".9"/><circle cx="80" cy="-12" r="12" fill="#fff" opacity=".8"/><circle cx="62" cy="-22" r="14" fill="#fff" opacity=".6"/></g><text x="214" y="104" font-family="Fredoka,sans-serif" font-weight="700" font-size="34" fill="#14204a">7+5</text></svg>`;
    if (kind === 'factory') return `<svg class="pic" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="150" fill="#8fcf68"/><rect y="104" width="320" height="14" fill="#eadfbe"/><path d="M28 70 h56 v34 h-56z" fill="#c8553d" stroke="${L}" stroke-width="3"/><rect x="66" y="30" width="12" height="40" fill="#a5452f" stroke="${L}" stroke-width="3"/><circle cx="76" cy="20" r="8" fill="#fff" opacity=".9"/><circle cx="88" cy="10" r="10" fill="#fff" opacity=".7"/><path d="M40 104 v-14 a10 10 0 0 1 20 0 v14z" fill="#ffb02e" stroke="${L}" stroke-width="3"/><path d="M84 92 h40" stroke="${L}" stroke-width="11"/><path d="M84 92 h40" stroke="#596276" stroke-width="7"/><rect x="124" y="62" width="62" height="42" fill="#4f8fe0" stroke="${L}" stroke-width="3"/><rect x="132" y="72" width="10" height="9" fill="#ffe27a" stroke="${L}" stroke-width="2"/><rect x="150" y="72" width="10" height="9" fill="#ffe27a" stroke="${L}" stroke-width="2"/><rect x="168" y="72" width="10" height="9" fill="#ffe27a" stroke="${L}" stroke-width="2"/><g transform="translate(214 18)"><path d="M0 0 L2 68 L-2 68Z" fill="#fff" stroke="${L}" stroke-width="2"/><path d="M0 0 L26 -6 L2 3Z M0 0 L-16 20 L-2 2Z M0 0 L-8 -24 L2 -1Z" fill="#fff" stroke="${L}" stroke-width="2"/></g><g transform="translate(262 22)"><path d="M0 0 Q12 -18 24 0 V64 H0Z" fill="#f7f9fc" stroke="${L}" stroke-width="3"/><path d="M0 0 Q12 -18 24 0Z" fill="#ff5a36" stroke="${L}" stroke-width="3"/><circle cx="12" cy="16" r="5" fill="#9cd3ff" stroke="${L}" stroke-width="2.5"/><rect y="36" width="24" height="6" fill="#ff7a2f"/><path d="M0 50 L-9 68 L0 64Z M24 50 L33 68 L24 64Z" fill="#ff5a36" stroke="${L}" stroke-width="2.5"/></g><text x="112" y="44" font-family="Fredoka,sans-serif" font-weight="700" font-size="30" fill="${L}">47+8</text></svg>`;
    if (kind === 'rocket') { let st = ''; for (let i = 0; i < 40; i++) st += `<rect x="${(i * 73) % 320}" y="${(i * 37) % 150}" width="2" height="2" fill="#fff" opacity="${0.4 + (i % 3) * 0.2}"/>`; return `<svg class="pic" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="150" fill="#07071a"/>${st}<circle cx="250" cy="96" r="44" fill="#e0569b"/><path d="M206 96 Q250 80 294 96" stroke="#3fc7b8" stroke-width="8" fill="none"/><ellipse cx="250" cy="96" rx="70" ry="12" fill="none" stroke="#ffd23f" stroke-width="3"/><g transform="translate(96 30) rotate(20)"><path d="M0 0 Q14 -22 28 0 V56 H0Z" fill="#f0f0f8" stroke="${L}" stroke-width="3"/><path d="M0 0 Q14 -22 28 0Z" fill="#e8364f"/><circle cx="14" cy="22" r="6" fill="#49c6ff" stroke="${L}" stroke-width="3"/><path d="M0 40 L-10 60 L0 56Z M28 40 L38 60 L28 56Z" fill="#e8364f" stroke="${L}" stroke-width="3"/><path d="M6 58 L14 86 L22 58Z" fill="#ffc93c"/></g><text x="22" y="132" font-family="Fredoka,sans-serif" font-weight="700" font-size="30" fill="#ffd23f">7×8</text></svg>`; }
    return `<svg class="pic" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="150" fill="#9bd7f2"/><circle cx="56" cy="34" r="18" fill="#ffd84a"/><rect y="98" width="320" height="52" fill="#1f78b4"/><path d="M0 100 q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/><path d="M230 100 L320 100 L320 70 Q280 60 250 84Z" fill="#e6c27c"/><g transform="translate(150 22)"><rect x="-3" y="0" width="5" height="78" fill="#c79a62"/><path d="M-2 4 L-2 72 L-50 72 Q-34 30 -2 4Z" fill="#fffdf4" stroke="${L}" stroke-width="2.5"/><path d="M4 8 L4 72 L40 72Z" fill="#ffefe0" stroke="${L}" stroke-width="2.5"/><path d="M-60 76 Q-56 96 -36 98 L42 98 Q60 92 64 76Z" fill="#21459a" stroke="${L}" stroke-width="3"/></g><rect x="214" y="30" width="80" height="44" rx="6" fill="#fff6c9" stroke="${L}" stroke-width="3" transform="rotate(4 254 52)"/><text x="230" y="58" font-family="Andika,sans-serif" font-weight="700" font-size="18" fill="${L}" transform="rotate(4 254 52)">Lesen!</text></svg>`;
  }
  const heroArt = `<svg class="art" viewBox="0 0 420 300" aria-hidden="true"><rect x="40" y="40" width="340" height="220" rx="26" fill="#fff8e7" stroke="#14204a" stroke-width="6"/><path d="M210 40 V260" stroke="#14204a" stroke-width="5" stroke-dasharray="10 9"/><text x="125" y="120" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="54" fill="#ff8a2a">7×8</text><text x="125" y="190" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="54" fill="#14204a">= 56</text><text x="295" y="112" text-anchor="middle" font-family="Andika,sans-serif" font-weight="700" font-size="46"><tspan fill="#1957c9">Mö</tspan><tspan fill="#d22c26">we</tspan></text><text x="295" y="186" text-anchor="middle" font-family="Andika,sans-serif" font-weight="700" font-size="46"><tspan fill="#1957c9">Bo</tspan><tspan fill="#d22c26">ot</tspan></text><circle cx="370" cy="48" r="34" fill="#ffc83d" stroke="#14204a" stroke-width="6"/><path d="M356 48 L366 58 L386 38" fill="none" stroke="#14204a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M60 262 h300" stroke="#14204a" stroke-width="6" stroke-linecap="round"/></svg>`;
  const kidAv = p => avatar(p.avatar, p.color);

  /* ---------- Hilfen ---------- */
  function toast(m) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }
  const pct = x => Math.round(x * 100) + ' %';
  const gradeTxt = g => g ? g + '. Klasse' : 'Vorschule';
  function dialog(html, bind) {
    const d = $('#dlg'); d.innerHTML = `<div class="card" role="dialog" aria-modal="true">${html}</div>`; d.hidden = false;
    const close = () => { d.hidden = true; d.innerHTML = ''; };
    d.onclick = e => { if (e.target === d) close(); };
    bind && bind($('.card', d), close);
    const f = $('input,button', d); if (f) setTimeout(() => f.focus(), 30);
    return close;
  }
  function confirmBox(title, text, yes, fn) {
    dialog(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn alt" data-a="no" type="button">Abbrechen</button><button class="btn dang" data-a="yes" type="button">${esc(yes)}</button></div>`,
      (c, close) => { c.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; close(); if (a.dataset.a === 'yes') fn(); }; });
  }

  /* ---------- Startseite: Wer lernt? ---------- */
  function renderWho() {
    cur = null;
    const ps = Store.profiles();
    if (!ps.length) {
      app.innerHTML = `<div class="top"><h1>Lernwelt</h1><button class="pill" id="pBtn" type="button">Eltern</button></div>
      <div class="hero"><div><h2>Rechnen und Lesen, mit Spielen, die mitwachsen.</h2><p>Leg für jedes Kind ein eigenes Profil an. Die Lernwelt merkt sich, was schon sicher sitzt, und übt gezielt das, was noch schwerfällt.</p><div class="row" style="margin-top:18px"><button class="btn" id="first" type="button">Erstes Kind anlegen</button></div></div>${heroArt}</div>
      <p class="note">Alle Daten bleiben auf diesem Gerät im Browser. Im Elternbereich gibt es eine Sicherung zum Herunterladen.</p>`;
      $('#first').onclick = () => editKid(null, () => renderWho());
      $('#pBtn').onclick = openParents;
      return;
    }
    app.innerHTML = `<div class="top"><h1>Wer lernt heute?</h1><button class="pill" id="pBtn" type="button">Eltern</button></div>
      <div class="who">${ps.map(p => `<button class="kid" data-id="${esc(p.id)}" type="button">${kidAv(p)}<span>${esc(p.name)}</span><small>${esc(gradeTxt(p.grade))}</small></button>`).join('')}</div>
      ${Store.persistent ? '' : '<p class="note">Hinweis: Dieser Browser erlaubt hier keinen dauerhaften Speicher. Der Fortschritt geht beim Schließen verloren. Bitte im Elternbereich eine Sicherung anlegen.</p>'}`;
    app.querySelector('.who').onclick = e => { const b = e.target.closest('.kid'); if (b) { cur = Store.profile(b.dataset.id); renderHub(); } };
    $('#pBtn').onclick = openParents;
  }

  /* ---------- Spiele-Hub eines Kindes ---------- */
  function gameMastery(p, g, S) {
    const sts = g.skills.map(s => S.skills[s]).filter(Boolean);
    const n = sts.reduce((a, s) => a + s.n, 0);
    if (!n) return null;
    return sts.reduce((a, s) => a + s.mastery * s.n, 0) / n;
  }
  function renderHub() {
    const p = cur; if (!p) return renderWho();
    const S = K.stats(Store.events(p.id)), rec = K.recommend(p), pg = Store.progress(p.id);
    let mis;
    if (rec.kind === 'weak') mis = `<h2>Dein Trainingsauftrag: ${esc(C.SKILLS[rec.skill].name)}</h2><p>Spiel <b>${esc(rec.game.title)}</b>. Die Aufgaben dazu kommen jetzt öfter dran.</p>`;
    else if (rec.kind === 'new') mis = `<h2>Probier mal ${esc(rec.game.title)}!</h2><p>${esc(rec.game.blurb)}</p>`;
    else mis = `<h2>Super, alles läuft gut!</h2><p>Heute passt <b>${esc(rec.game.title)}</b>. Damit hast du zuletzt am wenigsten geübt.</p>`;
    const card = g => {
      const m = gameMastery(p, g, S), gp = pg[g.id];
      let extra = m == null ? 'Noch nicht gespielt' : 'Kann ich schon: ' + pct(m);
      if (g.id === 'oskar' && gp) extra = (gp.done ? 'Abenteuer geschafft · ' : '') + (gp.words || 0) + ' Wörter gelesen';
      if (g.id === 'rechenwerk' && gp && gp.level) extra = (gp.launches ? 'Rakete gestartet · ' : '') + 'Level ' + gp.level + ' von 100' + (m != null ? ' · Kann ich schon: ' + pct(m) : '');
      return `<button class="game" data-g="${g.id}" type="button">${art(g.art)}<span class="tx"><h3>${esc(g.title)}</h3><p>${esc(g.blurb)}</p><span class="mt">${m != null ? `<span class="meter"><b style="width:${Math.round(m * 100)}%"></b></span>` : ''}<span>${esc(extra)}</span></span></span></button>`;
    };
    const subj = id => C.GAMES.filter(g => g.subject === id);
    app.innerHTML = `<div class="top"><span style="width:72px;height:72px;display:block">${kidAv(p)}</span><h1>Hallo ${esc(p.name)}!<small>Was möchtest du heute spielen?</small></h1><button class="pill" id="switch" type="button">Kind wechseln</button></div>
      <div class="mission">${art(rec.game.art).replace('class="pic"', 'style="width:120px;height:90px;border-radius:14px;border:3px solid #14204a"')}<div>${mis}</div><button class="btn" data-g="${rec.game.id}" type="button">Los geht's</button></div>
      ${Object.keys(C.SUBJECTS).map(s => `<div class="subj"><i style="background:${C.SUBJECTS[s].color}"></i><h2>${C.SUBJECTS[s].name}</h2></div><div class="games">${subj(s).map(card).join('')}</div>`).join('')}`;
    app.onclick = e => { const b = e.target.closest('[data-g]'); if (b && app.contains(b)) startGame(b.dataset.g); };
    $('#switch').onclick = renderWho;
  }

  /* ---------- Spiel starten und Meldungen empfangen ---------- */
  const frame = $('#frame');
  let run = null;
  function startGame(gid) {
    const g = C.game(gid), p = cur;
    const ctx = K.gameContext(p, gid);
    run = { g: gid, pid: p.id, sess: null };
    $('#playTitle').textContent = g.title;
    $('#playAv').innerHTML = kidAv(p);
    frame.src = g.src + '#' + encodeURIComponent(JSON.stringify(ctx));
    $('#play').hidden = false; app.hidden = true;
    frame.onload = () => { try { frame.focus(); } catch (e) { /* egal */ } };
  }
  function closeGame() {
    if (run && run.sess) endSession(Date.now());
    run = null; frame.src = 'about:blank'; $('#play').hidden = true; app.hidden = false; renderHub();
  }
  function endSession(t) {
    const ss = Store.sessions(run.pid), s = ss.find(x => x.id === run.sess);
    if (s && !s.end) { s.end = t; Store.saveSessions(run.pid, ss); }
  }
  function touchSession(fn) {
    const ss = Store.sessions(run.pid); let s = ss.find(x => x.id === run.sess);
    if (!s) { s = { id: Date.now().toString(36), g: run.g, start: Date.now(), n: 0, ok: 0 }; ss.push(s); run.sess = s.id; }
    fn(s); s.last = Date.now(); Store.saveSessions(run.pid, ss);
  }
  $('#back').onclick = closeGame;
  window.addEventListener('message', e => {
    const d = e.data;
    if (!run || !d || d.lw !== 1 || e.source !== frame.contentWindow || d.profile !== run.pid) return;
    if (d.type === 'start') { if (!run.sess) touchSession(() => {}); }
    else if (d.type === 'result') {
      const ev = { t: Date.now(), g: run.g, s: String(d.skill || '').slice(0, 40), i: String(d.item || '').slice(0, 80), ok: !!d.ok };
      if (typeof d.ms === 'number' && d.ms > 0 && d.ms < 6e5) ev.ms = Math.round(d.ms);
      if (d.answer != null && d.answer === d.answer) ev.a = String(d.answer).slice(0, 12);
      if (d.level) ev.l = String(d.level).slice(0, 12);
      Store.addEvent(run.pid, ev);
      touchSession(s => { s.n++; if (ev.ok) s.ok++; });
    } else if (d.type === 'progress' && d.data && typeof d.data === 'object') {
      const o = {}; for (const k of ['words', 'shells', 'pieces', 'done', 'scene', 'ms', 'level', 'launches']) if (k in d.data) o[k] = d.data[k];
      Store.setProgress(run.pid, run.g, o);
      touchSession(() => {});
    } else if (d.type === 'end') {
      touchSession(s => { s.result = d.summary && d.summary.outcome ? String(d.summary.outcome).slice(0, 20) : s.result; });
    }
  });

  /* ---------- Kind anlegen / bearbeiten ---------- */
  function editKid(p, done) {
    const st = p ? Object.assign({}, p) : { name: '', grade: 1, avatar: AV[Store.profiles().length % AV.length], color: AVC[Store.profiles().length % AVC.length], syl: '', focus: false };
    const draw = c => {
      c.innerHTML = `<h2>${p ? 'Profil bearbeiten' : 'Neues Kind'}</h2>
        <label class="f">Name oder Spitzname<input type="text" id="kn" maxlength="18" autocomplete="off" value="${esc(st.name)}"></label>
        <div class="f" style="font-weight:700">Klassenstufe<div class="seg" id="kg">${[0, 1, 2, 3, 4].map(g => `<button type="button" data-g="${g}" aria-pressed="${st.grade === g}">${g ? g + '.' : 'Vorschule'}</button>`).join('')}</div></div>
        <div class="f" style="font-weight:700">Tier<div class="av" id="ka">${AV.map(a => `<button type="button" data-a="${a}" aria-pressed="${st.avatar === a}" aria-label="${a}">${avatar(a, st.color)}</button>`).join('')}</div></div>
        <div class="f" style="font-weight:700">Farbe<div class="av" id="kc">${AVC.map(c2 => `<button type="button" data-c="${c2}" aria-pressed="${st.color === c2}" aria-label="Farbe"><svg viewBox="0 0 40 40" style="width:36px;height:36px"><circle cx="20" cy="20" r="18" fill="${c2}"/></svg></button>`).join('')}</div></div>
        <div class="f" style="font-weight:700">Silbenhilfe beim Lesen<div class="seg" id="ks">${[['', 'Automatisch'], ['color', 'Farbige Silben'], ['arcs', 'Silbenbögen'], ['off', 'Aus']].map(([v, l]) => `<button type="button" data-s="${v}" aria-pressed="${(st.syl || '') === v}">${l}</button>`).join('')}</div></div>
        <div class="f" style="font-weight:700">Schwächen-Fokus<div class="seg" id="kf">${[[false, 'Aus'], [true, 'An']].map(([v, l]) => `<button type="button" data-f="${v}" aria-pressed="${!!st.focus === v}">${l}</button>`).join('')}</div><span class="muted" style="font-weight:400;font-size:14px">An: Aufgaben, die schwerfallen oder falsch waren, kommen in Cosmos, Dampflok und Rechenwerk öfter dran. Aus: zufällige Aufgaben wie im Original.</span></div>
        <p class="err" id="ke"></p>
        <div class="row" style="justify-content:flex-end"><button class="btn alt" type="button" id="kx">Abbrechen</button><button class="btn" type="button" id="ko">Speichern</button></div>`;
    };
    dialog('', (c, close) => {
      draw(c);
      c.addEventListener('input', e => { if (e.target.id === 'kn') st.name = e.target.value; });
      c.addEventListener('click', e => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.g != null) { st.grade = +t.dataset.g; draw(c); }
        else if (t.dataset.a) { st.avatar = t.dataset.a; draw(c); }
        else if (t.dataset.c) { st.color = t.dataset.c; draw(c); }
        else if (t.dataset.s != null) { st.syl = t.dataset.s; draw(c); }
        else if (t.dataset.f != null) { st.focus = t.dataset.f === 'true'; draw(c); }
        else if (t.id === 'kx') close();
        else if (t.id === 'ko') {
          const name = st.name.trim();
          if (!name) { $('#ke', c).textContent = 'Bitte einen Namen eingeben.'; return; }
          const data = { name, grade: st.grade, avatar: st.avatar, color: st.color, syl: st.syl || '', focus: !!st.focus };
          if (p) Store.updateProfile(p.id, data); else pKid = Store.addProfile(data).id;
          close(); done && done();
        }
      });
    });
  }

  /* ---------- Elternbereich ---------- */
  function openParents() {
    if (parentOk) return renderParents();
    const hasPin = !!Store.pin;
    let pin = '', first = '';
    dialog('', (c, close) => {
      const draw = (msg) => {
        const head = hasPin ? 'Eltern-PIN eingeben' : first ? 'PIN noch einmal eingeben' : 'Eltern-PIN festlegen';
        c.innerHTML = `<h2>${head}</h2><p class="muted">${hasPin ? 'Der Elternbereich ist mit einer 4-stelligen PIN geschützt.' : 'Lege eine 4-stellige PIN fest, damit Kinder ihre Profile nicht aus Versehen ändern.'}</p>
          <div class="dots">${[0, 1, 2, 3].map(i => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join('')}</div>
          <div class="pinpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'x', 0, '←'].map(k => k === 'x' ? '<span></span>' : `<button type="button" data-k="${k}">${k}</button>`).join('')}</div>
          <p class="err">${esc(msg || '')}</p><div class="row" style="justify-content:center"><button class="btn alt" type="button" data-k="close">Schließen</button></div>`;
      };
      draw();
      const key = async k => {
        if (k === 'close') return close();
        if (k === '←') pin = pin.slice(0, -1); else if (pin.length < 4) pin += k;
        if (pin.length < 4) return draw();
        const h = await K.hashPin(pin);
        if (hasPin) { if (h === Store.pin) { parentOk = true; close(); renderParents(); } else { pin = ''; draw('Die PIN stimmt nicht.'); } }
        else if (!first) { first = h; pin = ''; draw(); }
        else if (h === first) { Store.setPin(h); parentOk = true; close(); renderParents(); }
        else { first = ''; pin = ''; draw('Die beiden PINs waren verschieden. Bitte neu festlegen.'); }
      };
      c.onclick = e => { const b = e.target.closest('[data-k]'); if (b) key(b.dataset.k); };
      c.onkeydown = e => { if (/^[0-9]$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key('←'); };
    });
  }
  function renderParents() {
    const ps = Store.profiles();
    if (!pKid || !Store.profile(pKid)) pKid = ps[0] ? ps[0].id : null;
    if (!ps.length && pTab === 'auswertung') pTab = 'kinder';
    const tabs = [['auswertung', 'Auswertung'], ['kinder', 'Kinder'], ['sicherung', 'Sicherung und Datenschutz']];
    app.innerHTML = `<div class="top"><h1>Elternbereich</h1><button class="pill" id="leave" type="button">Fertig</button></div>
      <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" type="button" data-t="${k}" aria-selected="${pTab === k}">${l}</button>`).join('')}</div>
      <div class="card panel" id="pp"></div>`;
    app.onclick = null;
    $('.tabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { pTab = b.dataset.t; renderParents(); } };
    $('#leave').onclick = () => { parentOk = false; renderWho(); };
    const pp = $('#pp');
    if (pTab === 'kinder') renderKids(pp); else if (pTab === 'sicherung') renderBackup(pp); else renderReport(pp);
  }
  function renderKids(pp) {
    const ps = Store.profiles();
    pp.innerHTML = `<h2>Kinder</h2><p class="muted">Jedes Kind hat ein eigenes Profil mit eigenem Spielstand und eigener Auswertung.</p>
      <div class="klist">${ps.map(p => `<div class="krow">${kidAv(p)}<span class="nm">${esc(p.name)}<small>${esc(gradeTxt(p.grade))} · ${Store.events(p.id).length} gelöste Aufgaben · Schwächen-Fokus ${p.focus ? 'an' : 'aus'}</small></span><button class="btn alt" type="button" data-e="${esc(p.id)}">Bearbeiten</button><button class="btn dang" type="button" data-d="${esc(p.id)}">Löschen</button></div>`).join('') || '<p>Noch kein Kind angelegt.</p>'}</div>
      <button class="btn" type="button" id="add">Kind hinzufügen</button>`;
    pp.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'add') editKid(null, renderParents);
      else if (b.dataset.e) editKid(Store.profile(b.dataset.e), renderParents);
      else if (b.dataset.d) { const p = Store.profile(b.dataset.d); confirmBox(p.name + ' löschen?', 'Das Profil, alle Ergebnisse und die Spielstände dieses Kindes werden von diesem Gerät gelöscht.', 'Endgültig löschen', () => { Store.removeProfile(p.id); renderParents(); }); }
    };
  }
  async function renderBackup(pp) {
    pp.innerHTML = `<h2>Sicherung und Datenschutz</h2>
      <p>Alle Profile, Ergebnisse und Spielstände liegen nur hier im Browser dieses Geräts. Es wird nichts an einen Server geschickt, und es gibt keine Konten. Updates der Lernwelt lassen die Daten unverändert. Wer aber den Browserverlauf samt Website-Daten löscht oder die App vom Tablet entfernt, löscht auch die Lernwelt-Daten. Darum lohnt sich ab und zu eine Sicherung, zum Beispiel einmal im Monat.</p>
      <h3>Sicherung anlegen</h3><p class="muted">Die Sicherung ist eine Datei mit allen Daten. Mit ihr kannst du auch auf ein anderes Tablet umziehen. Bewahre sie außerhalb des Tablets auf, etwa in der Cloud oder per Mail an dich.</p>
      <div class="row"><button class="btn" type="button" id="dl">Sicherung herunterladen</button><button class="btn alt" type="button" id="sh" hidden>Sicherung teilen …</button><button class="btn alt" type="button" id="cp">Als Text kopieren</button></div>
      <h3>Sicherung einspielen</h3><p class="muted">Ersetzt alle Daten auf diesem Gerät durch die der Sicherung.</p>
      <div class="row"><input type="file" id="fi" accept=".json,application/json,text/plain"></div>
      <div id="appinfo"></div>
      <h3>Eltern-PIN</h3><div class="row"><button class="btn alt" type="button" id="np">PIN ändern</button></div>`;
    const json = () => JSON.stringify(Store.exportAll());
    const fname = 'lernwelt-sicherung-' + new Date().toLocaleDateString('sv') + '.json';
    let dlx = null;
    try { dlx = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { dlx = null; }
    const fileOf = () => new File([json()], fname, { type: 'application/json' });
    let canShare = false;
    try { canShare = !!(navigator.canShare && navigator.canShare({ files: [new File(['{}'], fname, { type: 'application/json' })] })); } catch (e) { canShare = false; }
    $('#sh').hidden = !canShare;
    $('#dl').onclick = async () => {
      try {
        if (dlx) await dlx.save({ filename: fname, data: json() });
        else { const u = URL.createObjectURL(fileOf()), a = document.createElement('a'); a.href = u; a.download = fname; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
        toast('Sicherung gespeichert');
      } catch (e) { toast('Herunterladen ging nicht. Nimm „Teilen“ oder „Als Text kopieren“.'); }
    };
    $('#sh').onclick = async () => { try { await navigator.share({ files: [fileOf()], title: 'Lernwelt-Sicherung' }); } catch (e) { if (e && e.name !== 'AbortError') toast('Teilen ging nicht. Nimm „Als Text kopieren“.'); } };
    $('#cp').onclick = async () => { try { await navigator.clipboard.writeText(json()); toast('Sicherung kopiert. Füge sie z. B. in eine Notiz ein.'); } catch (e) { toast('Kopieren wurde vom Browser blockiert.'); } };
    $('#fi').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(t => {
        let o; try { o = JSON.parse(t); } catch (er) { toast('Die Datei ist keine gültige Sicherung.'); return; }
        confirmBox('Sicherung einspielen?', 'Alle jetzigen Daten auf diesem Gerät werden ersetzt.', 'Einspielen', () => { try { Store.importAll(o); toast('Sicherung eingespielt'); renderParents(); } catch (er) { toast(er.message); } });
      });
    };
    $('#np').onclick = () => { Store.setPin(null); parentOk = false; openParents(); };
    renderAppInfo();
  }

  /* ---------- App und Updates (im Elternbereich unter „Sicherung“) ---------- */
  let appInfoSub = null;
  function renderAppInfo() {
    const box = $('#appinfo'); if (!box || !window.LWPwa) return;
    const i = window.LWPwa.info();
    const when = t => t ? new Date(t).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' }) : 'noch nie';
    const ver = i.version === 'dev' ? 'Entwicklerversion (am PC)' : `${i.built ? new Date(i.built).toLocaleDateString('de-DE') + ', ' : ''}Kennung ${esc(i.version)}`;
    let status;
    if (i.version === 'dev') status = 'Beim Entwickeln am PC ist der Offline-Speicher aus, damit jede Änderung sofort zu sehen ist.';
    else if (!i.supported) status = 'Dieser Browser kann die Lernwelt nicht offline speichern. Sie läuft nur mit Internet.';
    else if (i.updateReady) status = 'Eine neue Version ist geladen. Sie startet beim nächsten Öffnen der App automatisch, oder jetzt mit dem Knopf.';
    else if (i.checking) status = 'Suche nach einer neuen Version …';
    else status = (i.offline ? 'Die Lernwelt ist auf diesem Gerät gespeichert und läuft auch ohne Internet. ' : 'Die Lernwelt wird gerade für den Offline-Betrieb gespeichert. ') + `Zuletzt nach Updates gesucht: ${when(i.lastCheck)}.`;
    let inst = '';
    if (!i.standalone) {
      if (i.canInstall) inst = '<p class="muted">Die Lernwelt läuft gerade im Browser. Als App startet sie im Vollbild vom Startbildschirm.</p><div class="row"><button class="btn" type="button" id="inst">Als App installieren</button></div>';
      else if (i.ios) inst = '<p class="muted">Die Lernwelt läuft gerade im Browser. Zum Installieren in Safari auf „Teilen“ tippen und dann „Zum Home-Bildschirm“ wählen.</p>';
      else inst = '<p class="muted">Die Lernwelt läuft gerade im Browser. Zum Installieren im Browser-Menü „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen.</p>';
    }
    box.innerHTML = `<h3>App und Updates</h3>
      ${i.channel === 'test' ? '<p><b>Das ist die Testversion.</b> Sie hat eigene Daten, getrennt von der echten Lernwelt.</p>' : ''}
      <p class="muted">Version: ${ver}</p><p>${status}</p>
      <div class="row">${i.updateReady ? '<button class="btn" type="button" id="upd">Jetzt aktualisieren</button>' : i.supported ? `<button class="btn alt" type="button" id="chk"${i.checking ? ' disabled' : ''}>Nach Updates suchen</button>` : ''}</div>${inst}`;
    const upd = $('#upd', box), chk = $('#chk', box), ins = $('#inst', box);
    if (upd) upd.onclick = () => window.LWPwa.apply();
    if (chk) chk.onclick = async () => { const r = await window.LWPwa.check(); if (!r.updateReady) toast(navigator.onLine ? 'Die Lernwelt ist aktuell.' : 'Kein Internet. Später noch einmal versuchen.'); };
    if (ins) ins.onclick = () => window.LWPwa.install();
    if (!appInfoSub) appInfoSub = window.LWPwa.subscribe(() => renderAppInfo());
  }

  /* ---------- Auswertung ---------- */
  let tafelMode = 'treffer', progArea = 'all', progDays = 28;
  const secs = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' s';
  function renderReport(pp) {
    const ps = Store.profiles(), p = Store.profile(pKid);
    if (!p) { pp.innerHTML = '<p>Noch kein Kind angelegt.</p>'; return; }
    const SP = K.speed(p);
    const S = K.stats(Store.events(p.id)), sum = K.summary(p, 14), wk = K.summary(p, 7), pg = Store.progress(p.id);
    const sks = Object.values(S.skills).filter(s => C.SKILLS[s.id]);
    const strong = sks.filter(s => s.status === 'sicher').sort((a, b) => b.n - a.n);
    const weak = sks.filter(s => s.status === 'schwach').sort((a, b) => a.mastery - b.mastery);
    let find;
    if (!sks.length) find = `${p.name} hat noch keine Aufgaben gelöst. Die Auswertung füllt sich beim Spielen.`;
    else {
      const a = strong.length ? `${p.name} ist sicher bei ${strong.slice(0, 2).map(s => C.SKILLS[s.id].name).join(' und ')}` : `${p.name} hat schon ${Store.events(p.id).length} Aufgaben gelöst`;
      const b = weak.length ? `, ${weak.slice(0, 2).map(s => C.SKILLS[s.id].name).join(' und ')} ${weak.length > 1 ? 'brauchen' : 'braucht'} noch Übung.` : '. Gerade fällt nichts deutlich schwer.';
      find = a + b;
    }
    const rec = K.recommend(p);
    const maxN = Math.max(1, ...sum.perDay.map(d => d.n));
    const dayLbl = t => ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][new Date(t).getDay()];
    const skillRow = id => {
      const st = S.skills[id], def = C.SKILLS[id], s = st ? K.STATUS[st.status] : K.STATUS.neu;
      const m = st ? st.mastery : 0;
      const col = !st || st.status === 'neu' ? 'var(--none)' : st.status === 'sicher' ? 'var(--good)' : st.status === 'übt' ? 'var(--mid)' : 'var(--bad)';
      const sub = st ? `${st.n} ${st.n === 1 ? 'Aufgabe' : 'Aufgaben'}, ${pct(st.ok / st.n)} richtig${st.medMs ? ', meist ' + (st.medMs / 1000).toFixed(1).replace('.', ',') + ' s' : ''}` : 'noch nicht geübt';
      return `<div class="sk"><span class="nm">${esc(def.name)}<small>${esc(sub)}</small></span><span class="meter"><b style="width:${st ? Math.round(m * 100) : 0}%;background:${col}"></b></span><span class="tag ${s.cls}">${s.label}</span></div>`;
    };
    const area = (subject, area) => Object.keys(C.SKILLS).filter(k => C.SKILLS[k].subject === subject && C.SKILLS[k].area === area);
    const relevant = ids => { const seen = ids.filter(k => S.skills[k]); return seen.length ? ids.filter(k => S.skills[k] || C.SKILLS[k].grade <= Math.max(1, p.grade)) : ids.filter(k => C.SKILLS[k].grade <= Math.max(1, p.grade)); };
    // Einmaleins-Tafel
    let tafel = '<div class="h">×</div>';
    for (let b = 2; b <= 10; b++) tafel += `<div class="h">${b}</div>`;
    for (let a = 2; a <= 10; a++) {
      tafel += `<div class="h">${a}</div>`;
      for (let b = 2; b <= 10; b++) {
        const it = S.items['cosmos|mul|' + Math.min(a, b) + 'x' + Math.max(a, b)];
        let cls = '', tip = '';
        if (tafelMode === 'tempo') {
          const sp = SP.mul && SP.mul.items.find(x => x.i === Math.min(a, b) + 'x' + Math.max(a, b));
          if (sp) { cls = sp.rel <= 0.8 ? 'g' : sp.rel < 1.3 ? 'n' : sp.rel < 1.8 ? 'm' : 'b'; tip = ': meist ' + secs(sp.med) + ' (' + sp.n + '× gelöst)'; }
        } else if (it) { const r = it.hist.reduce((x, y) => x + y, 0) / it.hist.length; cls = r >= 0.8 ? 'g' : r >= 0.5 ? 'm' : 'b'; tip = ': ' + it.ok + ' von ' + it.n + ' richtig'; }
        tafel += `<div class="${cls}" title="${a}×${b}${tip}">${a * b}</div>`;
      }
    }
    const errs = K.mistakes(p, 9);
    const errTxt = it => {
      const item = it.s === 'mul' ? it.i.replace('x', ' × ') + ' = ' + it.i.split('x').reduce((a, b) => a * b, 1) : /^\d+[+-]\d+$/.test(it.i) ? it.i.replace(/([+-])/, ' $1 ') + ' = ' + (it.i.includes('+') ? it.i.split('+').reduce((x, y) => +x + +y) : it.i.split('-').reduce((x, y) => x - y)) : it.i;
      const g = C.game(it.g);
      return `<li><b>${esc(item)}</b><span>${it.wrong}× falsch von ${it.n}${it.top ? ' · häufige Antwort: ' + esc(it.top[0]) : ''} · ${esc(g ? g.title : it.g)}</span></li>`;
    };
    const op = pg.oskar;
    pp.innerHTML = `<div class="row" style="justify-content:space-between"><div class="row">${ps.map(k => `<button type="button" class="pill" data-k="${esc(k.id)}" style="${k.id === p.id ? 'background:var(--sun);color:#14204a' : ''}">${esc(k.name)}</button>`).join('')}</div></div>
      <p class="find">${esc(find)}</p>
      <div class="kpis"><div class="kpi"><b>${wk.minutes} min</b><span>Übungszeit, letzte 7 Tage</span></div><div class="kpi"><b>${wk.n}</b><span>Aufgaben, letzte 7 Tage</span></div><div class="kpi"><b>${wk.n ? pct(wk.ok / wk.n) : '–'}</b><span>Richtig beim ersten Versuch</span></div><div class="kpi"><b>${wk.activeDays} von 7</b><span>Tagen geübt</span></div></div>
      <h3>Aufgaben pro Tag, letzte 14 Tage</h3>
      <div class="days">${sum.perDay.map(d => `<div title="${d.n} Aufgaben, ${d.ok} richtig, ${d.min} min"><span>${d.n || ''}</span><i class="${d.n ? '' : 'z'}" style="height:${Math.max(3, Math.round(d.n / maxN * 80))}px"></i><span>${dayLbl(d.day)}</span></div>`).join('')}</div>
      ${progressShell(p)}
      ${p.focus ? '' : '<p class="muted" style="margin-top:12px">Schwächen-Fokus ist für ' + esc(p.name) + ' aus: Die Spiele wählen Aufgaben zufällig. Einschalten unter „Kinder“.</p>'}
      ${rec.kind === 'weak' ? `<div class="reco"><b>Empfehlung:</b> ${esc(C.SKILLS[rec.skill].name)} üben, am besten mit ${esc(rec.game.title)}. Im Spiel kommen diese Aufgaben automatisch häufiger dran.</div>` : ''}
      <h3>Mathe</h3>
      ${pg.rechenwerk && pg.rechenwerk.level ? `<p class="muted">Rechenwerk: Level ${pg.rechenwerk.level} von 100${pg.rechenwerk.launches ? ', Rakete ' + pg.rechenwerk.launches + '× gestartet' : ''}.</p>` : ''}
      <div class="cols"><div><p class="muted" style="margin:0 0 4px">Plus</p><div class="skills">${relevant(area('mathe', 'Plus')).map(skillRow).join('')}</div></div>
      <div><p class="muted" style="margin:0 0 4px">Minus</p><div class="skills">${relevant(area('mathe', 'Minus')).map(skillRow).join('')}</div></div></div>
      <div class="cols" style="margin-top:14px"><div><p class="muted" style="margin:0 0 4px">Einmaleins nach Reihen</p><div class="skills">${area('mathe', 'Einmaleins').map(skillRow).join('')}</div></div>
      <div><div class="row" style="justify-content:space-between;margin-bottom:6px"><p class="muted" style="margin:0">Einmaleins-Tafel</p><div class="seg" id="tm">${[['treffer', 'Treffer'], ['tempo', 'Tempo']].map(([v, l]) => `<button type="button" data-tm="${v}" aria-pressed="${tafelMode === v}">${l}</button>`).join('')}</div></div><div class="tafel">${tafel}</div><div class="legend">${tafelMode === 'tempo' ? '<span><i style="background:var(--good)"></i>schneller als üblich</span><span><i style="background:#9cc3f5"></i>üblich</span><span><i style="background:var(--mid)"></i>langsamer</span><span><i style="background:var(--bad)"></i>deutlich langsamer</span><span><i style="background:var(--none)"></i>zu wenig Daten</span>' : '<span><i style="background:var(--good)"></i>sitzt</span><span><i style="background:var(--mid)"></i>wackelt</span><span><i style="background:var(--bad)"></i>oft falsch</span><span><i style="background:var(--none)"></i>noch nicht gefragt</span>'}</div></div></div>
      ${tempoHTML(SP)}
      <h3>Deutsch: Lesen</h3>
      ${op ? `<p class="muted">Oskar und Klara: ${op.words || 0} Wörter gelesen, ${op.shells || 0} Muscheln, ${op.pieces || 0} von 3 Kartenteilen${op.done ? ', Abenteuer geschafft' : ''}.</p>` : ''}
      <div class="skills">${area('deutsch', 'Lesen').map(skillRow).join('')}</div>
      <h3>Häufige Fehler</h3>
      ${errs.length ? `<ul class="errs">${errs.map(errTxt).join('')}</ul>` : '<p class="muted">Bisher keine wiederkehrenden Fehler.</p>'}
      <p class="muted" style="margin-top:22px;font-size:14px">So wird gerechnet: Jede Antwort beim ersten Versuch zählt. Neuere Antworten zählen mehr als ältere (Halbwertszeit 3 Wochen). „Sicher“ heißt mindestens 85 % geschätzte Treffsicherheit, beim Einmaleins zusätzlich meist schneller als 9 Sekunden.</p>`;
    drawProgress(p);
    pp.onclick = e => {
      const pa = e.target.closest('[data-pa]'); if (pa) { progArea = pa.dataset.pa; renderParents(); return; }
      const pd = e.target.closest('[data-pd]'); if (pd) { progDays = +pd.dataset.pd; renderParents(); return; }
      const t = e.target.closest('[data-tm]'); if (t) { tafelMode = t.dataset.tm; renderParents(); return; }
      const b = e.target.closest('[data-k]'); if (b) { pKid = b.dataset.k; renderParents(); }
    };
  }
  /* ---------- Lernfortschritt als Liniendiagramm ---------- */
  const AREAS = [['all', 'Überblick'], ['Plus', 'Plus'], ['Minus', 'Minus'], ['Einmaleins', 'Einmaleins'], ['Lesen', 'Lesen']];
  const fmtDay = t => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' });
  function progSeries(p) {
    const H = K.history(p, progDays); if (!H) return null;
    let ser;
    if (progArea === 'all') ser = ['Plus', 'Minus', 'Einmaleins', 'Lesen'].filter(a => H.areas[a]).map(a => ({ id: a, name: a, v: H.areas[a] }));
    else ser = Object.keys(C.SKILLS).filter(k => C.SKILLS[k].area === progArea && H.skills[k]).map(k => ({ id: k, name: C.SKILLS[k].name, v: H.skills[k] }));
    ser.forEach((s, i) => { s.col = 'var(--s' + (i % 8 + 1) + ')'; s.last = s.v.reduce((x, y) => y == null ? x : y, null); s.firstV = s.v.find(y => y != null); });
    return { H, ser };
  }
  function progressShell(p) {
    const src = K.bySource(p), names = Object.keys(src).sort((a, b) => src[b] - src[a]).map(g => `${(C.game(g) || { title: g }).title} ${src[g]}`);
    const P = progSeries(p);
    const avail = P ? AREAS.filter(([k]) => k === 'all' || P.H.areas[k]) : [];
    let tbl = '';
    if (P && P.ser.length) {
      tbl = `<details style="margin-top:8px"><summary class="muted" style="cursor:pointer">Als Tabelle zeigen</summary><div class="scroll"><table style="border-collapse:collapse;font-size:14px;margin-top:6px"><tr><th style="text-align:left;padding:4px 8px">Tag</th>${P.ser.map(s => `<th style="text-align:right;padding:4px 8px">${esc(s.name)}</th>`).join('')}</tr>${P.H.days.map((d, i) => `<tr><td style="padding:2px 8px">${fmtDay(d)}</td>${P.ser.map(s => `<td style="text-align:right;padding:2px 8px">${s.v[i] == null ? '–' : s.v[i] + ' %'}</td>`).join('')}</tr>`).join('')}</table></div></details>`;
    }
    const change = P ? P.ser.filter(s => s.firstV != null && s.last != null).map(s => ({ s, d: s.last - s.firstV })).sort((a, b) => b.d - a.d) : [];
    const head = change.length && change[0].d >= 3 ? `Größter Fortschritt: ${change[0].s.name} von ${change[0].s.firstV} % auf ${change[0].s.last} %.` : '';
    return `<h3>Lernfortschritt</h3>
      <p class="muted">Spielübergreifend ausgewertet. Jede Kompetenz sammelt die Ergebnisse aller Spiele, die sie üben${names.length ? ': ' + esc(names.join(' · ')) + ' Aufgaben' : ''}.</p>
      ${P ? `<div class="row" style="justify-content:space-between"><div class="seg">${avail.map(([k, l]) => `<button type="button" data-pa="${k}" aria-pressed="${progArea === k}">${l}</button>`).join('')}</div><div class="seg">${[[14, '2 Wochen'], [28, '4 Wochen'], [84, '12 Wochen']].map(([d, l]) => `<button type="button" data-pd="${d}" aria-pressed="${progDays === d}">${l}</button>`).join('')}</div></div>
      ${head ? `<p class="find" style="font-size:20px;margin-top:12px">${esc(head)}</p>` : ''}
      <div class="viz"><div class="plegend">${P.ser.map(s => `<span><i style="background:${s.col}"></i>${esc(s.name)}</span>`).join('')}</div><div class="prog" id="prog"><svg role="img" aria-label="Geschätzte Beherrschung über die Zeit"></svg><div class="tip" hidden></div></div></div>${tbl}`
      : '<p class="muted">Noch keine Daten. Der Verlauf erscheint, sobald gespielt wurde.</p>'}`;
  }
  let progRO = null;
  function drawProgress(p) {
    const box = $('#prog'); if (!box) return;
    const P = progSeries(p); if (!P || !P.ser.length) return;
    const svg = box.querySelector('svg'), tip = box.querySelector('.tip');
    const draw = () => {
      const W = svg.clientWidth || 600, Hh = 300, padL = 44, padR = W < 600 ? 46 : Math.min(230, W * 0.3), padT = 14, padB = 30;
      const n = P.H.days.length, iw = W - padL - padR, ih = Hh - padT - padB;
      const x = i => padL + (n > 1 ? i / (n - 1) * iw : iw / 2), y = v => padT + (1 - v / 100) * ih;
      let g = '';
      for (const v of [0, 25, 50, 75, 100]) g += `<line x1="${padL}" x2="${padL + iw}" y1="${y(v)}" y2="${y(v)}" stroke="var(--none)" stroke-width="1"/><text x="${padL - 8}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="var(--ink2)">${v} %</text>`;
      g += `<line x1="${padL}" x2="${padL + iw}" y1="${y(85)}" y2="${y(85)}" stroke="var(--good)" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${padL + 4}" y="${y(85) - 5}" font-size="12" fill="var(--ink2)">sicher ab 85 %</text>`;
      const step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 70))));
      for (let i = 0; i < n; i += step) g += `<text x="${x(i)}" y="${Hh - 8}" text-anchor="middle" font-size="12" fill="var(--ink2)">${fmtDay(P.H.days[i])}</text>`;
      const ends = [];
      for (const s of P.ser) {
        let d = '', pen = false;
        s.v.forEach((v, i) => { if (v == null) { pen = false; return; } d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(v).toFixed(1); pen = true; });
        g += `<path d="${d}" fill="none" stroke="${s.col}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
        const li = s.v.length - 1 - s.v.slice().reverse().findIndex(v => v != null);
        g += `<circle cx="${x(li)}" cy="${y(s.v[li])}" r="4" fill="${s.col}" stroke="var(--paper)" stroke-width="2"/>`;
        ends.push({ s, y: y(s.v[li]), x: x(li) });
      }
      ends.sort((a, b) => a.y - b.y);
      for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;
      const over = ends.length ? ends[ends.length - 1].y - (padT + ih + 4) : 0;
      if (over > 0) ends.forEach(e => { e.y -= over; });
      const maxCh = Math.floor((padR - 54) / 7);
      for (const e of ends) { const nm = maxCh < 4 ? '' : e.s.name.length > maxCh ? e.s.name.slice(0, maxCh - 1) + '…' : e.s.name; g += `<text x="${padL + iw + 10}" y="${e.y + 4}" font-size="13" fill="var(--ink)">${esc(nm)} <tspan fill="var(--ink2)">${e.s.last} %</tspan></text>`; }
      g += `<line class="xh" x1="0" x2="0" y1="${padT}" y2="${padT + ih}" stroke="var(--ink2)" stroke-width="1" visibility="hidden"/><rect class="hit" x="${padL}" y="${padT}" width="${iw}" height="${ih}" fill="transparent"/>`;
      svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`); svg.innerHTML = g;
      const xh = svg.querySelector('.xh'), hit = svg.querySelector('.hit');
      const show = e => {
        const r = svg.getBoundingClientRect(), mx = (e.clientX - r.left) * W / r.width;
        const i = Math.max(0, Math.min(n - 1, Math.round((mx - padL) / (iw || 1) * (n - 1))));
        xh.setAttribute('x1', x(i)); xh.setAttribute('x2', x(i)); xh.setAttribute('visibility', 'visible');
        const rows = P.ser.filter(s => s.v[i] != null).sort((a, b) => b.v[i] - a.v[i]);
        tip.innerHTML = `<b>${fmtDay(P.H.days[i])}</b><br>` + (rows.length ? rows.map(s => `<i style="background:${s.col}"></i>${esc(s.name)}: <b>${s.v[i]} %</b>`).join('<br>') : 'noch keine Daten');
        tip.hidden = false;
        const px = x(i) * r.width / W; tip.style.left = Math.min(px + 12, r.width - tip.offsetWidth - 4) + 'px'; tip.style.top = '8px';
      };
      hit.addEventListener('pointermove', show); hit.addEventListener('pointerdown', show);
      hit.addEventListener('pointerleave', () => { tip.hidden = true; xh.setAttribute('visibility', 'hidden'); });
    };
    if (progRO) progRO.disconnect();
    progRO = new ResizeObserver(draw); progRO.observe(svg);
  }

  /* Tempo: welche Aufgaben gehen schneller, welche langsamer als üblich für dieses Kind */
  function tempoHTML(SP) {
    const FAM = { mul: 'Einmaleins', add: 'Plus', sub: 'Minus' };
    const fams = Object.keys(FAM).filter(f => SP[f] && SP[f].kept >= 5);
    const intro = `<h3>Tempo: schneller und langsamer gelöste Aufgaben</h3><p class="muted">Gezählt werden nur richtige Antworten. Verglichen wird mit der üblichen Lösezeit des Kindes im selben Bereich (Median). Auffällig lange Zeiten, etwa weil das Kind abgelenkt war, gelten als Ausreißer und zählen nicht.</p>`;
    if (!fams.length) return intro + '<p class="muted">Noch zu wenige gelöste Aufgaben für eine Tempo-Auswertung (ab 5 je Bereich).</p>';
    const label = it => it.s === 'mul' ? it.i.replace('x', ' × ') : it.i.replace(/([+-])/, ' $1 ');
    const chip = it => `<li><b>${esc(label(it))}</b><span>meist ${secs(it.med)}, ${it.rel >= 1 ? (it.rel).toFixed(1).replace('.', ',') + '× so lang' : Math.round((1 - it.rel) * 100) + ' % schneller'} · ${it.n}× gelöst</span></li>`;
    return intro + fams.map(f => {
      const d = SP[f], items = d.items.filter(x => x.n >= 2);
      const slow = items.filter(x => x.rel >= 1.3).sort((a, b) => b.rel - a.rel).slice(0, 6);
      const fast = items.filter(x => x.rel <= 0.8).sort((a, b) => a.rel - b.rel).slice(0, 6);
      const skl = Object.entries(d.skills).filter(([k, v]) => C.SKILLS[k] && v.n >= 3).sort((a, b) => b[1].rel - a[1].rel);
      const maxRel = Math.max(1.5, ...skl.map(([, v]) => v.rel));
      return `<div style="margin-top:14px"><p class="find" style="font-size:21px">${FAM[f]}: üblich ${secs(d.med)} pro Aufgabe</p>
        <p class="muted" style="font-size:14px">${d.kept} Zeiten ausgewertet${d.outliers ? `, ${d.outliers} Ausreißer über ${secs(d.cutMs)} nicht gezählt` : ''}.</p>
        ${skl.length > 1 ? `<div class="skills">${skl.map(([k, v]) => `<div class="sk"><span class="nm">${esc(C.SKILLS[k].name)}<small>meist ${secs(v.med)} · ${v.n} Zeiten</small></span><span class="meter"><b style="width:${Math.round(v.rel / maxRel * 100)}%;background:${v.rel >= 1.3 ? 'var(--mid)' : v.rel <= 0.8 ? 'var(--good)' : '#9cc3f5'}"></b></span><span class="tag ${v.rel >= 1.3 ? 'st-uebt' : v.rel <= 0.8 ? 'st-sicher' : 'st-neu'}">${v.rel >= 1.3 ? 'langsamer' : v.rel <= 0.8 ? 'schneller' : 'üblich'}</span></div>`).join('')}</div>` : ''}
        <div class="cols" style="margin-top:10px"><div><p class="muted" style="margin:0 0 6px">Tendenziell langsamer</p>${slow.length ? `<ul class="errs">${slow.map(chip).join('')}</ul>` : '<p class="muted">Keine Aufgabe deutlich langsamer.</p>'}</div>
        <div><p class="muted" style="margin:0 0 6px">Tendenziell schneller</p>${fast.length ? `<ul class="errs">${fast.map(chip).join('')}</ul>` : '<p class="muted">Keine Aufgabe deutlich schneller.</p>'}</div></div></div>`;
    }).join('');
  }

  renderWho();
}
