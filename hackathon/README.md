# Mycelium Orbital Shepherds — Phase 2 Prototype Dashboard

Lightweight demo dashboard (HTML/CSS/JS front-end + Python Flask backend) for a luxurious, space-themed prototype. Includes animated canvas background (stars, meteoroids, black hole), telemetry API, and a PDF pitch viewer.

## Files added
- `index.html` — Single-page UI (semantic HTML)
- `static/css/styles.css` — Styling with CSS variables and glassmorphism
- `static/js/main.js` — Canvas animation, object pooling, telemetry polling
- `app.py` — Flask server exposing `/`, `/api/sim`, and `/pdf`

## Requirements
- Python 3.8+
- Flask

## Setup (Windows PowerShell)

Create and activate a virtual environment, install Flask, and run the server:

```powershell
python -m venv .venv; .\.venv\Scripts\Activate.ps1
pip install flask
python app.py
```

Open http://127.0.0.1:5000 in your browser.

Notes:
- The `/api/sim` endpoint returns randomized telemetry for demo purposes.
- Place the pitch deck at `/mnt/data/MYCELIUM-ORBITAL-SHEPHERDS.pdf` on the host to enable the `/pdf` route. If the file is absent the server will return a 404 with a helpful message.

## Tween & Demo Tweaks
- Animation and visual intensity can be tuned from `static/js/main.js` via the `CONFIG` constants at the top.
- The UI respects `prefers-reduced-motion`; set that in your OS/browser to reduce motion.

## Photo-realistic Globe Textures (optional, recommended)
The globe supports photo-realistic textures if you supply them. Drop high-quality texture images into `static/img/globe/` with these filenames (recommended):


When present, the globe will load these textures automatically and render a more realistic Earth. If the files are missing the app will fall back to the stylized metallic globe.

## Sketchfab preferences & placeholder
- The UI now remembers your preference for the globe mode in `localStorage` under the keys `myc.globe.mode` (values: `threejs` or `sketchfab`) and `myc.globe.autospin` (`1` or `0`).
- Use the "Load Sketchfab Globe" button to inject the Sketchfab embed; toggle Auto-rotate to add `autostart=1` to the embed URL when supported.
- A low-res SVG placeholder is included at `static/img/globe/earth_placeholder.svg` so the globe looks immediately photo-realistic if you haven't provided texture files.
Suggested sources and notes:
- Use appropriately licensed textures (NASA imagery is generally usable for educational/demo purposes). Typical texture packs include albedo, normal, and cloud maps.
- Keep textures moderate size for demo performance (4k is possible but may be heavy); 1k–2k maps are a good balance.

Place the files and restart the Flask server. The globe will detect and load them at runtime.

## Using a Sketchfab 3D Embed (optional)
If you prefer to use an interactive Sketchfab model instead of the built-in Three.js globe, click the "Load Sketchfab Globe" button in the hero panel. This injects the Sketchfab iframe into the globe panel. Click the button again to unload the embed and restore the local globe.

Note: Sketchfab embeds are loaded only on demand to avoid unnecessary network requests and CPU usage. Ensure network access and that the Sketchfab model permissions allow embedding.

## Accessibility & Performance
- Semantic HTML and ARIA roles are used for telemetry and live logs.
- Canvas fallback (static image) is referenced in `index.html` if canvas is not available.
- Object pooling keeps animation performant for demo capture.

## Next steps (suggestions)
- Wire real sensors via WebSocket in `/api/sim` or add authentication.
- Add unit tests and a small e2e script to record a demo clip.
- Add production serving (gunicorn + nginx) for remote demos.

---
Made for demo and judging. Feel free to ask for extra features or adjustments (colors, timing, PDF embedding, or WebSocket live telemetry).
