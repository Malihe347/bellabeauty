/**
 * Project integrity check (runs automatically before every build).
 * Verifies that every asset the site references exists, the hero frame manifest matches the files on disk,
 * and the service catalogue, booking list and API whitelist agree.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = (...p) => path.join(root, 'src', ...p);
const problems = [];
const fail = (msg) => problems.push(msg);

// 1. every literal /assets/… reference in html/css/js
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
  d.isDirectory() ? (d.name === 'assets' ? [] : walk(path.join(dir, d.name))) : [path.join(dir, d.name)]);
for (const file of walk(src()).filter((f) => /\.(html|css|js)$/.test(f))) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/\/assets\/[\w./-]+\.\w+/g)) {
    if (!existsSync(src(m[0].slice(1)))) fail(`${path.relative(root, file)} references missing file ${m[0]}`);
  }
  for (const m of text.matchAll(/(?:src|href)="\/((?:css|js)\/[^"#?]+)"/g)) {
    if (!existsSync(src(m[1]))) fail(`${path.relative(root, file)} references missing file /${m[1]}`);
  }
  for (const m of text.matchAll(/href="\/(book|legal)(?:[#?"])/g)) {
    if (!existsSync(src(`${m[1]}.html`))) fail(`${path.relative(root, file)} links to missing page /${m[1]}`);
  }
}

// 2. hero frames vs manifest
const manifestPath = src('assets/hero/frames.json');
if (!existsSync(manifestPath)) fail('src/assets/hero/frames.json missing – run `npm run frames`');
else {
  const { count } = JSON.parse(readFileSync(manifestPath, 'utf8'));
  for (let i = 1; i <= count; i++) {
    if (!existsSync(src(`assets/hero/frames/frame-${String(i).padStart(4, '0')}.webp`))) { fail(`hero frame ${i} of ${count} is missing – run \`npm run frames\``); break; }
  }
  const onDisk = readdirSync(src('assets/hero/frames')).filter((f) => f.endsWith('.webp')).length;
  if (onDisk !== count) fail(`frames.json says ${count} frames but ${onDisk} files exist – run \`npm run frames\``);
}

// 3. service catalogue
const { SERVICES, HOME_ORDER, BOOKING_ORDER, GALLERY_ORDER } = await import(pathToFileURL(src('js/data.js')).href);
for (const [id, svc] of Object.entries(SERVICES)) {
  if (!svc.images.length) fail(`service "${id}" has no images`);
  for (const im of svc.images) if (!existsSync(src(im.src.slice(1)))) fail(`service "${id}" image missing: ${im.src}`);
}
for (const [name, list] of Object.entries({ HOME_ORDER, BOOKING_ORDER, GALLERY_ORDER }))
  for (const id of list) if (!SERVICES[id]) fail(`${name} lists unknown service "${id}"`);

// 4. API whitelist must match the catalogue
const apiUtil = readFileSync(path.join(root, 'api/_util.js'), 'utf8');
const apiList = /SERVICES = \[([^\]]*)\]/.exec(apiUtil)?.[1].match(/'(\w+)'/g)?.map((s) => s.slice(1, -1)) ?? [];
if ([...apiList].sort().join() !== Object.keys(SERVICES).sort().join()) fail('api/_util.js SERVICES does not match src/js/data.js');

if (problems.length) {
  console.error('\n✖ Check failed:\n' + problems.map((p) => `  - ${p}`).join('\n') + '\n');
  process.exit(1);
}
console.log('✔ Check passed: assets, hero frames, services and API are consistent.');
