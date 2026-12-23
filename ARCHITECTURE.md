# Architecture — Sabrina's Sandcastles Portfolio (`sabrinaspage-website`)

> An Astro 5 + Svelte 5 + TypeScript + Three.js interactive 3D coastal portfolio where portfolio sections are carved into a live 256×256 granular sand heightfield, rise deterministically into sculpted sandcastles with 3D driftwood signs, and degrade cleanly into a WCAG-friendly plain-text resume modal.

---

## 1. System Overview & Problem Statement

Interactive 3D developer portfolios frequently fail on three fronts:
1. **Accessibility & utility**: Recruiters and keyboard/screen-reader users get trapped in an un-navigable WebGL canvas with no fast way to read or copy a resume.
2. **Performance & battery drain**: Unthrottled 60fps WebGL loops spin up laptop fans and drop frames on mobile GPUs.
3. **Data duplication**: 3D scene coordinates, UI cards, and resume text drift out of sync when maintained in separate files.

`sabrinaspage-website` solves all three by combining a **single typed data source** (`src/data/portfolio.ts`), a **thin Svelte 5 HUD/accessibility shell** (`SandBeachApp.svelte`), and an **imperative Three.js simulation engine** (`src/lib/sandScene.ts`) that projects synchronized DOM hitboxes over 3D sand words and wooden signs, throttles itself to 24fps when idle, and pauses completely when the tab is hidden.

---

## 2. High-Level Architecture & Data Flow

```
  [Cloudflare Pages Edge]
  functions/_middleware.js  (Optional HTTP Basic Auth + X-Robots-Tag: noindex for staging)
             |
             v
  [Static Build Output: ./build]  (Astro 5 `output: 'static'`)
  src/pages/index.astro
     |
     +-- Loads beach.css + Google Fonts
     +-- Mounts <SandBeachApp client:only="svelte" />
                  |
                  |  Reads single source of truth
                  v
     +------------+--------------------------------------------+
     | src/data/portfolio.ts (SECTIONS, PORTFOLIO_META,        |
     |                        buildResumePlainText)            |
     +------------+--------------------------------------------+
                  |
        +---------+----------------------------+
        | (Reactive HUD & Modal)               | (Imperative mountSandScene)
        v                                      v
  SandBeachApp.svelte                    src/lib/sandScene.ts (Three.js)
   - Top bar chips (Orbit/Drag,           - WebGLRenderer + OrbitControls
     Send Tide, Paper/Night Ink,          - 256x256 Float32Array Heightfield:
     Constellations, Resume)                baseHeight + carveDelta + castleCur
   - Detail card drawer                     -> packed 16-bit RGBA DataTexture
   - Accessible Resume Modal              - 1536x1536 CanvasTexture etched words
     (focus trap, Esc, inert shell,       - Custom GLSL Shaders:
      clipboard copy)                       * Sky dome (fBm wisps + black sun/white moon)
                  ^                         * Sand + ray-marched shadows + fBm ink ocean
                  |                         * Outer infinite 420x420 beach/ocean plane
                  | (Typed callbacks:     - Procedural 3D Driftwood Picket Signs
                  |  onSectionChange,     - 1400-particle cascading sand grains
                  |  onCardSelect,        - src/lib/nycConstellations.ts
                  |  onTideChange, ...)     (J2000 RA/Dec -> Alt/Az NYC winter sky)
                  +-----------------------+
                  |  Projects 3D bounds -> DOM <button> overlays in #labels-layer
                  v
            Keyboard-accessible sand words, sign buttons, constellation labels
```

---

## 3. Core Components & Single Source of Truth

| Component | File | Single Source of Truth / Role |
| :--- | :--- | :--- |
| **Portfolio Data Model** | `src/data/portfolio.ts` | **Single source of truth** for all 6 sections (`about`, `projects`, `experience`, `education`, `community`, `crowtide`), desktop & mobile coordinates (`pos`, `mobilePos`), castle architecture types (`nautilus`, `castle`, `terraces`, `ziggurat`, `courtyard`, `beacon`), child pin offsets, card metadata, and `buildResumePlainText()`. |
| **Static Page Entry** | `src/pages/index.astro` | Minimal static HTML shell; hydrates `<SandBeachApp client:only="svelte" />` strictly on the client so Three.js/WebGL never runs during SSR. |
| **HUD & Accessibility Shell** | `src/components/SandBeachApp.svelte` | Svelte 5 runes (`$state`, `$derived`) UI layer. Owns top-bar controls, detail card, plain-text Resume modal with `Tab` focus trapping, `Escape` handling, `inert` background isolation, and clipboard export. Communicates with WebGL exclusively through `SandSceneController` and `SandSceneCallbacks`. |
| **3D Sand & Ocean Engine** | `src/lib/sandScene.ts` | Self-contained Three.js simulation: 256×256 CPU heightfield packed into 16-bit R+G channels of a `DataTexture` (with `disturbMask` in B, `etchMask` in A), deterministic castle stamping, finger carving + tide washout, ray-marched self-shadowing GLSL shader, procedural canvas-textured driftwood signs, particle pool, and 3D-to-2D DOM hitbox projection. |
| **Astronomical Star Dome** | `src/lib/nycConstellations.ts` | Catalog of real J2000 bright winter stars (`NYC_WINTER_STARS`) converted to local horizontal coordinates for NYC (`40.7128° N`, LST `4.9h`, South = `-Z`), plus 950 deterministic field stars, 420 Milky Way points, stick-figure `LineSegments`, and label anchors for Night Ink mode. |
| **Staging Access Gate** | `functions/_middleware.js` | Cloudflare Pages Function middleware enforcing HTTP Basic Auth with constant-time string comparison (`constantTimeEqual`) against `STAGING_PASSWORD` / `STAGING_USER`, plus `X-Robots-Tag: noindex, nofollow`. |
| **Build Configuration** | `astro.config.mjs`, `package.json`, `svelte.config.js`, `tsconfig.json` | Astro 5 static build (`output: 'static'`, `outDir: './build'`) with `@astrojs/svelte` integration. |

