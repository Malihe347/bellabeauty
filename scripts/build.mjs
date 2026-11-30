/** Production build: verifies the project, then copies src/ → dist/ (the Vercel output directory). */
import { cp, rm, readFile, writeFile, readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const check = spawnSync(process.execPath, [path.join(root, 'scripts/check.mjs')], { stdio: 'inherit' });
if (check.status !== 0) process.exit(1);

await rm(dist, { recursive: true, force: true });
await cp(path.join(root, 'src'), dist, { recursive: true });

// absolute URL for social-share images
const site = process.env.SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '');
for (const f of (await readdir(dist)).filter((n) => n.endsWith('.html'))) {
  const p = path.join(dist, f);
  await writeFile(p, (await readFile(p, 'utf8')).replaceAll('%SITE_URL%', site.replace(/\/$/, '')));
}
console.log(`✔ Build complete → dist/${site ? `  (SITE_URL=${site})` : ''}`);
