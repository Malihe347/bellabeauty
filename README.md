# Bella Beauty Salon

Scroll-driven website with online booking. A static front end (`src/`) plus two Vercel serverless functions (`api/`).
**No dependencies** – nothing to `npm install`. You only need [Node.js 18.17+](https://nodejs.org).

## Quick start (VS Code)
```bash
npm run dev          # http://localhost:5173  (site + booking API, refresh the browser after edits)
npm run build        # verifies the project and writes the production site to dist/
npm run preview      # http://localhost:5173  serves dist/ exactly as built
npm run check        # fails with a clear message if any image/frame/link is missing
npm run frames       # re-creates the hero frames from a video (needs ffmpeg, see below)
```
Open the folder in VS Code → **Terminal ▸ New Terminal** → `npm run dev`. (`F5` also starts it and opens Chrome.)

## Project structure
```
bella-beauty-salon/
├─ src/                         ← everything that is published
│  ├─ index.html  book.html  legal.html
│  ├─ css/styles.css            design tokens, layout, responsive rules
│  ├─ js/
│  │  ├─ main.js                home page entry
│  │  ├─ hero.js                scroll-scrubbed film (canvas)
│  │  ├─ services.js            service tabs + carousel (only the selected service's photos)
│  │  ├─ gallery.js             gallery grid + lightbox
│  │  ├─ booking.js             booking page logic + validation
│  │  ├─ chrome.js              header, mobile menu, 3D tilt, newsletter
│  │  ├─ ui.js                  error toasts + helpers      ├─ config.js  phone/e-mail/hours
│  │  └─ data.js                ★ services and their images
│  └─ assets/
│     ├─ hero/frames/           frame-0001.webp … (generated – do not edit by hand)
│     ├─ hero/frames.json       frame count (generated)
│     ├─ images/services/<service>/01.webp …   ★ service photos
│     ├─ images/booking-bg.webp                ★ booking page background
│     ├─ images/social-cover.webp              ★ link-preview image
│     └─ icons.svg  favicon.svg
├─ api/                         Vercel serverless functions (book.js, newsletter.js, _util.js)
├─ scripts/                     dev server, build, check, frame extraction
├─ media/source/hero-original.mp4   your original video (never modified, never deployed)
├─ media/reference/             the two design reference screenshots (not deployed)
├─ vercel.json  package.json  .env.example  .vscode/
```

## Replacing images
**Service photos** – `src/assets/images/services/<service>/NN.jpg`  
Overwrite a file keeping its name and it appears everywhere (service carousel, thumbnails, booking list, gallery).
Keep the same file extension (`.jpg`) – the paths in `data.js` include it.  
To add a photo, drop `04.jpg` in the folder and add a line in `src/js/data.js`:
`img('haircut', '04', 'Describe the photo for screen readers'),`  
Run `npm run check` – it reports any file that is missing. Recommended: landscape, ≥ 1600×900 px, jpg/JPEG, < 400 KB.
The first photo of each service is also its small icon in the lists.

| File | Used for | Recommended |
|---|---|---|
| `images/services/*/NN.webp` | service carousel, thumbs, gallery | 1600×900+ |
| `images/booking-bg.webp` | booking page background (blurred) | 1920×1080 |
| `images/social-cover.webp` | WhatsApp/Facebook/etc. link preview | 1200×630 |

**Hero video** – put your new video in `media/source/` (or anywhere) then:
```bash
# install ffmpeg once: macOS `brew install ffmpeg` · Windows `winget install ffmpeg` · Linux `sudo apt install ffmpeg`
npm run frames -- media/source/my-new-video.mp4
```
This rewrites `src/assets/hero/frames/` and `frames.json`; the site adapts to any frame count automatically.
Tips: 16:9, 1280×720 is a good balance (every frame is a file: 1080p ≈ 3× the download). Lower size with `FRAME_QUALITY=80 npm run frames`.
Re-copy the first/last frames to `booking-bg.webp` / `social-cover.webp` if you want them to match.

## Booking & e-mail notifications
The booking form posts to `/api/book`, which validates again on the server and returns a reference (`BB-XXXXXX`).
Vercel has no database, so by default each booking is only written to the **function logs**. To receive them by e-mail:
1. Create a free account at [resend.com](https://resend.com) and an API key.
2. Locally: copy `.env.example` → `.env.local` and fill `RESEND_API_KEY`, `NOTIFY_EMAIL`. On Vercel add the same in **Settings ▸ Environment Variables**.
3. Without a verified domain Resend only delivers to your own account e-mail; set `MAIL_FROM` once you verify one.
Newsletter sign-ups use the same mechanism. Opening hours/slots: `src/js/config.js` (and `OPEN`/`CLOSE` at the top of `api/book.js`).

## Deploy to Vercel
Nothing to restructure – `vercel.json` already sets the build command (`npm run build`) and output (`dist`).
- **Git:** push to GitHub → vercel.com ▸ *Add New Project* ▸ import. Leave all settings as detected.
- **CLI:** `npx vercel` (preview) · `npx vercel --prod`.
Optional env var `SITE_URL=https://your-domain.com` makes the social-share image link absolute.

## Notes
- No bundler or minifier is used on purpose (zero dependencies, nothing to break). Files are small; images/frames are cached by Vercel's CDN.
- Footer social links point to each network's home page, and `legal.html` is template text – replace both before launch.
- Hero frames are served by the same domain; the first frame is preloaded and the rest stream in behind a short loading screen.
