/**
 * Re-creates the scroll-hero frames from a video.
 *   npm run frames                         (uses media/source/hero-original.mp4)
 *   npm run frames -- path/to/new.mp4      (use another video)
 *   FRAME_QUALITY=95 npm run frames        (WebP quality 1–100, default 90)
 * Requires ffmpeg on your PATH (https://ffmpeg.org/download.html). Writes src/assets/hero/frames/*.webp + frames.json
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const input = path.resolve(process.argv[2] || path.join(root, 'media/source/hero-original.mp4'));
const outDir = path.join(root, 'src/assets/hero/frames');
const quality = String(process.env.FRAME_QUALITY || 90);

if (!existsSync(input)) { console.error(`✖ Video not found: ${input}`); process.exit(1); }
if (spawnSync('ffmpeg', ['-version']).error) { console.error('✖ ffmpeg is not installed or not on PATH.'); process.exit(1); }

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', input, '-an', '-c:v', 'libwebp', '-quality', quality,
  '-compression_level', '6', path.join(outDir, 'frame-%04d.webp')], { stdio: 'inherit' });
if (r.status !== 0) { console.error('✖ ffmpeg failed.'); process.exit(1); }

const count = readdirSync(outDir).filter((f) => f.endsWith('.webp')).length;
let info = {};
const probe = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate',
  '-of', 'json', input], { encoding: 'utf8' });
try { const s = JSON.parse(probe.stdout).streams[0]; const [a, b] = s.r_frame_rate.split('/'); info = { width: s.width, height: s.height, fps: +(a / b).toFixed(3) }; } catch { /* optional */ }
writeFileSync(path.join(root, 'src/assets/hero/frames.json'), JSON.stringify({ count, ...info, source: path.basename(input) }, null, 2) + '\n');
console.log(`✔ ${count} frames written to src/assets/hero/frames/ (quality ${quality})`);
