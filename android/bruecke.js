/* Wird von der Android-App nach jedem Laden der Startseite ausgeführt.
   Verbindet Speichern, Teilen und Kopieren der Sicherung mit Android. Ein WebView kann das nicht von selbst. */
(function () {
  'use strict';
  const app = window.LernweltAndroid;
  if (!app || window.LernweltAndroidFertig) return;
  let next = 1;
  const open = {};
  window.LernweltAndroidFertig = function (id, ok) {
    const p = open[id]; if (!p) return;
    delete open[id];
    if (ok) p.resolve(); else p.reject(new Error('Android hat die Datei nicht gespeichert.'));
  };
  // Bricht jemand den Speichern-Dialog ab, bleibt das Versprechen offen: keine falsche Erfolgs- oder Fehlermeldung.
  const save = (name, data) => new Promise((resolve, reject) => {
    const id = next++;
    open[id] = { resolve, reject };
    app.speichern(id, name, data);
  });

  window.claude = { use: async what => what === 'downloads' ? { save: o => save(o.filename, o.data) } : null };

  const def = (o, k, value) => Object.defineProperty(o, k, { configurable: true, value });
  def(navigator, 'standalone', true); // der Elternbereich blendet dann den Hinweis zum Installieren aus
  def(navigator, 'canShare', d => !!(d && d.files && d.files.length === 1));
  def(navigator, 'share', async d => {
    const f = d.files[0];
    if (!app.teilen(f.name, await f.text())) throw new Error('Teilen nicht möglich');
  });
  const copy = async t => { if (!app.kopieren(String(t))) throw new Error('Kopieren nicht möglich'); };
  if (navigator.clipboard) def(navigator.clipboard, 'writeText', copy); else def(navigator, 'clipboard', { writeText: copy });
})();