---

## 4. Concurrency, State & External Dependencies

### State & Render Loop Architecture
- **Unidirectional UI <-> WebGL Boundary**: Svelte never touches Three.js objects directly, and `sandScene.ts` never imports Svelte stores. `SandBeachApp.svelte` calls imperative methods on `SandSceneController` (`setOrbitMode`, `triggerTide`, `setMoonMode`, `collapseBackToShore`, `destroy`), and `sandScene.ts` pushes state transitions back via `SandSceneCallbacks`.
- **Single-Threaded Adaptive `requestAnimationFrame` Loop**:
  - Tracks activity flags (`camAnim`, `castleState`, `tideActive`, `hasCarveActivity`, `hasActiveGrains`, shader fade deltas, and a 1.4s interaction grace window).
  - Runs at **~60fps** (`minFrameMs = 15.5`) while animating or interacting, and drops to **~24fps** (`minFrameMs = 41.0`) when idle to reduce GPU/thermal load.
  - Subscribes to `document.visibilitychange` to cancel `requestAnimationFrame` completely when the tab is backgrounded and resume cleanly with a reset `THREE.Clock` delta.
- **Memory & Immutability**:
  - `mountSandScene` deep-clones `rawSections` positions on mount so portrait mobile layout overrides (`mobilePos`) never mutate the exported `SECTIONS` module constant.
  - Reusable typed arrays (`baseHeight`, `carveDelta`, `castleCur`, `castleTarget`, `tmpCollapse`, `texBytes`, `grainPos`) avoid per-frame garbage collection pauses.
  - `destroy()` tears down event listeners and WebGL resources on Svelte unmount.

### External Dependencies
- **Runtime**: `astro` (`^5.7.0`), `svelte` (`^5.25.0`), `@astrojs/svelte` (`^7.0.0`), `three` (`^0.170.0`).
- **External Network Assets**: Google Fonts (`DM Serif Display`, `Instrument Sans`, `JetBrains Mono`) loaded in `index.astro`. All 3D textures (sand, ocean, sky, driftwood grain, wooden signs, etched lettering) are generated procedurally on the client—zero external 3D models or texture fetches.

---

## 5. Key Engineering Trade-offs ("Why X instead of Y")

1. **Imperative `sandScene.ts` Controller + Thin Svelte 5 Shell instead of Reactive 3D Wrappers (Threlte / TresJS)**
   - *Why*: The scene updates a 65,536-cell Float32Array heightfield, uploads a 16-bit RGBA `DataTexture`, steps 1,400 particles, and projects DOM bounding boxes every frame. Keeping this loop inside a plain TypeScript module avoids framework reactivity overhead per frame while still letting Svelte 5 handle the accessible HUD and modal cleanly.

2. **16-Bit Packed `DataTexture` (R+G channels) + Custom GLSL Vertex/Fragment Shaders instead of Pre-Built GLB Models**
   - *Why*: Packing height into 16 bits (`(r * 256 + g) / 65535 * MAX_H`) eliminates stair-stepping artifacts while keeping the GPU upload to a tiny 256×256×4 = 256KB buffer. Because castles, finger carving, and tide erosion all share the same heightfield buffer, castles rise organically out of the exact beach sand and slump back into it via cellular smoothing—impossible with rigid `.glb` meshes.
   - *Cost*: Castle geometry is limited to 2.5D heightfields (no true overhangs or hollow arches), which is why vertical picket signs are rendered as separate 3D `THREE.Mesh` objects stuck into turret tops.

3. **Client-Only Hydration (`client:only="svelte"`) on an Astro Static Site**
   - *Why*: WebGL, `window`, and `<canvas>` do not exist during Node SSR. `client:only="svelte"` lets Astro emit a clean static HTML shell and zero-JS static assets while skipping pointless server-rendering of a WebGL component.
   - *Cost*: Search engines and no-JS clients do not see the portfolio text in the initial HTML payload (mitigated for staging via `noindex`, though a future SEO improvement could emit a static `<noscript>` / hidden semantic resume block in `index.astro`).

