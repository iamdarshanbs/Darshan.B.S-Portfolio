# Darshan B S — Immersive 3D Portfolio (Laptop-First)

A cinematic, laptop-first WebGL portfolio for **Darshan B S** (`Full Stack Developer | Python, Java, SQL`) built with plain HTML5, CSS3, ES Module JavaScript, Three.js (`EffectComposer`, `UnrealBloomPass`, `BokehPass`, custom `ShaderPass`, `RoomEnvironment`), GSAP (`gsap.ticker`), Lenis smooth scroll, and procedural Web Audio API sound design.

## Architecture & Scenes

- **Single Scroll-Driven Loop**: One `requestAnimationFrame` loop driven by `gsap.ticker` updates Lenis and computes one smoothed progress value `p` (`0` to `1`) across an `800vh` scroll space. Every camera curve, particle system, morph target, glitch text decode, post-processing transition, and audio crossfade is a pure function of `p` (scrolling up reverses everything cleanly).
- **0 Intro**: Glass torus emblem (`"D"` monogram), figure-eight loop, `6,000` curl-noise dust particles, bloom burst (`3.0`) and white flash into Hero.
- **1 Hero (`0.00–0.12`)**: `20,000` forest strand particles + light shafts, decoding `"FULL STACK DEVELOPER"`, `"DARSHAN B S"` display title, and orbiting chrome torus.
- **2 About (`0.12–0.28`)**: `assets/darshan.jpg` reconstructed into a ~`38,000`-point particle portrait with `easeOutExpo` convergence and `uMouse` cursor repulsion (`0.35` units).
- **3 Project Tunnel (`0.28–0.55`)**: 4 `MeshPhysicalMaterial` frosted-glass cards (`Expense Tracker`, `CampusRide`, `YojanaSaathi`, `Supply Chain Optimization` marked *In progress*) with projected DOM overlays, `8°` hover tilt, twisted chrome column, and `8,000` flower bloom particles.
- **4 The Lab (`0.55–0.78`)**: Reflective floor, 6 slim pillars, cabled glass cylinder cage, and a `30,000`-particle sculpture morphing across `PYTHON`, `JAVA`, `SQL`, `DJANGO`, `FASTAPI`, and `SUPABASE`, paired with the **Visonet** internship panel.
- **5 Journey (`0.78–0.90`) & 6 Contact (`0.90–1.00`)**: 3 Education glass slabs gliding across the floor, followed by a motion-blurred pull-out to `"LET'S BUILD SOMETHING."` and 4 contact buttons.

## File Structure

```text
d:\portfolio\
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── main.js
│   ├── world.js
│   ├── path.js
│   ├── particles.js
│   ├── photoCloud.js
│   ├── sculpture.js
│   ├── glassCards.js
│   ├── post.js
│   ├── ui.js
│   └── audio.js
├── assets/
│   └── darshan.jpg
└── README.md
```

## Run Locally

Serve over HTTP (required for ES modules and the Three.js import map):

```bash
# Python 3
python -m http.server 8080

# Or Node.js
npx serve . -p 8080
```

Open `http://localhost:8080` at `1440 x 900` (or append `?debug=1` for the live `p`, `fps`, `tier`, and `scene` overlay).

## Deploy

### GitHub Pages
1. Push the repository to GitHub.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch** (`main` / `/ (root)`).
4. Save and wait ~1 minute for the live URL.

### Netlify
1. Drag and drop the folder into [app.netlify.com/drop](https://app.netlify.com/drop), or connect your GitHub repo with **Build command** blank and **Publish directory** set to `.`.
