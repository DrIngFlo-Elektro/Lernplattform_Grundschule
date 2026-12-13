/* App-Betrieb auf dem Tablet: Offline-Speicher (Service Worker), Updates und Installation.

   Ablauf eines Updates:
   1. Die Lernwelt fragt beim Start, beim Zurückkehren in die App und stündlich nach einer neuen Version.
   2. Gibt es eine, lädt der Service Worker sie komplett im Hintergrund. Die laufende Version bleibt aktiv.
   3. Gewechselt wird erst beim nächsten Start der App, oder wenn die App lange im Hintergrund war
      und gerade kein Spiel offen ist. Nie mitten in einem Spiel.
   Die Lernstände liegen im Browser-Speicher (localStorage) und werden von Updates nicht berührt. */
window.LWPwa = (function () {
  'use strict';
  const V = window.LW_VERSION || { version: 'dev', channel: 'dev' };
  const HOUR = 36e5, IDLE_SWITCH = 15 * 60e3;
  const st = { supported: 'serviceWorker' in navigator && location.protocol !== 'file:', reg: null, waiting: false, lastCheck: 0, checking: false, installEvt: null };
  const subs = new Set();
  const emit = () => subs.forEach(fn => { try { fn(info()); } catch (e) { /* egal */ } });

  const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const gameOpen = () => { const p = document.getElementById('play'); return !!p && !p.hidden; };

  function info() {
    return {
      version: V.version, built: V.built || null, channel: V.channel,
      supported: st.supported, offline: !!(st.reg && st.reg.active),
      updateReady: st.waiting, checking: st.checking, lastCheck: st.lastCheck,
      standalone: standalone(), canInstall: !!st.installEvt,
      ios: /iP(ad|hone|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    };
  }

  let switching = false;
  function apply() {
    const w = st.reg && st.reg.waiting;
    if (!w || switching) return false;
    switching = true;
    const boot = document.getElementById('boot');
    if (boot) boot.textContent = 'Neue Version wird gestartet …';
    w.postMessage('skipWaiting');
    return true;
  }

  function watch(reg) {
    const mark = () => { st.waiting = !!(reg.waiting && navigator.serviceWorker.controller); emit(); };
    reg.addEventListener('updatefound', () => {
      const w = reg.installing; if (!w) return;
      w.addEventListener('statechange', () => { if (w.state === 'installed' || w.state === 'redundant') mark(); });
    });
    mark();
  }

  async function check() {
    if (!st.reg || st.checking || !navigator.onLine) return info();
    st.checking = true; emit();
    try { await st.reg.update(); } catch (e) { /* offline oder Server nicht erreichbar: später wieder */ }
    st.lastCheck = Date.now(); st.checking = false;
    // update() wartet nicht auf das Herunterladen. Kurz warten, damit "bereit" sofort angezeigt werden kann.
    await new Promise(r => setTimeout(r, 300));
    st.waiting = !!(st.reg.waiting && navigator.serviceWorker.controller); emit();
    return info();
  }

  if (st.supported) {
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (switching) location.reload(); });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      st.reg = reg;
      // Neustart der App: Eine schon fertig geladene neue Version jetzt übernehmen, bevor ein Kind spielt.
      if (reg.waiting && navigator.serviceWorker.controller && !gameOpen() && apply()) {
        setTimeout(() => { switching = false; watch(reg); }, 5000); // falls der Wechsel hakt: alte Version läuft weiter
        return;
      }
      watch(reg);
      check();
    }).catch(() => { st.supported = false; emit(); });

    let hiddenAt = 0;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { hiddenAt = Date.now(); return; }
      // Lange im Hintergrund gewesen und kein Spiel offen: zählt wie ein neuer Start.
      if (st.waiting && hiddenAt && Date.now() - hiddenAt > IDLE_SWITCH && !gameOpen()) { apply(); return; }
      if (Date.now() - st.lastCheck > 10 * 60e3) check();
    });
    window.addEventListener('online', () => check());
    setInterval(() => { if (!document.hidden) check(); }, HOUR);
  }

  if (V.channel === 'test') {
    const b = document.createElement('div');
    b.textContent = 'Testversion';
    b.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:99;background:#ffc83d;color:#14204a;border:3px solid #14204a;border-radius:999px;padding:4px 12px;font:700 14px/1.2 Fredoka,sans-serif;pointer-events:none';
    document.body.appendChild(b);
  }

  // Android/Chrome: eigener Installieren-Knopf im Elternbereich
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); st.installEvt = e; emit(); });
  window.addEventListener('appinstalled', () => { st.installEvt = null; emit(); });
  async function install() {
    const e = st.installEvt; if (!e) return false;
    e.prompt();
    try { const r = await e.userChoice; st.installEvt = null; emit(); return r && r.outcome === 'accepted'; } catch (er) { return false; }
  }

  return { info, check, apply, install, subscribe(fn) { subs.add(fn); return () => subs.delete(fn); } };
})();
