# A Little Piece of My Heart ♡

A personal romantic scrapbook static website crafted in HTML5, CSS3, Vanilla JavaScript (ES6+), GSAP, ScrollTrigger, SVG, and HTML5 Canvas.

Signed by **Mr. Waghmare ♡**.

---

## Project Structure

```text
little-love-story/
├── index.html
├── vercel.json
├── README.md
├── assets/
│   ├── photos/
│   │   ├── memory-01.jpg ... memory-08.jpg
│   │   ├── memory10.jpeg
│   │   └── webp/
│   │       └── memory-01.webp ... memory-08.webp
│   ├── portraits/
│   │   ├── original-portrait.jpg
│   │   ├── pencil-sketch.png
│   │   ├── pencil-sketch.webp
│   │   └── sketch-lines.svg
│   ├── music/
│   │   ├── background.mp3        (background cassette music)
│   │   └── Khat.mp3              (flower garden transition music)
│   ├── icons/
│   └── ...
├── css/
│   ├── main.css
│   ├── scrapbook.css
│   ├── animations.css
│   └── responsive.css
└── js/
    ├── memories.js               (editable captions & Section 07 notes)
    ├── hearts.js
    ├── flower-garden.js
    ├── music.js
    ├── portrait.js
    ├── animations.js
    └── main.js
```

---

## Photograph Asset Manifest

| File | Section | Description |
| :--- | :--- | :--- |
| `memory10.jpeg` | Blooms That Gather Into You | Yellow outfit portrait revealed by the golden flower meadow (`Khat.mp3`) |
| `memory-01.jpg` | Section 03 — Our Memories | Both of us together (landscape) |
| `memory-02.jpg` | Section 03 — Our Memories | Both of us together (vertical close-up) |
| `memory-03.jpg` | Section 04 — Poetry in Six Yards | Pink & gold saree by the window |
| `memory-04.jpg` | Section 04 — Poetry in Six Yards | Teal & pink traditional saree (also cameo icon) |
| `memory-05.jpg` | Section 05 — Video Call Memories | Video call (green sweater, bright smile) |
| `memory-06.jpg` | Section 05 — Video Call Memories | Video call (warm morning smile) |
| `memory-07.jpg` | Section 05 — Video Call Memories | Close-up resting cheek on hand |
| `memory-08.jpg` | Section 05 — Video Call Memories | Night video call (gentle shy smile) |

---

## Customizing Before Sharing

### 1. Editing Captions & Section 07 Personal Notes
Open [`js/memories.js`](js/memories.js) and edit:
- `ourMemories`, `sareeMemories`, and `videoCallMemories` captions/titles
- `littleNotes` — personalize titles, hints, or messages as desired.

### 2. Replacing Photographs
Replace any `assets/photos/memory-0X.jpg` file (and delete or regenerate the matching `assets/photos/webp/memory-0X.webp` file so the `<picture>` tag serves the updated image).

### 3. Replacing the Pencil Portrait
1. Place the new source portrait at `assets/portraits/original-portrait.jpg`.
2. Replace `assets/portraits/pencil-sketch.png` and `assets/portraits/pencil-sketch.webp` with your updated graphite illustration (2:3 aspect ratio recommended).

### 4. Adding Background Music
Place an MP3 file at:
```text
assets/music/background.mp3
```
When the file exists, the vintage cassette player automatically appears in the bottom-right corner after the envelope is opened (it never forces autoplay). If no MP3 is present, the player stays gracefully hidden.

---

## Deploying to Vercel

### Option A — Vercel CLI
```bash
cd little-love-story
npx vercel --prod
```

### Option B — Vercel Dashboard (Drag & Drop or Git)
1. Push `little-love-story/` to a private GitHub repository (or import the directory via Vercel).
2. Framework Preset: **Other** (pure static site, no build command needed, output directory `.`).

---

## Privacy & Access Control

- All photographs are stored locally inside `assets/` and never sent to any external API or third-party image host.
- `<meta name="robots" content="noindex, nofollow" />` is included so search engines do not index the page.
- **Important:** Sharing an unlisted URL alone is **not** secure authentication — anyone with the link could open it. If you want true access control, enable **Vercel Deployment Protection / Password Protection** (or Cloudflare Access / HTTP Basic Auth via Edge Middleware) in your hosting project settings before sharing the link.
