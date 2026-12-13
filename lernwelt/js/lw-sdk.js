/* Lernwelt-SDK: die Brücke zwischen einem Lernspiel und der Plattform.
   Ein Spiel bindet diese Datei ein und meldet jede gelöste Aufgabe mit LW.result().
   Läuft das Spiel allein (ohne Plattform), tut das SDK nichts Störendes. */
(function () {
  'use strict';
  var ctx = {};
  try { ctx = JSON.parse(decodeURIComponent(location.hash.slice(1)) || '{}') || {}; } catch (e) { ctx = {}; }
  var embedded = window.parent !== window && !!ctx.profile;
  var t0 = Date.now(), n = 0, ok = 0;

  function send(type, data) {
    if (!embedded) return;
    var m = { lw: 1, type: type, game: ctx.game, profile: ctx.profile, t: Date.now() };
    for (var k in data) m[k] = data[k];
    try { window.parent.postMessage(m, '*'); } catch (e) { /* ohne Plattform */ }
  }

  /* Gewicht einer Kompetenz bzw. Aufgabe für die Auswahl: schwache Bereiche kommen öfter. */
  function weightOf(skill, item) {
    var w = ctx.weights && ctx.weights[skill] != null ? ctx.weights[skill] : 1;
    if (item && ctx.items && ctx.items[item] != null) w *= ctx.items[item];
    return w;
  }

  var LW = {
    embedded: embedded,
    ctx: ctx,
    /* Speicher-Schlüssel je Kind, damit Geschwister sich nicht den Spielstand überschreiben */
    key: function (k) { return embedded ? k + '@' + (ctx.ns || '') + ctx.profile : k; },
    childName: ctx.name || '',
    /* skill: Kompetenz-ID, item: konkrete Aufgabe (z. B. "7x8"), correct: true/false,
       extra: { ms, answer, expected, level } */
    result: function (skill, item, correct, extra) {
      n++; if (correct) ok++;
      var d = { skill: skill, item: String(item == null ? '' : item), ok: !!correct };
      if (extra) for (var k in extra) d[k] = extra[k];
      send('result', d);
    },
    /* Freie Messwerte, z. B. gelesene Wörter */
    metric: function (name, value) { send('metric', { name: name, value: value }); },
    progress: function (data) { send('progress', { data: data }); },
    end: function (summary) { send('end', { summary: summary || {}, n: n, ok: ok, ms: Date.now() - t0 }); },
    weight: weightOf,
    /* Gewichtete Zufallsauswahl: list = Kandidaten, info(c) => [skill, item] */
    pick: function (list, info) {
      if (!list.length) return null;
      var ws = list.map(function (c) { var s = info(c); return Math.max(0.01, weightOf(s[0], s[1])); });
      var sum = ws.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * sum;
      for (var i = 0; i < list.length; i++) { r -= ws[i]; if (r <= 0) return list[i]; }
      return list[list.length - 1];
    },
    /* Vorschläge der Plattform, z. B. { level: "leicht", syl: "color" } */
    hint: function (k, def) { return ctx.hints && ctx.hints[k] != null ? ctx.hints[k] : def; }
  };
  window.LW = LW;
  send('start', {});
  window.addEventListener('pagehide', function () { send('end', { summary: {}, n: n, ok: ok, ms: Date.now() - t0 }); });
})();
