#!/usr/bin/env node
/* Baut die veröffentlichbare Lernwelt aus dem Ordner lernwelt/.
   Aufruf: node tools/build.mjs [--out dist] [--channel live|test]
   Ergebnis: eine Kopie von lernwelt/ plus
     sw.js         Service Worker mit Liste aller Dateien und Versionskennung
     js/version.js Versionsangaben für die App (Elternbereich zeigt sie an)
     version.json  dieselben Angaben, immer frisch vom Server abrufbar
   Die Versionskennung ist ein Prüfwert über alle Dateien. Ändert sich nichts an der Lernwelt,
   bleibt sie gleich und die Tablets laden nichts neu. */
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };
const out = resolve(root, opt('out', 'dist'));
const channel = opt('channel', 'live');
if (!['live', 'test'].includes(channel)) { console.error('--channel muss live oder test sein'); process.exit(1); }

const src = join(root, 'lernwelt');
const SKIP = new Set(['js/version.js', 'sw.js', 'version.json']);
const isPublic = rel => !rel.split('/').some(p => p.startsWith('.')) && !/\.(md|map)$/i.test(rel);

function walk(dir) {
  return readdirSync(dir).sort().flatMap(n => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [relative(src, p).split(sep).join('/')];
  });
}

const files = walk(src).filter(f => isPublic(f) && !SKIP.has(f));
const hash = createHash('sha256');
for (const f of files) { hash.update(f + '\0'); hash.update(readFileSync(join(src, f))); }
hash.update('channel:' + channel);
const version = hash.digest('hex').slice(0, 10);

let commit = process.env.GITHUB_SHA || '';
if (!commit) { try { commit = execSync('git rev-parse HEAD', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (e) { commit = ''; } }
const meta = { version, built: new Date().toISOString(), channel, commit: commit.slice(0, 7) };

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const f of files) { mkdirSync(dirname(join(out, f)), { recursive: true }); cpSync(join(src, f), join(out, f)); }

writeFileSync(join(out, 'js/version.js'), `window.LW_VERSION = ${JSON.stringify(meta)};\n`);
if (channel === 'test') {
  const mf = JSON.parse(readFileSync(join(out, 'manifest.webmanifest'), 'utf8'));
  mf.name += ' (Test)'; mf.short_name += ' Test';
  writeFileSync(join(out, 'manifest.webmanifest'), JSON.stringify(mf, null, 2) + '\n');
}
writeFileSync(join(out, 'version.json'), JSON.stringify(meta, null, 2) + '\n');
const precache = [...files, 'js/version.js'];
const sw = readFileSync(join(root, 'tools/sw.template.js'), 'utf8')
  .replace('__VERSION__', version)
  .replace('__FILES__', JSON.stringify(precache, null, 2));
writeFileSync(join(out, 'sw.js'), sw);
writeFileSync(join(out, '.nojekyll'), '');

const kb = files.reduce((s, f) => s + statSync(join(src, f)).size, 0) / 1024;
console.log(`Lernwelt gebaut: ${relative(root, out) || '.'}  Version ${version} (${channel})  ${files.length} Dateien, ${Math.round(kb)} KB`);
