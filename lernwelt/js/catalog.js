/* Katalog: Spiele und Kompetenzen. Ein neues Spiel wird hier mit einem Eintrag angemeldet. */
window.LWCatalog = (function () {
  'use strict';

  const SUBJECTS = {
    mathe: { name: 'Mathe', color: 'var(--c-mathe)' },
    deutsch: { name: 'Deutsch', color: 'var(--c-deutsch)' }
  };

  /* Kompetenzen: id -> Name, Fach, Bereich, Klassenstufe (grob nach Lehrplan Grundschule) */
  const SKILLS = {
    'add.10': { name: 'Plus bis 10', subject: 'mathe', area: 'Plus', grade: 1 },
    'add.20.ohne': { name: 'Plus bis 20 ohne Zehnerübergang', subject: 'mathe', area: 'Plus', grade: 1 },
    'add.20.mit': { name: 'Plus bis 20 mit Zehnerübergang', subject: 'mathe', area: 'Plus', grade: 1 },
    'add.100.ohne': { name: 'Plus bis 100 ohne Übergang', subject: 'mathe', area: 'Plus', grade: 2 },
    'add.100.mit': { name: 'Plus bis 100 mit Übergang', subject: 'mathe', area: 'Plus', grade: 2 },
    'sub.10': { name: 'Minus bis 10', subject: 'mathe', area: 'Minus', grade: 1 },
    'sub.20.ohne': { name: 'Minus bis 20 ohne Zehnerübergang', subject: 'mathe', area: 'Minus', grade: 1 },
    'sub.20.mit': { name: 'Minus bis 20 mit Zehnerübergang', subject: 'mathe', area: 'Minus', grade: 1 },
    'sub.100.ohne': { name: 'Minus bis 100 ohne Übergang', subject: 'mathe', area: 'Minus', grade: 2 },
    'sub.100.mit': { name: 'Minus bis 100 mit Übergang', subject: 'mathe', area: 'Minus', grade: 2 },
    'lesen.wortbild': { name: 'Wörter Bildern zuordnen', subject: 'deutsch', area: 'Lesen', grade: 1 },
    'lesen.wort': { name: 'Wörter aus Hinweisen erschließen', subject: 'deutsch', area: 'Lesen', grade: 1 },
    'lesen.satz': { name: 'Passende Wörter in Sätze einsetzen', subject: 'deutsch', area: 'Lesen', grade: 1 },
    'lesen.anweisung': { name: 'Anweisungen genau lesen', subject: 'deutsch', area: 'Lesen', grade: 2 },
    'lesen.regeln': { name: 'Regeln lesen und anwenden', subject: 'deutsch', area: 'Lesen', grade: 2 },
    'lesen.reihenfolge': { name: 'Handlungsabläufe ordnen', subject: 'deutsch', area: 'Lesen', grade: 2 },
    'lesen.verstehen': { name: 'Fragen zum Text beantworten', subject: 'deutsch', area: 'Lesen', grade: 2 }
  };
  /* Einmaleins-Reihen werden aus den einzelnen Aufgaben abgeleitet ("3x7" zählt für die 3er- und die 7er-Reihe) */
  for (let r = 2; r <= 10; r++) SKILLS['mul.r' + r] = { name: r + 'er-Reihe', subject: 'mathe', area: 'Einmaleins', grade: 2, derived: true };

  const MUL_ITEMS = [];
  for (let a = 2; a <= 10; a++) for (let b = a; b <= 10; b++) MUL_ITEMS.push(a + 'x' + b);

  /* Leitet aus einem gemeldeten Ergebnis die Kompetenzen ab, zu denen es zählt */
  function skillsOf(ev) {
    if (ev.s === 'mul') {
      const m = /^(\d+)x(\d+)$/.exec(ev.i);
      if (!m) return [];
      return m[1] === m[2] ? ['mul.r' + m[1]] : ['mul.r' + m[1], 'mul.r' + m[2]];
    }
    return SKILLS[ev.s] ? [ev.s] : [];
  }

  /* Spiele. src ist relativ zur Plattform. skills: was das Spiel übt. */
  const GAMES = [
    {
      id: 'dampflok', title: 'Dampflok-Rechnen', subject: 'mathe', src: 'games/dampflok/index.html',
      blurb: 'Plus und Minus rechnen und die Lok mit Kohle und Wasser versorgen.',
      levels: 'Zahlen bis 10, 20 oder 100',
      skills: ['add.10', 'add.20.ohne', 'add.20.mit', 'add.100.ohne', 'add.100.mit', 'sub.10', 'sub.20.ohne', 'sub.20.mit', 'sub.100.ohne', 'sub.100.mit'],
      art: 'train'
    },
    {
      id: 'cosmos', title: 'Cosmos-Calculus', subject: 'mathe', src: 'games/cosmos/index.html',
      blurb: 'Malaufgaben lösen und die Rakete sicher auf einem fremden Planeten landen.',
      levels: '1×1 bis 20 oder bis 100',
      skills: ['mul.r2', 'mul.r3', 'mul.r4', 'mul.r5', 'mul.r6', 'mul.r7', 'mul.r8', 'mul.r9', 'mul.r10'],
      art: 'rocket'
    },
    {
      id: 'rechenwerk', title: 'Rechenwerk', subject: 'mathe', src: 'games/rechenwerk/index.html',
      blurb: 'Plus und Minus rechnen und Level für Level einen Maschinenpark ausbauen, bis die Rakete startet.',
      levels: '100 Level, von Zahlen bis 10 bis Zahlen bis 100',
      skills: ['add.10', 'add.20.ohne', 'add.20.mit', 'add.100.ohne', 'add.100.mit', 'sub.10', 'sub.20.ohne', 'sub.20.mit', 'sub.100.ohne', 'sub.100.mit'],
      art: 'factory', saves: 'rechenwerk.v1'
    },
    {
      id: 'oskar', title: 'Oskar und Klara', subject: 'deutsch', src: 'games/oskar/index.html',
      blurb: 'Ein Lese-Abenteuer an der Nordsee: Flaschenpost, Schatzkarte und viele Leseaufgaben.',
      levels: 'Mit Silbenhilfe für Leseanfänger',
      skills: ['lesen.wortbild', 'lesen.wort', 'lesen.satz', 'lesen.anweisung', 'lesen.regeln', 'lesen.reihenfolge', 'lesen.verstehen'],
      art: 'boat', saves: 'oskar-klara-flaschenpost-v1'
    }
  ];

  return { SUBJECTS, SKILLS, GAMES, MUL_ITEMS, skillsOf, game: id => GAMES.find(g => g.id === id) };
})();

