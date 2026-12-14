# sabrinaspage.com

Personal portfolio built with **Astro**, **Svelte 5**, and **Three.js** — an interactive 3D sandcastle shoreline with dusk/moonlit lighting, rising tide wash, sand carving, and a recruiter-friendly plain-text resume modal.

## Structure

- `src/data/portfolio.ts` — Single source of truth for bio, career, projects, education, community, and links. Edit this file to update site content.
- `src/lib/sandScene.ts` — Three.js scene, dusk ocean shader, sand heightfield, rising/collapsing castle physics, and camera controls.
- `src/components/SandBeachApp.svelte` — Svelte 5 runes UI layer (HUD controls, detail drawer, plain-text resume modal).
- `src/styles/beach.css` — Layout and HUD styling.
- `src/pages/index.astro` — Astro entry page.

## Commands

```bash
npm install
npm run dev      # local dev server
npm run build    # static build into ./build (DigitalOcean App Platform)
npm run preview  # preview production build
```