4. **Procedural Canvas Textures & Shaders instead of Static PBR Image Assets**
   - *Why*: Zero texture download latency, crisp infinite horizon tiling (`outerSandMesh` 420×420 plane), and dynamic visual response to `uMoon` (Paper & Ink ↔ Night Ink) and `uTideOffset` without swapping texture sets.

5. **Mobile Quality Scaling at Initialization**
   - *Why*: On narrow viewports (`window.innerWidth <= 680`), the engine disables MSAA (`antialias: !isMobile`), caps `devicePixelRatio` at `1.25` (vs `1.5`), lowers mesh subdivision (`200` vs `280`), cuts fBm water octaves (`2` vs `3`), and halves ray-marched shadow steps (`8` vs `14`) to hold smooth frame rates on mobile GPUs.

---

## 6. Failure Modes & Operational Guardrails

| Failure Mode | Guardrail / Recovery Mechanism |
| :--- | :--- |
| **Background tab / idle GPU overheat** | `visibilitychange` cancels `requestAnimationFrame` when hidden; idle loop throttles to 24fps; `dt` is clamped to `Math.min(0.05, clock.getDelta())` so tab-resume never explodes physics or particle positions. |
| **3D canvas trapping keyboard / screen-reader users** | Every carved sand word (`button.sand-word`) and every 3D wooden sign (`button.sign-hit`) is mirrored by a projected, keyboard-focusable DOM `<button>` in `#labels-layer`. Opening the Resume modal sets `inert={resumeOpen}` on `.scene-shell`, traps `Tab`/`Shift+Tab`, and restores focus on close. |
| **Click ambiguity between foreground signs and background sand words** | `wordEls` click handlers run `findForegroundSignAt(clientX, clientY, 10)` (raycast + 10px projected AABB padding) so clicking a wooden sign always takes precedence over a carved beach word behind it. |
| **Camera clipping under the beach** | Post-`controls.update()` clamp enforces `camera.position.y >= MIN_CAM_Y (2.0)` and lifts/lowers `controls.target.y` smoothly. |
| **Timing side-channel or misconfigured staging auth** | `functions/_middleware.js` fails closed with HTTP `503` if `STAGING_PASSWORD` is unset, uses constant-time XOR comparison (`constantTimeEqual`), and sets `Cache-Control: private, no-store` + `X-Robots-Tag: noindex, nofollow`. |
| **Visual regression testing & deep linking** | URL query parameters (`?open=projects&instant=1`, `?moon=1`, `?tide=1`, `?constellations=1`, `?resume=1`, `?tilt=sky|moon|1`) allow deterministic headless-browser screenshots of any state without manual clicking. |

---

## 7. System Design Interview Practice

### 1. Junior — *Designing Accessible Hit Testing for a 3D WebGL Scene*
**Question:** In `sandScene.ts`, how do both mouse/touch users and keyboard/screen-reader users interact with carved sand words and 3D wooden picket signs? Why aren't Three.js raycasts alone sufficient?
- **Hints:** Contrast `THREE.Raycaster` (pointer-only, invisible to assistive tech and `Tab` navigation) with projecting 3D bounding-box corners via `.project(camera)` into screen-space `<button>` elements inside `#labels-layer`. Discuss handling behind-the-camera points (`proj.z >= 1`), `aria-pressed`, and z-order precedence (`findForegroundSignAt`).

### 2. Mid-Level — *CPU Heightfield vs. GPU Compute/Ping-Pong FBOs*
**Question:** `sandScene.ts` currently simulates sand carving, castle slumping, and tide washout on the CPU in `Float32Array` buffers and uploads a 256×256 RGBA `DataTexture` (`heightTex.needsUpdate = true`) whenever dirty. When would you move this simulation to GPU ping-pong framebuffers (GPGPU), and what new problems would that introduce?
- **Hints:** Analyze current cost (65,536 cells × ~20 ops = <1ms on modern CPUs, plus 256KB PCIe upload only when `heightDirty || anyMelt`). Explain why CPU simulation makes `sampleHeight(wx, wz)` trivial for placing 3D wooden signs and spawning grain particles—whereas moving to GPGPU would require async GPU readbacks or moving sign/particle placement into vertex shaders.

### 3. Senior — *Zero-Downtime Edge Staging Gate & Performance Budget for WebGL Portfolios*
**Question:** You are launching `sabrinaspage-website` globally on Cloudflare Pages with a password-protected staging preview (`functions/_middleware.js`) and a strict Core Web Vitals budget on mid-range mobile phones. How would you architect progressive enhancement, SEO indexing, and WebGL fallback if a device lacks WebGL or has `prefers-reduced-motion` enabled?
- **Hints:** Discuss serving a static HTML resume/SSR fallback inside `index.astro` (fixing SEO and WebGL-less devices), detecting WebGL context loss (`webglcontextlost`) and software renderers (`SwiftShader`), respecting `prefers-reduced-motion` (skipping opening tide animation and auto-swash), and keeping `functions/_middleware.js` isolated to staging branches so production never pays Functions invocation overhead or accidentally ships `noindex`.
