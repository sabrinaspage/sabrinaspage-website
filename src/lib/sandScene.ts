// @ts-nocheck
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { PortfolioSection, SectionChild } from '../data/portfolio';
import { createNYCConstellationField } from './nycConstellations';

export interface SelectedCardPayload {
  child: SectionChild;
  color: string;
  parentLabel: string;
}

export interface SandSceneCallbacks {
  onSectionChange: (section: PortfolioSection | null) => void;
  onCardSelect: (payload: SelectedCardPayload | null) => void;
  onHintChange: (hint: string) => void;
  onTideChange: (rising: boolean) => void;
  onMoonChange: (moon: boolean) => void;
  onConstellationsChange?: (visible: boolean) => void;
  onResumeRequest: () => void;
}

export interface SandSceneController {
  setOrbitMode: (orbit: boolean) => void;
  triggerTide: () => void;
  setMoonMode: (moon: boolean) => void;
  setConstellationsVisible: (visible: boolean) => void;
  openSection: (sectionId: string) => void;
  selectChild: (childId: string) => void;
  collapseBackToShore: () => void;
  clearSelectedSign: () => void;
  destroy: () => void;
}

const DEFAULT_HINT = 'DRAG TO TILT / ORBIT · SWITCH TO DRAG SAND TO CARVE · CLICK ANY WORD TO BUILD';

export function mountSandScene(
  host: HTMLElement,
  labelsLayer: HTMLElement,
  rawSections: PortfolioSection[],
  callbacks: SandSceneCallbacks
): SandSceneController {
  // Clone section positions so portrait mobile layout never mutates exported data
  const SECTIONS = rawSections.map((s) => ({
    ...s,
    pos: { ...s.pos },
    mobilePos: s.mobilePos ? { ...s.mobilePos } : undefined,
  }));

  const scene = new THREE.Scene();
    

    const isMobile = window.innerWidth <= 680;
    const isPortrait = window.innerWidth < window.innerHeight * 0.85;
    if (isPortrait) {
      for (const sec of SECTIONS) {
        if (sec.mobilePos) sec.pos = sec.mobilePos;
      }
    }
    const camera = new THREE.PerspectiveCamera(
      isMobile ? 50 : 38,
      window.innerWidth / window.innerHeight,
      0.1,
      300
    );
    const HOME_CAM = isPortrait
      ? new THREE.Vector3(0.0, 29.5, 22.8)
      : (isMobile ? new THREE.Vector3(0.0, 30.0, 22.0) : new THREE.Vector3(0.0, 26.5, 19.5));
    const HOME_TARGET = isPortrait
      ? new THREE.Vector3(0.0, 0.2, 1.2)
      : new THREE.Vector3(0.0, 0.2, 0.0);
    camera.position.copy(HOME_CAM);

    const renderer = new THREE.WebGLRenderer({ antialias: !isMobile, powerPreference: 'default' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.55;
    controls.zoomSpeed = 1.4;
    controls.minDistance = 5.5;
    controls.maxDistance = 52;
    controls.minPolarAngle = 0.06;
    controls.maxPolarAngle = Math.PI * 0.94;
    controls.target.copy(HOME_TARGET);
    let baseTargetY = HOME_TARGET.y;
    const MIN_CAM_Y = 2.0;
    controls.enableRotate = true;
    controls.enablePan = false;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.ROTATE
    };

    // ---- 1. Dusk Coastal Sky Dome ----
    // Single shared celestial light direction so the sky orb, ocean specular reflection,
    // wet sand sheen, and driftwood shadows all line up to the exact same light source.
    const celestialDir = new THREE.Vector3(-0.913, 0.326, -0.245).normalize();
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uMoon: { value: 0.0 },
        uTime: { value: 0.0 },
        uLightDir: { value: celestialDir }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldPos;
        uniform float uMoon;
        uniform float uTime;
        uniform vec3 uLightDir;
        float hash3(vec3 p) {
          return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
        }
        float hash21(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }
        float sNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float sFbm(vec2 p) {
          float v = 0.0;
          float a = 0.52;
          mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
          for (int i = 0; i < 4; i++) {
            v += a * sNoise(p);
            p = rot * p * 2.12 + vec2(13.7, 29.3);
            a *= 0.48;
          }
          return v;
        }
        void main() {
          vec3 vDir = normalize(vWorldPos - cameraPosition);
          float h = clamp(vDir.y, 0.0, 1.0);
          // Paper & Ink: dry, toothy warm paper-gray sky matching the granular sand
          vec3 duskHor = vec3(0.93, 0.93, 0.922);
          vec3 duskMid = vec3(0.865, 0.868, 0.865);
          vec3 duskTop = vec3(0.76, 0.765, 0.77);
          vec3 dusk = mix(mix(duskHor, duskMid, smoothstep(0.0, 0.24, h)), duskTop, smoothstep(0.18, 0.75, h));

          // Night Ink: deep charcoal-obsidian monochrome sky
          vec3 moonHor = vec3(0.19, 0.192, 0.205);
          vec3 moonMid = vec3(0.09, 0.092, 0.102);
          vec3 moonTop = vec3(0.038, 0.04, 0.046);
          vec3 moon = mix(mix(moonHor, moonMid, smoothstep(0.0, 0.26, h)), moonTop, smoothstep(0.20, 0.78, h));

          vec3 col = mix(dusk, moon, uMoon);

          // Fine dry-brush charcoal wisps + crisp silver mica glitter (textured like paper & sand, zero creamy bands)
          if (h > 0.005) {
            // Horizontally swept coastal cirrus coordinates
            vec2 sp = vec2(vDir.x * 2.4 + vDir.z * 0.85, h * 9.5);
            float tFlow = uTime * 0.085;

            // Lively multi-speed wind-shear warp so charcoal wisps visibly drift & curl across the sky
            vec2 shear = vec2(
              sFbm(sp * 0.85 + vec2(tFlow * 1.05, -tFlow * 0.35)),
              sFbm(sp * 0.85 + vec2(4.7, 2.3) + vec2(-tFlow * 0.65, tFlow * 0.48))
            );
            vec2 wp = sp + (shear - 0.5) * vec2(2.3, 0.95);

            // Multi-scale fibrous cirrus streaks drifting at parallax wind speeds
            float cloudA = sFbm(vec2(wp.x * 1.15 + tFlow * 1.25, wp.y * 2.3 + sin(tFlow * 0.6) * 0.18));
            float cloudB = sFbm(vec2(wp.x * 2.5 - tFlow * 0.95, wp.y * 5.0 + tFlow * 0.25) + 7.1);
            float fiber  = sFbm(vec2(wp.x * 5.6 + tFlow * 1.85, wp.y * 11.2 - tFlow * 0.30) + 19.4);

            // Paper & charcoal mineral grain so the sky shares the sand's dry tactile grit
            float paperGrit = hash21(floor(vec2(vDir.x * 240.0 + vDir.z * 90.0, h * 460.0)));
            float fineGrit  = hash21(floor(vec2(vDir.x * 480.0 + vDir.z * 160.0, h * 920.0)));
            float dryTooth  = (paperGrit * 0.6 + fineGrit * 0.4 - 0.5);

            float skyMask = smoothstep(0.01, 0.07, h);
            float wispRaw = (cloudA * 0.52 + cloudB * 0.32 + fiber * 0.16) + dryTooth * 0.12;
            float wispSoft = smoothstep(0.40, 0.70, wispRaw) * skyMask;
            float wispCore = smoothstep(0.54, 0.80, wispRaw * 0.80 + fiber * 0.26) * skyMask;

            // Subtle dry paper grain across the whole sky
            col += dryTooth * mix(0.032, 0.018, uMoon) * skyMask;

            // Paper & Ink: rich dry graphite/charcoal wisps; Night Ink: subtle smoky obsidian wisps
            vec3 dayWispSoft = vec3(0.64, 0.645, 0.655);
            vec3 dayWispCore = vec3(0.36, 0.368, 0.382);
            vec3 nightWispSoft = vec3(0.11, 0.115, 0.128);
            vec3 nightWispCore = vec3(0.165, 0.172, 0.19);

            col = mix(col, mix(dayWispSoft, nightWispSoft, uMoon), wispSoft * mix(0.68, 0.32, uMoon));
            col = mix(col, mix(dayWispCore, nightWispCore, uMoon), wispCore * mix(0.54, 0.22, uMoon));
          }

          // Monochrome Celestial Orb: stark black-ink sun in Paper & Ink, glowing white moon in Night Ink
          // Driven by the exact same shared uLightDir used by the ocean and sand shaders
          vec3 orbDir = normalize(uLightDir);
          float orbDot = dot(normalize(vDir), orbDir);
          float orbAng = acos(clamp(orbDot, -1.0, 1.0));
          float orbRadius = 0.048;

          // Soft atmospheric halo / eclipse corona around the orb
          float haloWide = exp(-max(0.0, orbAng - orbRadius) * 14.0);
          float haloRim  = exp(-abs(orbAng - orbRadius * 1.02) * 85.0);
          vec3 dayHaloCol   = vec3(0.98, 0.98, 0.97);
          vec3 nightHaloCol = vec3(0.76, 0.78, 0.84);
          col = mix(col, dayHaloCol,   (haloRim * 0.55 + haloWide * 0.22) * (1.0 - uMoon));
          col += nightHaloCol * (haloRim * 0.32 + haloWide * 0.26) * uMoon;

          // Crisp disc with subtle dry-ink / lunar surface texture
          float disc = 1.0 - smoothstep(orbRadius - 0.0045, orbRadius + 0.0025, orbAng);
          if (disc > 0.001) {
            vec3 orbRight = normalize(cross(vec3(0.0, 1.0, 0.0), orbDir));
            vec3 orbUp    = cross(orbDir, orbRight);
            vec3 dOrb     = normalize(vDir) - orbDir;
            vec2 orbLocal = vec2(dot(dOrb, orbRight), dot(dOrb, orbUp)) / orbRadius;
            float surf = sFbm(orbLocal * 3.8 + vec2(2.1, -1.4));
            float rimShade = smoothstep(0.35, 1.0, length(orbLocal));
            // Paper & Ink: deep matte sumi-e black sun with faint ink-paper edge tooth
            vec3 blackSun = vec3(0.045, 0.045, 0.052) + (surf - 0.5) * 0.035 + rimShade * 0.02;
            // Night Ink: luminous pale white moon with delicate monochrome mare shading
            vec3 whiteMoon = vec3(0.96, 0.965, 0.98) - (1.0 - surf) * 0.14 - rimShade * 0.08;
            vec3 orbCol = mix(blackSun, whiteMoon, uMoon);
            col = mix(col, orbCol, disc);
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(240, 32, 20), skyMat));

    // Real December New York City constellations (J2000 RA/Dec -> Alt/Az at 40.71° N, South = -Z)
    const {
      points: constellationPoints,
      material: constellationMat,
      lines: constellationLines,
      lineMaterial: constellationLineMat,
      labels: constellationLabels,
    } = createNYCConstellationField(232);
    scene.add(constellationPoints);
    scene.add(constellationLines);

    const constellationLabelEls = constellationLabels.map((lbl) => {
      const el = document.createElement('span');
      el.className = 'constellation-label';
      el.textContent = lbl.name;
      el.style.display = 'none';
      labelsLayer.appendChild(el);
      return { lbl, el };
    });

    // ---- 2. Live 256x256 Granular Sand Heightfield Engine ----
    const GRID = 256;
    const WORLD_SIZE = 48.0; // -24 to +24 — wide carveable beach across desktop & mobile!
    const MAX_H = 4.0;       // world units for normalized height 1.0

    const baseHeight   = new Float32Array(GRID * GRID); // natural coastal ripples + etched words
    const carveDelta   = new Float32Array(GRID * GRID); // user click-and-drag finger carving
    const castleCur    = new Float32Array(GRID * GRID); // current live castle height (rises & collapses!)
    const castleTarget = new Float32Array(GRID * GRID); // deterministic target castle shape
    const disturbMask  = new Float32Array(GRID * GRID); // freshly disturbed / falling sand highlight
    const etchMask     = new Float32Array(GRID * GRID); // recessed sand-etched word rings

    const texBytes = new Uint8Array(GRID * GRID * 4);
    const heightTex = new THREE.DataTexture(texBytes, GRID, GRID, THREE.RGBAFormat, THREE.UnsignedByteType);
    heightTex.flipY = false;
    heightTex.magFilter = THREE.LinearFilter;
    heightTex.minFilter = THREE.LinearFilter;
    heightTex.wrapS = THREE.ClampToEdgeWrapping;
    heightTex.wrapT = THREE.ClampToEdgeWrapping;

    function idx(ix, iz) { return iz * GRID + ix; }
    // PlaneGeometry rotated -PI/2 around X has uv.y = 0 at +Z (front) and uv.y = 1 at -Z (back)
    function worldToGrid(wx, wz) {
      return {
        gx: ((wx / WORLD_SIZE) + 0.5) * (GRID - 1),
        gz: (0.5 - (wz / WORLD_SIZE)) * (GRID - 1)
      };
    }
    function gridToWorld(ix, iz) {
      return {
        wx: ((ix / (GRID - 1)) - 0.5) * WORLD_SIZE,
        wz: (0.5 - (iz / (GRID - 1))) * WORLD_SIZE
      };
    }

    // High-resolution 1536x1536 carved-in-sand lettering height/groove map (clean geometric sans-serif!)
    const TEXT_RES = 1536;
    const textCanvas = document.createElement('canvas');
    textCanvas.width = TEXT_RES;
    textCanvas.height = TEXT_RES;
    const tg = textCanvas.getContext('2d')!;
    tg.fillStyle = '#000';
    tg.fillRect(0, 0, TEXT_RES, TEXT_RES);
    tg.fillStyle = '#fff';
    tg.textAlign = 'center';
    tg.textBaseline = 'middle';
    tg.shadowColor = 'rgba(255,255,255,0.55)';
    tg.shadowBlur = 2.4;

    function drawSpacedText(ctx: CanvasRenderingContext2D, text: string, cx: number, cy: number, tracking: number): number {
      const chars = text.split('');
      const widths = chars.map((ch) => ctx.measureText(ch).width);
      const totalW = widths.reduce((a, b) => a + b, 0) + tracking * Math.max(0, chars.length - 1);
      let x = cx - totalW * 0.5;
      for (let i = 0; i < chars.length; i++) {
        const w = widths[i];
        ctx.fillText(chars[i], x + w * 0.5, cy);
        x += w + tracking;
      }
      return totalW;
    }

    const wordBounds = new Map<string, { halfW: number; halfD: number }>();
    for (const sec of SECTIONS) {
      const u = (sec.pos.x / WORLD_SIZE) + 0.5;
      const v = 0.5 - (sec.pos.z / WORLD_SIZE); // v=1 at -Z (top of beach), v=0 at +Z (front)
      const px = u * TEXT_RES;
      const py = (1.0 - v) * TEXT_RES; // CanvasTexture flipY=true maps v=1 to canvas y=0
      const label = sec.label.toUpperCase();
      let totalW = 0;
      let fontPx = 31;
      if (sec.isCrow) {
        fontPx = 25;
        tg.font = '600 25px "Instrument Sans", "Helvetica Neue", Arial, sans-serif';
        totalW = drawSpacedText(tg, label, px, py, 5.4);
      } else {
        tg.font = '600 31px "Instrument Sans", "Helvetica Neue", Arial, sans-serif';
        totalW = drawSpacedText(tg, label, px, py, 5.9);
      }
      const halfW = (totalW / TEXT_RES) * WORLD_SIZE * 0.5 + 0.22;
      const halfD = (fontPx / TEXT_RES) * WORLD_SIZE * 0.5 + 0.34;
      wordBounds.set(sec.id, { halfW, halfD });
    }
    const textTex = new THREE.CanvasTexture(textCanvas);
    textTex.flipY = true;
    textTex.anisotropy = 8;
    textTex.minFilter = THREE.LinearMipmapLinearFilter;
    textTex.magFilter = THREE.LinearFilter;

    // Deterministic gentle beach slope + subtle wind-sculpted ripples (feathered flush to outerSandMesh at perimeter)
    function initBaseBeach() {
      const halfW = WORLD_SIZE * 0.5;
      for (let iz = 0; iz < GRID; iz++) {
        for (let ix = 0; ix < GRID; ix++) {
          const { wx, wz } = gridToWorld(ix, iz);
          const slope = Math.max(0, (wz + 8.5) * 0.016);
          const swell = 0.09 * Math.sin(wx * 0.28 + 0.6) * Math.cos(wz * 0.24 - 0.3)
                      + 0.04 * Math.sin(wx * 0.62 - wz * 0.45);
          const windRipple = 0.014 * Math.sin(wz * 3.8 + Math.sin(wx * 0.7) * 1.4);
          const rawH = Math.max(0.045, 0.20 + slope + swell + windRipple);

          // Smoothly taper height down to outerSandMesh (y = 0.04) near the perimeter so sand never looks floating
          const edge = Math.max(Math.abs(wx), Math.abs(wz)) / halfW;
          const tEdge = Math.max(0, Math.min(1, (edge - 0.68) / (0.94 - 0.68)));
          const smoothEdge = tEdge * tEdge * (3 - 2 * tEdge);
          const h = rawH * (1 - smoothEdge) + 0.042 * smoothEdge;

          baseHeight[idx(ix, iz)] = h;
          etchMask[idx(ix, iz)] = 0.0;
        }
      }
    }
    initBaseBeach();

    // ---- Deterministic Sandcastle / Dune Architecture Generator ----
    // Every section builds the EXACT SAME sculpted sandcastle every time!
    function stampCylinder(buf, cx, cz, r, h, taper = 0.24, battlement = 0.0) {
      const rOuter = r * (1.0 + taper + 0.45);
      const gA = worldToGrid(cx - rOuter, cz - rOuter);
      const gB = worldToGrid(cx + rOuter, cz + rOuter);
      const x0 = Math.max(1, Math.floor(Math.min(gA.gx, gB.gx))), x1 = Math.min(GRID - 2, Math.ceil(Math.max(gA.gx, gB.gx)));
      const z0 = Math.max(1, Math.floor(Math.min(gA.gz, gB.gz))), z1 = Math.min(GRID - 2, Math.ceil(Math.max(gA.gz, gB.gz)));
      for (let iz = z0; iz <= z1; iz++) {
        for (let ix = x0; ix <= x1; ix++) {
          const { wx, wz } = gridToWorld(ix, iz);
          const dx = wx - cx, dz = wz - cz;
          const d = Math.hypot(dx, dz);
          if (d > rOuter) continue;
          let val = 0;
          if (d <= r) {
            val = h;
            if (battlement > 0 && d > r * 0.72) {
              const ang = Math.atan2(dz, dx);
              const tooth = Math.sin(ang * 8.0) > 0.05 ? battlement : -battlement * 0.35;
              val += tooth;
            } else if (battlement > 0) {
              val -= battlement * 0.35; // recessed parapet roof
            }
          } else {
            // Natural sandy talus apron around base of tower
            const t = (d - r) / (rOuter - r);
            val = h * Math.pow(Math.max(0, 1 - t), 2.15);
          }
          const k = idx(ix, iz);
          if (val > buf[k]) buf[k] = val;
        }
      }
    }

    function stampBoxWall(buf, cx, cz, hx, hz, h, apron = 0.55) {
      const gA = worldToGrid(cx - hx - apron, cz - hz - apron);
      const gB = worldToGrid(cx + hx + apron, cz + hz + apron);
      const x0 = Math.max(1, Math.floor(Math.min(gA.gx, gB.gx))), x1 = Math.min(GRID - 2, Math.ceil(Math.max(gA.gx, gB.gx)));
      const z0 = Math.max(1, Math.floor(Math.min(gA.gz, gB.gz))), z1 = Math.min(GRID - 2, Math.ceil(Math.max(gA.gz, gB.gz)));
      for (let iz = z0; iz <= z1; iz++) {
        for (let ix = x0; ix <= x1; ix++) {
          const { wx, wz } = gridToWorld(ix, iz);
          const ox = Math.max(0, Math.abs(wx - cx) - hx);
          const oz = Math.max(0, Math.abs(wz - cz) - hz);
          const d = Math.hypot(ox, oz);
          if (d > apron) continue;
          const val = h * Math.pow(Math.max(0, 1 - d / apron), 1.9);
          const k = idx(ix, iz);
          if (val > buf[k]) buf[k] = val;
        }
      }
    }

    function buildCastleTarget(section) {
      castleTarget.fill(0);
      const cx = section.pos.x;
      const cz = section.pos.z;

      if (section.arch === 'castle') {
        // PROJECTS: Classic 4-turret fairytale sandcastle with central keep, curtain walls & moat
        stampBoxWall(castleTarget, cx, cz, 2.35, 1.95, 0.65, 1.25); // raised sand plinth
        // Curtain walls
        stampBoxWall(castleTarget, cx, cz - 1.65, 1.95, 0.24, 1.25, 0.62);
        stampBoxWall(castleTarget, cx, cz + 1.65, 1.95, 0.24, 1.20, 0.62);
        stampBoxWall(castleTarget, cx - 2.05, cz, 0.24, 1.55, 1.25, 0.62);
        stampBoxWall(castleTarget, cx + 2.05, cz, 0.24, 1.55, 1.25, 0.62);
        // 4 corner turrets with crenellated sand battlements
        stampCylinder(castleTarget, cx - 2.1, cz - 1.7, 0.62, 1.85, 0.38, 0.14);
        stampCylinder(castleTarget, cx + 2.1, cz - 1.7, 0.62, 1.85, 0.38, 0.14);
        stampCylinder(castleTarget, cx - 2.1, cz + 1.7, 0.60, 1.75, 0.38, 0.14);
        stampCylinder(castleTarget, cx + 2.1, cz + 1.7, 0.60, 1.75, 0.38, 0.14);
        // Central grand keep + spire
        stampCylinder(castleTarget, cx, cz, 0.92, 2.55, 0.45, 0.16);
        stampCylinder(castleTarget, cx, cz, 0.36, 2.95, 0.55, 0.0);
      } else if (section.arch === 'terraces') {
        // EXPERIENCE: Grand twin-gatehouse citadel with flanking turrets & tall central keep
        // Raised crisp plinth
        stampBoxWall(castleTarget, cx, cz, 2.25, 1.95, 0.58, 0.42);
        // Curtain walls connecting the outer turrets
        stampBoxWall(castleTarget, cx, cz - 1.25, 1.85, 0.28, 1.15, 0.36);
        stampBoxWall(castleTarget, cx - 1.75, cz, 0.28, 1.25, 1.05, 0.36);
        stampBoxWall(castleTarget, cx + 1.75, cz, 0.28, 1.25, 1.05, 0.36);
        // Front twin gatehouse towers (leaving a clear gate arch gap between them)
        stampCylinder(castleTarget, cx - 1.25, cz + 1.25, 0.62, 1.92, 0.32, 0.14);
        stampCylinder(castleTarget, cx + 1.25, cz + 1.25, 0.62, 1.92, 0.32, 0.14);
        // Rear corner turrets
        stampCylinder(castleTarget, cx - 1.80, cz - 1.25, 0.58, 1.78, 0.32, 0.13);
        stampCylinder(castleTarget, cx + 1.80, cz - 1.25, 0.58, 1.78, 0.32, 0.13);
        // Commanding central keep + crown spire
        stampCylinder(castleTarget, cx, cz - 0.35, 0.88, 2.55, 0.34, 0.16);
        stampCylinder(castleTarget, cx, cz - 0.35, 0.36, 2.95, 0.42, 0.0);
      } else if (section.arch === 'nautilus') {
        // ABOUT: Sweeping spiral shell dune rising to a central crest
        for (let s = 0; s < 26; s++) {
          const t = s / 25;
          const ang = t * Math.PI * 2.45;
          const rad = (1.0 - t) * 2.15;
          const sx = cx + Math.cos(ang) * rad;
          const sz = cz + Math.sin(ang) * rad;
          const sh = 0.55 + t * 1.68;
          const sr = 0.52 + (1.0 - t) * 0.25;
          stampCylinder(castleTarget, sx, sz, sr, sh, 0.55, 0.0);
        }
        stampCylinder(castleTarget, cx, cz, 0.68, 2.18, 0.45, 0.08);
      } else if (section.arch === 'ziggurat') {
        // EDUCATION: Crisp stepped abbey castle with 4 corner spire turrets & tall bell tower
        stampBoxWall(castleTarget, cx, cz, 1.95, 1.65, 0.72, 0.38);
        stampBoxWall(castleTarget, cx, cz, 1.22, 1.05, 1.42, 0.34);
        // 4 slender crenellated corner turrets
        stampCylinder(castleTarget, cx - 1.75, cz - 1.35, 0.54, 1.85, 0.30, 0.13);
        stampCylinder(castleTarget, cx + 1.75, cz - 1.35, 0.54, 1.85, 0.30, 0.13);
        stampCylinder(castleTarget, cx - 1.75, cz + 1.35, 0.54, 1.72, 0.30, 0.13);
        stampCylinder(castleTarget, cx + 1.75, cz + 1.35, 0.54, 1.72, 0.30, 0.13);
        // Tall central belfry keep + slender spire
        stampCylinder(castleTarget, cx, cz, 0.78, 2.42, 0.34, 0.15);
        stampCylinder(castleTarget, cx, cz, 0.32, 2.92, 0.40, 0.0);
      } else if (section.arch === 'courtyard') {
        // COMMUNITY: Four rounded sand pavilions framing a sunlit amphitheater
        stampCylinder(castleTarget, cx - 1.75, cz - 1.2, 0.72, 1.72, 0.45, 0.11);
        stampCylinder(castleTarget, cx + 1.75, cz - 1.2, 0.72, 1.72, 0.45, 0.11);
        stampCylinder(castleTarget, cx + 1.75, cz + 1.35, 0.68, 1.62, 0.45, 0.11);
        stampCylinder(castleTarget, cx - 1.75, cz + 1.35, 0.68, 1.62, 0.45, 0.11);
        // Low connecting garden walls
        stampBoxWall(castleTarget, cx, cz - 1.2, 1.4, 0.22, 0.92, 0.55);
        stampBoxWall(castleTarget, cx, cz + 1.35, 1.4, 0.22, 0.85, 0.55);
        stampBoxWall(castleTarget, cx - 1.75, cz + 0.05, 0.22, 1.1, 0.88, 0.55);
        stampBoxWall(castleTarget, cx + 1.75, cz + 0.05, 0.22, 1.1, 0.88, 0.55);
      } else {
        // CROWTIDE: Solitary tide-line watchtower beacon
        stampCylinder(castleTarget, cx, cz, 1.35, 0.65, 0.65, 0.0);
        stampCylinder(castleTarget, cx, cz, 0.68, 2.25, 0.48, 0.14);
        stampCylinder(castleTarget, cx, cz, 0.30, 2.68, 0.45, 0.0);
      }

      // Soften razor-sharp 1-pixel edges once so the castle reads as packed wet beach sand
      const tmp = new Float32Array(castleTarget);
      for (let iz = 1; iz < GRID - 1; iz++) {
        for (let ix = 1; ix < GRID - 1; ix++) {
          const k = idx(ix, iz);
          castleTarget[k] = (
            tmp[k] * 8 +
            tmp[k - 1] + tmp[k + 1] + tmp[k - GRID] + tmp[k + GRID]
          ) / 12.0;
        }
      }
    }

    // ---- Angle-of-Repose Sand Collapse & Finger Carving ----
    function carveSandAt(wx, wz, prevWx, prevWz) {
      const steps = prevWx !== null
        ? Math.max(1, Math.min(12, Math.ceil(Math.hypot(wx - prevWx, wz - prevWz) / 0.14)))
        : 1;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const px = prevWx !== null ? prevWx + (wx - prevWx) * t : wx;
        const pz = prevWz !== null ? prevWz + (wz - prevWz) * t : wz;
        const r = 0.36;
        const gA = worldToGrid(px - r * 1.9, pz - r * 1.9);
        const gB = worldToGrid(px + r * 1.9, pz + r * 1.9);
        const x0 = Math.max(2, Math.floor(Math.min(gA.gx, gB.gx))), x1 = Math.min(GRID - 3, Math.ceil(Math.max(gA.gx, gB.gx)));
        const z0 = Math.max(2, Math.floor(Math.min(gA.gz, gB.gz))), z1 = Math.min(GRID - 3, Math.ceil(Math.max(gA.gz, gB.gz)));

        for (let iz = z0; iz <= z1; iz++) {
          for (let ix = x0; ix <= x1; ix++) {
            const w = gridToWorld(ix, iz);
            const d = Math.hypot(w.wx - px, w.wz - pz);
            if (d > r * 1.85) continue;
            const k = idx(ix, iz);
            // Scoop fine finger-sized groove + subtle outer berms
            const scoop = Math.exp(-Math.pow(d / (r * 0.55), 2)) * -0.075;
            const berm  = Math.exp(-Math.pow((d - r * 0.96) / (r * 0.42), 2)) * 0.038;
            carveDelta[k] = Math.max(-0.34, Math.min(0.45, carveDelta[k] + scoop + berm));
            disturbMask[k] = Math.min(1.0, disturbMask[k] + Math.exp(-Math.pow(d / (r * 1.2), 2)) * 0.55);
          }
        }
        spawnSandGrains(px, sampleHeight(px, pz) + 0.08, pz, 5, 0.9);
      }
      heightDirty = true;
    }

    function sampleHeight(wx, wz) {
      const g = worldToGrid(wx, wz);
      const ix = Math.max(0, Math.min(GRID - 1, Math.round(g.gx)));
      const iz = Math.max(0, Math.min(GRID - 1, Math.round(g.gz)));
      const k = idx(ix, iz);
      return Math.max(0.02, baseHeight[k] + carveDelta[k] + castleCur[k]);
    }

    // ---- Falling / Cascading Sand Grain Particles ----
    const GRAIN_MAX = 1400;
    const grainPos = new Float32Array(GRAIN_MAX * 3);
    const grainCol = new Float32Array(GRAIN_MAX * 3);
    const grainVel = Array.from({ length: GRAIN_MAX }, () => ({ vx: 0, vy: 0, vz: 0, life: 99, maxLife: 1.0 }));
    let grainCursor = 0;
    const GRAIN_COLORS_DUSK = [
      new THREE.Color('#e2e2de'),
      new THREE.Color('#c4c4c0'),
      new THREE.Color('#f2f2ee'),
      new THREE.Color('#8e8e8a'),
    ];
    for (let i = 0; i < GRAIN_MAX; i++) {
      grainPos[i * 3 + 1] = -99;
      const c = GRAIN_COLORS_DUSK[i % GRAIN_COLORS_DUSK.length];
      grainCol[i * 3] = c.r; grainCol[i * 3 + 1] = c.g; grainCol[i * 3 + 2] = c.b;
    }
    const grainGeo = new THREE.BufferGeometry();
    grainGeo.setAttribute('position', new THREE.BufferAttribute(grainPos, 3));
    grainGeo.setAttribute('color', new THREE.BufferAttribute(grainCol, 3));
    const grainMat = new THREE.PointsMaterial({
      size: 0.075,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false
    });
    const grainPoints = new THREE.Points(grainGeo, grainMat);
    scene.add(grainPoints);

    function spawnSandGrains(wx, wy, wz, count = 8, spread = 1.0) {
      for (let n = 0; n < count; n++) {
        const i = grainCursor;
        grainCursor = (grainCursor + 1) % GRAIN_MAX;
        grainPos[i * 3]     = wx + (Math.random() - 0.5) * 0.45 * spread;
        grainPos[i * 3 + 1] = wy + Math.random() * 0.25;
        grainPos[i * 3 + 2] = wz + (Math.random() - 0.5) * 0.45 * spread;
        const ang = Math.random() * Math.PI * 2;
        const spd = (0.35 + Math.random() * 1.1) * spread;
        grainVel[i].vx = Math.cos(ang) * spd;
        grainVel[i].vy = 0.65 + Math.random() * 1.35;
        grainVel[i].vz = Math.sin(ang) * spd;
        grainVel[i].life = 0;
        grainVel[i].maxLife = 0.55 + Math.random() * 0.75;
      }
      grainGeo.attributes.position.needsUpdate = true;
    }

    // ---- Upload Heightfield to GPU RGBA Texture (16-bit precision in R,G) ----
    let heightDirty = true;
    function uploadHeightTexture() {
      for (let i = 0; i < GRID * GRID; i++) {
        const h = Math.max(0.0, Math.min(MAX_H, baseHeight[i] + carveDelta[i] + castleCur[i]));
        const norm = Math.round((h / MAX_H) * 65535);
        const o = i * 4;
        texBytes[o]     = (norm >> 8) & 255;
        texBytes[o + 1] = norm & 255;
        texBytes[o + 2] = Math.round(Math.max(0, Math.min(1, disturbMask[i])) * 255);
        texBytes[o + 3] = Math.round(Math.max(0, Math.min(1, etchMask[i])) * 255);
      }
      heightTex.needsUpdate = true;
      heightDirty = false;
    }
    uploadHeightTexture();

    // ---- 3. Granular Sand Mesh + Custom Ray-Marched Shadow & Quartz Sparkle Shader ----
    const sandSegs = isMobile ? 200 : 280;
    const sandGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, sandSegs, sandSegs);
    sandGeo.rotateX(-Math.PI / 2);

    const waterOctaves = isMobile ? 2 : 3;
    const shadowSteps = isMobile ? 8 : 14;
    const shadowStepDist = isMobile ? 0.38 : 0.24;

    const sandMat = new THREE.ShaderMaterial({
      uniforms: {
        uHeightTex:  { value: heightTex },
        uTextTex:    { value: textTex },
        uMaxH:       { value: MAX_H },
        uWorldSize:  { value: WORLD_SIZE },
        uTexel:      { value: 1.0 / GRID },
        uTextTexel:  { value: 1.0 / TEXT_RES },
        uTime:       { value: 0.0 },
        uMoon:       { value: 0.0 },
        uTideOffset: { value: 0.0 },
        uWetReach:   { value: 0.0 },
        uLightDir:   { value: celestialDir }
      },
      vertexShader: `
        uniform sampler2D uHeightTex;
        uniform float uMaxH;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        float decodeH(vec2 uv) {
          vec4 t = texture2D(uHeightTex, uv);
          return (t.r * 255.0 * 256.0 + t.g * 255.0) / 65535.0 * uMaxH;
        }

        void main() {
          vUv = uv;
          vec3 pos = position;
          pos.y = decodeH(uv);
          vec4 wp = modelMatrix * vec4(pos, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform sampler2D uHeightTex;
        uniform sampler2D uTextTex;
        uniform float uMaxH;
        uniform float uWorldSize;
        uniform float uTexel;
        uniform float uTextTexel;
        uniform float uTime;
        uniform float uMoon;
        uniform float uTideOffset;
        uniform float uWetReach;
        uniform vec3 uLightDir;

        varying vec2 vUv;
        varying vec3 vWorldPos;

        float decodeH(vec2 uv) {
          vec4 t = texture2D(uHeightTex, clamp(uv, 0.001, 0.999));
          return (t.r * 255.0 * 256.0 + t.g * 255.0) / 65535.0 * uMaxH;
        }

        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        vec2 hash22(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.xx + p3.yz) * p3.zy);
        }

        float valueNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
            mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbmWater(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
          for (int i = 0; i < ${waterOctaves}; i++) {
            v += a * valueNoise(p);
            p = rot * p * 2.03 + vec2(17.1, 31.7);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec4 tex = texture2D(uHeightTex, vUv);
          float hC = (tex.r * 255.0 * 256.0 + tex.g * 255.0) / 65535.0 * uMaxH;
          float disturbed = tex.b;
          float etched = tex.a;

          // Compute crisp surface normal from live heightfield (note uv.y increases toward -Z)
          float cellSize = uWorldSize * uTexel;
          float hL = decodeH(vUv - vec2(uTexel, 0.0));
          float hR = decodeH(vUv + vec2(uTexel, 0.0));
          float hBack  = decodeH(vUv + vec2(0.0, uTexel)); // -Z
          float hFront = decodeH(vUv - vec2(0.0, uTexel)); // +Z
          vec3 N = normalize(vec3(hL - hR, 2.0 * cellSize, hBack - hFront));

          // Curvature-based ambient occlusion (troughs & turret creases darken naturally)
          float avgH = (hL + hR + hBack + hFront) * 0.25;
          float ao = clamp(1.0 - (avgH - hC) * 4.2, 0.52, 1.08);

          // High-res 1024x1024 crisp granular finger-traced sand lettering (pure sand color, sharp gritty texture)
          float castleFade = smoothstep(0.95, 0.58, hC);
          float gJitA = hash12(floor(vWorldPos.xz * 78.0)) - 0.5;
          float gJitB = hash12(floor(vWorldPos.xz * 78.0) + 19.7) - 0.5;
          vec2 textUv = vUv + vec2(gJitA, gJitB) * uTextTexel * 1.15;
          float tStep = uTextTexel * 1.45;
          float tC = texture2D(uTextTex, textUv).r * castleFade;
          float tL = texture2D(uTextTex, textUv - vec2(tStep, 0.0)).r * castleFade;
          float tR = texture2D(uTextTex, textUv + vec2(tStep, 0.0)).r * castleFade;
          float tB = texture2D(uTextTex, textUv + vec2(0.0, tStep)).r * castleFade;
          float tF = texture2D(uTextTex, textUv - vec2(0.0, tStep)).r * castleFade;
          float tEdge = clamp(tC + (abs(tR - tL) + abs(tF - tB)) * 2.0, 0.0, 1.0);
          // Crisp matte furrow normal (pure sand color, zero blur)
          N = normalize(N + vec3((tR - tL) * 0.62, 0.0, (tF - tB) * 0.62));
          ao *= (1.0 - tC * 0.08);

          // Multi-scale granular sand micro-bump & wind-ripple normals (3D-aware so steep castle walls stay gritty!)
          vec2 grainUV = vWorldPos.xz + vec2(vWorldPos.y * 0.92, -vWorldPos.y * 0.78);
          vec2 gp1 = grainUV * 28.0;
          vec2 gp2 = grainUV * 68.0;
          float g1 = hash12(floor(gp1));
          float g2 = hash12(floor(gp2));
          float microRipple = sin(vWorldPos.z * 14.0 + valueNoise(vWorldPos.xz * 1.8) * 3.2) * 0.045;
          vec3 grainPerturb = vec3(
            (g1 - 0.5) * 0.18 + (g2 - 0.5) * 0.14,
            0.0,
            (hash12(floor(gp1) + 17.3) - 0.5) * 0.18 + microRipple
          ) * (1.0 + tEdge * 0.85);
          vec3 Ng = normalize(N + grainPerturb);

          // Soft heightfield ray-marched self-shadowing
          vec3 L = normalize(uLightDir);
          float shadow = 1.0;
          vec2 stepUv = vec2(L.x, -L.z) / uWorldSize * ${shadowStepDist.toFixed(2)};
          float stepH = L.y * ${shadowStepDist.toFixed(2)};
          vec2 curUv = vUv;
          float rayH = hC + 0.025;
          for (int i = 1; i <= ${shadowSteps}; i++) {
            curUv += stepUv;
            rayH += stepH;
            if (curUv.x < 0.0 || curUv.x > 1.0 || curUv.y < 0.0 || curUv.y > 1.0) break;
            float sh = decodeH(curUv);
            float diff = sh - rayH;
            if (diff > 0.0) {
              shadow = min(shadow, clamp(1.0 - diff * 2.6, 0.54, 1.0));
            }
          }

          // Monochrome ash-gray granular sand base color (paper-chalk highlights, graphite mica flecks)
          vec3 duskDry   = vec3(0.84, 0.84, 0.83);
          vec3 duskWarm  = vec3(0.73, 0.73, 0.72);
          vec3 duskDark  = vec3(0.44, 0.44, 0.44);
          vec3 moonDry   = vec3(0.39, 0.39, 0.40);
          vec3 moonWarm  = vec3(0.29, 0.29, 0.30);
          vec3 moonDark  = vec3(0.14, 0.14, 0.15);

          vec3 cDry  = mix(duskDry,  moonDry,  uMoon);
          vec3 cWarm = mix(duskWarm, moonWarm, uMoon);
          vec3 cDark = mix(duskDark, moonDark, uMoon);

          // Fine granular salt-and-pepper mineral variation per grain
          float speck = g1 * 0.55 + g2 * 0.45;
          vec3 albedo = mix(cWarm, cDry, smoothstep(0.2, 0.85, speck));
          // Occasional tiny dark graphite / pale quartz grains
          if (g2 < 0.09) albedo *= 0.78;
          if (g2 > 0.93) albedo *= 1.10;

          // Freshly carved or collapsing sand shows slightly deeper, damp upturned grains
          albedo = mix(albedo, cDark, disturbed * 0.40);

          // Calm coastal shoreline, gentle glassy swells & rising high-tide surge (wide ink bay)
          float coastFlank = smoothstep(5.5, 20.0, abs(vWorldPos.x)) * 4.2;
          float coastCurve = -10.4 + coastFlank + sin(vWorldPos.x * 0.075 + 0.5) * 0.85 + cos(vWorldPos.x * 0.038 - 0.3) * 0.45;
          float swashPhase = uTime * 0.45 + vWorldPos.x * 0.07;
          float swashCycle = pow(0.5 + 0.5 * sin(swashPhase), 1.5) * 1.15 + sin(uTime * 0.22 - vWorldPos.x * 0.05) * 0.28;
          float shoreWave = coastCurve + swashCycle + uTideOffset;

          // Keep water lapping naturally around the base of raised sandcastles (not the gentle beach slope)
          float heightMask = smoothstep(1.18, 0.82, hC);
          float seaDist = shoreWave - vWorldPos.z;
          float wetEdge = max(shoreWave + 1.1, coastCurve + uWetReach + 0.75);
          float wetBand = smoothstep(wetEdge + 1.6, wetEdge - 0.4, vWorldPos.z) * heightMask;
          albedo = mix(albedo, cDark * 0.68, wetBand * 0.52);

          // Crisp light lift on raised sandcastle walls so architectural forms read cleanly
          albedo = mix(albedo, cDry * 1.06, clamp((hC - 0.5) * 0.28, 0.0, 0.24));

          // Direct raking neutral daylight + softer, lighter fill on raised sandcastles
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 H = normalize(L + V);
          float castleMask = smoothstep(0.55, 1.25, hC);
          float rawNdotL = dot(Ng, L);
          float ndotl = mix(max(rawNdotL, 0.0), clamp((rawNdotL + 0.38) / 1.38, 0.0, 1.0), castleMask);
          vec3 sunCol = mix(vec3(1.06, 1.06, 1.05), vec3(0.84, 0.85, 0.88), uMoon);
          vec3 ambCol = mix(vec3(0.45, 0.45, 0.45), vec3(0.19, 0.19, 0.20), uMoon);
          vec3 castleAmb = ambCol * mix(1.0, 1.34, castleMask);
          float castleAo = mix(ao, mix(ao, 1.0, 0.48), castleMask);

          vec3 col = albedo * (castleAmb * castleAo + sunCol * ndotl * shadow * mix(0.95, 0.88, castleMask));

          // Broad velvety sand sheen + subtle wet-sand sky reflection + quartz micro-facet glints
          // Suppress specular sheen along traced letter furrows so they stay 100% matte dry sand
          float matteLetter = 1.0 - smoothstep(0.04, 0.35, tEdge);
          float sheen = pow(max(dot(N, H), 0.0), 14.0) * (0.05 + wetBand * 0.24) * shadow * matteLetter;
          float wetFresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2) * wetBand;
          vec3 skyRefl = mix(vec3(0.90, 0.90, 0.89), vec3(0.22, 0.22, 0.24), uMoon);
          col = mix(col, skyRefl, wetFresnel * 0.24);

          vec2 glintCell = floor(vWorldPos.xz * 48.0);
          vec2 rnd = hash22(glintCell);
          vec3 facetN = normalize(N + vec3((rnd.x - 0.5) * 0.72, 0.18, (rnd.y - 0.5) * 0.72));
          float sparkle = pow(max(dot(facetN, H), 0.0), 92.0) * step(0.92, hash12(glintCell + 9.1)) * shadow;
          col += sunCol * (sheen + sparkle * (0.50 + (1.0 - uMoon) * 0.18) * (1.0 - smoothstep(0.0, 0.6, seaDist) * heightMask));

          // Stark glossy black-ink ocean (multi-octave 2D fBm swells — zero repetitive stripes!)
          float seaWater = smoothstep(-0.15, 0.95, seaDist) * heightMask;
          if (seaWater > 0.002) {
            vec2 wp = vWorldPos.xz;
            // Two counter-drifting organic swell fields at non-aligned angles
            float swellA = fbmWater(vec2(wp.x * 0.14 + uTime * 0.04, wp.y * 0.24 + uTime * 0.14));
            float swellB = fbmWater(vec2(wp.x * 0.27 - uTime * 0.05, wp.y * 0.18 + uTime * 0.09) + 11.3);
            float organicSwell = swellA * 0.62 + swellB * 0.38;

            vec3 shallowCol = mix(vec3(0.15, 0.15, 0.16), vec3(0.08, 0.08, 0.09), uMoon);
            vec3 midSeaCol  = mix(vec3(0.06, 0.06, 0.07), vec3(0.035, 0.035, 0.04), uMoon);
            vec3 deepSeaCol = mix(vec3(0.025, 0.025, 0.03), vec3(0.015, 0.015, 0.02), uMoon);
            float depthWarp = seaDist + (swellA - 0.5) * 2.6;
            vec3 waterCol = mix(shallowCol, midSeaCol, smoothstep(0.2, 4.5, depthWarp));
            waterCol = mix(waterCol, deepSeaCol, smoothstep(4.0, 14.0, depthWarp));

            // Subtle dark-silver light-and-shadow modulation across ink water
            vec3 crestTint = mix(vec3(0.24, 0.24, 0.25), vec3(0.18, 0.18, 0.20), uMoon);
            waterCol = mix(waterCol, crestTint, smoothstep(0.45, 0.78, organicSwell) * 0.28 * smoothstep(0.3, 2.5, seaDist));

            // 1–2 modest near-shore crests + 2 mid-ocean waves drifting naturally across the whole bay (not aimed at the text)
            float waveWarp = (swellA - 0.5) * 1.45 + (swellB - 0.5) * 0.55;
            float openSeaDist = max(0.0, -wp.y - 10.0 + wp.x * 0.12);
            float rollerFoam = 0.0;
            float rollerSlope = 0.0;
            for (int wi = 0; wi < 2; wi++) {
              float fi = float(wi);
              float period = wi == 0 ? 9.4 : 13.7;
              float wSpan  = wi == 0 ? 15.5 : 19.0;
              float rawPhase = (fi * 0.47 + 0.32) - (uTime / period);
              float cycleId = floor(rawPhase);
              float pauseFrac = hash12(vec2(cycleId * 3.7 + fi * 19.1, fi * 5.3 + 2.1)) * 0.24;
              float prog = fract(rawPhase);
              float wPos = (prog / max(0.5, 1.0 - pauseFrac)) * wSpan;
              float rndX = hash12(vec2(cycleId + fi * 13.7, fi * 7.3 + 1.9));
              float centerX = (rndX - 0.5) * 44.0;
              float halfWidth = 2.0 + hash12(vec2(cycleId + 5.1, fi * 11.3)) * 2.2;
              float waveAmp = 0.65 + hash12(vec2(cycleId + 9.4, fi * 17.2)) * 0.35;
              float xEnv = exp(-pow((wp.x - centerX) / halfWidth, 2.0));
              float localWarp = waveWarp + sin(wp.x * 0.14 + fi * 2.3 + cycleId) * 0.48;
              float dSigned = (mix(seaDist, openSeaDist, 0.55) + localWarp) - wPos;
              float dAbs = abs(dSigned);
              float lifeMask = smoothstep(wSpan - 0.8, wSpan - 4.2, wPos) * smoothstep(0.25, 2.4, wPos);
              float lateral = smoothstep(0.22, 0.72, valueNoise(vec2(wp.x * 0.25 + fi * 4.7, wPos * 0.09 + uTime * 0.05)));
              float segMask = lifeMask * xEnv * waveAmp * (0.28 + 0.72 * lateral);
              float crest = exp(-pow(dAbs / 0.21, 2.0)) * segMask;
              float slope = (-dSigned * exp(-pow(dAbs / 0.68, 2.0))) * lifeMask * xEnv * waveAmp;
              rollerFoam += crest;
              rollerSlope += slope * 0.38;
            }
            // Two deeper open-ocean waves apparent when the user tilts/looks up toward the horizon
            for (int di = 0; di < 2; di++) {
              float df = float(di);
              float dPeriod = di == 0 ? 16.5 : 22.7;
              float dMin = 14.0;
              float dMax = 58.0;
              float dRaw = (df * 0.52 + 0.18) - (uTime / dPeriod);
              float dCycle = floor(dRaw);
              float dPos = dMin + fract(dRaw) * (dMax - dMin);
              float dCenterX = (hash12(vec2(dCycle + df * 23.1, df * 9.7 + 4.3)) - 0.5) * 90.0;
              float dHalfW = 8.5 + hash12(vec2(dCycle + 8.3, df * 14.9)) * 7.5;
              float dEnv = exp(-pow((wp.x - dCenterX) / dHalfW, 2.0));
              float dLocalWarp = waveWarp * 1.2 + sin(wp.x * 0.07 + df * 3.1 + dCycle) * 1.1;
              float dSig = (openSeaDist + dLocalWarp) - dPos;
              float dA = abs(dSig);
              float dLife = smoothstep(dMax - 2.0, dMax - 12.0, dPos) * smoothstep(dMin + 1.0, dMin + 7.5, dPos);
              float dLat = smoothstep(0.20, 0.72, valueNoise(vec2(wp.x * 0.11 + df * 6.3, dPos * 0.05 + uTime * 0.04)));
              float dCrest = exp(-pow(dA / 0.46, 2.0)) * dLife * dEnv * (0.35 + 0.65 * dLat);
              float dSlope = (-dSig * exp(-pow(dA / 1.45, 2.0))) * dLife * dEnv;
              rollerFoam += dCrest * 0.85;
              rollerSlope += dSlope * 0.54;
            }
            // Just 1–2 broad, localized distant swells way out toward the horizon (never straight lines across the ocean)
            float farRidge = 0.0;
            float farSlope = 0.0;
            for (int fi2 = 0; fi2 < 2; fi2++) {
              float ff = float(fi2);
              float fPeriod = fi2 == 0 ? 29.0 : 41.0;
              float fMin = 42.0;
              float fMax = 155.0;
              float fRaw = (ff * 0.54 + 0.22) - (uTime / fPeriod);
              float fCycle = floor(fRaw);
              float fPos = fMin + fract(fRaw) * (fMax - fMin);
              float fCenterX = (hash12(vec2(fCycle + ff * 31.3, ff * 13.1 + 7.7)) - 0.5) * 150.0;
              float fHalfW = 20.0 + hash12(vec2(fCycle + 12.7, ff * 19.3)) * 16.0;
              float fEnv = exp(-pow((wp.x - fCenterX) / fHalfW, 2.0));
              float fCurve = (swellA - 0.5) * 4.5 + sin(wp.x * 0.045 + ff * 2.7 + fCycle) * 2.8;
              float fSig = (openSeaDist + fCurve) - fPos;
              float fA = abs(fSig);
              float fLife = smoothstep(fMax - 5.0, fMax - 28.0, fPos) * smoothstep(fMin + 3.0, fMin + 22.0, fPos);
              float fBody = exp(-pow(fA / 3.2, 2.0)) * fLife * fEnv;
              farRidge += fBody;
              farSlope += (-fSig * exp(-pow(fA / 4.2, 2.0))) * fLife * fEnv * 0.22;
            }
            rollerSlope += farSlope;
            vec3 farSwellCol = mix(vec3(0.20, 0.205, 0.22), vec3(0.13, 0.135, 0.155), uMoon);
            waterCol = mix(waterCol, farSwellCol, clamp(farRidge * 0.50, 0.0, 0.52));

            // Organic surface normal from 3-tap forward fBm gradient + moving roller slopes + fine capillary shimmer
            float eps = 0.26;
            vec2 wGradP = vec2(wp.x * 0.35 + uTime * 0.06, wp.y * 0.45 + uTime * 0.16);
            float s0 = fbmWater(wGradP);
            float sX = fbmWater(wGradP + vec2(eps * 0.35, 0.0)) - s0;
            float sZ = fbmWater(wGradP + vec2(0.0, eps * 0.45)) - s0;
            float fine1 = valueNoise(wp * 2.8 + vec2(uTime * 0.18, uTime * 0.34));
            float fine2 = valueNoise(wp * 5.6 - vec2(uTime * 0.22, -uTime * 0.26));
            vec3 Nw = normalize(vec3(
              sX * 0.94 + (fine1 - 0.5) * 0.10,
              1.0,
              sZ * 0.94 + rollerSlope + (fine2 - 0.5) * 0.10
            ));
            float wFresnel = pow(1.0 - max(dot(Nw, V), 0.0), 3.2);
            float wSpec = pow(max(dot(Nw, H), 0.0), 48.0);
            waterCol = mix(waterCol, skyRefl * 0.45, wFresnel * 0.30);
            waterCol += sunCol * wSpec * mix(0.48, 0.42, uMoon);

            // Thin, delicate pale-silver foam trace along the 1–3 moving rollers
            float wispTex = valueNoise(wp * 3.0 + vec2(0.0, uTime * 0.25)) * 0.6
                          + valueNoise(wp * 8.0 - vec2(uTime * 0.12, 0.0)) * 0.4;
            float thinFoam = rollerFoam * smoothstep(0.28, 0.78, wispTex) * smoothstep(0.45, 1.4, seaDist);
            vec3 rollerCol = mix(vec3(0.84, 0.84, 0.84), vec3(0.56, 0.58, 0.64), uMoon);
            waterCol = mix(waterCol, rollerCol, clamp(thinFoam * 0.44, 0.0, 0.52));

            // Rich ink ocean opacity with soft translucent shoreline edge
            float waterAlpha = seaWater * mix(0.68, 0.98, smoothstep(0.08, 2.8, seaDist));
            col = mix(col, waterCol, waterAlpha);
          }

          // Crisp bright-white lacy surf foam kissing the black-ink shoreline
          float edgeNoise = valueNoise(vWorldPos.xz * 3.4 + vec2(0.0, uTime * 0.24)) * 0.65
                          + valueNoise(vWorldPos.xz * 9.0 - vec2(uTime * 0.15, 0.0)) * 0.35;
          float foamBand = smoothstep(0.40, 0.0, abs(seaDist - 0.04)) * smoothstep(0.30, 0.78, edgeNoise) * heightMask;
          vec3 edgeFoamCol = mix(vec3(0.97, 0.97, 0.96), vec3(0.84, 0.84, 0.86), uMoon);
          col = mix(col, edgeFoamCol, foamBand * 0.82);

          // Seamless feather at interactive heightfield boundary into infinite surrounding sand
          vec2 edgeDist = abs(vWorldPos.xz) / (uWorldSize * 0.5);
          float edgeFade = 1.0 - smoothstep(0.86, 0.995, max(edgeDist.x, edgeDist.y));
          gl_FragColor = vec4(col, edgeFade);
        }
      `
    });
    sandMat.transparent = true;
    const sandMesh = new THREE.Mesh(sandGeo, sandMat);
    sandMesh.renderOrder = 2;
    scene.add(sandMesh);

    // Infinite surrounding granular sand beach so there are NEVER hard edges on any monitor or zoom!
    const outerSandGeo = new THREE.PlaneGeometry(420, 420, 1, 1);
    outerSandGeo.rotateX(-Math.PI / 2);
    const outerSandMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime:       sandMat.uniforms.uTime,
        uMoon:       sandMat.uniforms.uMoon,
        uTideOffset: sandMat.uniforms.uTideOffset,
        uWetReach:   sandMat.uniforms.uWetReach,
        uLightDir:   sandMat.uniforms.uLightDir
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uMoon;
        uniform float uTideOffset;
        uniform float uWetReach;
        uniform vec3 uLightDir;
        varying vec3 vWorldPos;

        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }
        vec2 hash22(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.xx + p3.yz) * p3.zy);
        }
        float valueNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
            mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float fbmWater(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
          for (int i = 0; i < ${waterOctaves}; i++) {
            v += a * valueNoise(p);
            p = rot * p * 2.03 + vec2(17.1, 31.7);
            a *= 0.5;
          }
          return v;
        }
        void main() {
          vec2 gp1 = vWorldPos.xz * 28.0;
          vec2 gp2 = vWorldPos.xz * 68.0;
          float g1 = hash12(floor(gp1));
          float g2 = hash12(floor(gp2));
          float microRipple = sin(vWorldPos.z * 14.0 + valueNoise(vWorldPos.xz * 1.8) * 3.2) * 0.045;
          vec3 N = vec3(0.0, 1.0, 0.0);
          vec3 Ng = normalize(N + vec3(
            (g1 - 0.5) * 0.18 + (g2 - 0.5) * 0.14,
            0.0,
            (hash12(floor(gp1) + 17.3) - 0.5) * 0.18 + microRipple
          ));
          vec3 L = normalize(uLightDir);
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 H = normalize(L + V);

          vec3 cDry  = mix(vec3(0.84, 0.84, 0.83), vec3(0.39, 0.39, 0.40), uMoon);
          vec3 cWarm = mix(vec3(0.73, 0.73, 0.72), vec3(0.29, 0.29, 0.30), uMoon);
          vec3 cDark = mix(vec3(0.44, 0.44, 0.44), vec3(0.14, 0.14, 0.15), uMoon);

          float speck = g1 * 0.55 + g2 * 0.45;
          vec3 albedo = mix(cWarm, cDry, smoothstep(0.2, 0.85, speck));
          if (g2 < 0.09) albedo *= 0.78;
          if (g2 > 0.93) albedo *= 1.10;

          float coastFlank = smoothstep(5.5, 20.0, abs(vWorldPos.x)) * 4.2;
          float coastCurve = -10.4 + coastFlank + sin(vWorldPos.x * 0.075 + 0.5) * 0.85 + cos(vWorldPos.x * 0.038 - 0.3) * 0.45;
          float swashPhase = uTime * 0.45 + vWorldPos.x * 0.07;
          float swashCycle = pow(0.5 + 0.5 * sin(swashPhase), 1.5) * 1.15 + sin(uTime * 0.22 - vWorldPos.x * 0.05) * 0.28;
          float shoreWave = coastCurve + swashCycle + uTideOffset;
          float seaDist = shoreWave - vWorldPos.z;
          float wetEdge = max(shoreWave + 1.1, coastCurve + uWetReach + 0.75);
          float wetBand = smoothstep(wetEdge + 1.6, wetEdge - 0.4, vWorldPos.z);
          albedo = mix(albedo, cDark * 0.68, wetBand * 0.52);

          vec3 sunCol = mix(vec3(1.06, 1.06, 1.05), vec3(0.84, 0.85, 0.88), uMoon);
          vec3 ambCol = mix(vec3(0.45, 0.45, 0.45), vec3(0.19, 0.19, 0.20), uMoon);
          float ndotl = max(dot(Ng, L), 0.0);
          vec3 col = albedo * (ambCol + sunCol * ndotl * 0.95);

          float sheen = pow(max(dot(N, H), 0.0), 14.0) * (0.06 + wetBand * 0.24);
          float wetFresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2) * wetBand;
          vec3 skyRefl = mix(vec3(0.90, 0.90, 0.89), vec3(0.22, 0.22, 0.24), uMoon);
          col = mix(col, skyRefl, wetFresnel * 0.24);

          vec2 glintCell = floor(vWorldPos.xz * 48.0);
          vec2 rnd = hash22(glintCell);
          vec3 facetN = normalize(N + vec3((rnd.x - 0.5) * 0.72, 0.18, (rnd.y - 0.5) * 0.72));
          float sparkle = pow(max(dot(facetN, H), 0.0), 92.0) * step(0.92, hash12(glintCell + 9.1));
          col += sunCol * (sheen + sparkle * (0.50 + (1.0 - uMoon) * 0.18) * (1.0 - smoothstep(0.0, 0.6, seaDist)));

          float seaWater = smoothstep(-0.15, 0.95, seaDist);
          if (seaWater > 0.002) {
            vec2 wp = vWorldPos.xz;
            float swellA = fbmWater(vec2(wp.x * 0.14 + uTime * 0.04, wp.y * 0.24 + uTime * 0.14));
            float swellB = fbmWater(vec2(wp.x * 0.27 - uTime * 0.05, wp.y * 0.18 + uTime * 0.09) + 11.3);
            float organicSwell = swellA * 0.62 + swellB * 0.38;

            vec3 shallowCol = mix(vec3(0.15, 0.15, 0.16), vec3(0.08, 0.08, 0.09), uMoon);
            vec3 midSeaCol  = mix(vec3(0.06, 0.06, 0.07), vec3(0.035, 0.035, 0.04), uMoon);
            vec3 deepSeaCol = mix(vec3(0.025, 0.025, 0.03), vec3(0.015, 0.015, 0.02), uMoon);
            float depthWarp = seaDist + (swellA - 0.5) * 2.6;
            vec3 waterCol = mix(shallowCol, midSeaCol, smoothstep(0.2, 4.5, depthWarp));
            waterCol = mix(waterCol, deepSeaCol, smoothstep(4.0, 14.0, depthWarp));

            vec3 crestTint = mix(vec3(0.24, 0.24, 0.25), vec3(0.18, 0.18, 0.20), uMoon);
            waterCol = mix(waterCol, crestTint, smoothstep(0.45, 0.78, organicSwell) * 0.28 * smoothstep(0.3, 2.5, seaDist));

            // 1–2 modest near-shore crests + 2 mid-ocean waves drifting naturally across the whole bay (not aimed at the text)
            float waveWarp = (swellA - 0.5) * 1.45 + (swellB - 0.5) * 0.55;
            float openSeaDist = max(0.0, -wp.y - 10.0 + wp.x * 0.12);
            float rollerFoam = 0.0;
            float rollerSlope = 0.0;
            for (int wi = 0; wi < 2; wi++) {
              float fi = float(wi);
              float period = wi == 0 ? 9.4 : 13.7;
              float wSpan  = wi == 0 ? 15.5 : 19.0;
              float rawPhase = (fi * 0.47 + 0.32) - (uTime / period);
              float cycleId = floor(rawPhase);
              float pauseFrac = hash12(vec2(cycleId * 3.7 + fi * 19.1, fi * 5.3 + 2.1)) * 0.24;
              float prog = fract(rawPhase);
              float wPos = (prog / max(0.5, 1.0 - pauseFrac)) * wSpan;
              float rndX = hash12(vec2(cycleId + fi * 13.7, fi * 7.3 + 1.9));
              float centerX = (rndX - 0.5) * 44.0;
              float halfWidth = 2.0 + hash12(vec2(cycleId + 5.1, fi * 11.3)) * 2.2;
              float waveAmp = 0.65 + hash12(vec2(cycleId + 9.4, fi * 17.2)) * 0.35;
              float xEnv = exp(-pow((wp.x - centerX) / halfWidth, 2.0));
              float localWarp = waveWarp + sin(wp.x * 0.14 + fi * 2.3 + cycleId) * 0.48;
              float dSigned = (mix(seaDist, openSeaDist, 0.55) + localWarp) - wPos;
              float dAbs = abs(dSigned);
              float lifeMask = smoothstep(wSpan - 0.8, wSpan - 4.2, wPos) * smoothstep(0.25, 2.4, wPos);
              float lateral = smoothstep(0.22, 0.72, valueNoise(vec2(wp.x * 0.25 + fi * 4.7, wPos * 0.09 + uTime * 0.05)));
              float segMask = lifeMask * xEnv * waveAmp * (0.28 + 0.72 * lateral);
              float crest = exp(-pow(dAbs / 0.21, 2.0)) * segMask;
              float slope = (-dSigned * exp(-pow(dAbs / 0.68, 2.0))) * lifeMask * xEnv * waveAmp;
              rollerFoam += crest;
              rollerSlope += slope * 0.38;
            }
            // Two deeper open-ocean waves apparent when the user tilts/looks up toward the horizon
            for (int di = 0; di < 2; di++) {
              float df = float(di);
              float dPeriod = di == 0 ? 16.5 : 22.7;
              float dMin = 14.0;
              float dMax = 58.0;
              float dRaw = (df * 0.52 + 0.18) - (uTime / dPeriod);
              float dCycle = floor(dRaw);
              float dPos = dMin + fract(dRaw) * (dMax - dMin);
              float dCenterX = (hash12(vec2(dCycle + df * 23.1, df * 9.7 + 4.3)) - 0.5) * 90.0;
              float dHalfW = 8.5 + hash12(vec2(dCycle + 8.3, df * 14.9)) * 7.5;
              float dEnv = exp(-pow((wp.x - dCenterX) / dHalfW, 2.0));
              float dLocalWarp = waveWarp * 1.2 + sin(wp.x * 0.07 + df * 3.1 + dCycle) * 1.1;
              float dSig = (openSeaDist + dLocalWarp) - dPos;
              float dA = abs(dSig);
              float dLife = smoothstep(dMax - 2.0, dMax - 12.0, dPos) * smoothstep(dMin + 1.0, dMin + 7.5, dPos);
              float dLat = smoothstep(0.20, 0.72, valueNoise(vec2(wp.x * 0.11 + df * 6.3, dPos * 0.05 + uTime * 0.04)));
              float dCrest = exp(-pow(dA / 0.46, 2.0)) * dLife * dEnv * (0.35 + 0.65 * dLat);
              float dSlope = (-dSig * exp(-pow(dA / 1.45, 2.0))) * dLife * dEnv;
              rollerFoam += dCrest * 0.85;
              rollerSlope += dSlope * 0.54;
            }
            // Just 1–2 broad, localized distant swells way out toward the horizon (never straight lines across the ocean)
            float farRidge = 0.0;
            float farSlope = 0.0;
            for (int fi2 = 0; fi2 < 2; fi2++) {
              float ff = float(fi2);
              float fPeriod = fi2 == 0 ? 29.0 : 41.0;
              float fMin = 42.0;
              float fMax = 155.0;
              float fRaw = (ff * 0.54 + 0.22) - (uTime / fPeriod);
              float fCycle = floor(fRaw);
              float fPos = fMin + fract(fRaw) * (fMax - fMin);
              float fCenterX = (hash12(vec2(fCycle + ff * 31.3, ff * 13.1 + 7.7)) - 0.5) * 150.0;
              float fHalfW = 20.0 + hash12(vec2(fCycle + 12.7, ff * 19.3)) * 16.0;
              float fEnv = exp(-pow((wp.x - fCenterX) / fHalfW, 2.0));
              float fCurve = (swellA - 0.5) * 4.5 + sin(wp.x * 0.045 + ff * 2.7 + fCycle) * 2.8;
              float fSig = (openSeaDist + fCurve) - fPos;
              float fA = abs(fSig);
              float fLife = smoothstep(fMax - 5.0, fMax - 28.0, fPos) * smoothstep(fMin + 3.0, fMin + 22.0, fPos);
              float fBody = exp(-pow(fA / 3.2, 2.0)) * fLife * fEnv;
              farRidge += fBody;
              farSlope += (-fSig * exp(-pow(fA / 4.2, 2.0))) * fLife * fEnv * 0.22;
            }
            rollerSlope += farSlope;
            vec3 farSwellCol = mix(vec3(0.20, 0.205, 0.22), vec3(0.13, 0.135, 0.155), uMoon);
            waterCol = mix(waterCol, farSwellCol, clamp(farRidge * 0.50, 0.0, 0.52));

            float eps = 0.26;
            vec2 wGradP = vec2(wp.x * 0.35 + uTime * 0.06, wp.y * 0.45 + uTime * 0.16);
            float s0 = fbmWater(wGradP);
            float sX = fbmWater(wGradP + vec2(eps * 0.35, 0.0)) - s0;
            float sZ = fbmWater(wGradP + vec2(0.0, eps * 0.45)) - s0;
            float fine1 = valueNoise(wp * 2.8 + vec2(uTime * 0.18, uTime * 0.34));
            float fine2 = valueNoise(wp * 5.6 - vec2(uTime * 0.22, -uTime * 0.26));
            vec3 Nw = normalize(vec3(
              sX * 0.94 + (fine1 - 0.5) * 0.10,
              1.0,
              sZ * 0.94 + rollerSlope + (fine2 - 0.5) * 0.10
            ));
            float wFresnel = pow(1.0 - max(dot(Nw, V), 0.0), 3.2);
            float wSpec = pow(max(dot(Nw, H), 0.0), 48.0);
            waterCol = mix(waterCol, skyRefl * 0.45, wFresnel * 0.30);
            waterCol += sunCol * wSpec * mix(0.48, 0.42, uMoon);

            float wispTex = valueNoise(wp * 3.0 + vec2(0.0, uTime * 0.25)) * 0.6
                          + valueNoise(wp * 8.0 - vec2(uTime * 0.12, 0.0)) * 0.4;
            float thinFoam = rollerFoam * smoothstep(0.28, 0.78, wispTex) * smoothstep(0.45, 1.4, seaDist);
            vec3 rollerCol = mix(vec3(0.84, 0.84, 0.84), vec3(0.56, 0.58, 0.64), uMoon);
            waterCol = mix(waterCol, rollerCol, clamp(thinFoam * 0.44, 0.0, 0.52));

            float waterAlpha = seaWater * mix(0.68, 0.98, smoothstep(0.08, 2.8, seaDist));
            col = mix(col, waterCol, waterAlpha);
          }

          float edgeNoise = valueNoise(vWorldPos.xz * 3.4 + vec2(0.0, uTime * 0.24)) * 0.65
                          + valueNoise(vWorldPos.xz * 9.0 - vec2(uTime * 0.15, 0.0)) * 0.35;
          float foamBand = smoothstep(0.40, 0.0, abs(seaDist - 0.04)) * smoothstep(0.30, 0.78, edgeNoise);
          vec3 edgeFoamCol = mix(vec3(0.97, 0.97, 0.96), vec3(0.84, 0.84, 0.86), uMoon);
          col = mix(col, edgeFoamCol, foamBand * 0.82);

          float dist = length(vWorldPos.xz);
          vec3 fogCol = mix(vec3(0.95, 0.95, 0.94), vec3(0.20, 0.20, 0.21), uMoon);
          // Let the black-ink ocean stretch deep toward the horizon before misting into the sky
          float fogStart = mix(55.0, 135.0, seaWater);
          float fogEnd   = mix(125.0, 215.0, seaWater);
          col = mix(col, fogCol, smoothstep(fogStart, fogEnd, dist));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const outerSandMesh = new THREE.Mesh(outerSandGeo, outerSandMat);
    outerSandMesh.position.y = 0.04;
    outerSandMesh.renderOrder = 1;
    scene.add(outerSandMesh);

    // ---- 3b. Monochrome Weathered Driftwood Stakes & Signs ----
    const propSunLight = new THREE.DirectionalLight(0xfafaf8, 1.80);
    propSunLight.position.copy(celestialDir).multiplyScalar(24);
    scene.add(propSunLight);
    const propHemiLight = new THREE.HemisphereLight(0xe4e4e2, 0x363638, 0.88);
    scene.add(propHemiLight);

    // Procedural bleached-silver monochrome driftwood grain texture
    function makeDriftwoodTex() {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#9a9a98';
      g.fillRect(0, 0, 128, 256);
      for (let x = 0; x < 128; x += 2) {
        const shade = 136 + Math.round((Math.sin(x * 0.45) + Math.random() * 1.4 - 0.7) * 24);
        g.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
        g.fillRect(x, 0, 2, 256);
      }
      for (let i = 0; i < 18; i++) {
        g.fillStyle = `rgba(28, 28, 30, ${(0.08 + Math.random() * 0.14).toFixed(2)})`;
        g.fillRect(0, Math.random() * 256, 128, 1 + Math.random() * 3);
      }
      const grad = g.createLinearGradient(0, 170, 0, 256);
      grad.addColorStop(0, 'rgba(24, 24, 26, 0)');
      grad.addColorStop(1, 'rgba(24, 24, 26, 0.50)');
      g.fillStyle = grad;
      g.fillRect(0, 170, 128, 86);
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      return tex;
    }

    const woodTex = makeDriftwoodTex();
    const postMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      color: new THREE.Color('#c8c8c6'),
      roughness: 0.96,
      metalness: 0.02
    });

    // ---- 3c. 3D Weathered Wooden Picket Signs Stuck Into Sandcastle Turrets ----
    const signGroup = new THREE.Group();
    scene.add(signGroup);
    let castleSigns = []; // { grp, board, ch, color, parentLabel, wx, wz, targetY, collapseTiltX, collapseTiltZ, hitEl }

    function clearSignHitButtons() {
      for (const s of castleSigns) {
        if (s.hitEl && s.hitEl.parentElement) s.hitEl.parentElement.removeChild(s.hitEl);
      }
    }

    function makeWoodenSignMaps(label, accentHex, isActive = false, seed = 1) {
      const W = 512, H = 192;
      const cCol = document.createElement('canvas'); cCol.width = W; cCol.height = H;
      const g = cCol.getContext('2d');

      const cBump = document.createElement('canvas'); cBump.width = W; cBump.height = H;
      const b = cBump.getContext('2d');

      // Deterministic PRNG per sign so each plank has unique organic wood grain
      let s = (seed * 9301 + 49297) % 233280;
      const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };

      // Base bleached silver-gray driftwood plank (monochrome Paper & Ink)
      g.fillStyle = isActive ? '#e6e6e2' : '#d2d2ce';
      g.fillRect(0, 0, W, H);
      b.fillStyle = '#808080';
      b.fillRect(0, 0, W, H);

      // Deep wavy wood-grain fibers + cathedral ring arcs (both color and bump!)
      const knotX = 110 + rnd() * 290;
      const knotY = 48 + rnd() * 96;
      for (let y = 0; y < H; y += 2) {
        const baseWave = Math.sin(y * 0.14 + seed) * 14 + Math.sin(y * 0.42) * 6;
        g.beginPath();
        b.beginPath();
        for (let x = 0; x <= W; x += 16) {
          const dx = x - knotX, dy = y - knotY;
          const dist = Math.hypot(dx * 0.42, dy);
          const deflect = Math.exp(-(dist * dist) / 950) * (dy > 0 ? 18 : -18);
          const py = y + Math.sin(x * 0.012 + y * 0.04 + seed) * 3.5 + deflect;
          if (x === 0) { g.moveTo(x, py); b.moveTo(x, py); }
          else { g.lineTo(x, py); b.lineTo(x, py); }
        }
        const dark = 0.06 + rnd() * 0.18;
        const light = rnd() > 0.62;
        g.strokeStyle = light
          ? `rgba(248, 248, 246, ${(dark * 0.85).toFixed(2)})`
          : `rgba(28, 28, 30, ${dark.toFixed(2)})`;
        g.lineWidth = 1.2 + rnd() * 2.2;
        g.stroke();

        const bv = light ? 185 + Math.round(rnd() * 45) : 70 + Math.round(rnd() * 40);
        b.strokeStyle = `rgb(${bv},${bv},${bv})`;
        b.lineWidth = 1.4 + rnd() * 2.0;
        b.stroke();
      }

      // Weathered wood knot rings
      for (let r = 6; r <= 24; r += 5) {
        g.strokeStyle = `rgba(30, 30, 32, ${(0.28 - r * 0.008).toFixed(2)})`;
        g.lineWidth = 2.0;
        g.beginPath();
        g.ellipse(knotX, knotY, r * 1.9, r * 0.72, 0.08, 0, Math.PI * 2);
        g.stroke();

        b.strokeStyle = 'rgb(45,45,45)';
        b.lineWidth = 2.2;
        b.beginPath();
        b.ellipse(knotX, knotY, r * 1.9, r * 0.72, 0.08, 0, Math.PI * 2);
        b.stroke();
      }

      // Fine horizontal dry cracks
      for (let i = 0; i < 14; i++) {
        const cx = rnd() * W, cy = 12 + rnd() * (H - 24);
        const len = 35 + rnd() * 120;
        g.strokeStyle = `rgba(24, 24, 26, ${(0.22 + rnd() * 0.22).toFixed(2)})`;
        g.lineWidth = 1.0 + rnd() * 1.4;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + len, cy + (rnd() - 0.5) * 4); g.stroke();

        b.strokeStyle = 'rgb(20,20,20)';
        b.lineWidth = 1.6;
        b.beginPath(); b.moveTo(cx, cy); b.lineTo(cx + len, cy + (rnd() - 0.5) * 4); b.stroke();
      }

      // Weathered edges + pale paper top highlight
      const edgeGrad = g.createLinearGradient(0, 0, 0, H);
      edgeGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.30)');
      edgeGrad.addColorStop(0.14, 'rgba(0,0,0,0)');
      edgeGrad.addColorStop(0.84, 'rgba(0,0,0,0)');
      edgeGrad.addColorStop(1.0, 'rgba(18, 18, 20, 0.34)');
      g.fillStyle = edgeGrad;
      g.fillRect(0, 0, W, H);

      // Crisp ink bevel border
      g.strokeStyle = isActive ? 'rgba(17, 17, 17, 0.95)' : 'rgba(24, 24, 26, 0.55)';
      g.lineWidth = isActive ? 9 : 6;
      g.strokeRect(4, 4, W - 8, H - 8);

      // Two dark-iron nail heads
      [30, W - 30].forEach((nx) => {
        const ny = H * 0.5 + (rnd() - 0.5) * 14;
        g.fillStyle = '#18181a';
        g.beginPath(); g.arc(nx, ny, 7.5, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(230, 230, 230, 0.35)';
        g.beginPath(); g.arc(nx - 2, ny - 2, 2.5, 0, Math.PI * 2); g.fill();

        b.fillStyle = 'rgb(240,240,240)';
        b.beginPath(); b.arc(nx, ny, 8, 0, Math.PI * 2); b.fill();
      });

      // Monochrome ink dot badge
      g.fillStyle = isActive ? '#000000' : '#2a2a2c';
      g.beginPath(); g.arc(68, H * 0.5, 8.5, 0, Math.PI * 2); g.fill();

      // Crisp India-ink lettering on bleached plank
      g.font = '700 54px "Instrument Sans", -apple-system, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.shadowColor = 'rgba(255, 255, 255, 0.55)';
      g.shadowBlur = 4;
      g.fillStyle = '#0e0e10';
      g.fillText(label.toUpperCase(), 268, H * 0.5 + 3, 376);
      g.shadowBlur = 0;

      // Carve the letters slightly into the bump map so sunlight rims them
      b.font = '700 54px "Instrument Sans", -apple-system, sans-serif';
      b.textAlign = 'center';
      b.textBaseline = 'middle';
      b.fillStyle = 'rgb(30,30,30)';
      b.fillText(label.toUpperCase(), 268, H * 0.5 + 3, 376);

      const map = new THREE.CanvasTexture(cCol);
      map.anisotropy = 4;
      const bumpMap = new THREE.CanvasTexture(cBump);
      bumpMap.anisotropy = 4;
      return { map, bumpMap };
    }

    function clearCastleSigns() {
      clearSignHitButtons();
      while (signGroup.children.length > 0) signGroup.remove(signGroup.children[0]);
      castleSigns = [];
      activeChildId = null;
      callbacks.onCardSelect(null);
    }

    function spawnCastleSigns(sec) {
      clearCastleSigns();
      sec.children.forEach((ch, idx) => {
        const grp = new THREE.Group();
        const wx = sec.pos.x + ch.pin[0];
        const wz = sec.pos.z + ch.pin[2];
        const turretTopY = ch.pin[1] - 0.12;

        // Weathered rough-hewn wooden stake stuck into the sand turret
        const stakeH = 0.62;
        const stake = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.048, stakeH, 7),
          postMat
        );
        stake.position.y = stakeH * 0.5 - 0.18;
        grp.add(stake);

        // Beveled, textured driftwood picket signboard with deep bump-mapped grain
        const { map, bumpMap } = makeWoodenSignMaps(ch.label, sec.color, false, idx + 3);
        const boardMat = new THREE.MeshStandardMaterial({
          map,
          bumpMap,
          bumpScale: 0.055,
          roughness: 0.93,
          metalness: 0.03
        });
        const board = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.39, 0.062), boardMat);
        board.position.set(0, stakeH - 0.16, 0.02);
        board.rotation.z = ((idx % 2 === 0 ? 1 : -1) * (0.035 + (idx % 3) * 0.015));
        board.userData = { signIndex: idx };
        grp.add(board);

        grp.position.set(wx, -0.8, wz);
        grp.scale.setScalar(0.01);
        signGroup.add(grp);

        // Invisible keyboard-accessible button synced over each 3D wooden sign
        const hitEl = document.createElement('button');
        hitEl.type = 'button';
        hitEl.className = 'sign-hit';
        hitEl.textContent = ch.label;
        hitEl.setAttribute('aria-label', `Inspect ${ch.label} in ${sec.label}`);
        hitEl.style.display = 'none';
        hitEl.onclick = (e) => {
          e.stopPropagation();
          hasClickedCastleSign = true;
          signArrowHintEl.classList.remove('visible');
          showChildCard(ch, sec.color, sec.label);
        };
        labelsLayer.appendChild(hitEl);

        castleSigns.push({
          grp,
          board,
          ch,
          idx,
          color: sec.color,
          parentLabel: sec.label,
          wx,
          wz,
          targetY: turretTopY,
          collapseTiltX: (idx % 2 === 0 ? 0.55 : -0.45),
          collapseTiltZ: (idx % 3 === 0 ? -0.65 : 0.6),
          hitEl
        });
      });
    }

  // ---- 4. State: Shore Overview vs. Rising/Built/Collapsing Sandcastle ----
  let activeSection: PortfolioSection | null = null;
  let activeChildId: string | null = null;
  let castleState: 'idle' | 'rising' | 'built' | 'collapsing' = 'idle';
  let castleProgress = 0.0;
  let moonMode = false;
  let showConstellations = false;
  let constellationFade = 0.0;
  let orbitHandMode = true;
  let hasClickedSandWord = false;
  let hasClickedCastleSign = false;
  host.style.cursor = 'grab';

  // One-time delicate swirling white ink arrow hints (auto-dismissed after first click)
  function makeSwirlArrowHint(caption: string, extraClass: string) {
    const wrap = document.createElement('div');
    wrap.className = `swirl-hint ${extraClass}`;
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = `
      <span class="swirl-hint-text">${caption}</span>
      <svg class="swirl-hint-svg" viewBox="0 0 84 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path class="swirl-path" d="M12 10 C34 4, 54 14, 48 30 C43 42, 28 38, 32 27 C36 17, 56 22, 64 46" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <path class="swirl-head" d="M56 41 L65 49 L71 39" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
    labelsLayer.appendChild(wrap);
    return wrap;
  }
  const sandArrowHintEl = makeSwirlArrowHint('CLICK TEXT IN SAND', 'sand-arrow-hint');
  const signArrowHintEl = makeSwirlArrowHint('CLICK A SIGN', 'sign-arrow-hint');

  let camAnim: {
    sPos: THREE.Vector3;
    ePos: THREE.Vector3;
    sTar: THREE.Vector3;
    eTar: THREE.Vector3;
    t: number;
  } | null = null;

  function flyTo(pos: THREE.Vector3, target: THREE.Vector3) {
    baseTargetY = target.y;
    camAnim = {
      sPos: camera.position.clone(),
      ePos: pos.clone(),
      sTar: controls.target.clone(),
      eTar: target.clone(),
      t: 0,
    };
  }

  // Helper: check if a screen point hits (or sits within a small foreground margin of) any active wooden sign
  function findForegroundSignAt(clientX: number, clientY: number, padPx = 10): number {
    if (castleSigns.length === 0 || castleState === 'idle' || castleState === 'collapsing') return -1;
    pointer.x = (clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const signHits = raycaster.intersectObjects(castleSigns.map((s) => s.board), false);
    if (signHits.length > 0) {
      return signHits[0].object.userData.signIndex;
    }
    if (padPx <= 0) return -1;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const tmpBox = new THREE.Box3();
    const tmpPt = new THREE.Vector3();
    for (let i = 0; i < castleSigns.length; i++) {
      const s = castleSigns[i];
      tmpBox.setFromObject(s.board);
      const min = tmpBox.min;
      const max = tmpBox.max;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      let behind = false;
      for (let bx = 0; bx < 2; bx++) {
        for (let by = 0; by < 2; by++) {
          for (let bz = 0; bz < 2; bz++) {
            tmpPt.set(bx ? max.x : min.x, by ? max.y : min.y, bz ? max.z : min.z).project(camera);
            if (tmpPt.z >= 1) { behind = true; break; }
            const sx = (tmpPt.x * 0.5 + 0.5) * vw;
            const sy = (-tmpPt.y * 0.5 + 0.5) * vh;
            if (sx < minX) minX = sx;
            if (sx > maxX) maxX = sx;
            if (sy < minY) minY = sy;
            if (sy > maxY) maxY = sy;
          }
          if (behind) break;
        }
        if (behind) break;
      }
      if (!behind && clientX >= minX - padPx && clientX <= maxX + padPx && clientY >= minY - padPx && clientY <= maxY + padPx) {
        return i;
      }
    }
    return -1;
  }

  // Create keyboard-accessible etched-in-sand word hit targets sized from projected 3D bounds
  const wordEls = SECTIONS.map((sec) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'sand-word' + (sec.isCrow ? ' crow' : '');
    el.textContent = sec.label;
    el.setAttribute('aria-label', `Open ${sec.label} sandcastle`);
    el.onclick = (e) => {
      e.stopPropagation();
      // Foreground wooden signs always take precedence over background sand words
      if (e.detail > 0) {
        const hitSignIdx = findForegroundSignAt(e.clientX, e.clientY, 10);
        if (hitSignIdx >= 0 && castleSigns[hitSignIdx]) {
          const hit = castleSigns[hitSignIdx];
          showChildCard(hit.ch, hit.color, hit.parentLabel);
          return;
        }
      }
      buildSectionCastle(sec);
    };
    labelsLayer.appendChild(el);
    return { sec, el, bounds: wordBounds.get(sec.id) || { halfW: 2.2, halfD: 0.7 } };
  });

  function highlightSign(selectedId: string | null) {
    castleSigns.forEach((s) => {
      const isSel = selectedId !== null && s.ch.id === selectedId;
      const { map, bumpMap } = makeWoodenSignMaps(s.ch.label, s.color, isSel, s.idx + 3);
      s.board.material.map = map;
      s.board.material.bumpMap = bumpMap;
      s.board.material.needsUpdate = true;
    });
  }

  function showChildCard(ch: SectionChild, color: string, parentLabel: string) {
    activeChildId = ch.id;
    highlightSign(ch.id);
    callbacks.onCardSelect({ child: ch, color, parentLabel });
  }

  let sinkingSection: PortfolioSection | null = null;

  function buildSectionCastle(sec: PortfolioSection) {
    if (activeSection && activeSection.id === sec.id && castleState !== 'collapsing') return;
    hasClickedSandWord = true;
    sandArrowHintEl.classList.remove('visible');
    if (showConstellations) {
      showConstellations = false;
      callbacks.onConstellationsChange?.(false);
    }
    if (activeSection && activeSection.id !== sec.id) {
      sinkingSection = activeSection;
      spawnSandGrains(sinkingSection.pos.x, 1.4, sinkingSection.pos.z, 90, 2.2);
    } else {
      sinkingSection = null;
    }
    clearCastleSigns();
    activeChildId = null;
    callbacks.onCardSelect(null);
    activeSection = sec;
    buildCastleTarget(sec);
    castleState = 'rising';
    castleProgress = 0.0;

    wordEls.forEach(({ sec: wSec, el }) => {
      if (wSec.id === sec.id) {
        el.style.display = 'none';
        el.disabled = true;
      }
    });
    callbacks.onSectionChange(sec);
    callbacks.onHintChange(`${sec.label.toUpperCase()} CASTLE · CLICK ANY WOODEN SIGN TO INSPECT`);

    spawnCastleSigns(sec);

    const isShortLandscape = window.innerHeight <= 500 && window.innerWidth > window.innerHeight;
    const camDest = isPortrait
      ? new THREE.Vector3(sec.pos.x, 14.2, sec.pos.z + 13.5)
      : isShortLandscape
        ? new THREE.Vector3(sec.pos.x + 2.1, 8.2, sec.pos.z + 10.8)
        : new THREE.Vector3(sec.pos.x + 1.35, 7.6, sec.pos.z + 8.6);
    const lookDest = isPortrait
      ? new THREE.Vector3(sec.pos.x, 1.2, sec.pos.z)
      : isShortLandscape
        ? new THREE.Vector3(sec.pos.x + 1.65, 1.35, sec.pos.z)
        : new THREE.Vector3(sec.pos.x + 0.9, 1.45, sec.pos.z);
    flyTo(camDest, lookDest);

    spawnSandGrains(sec.pos.x, 0.4, sec.pos.z, 90, 2.2);
  }

  function collapseBackToShore() {
    if (!activeSection && castleState === 'idle') return;
    activeChildId = null;
    callbacks.onCardSelect(null);
    callbacks.onSectionChange(null);
    castleState = 'collapsing';
    castleTarget.fill(0);

    if (activeSection) {
      spawnSandGrains(activeSection.pos.x, 1.6, activeSection.pos.z, 140, 2.4);
    }
    callbacks.onHintChange('COLLAPSING BACK INTO THE SHORE…');
    flyTo(HOME_CAM, HOME_TARGET);
  }

  function syncMouseButtons() {
    controls.mouseButtons.LEFT = orbitHandMode ? THREE.MOUSE.ROTATE : null;
    controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Shift') {
      controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
      host.style.cursor = 'grab';
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'Shift') {
      syncMouseButtons();
      host.style.cursor = orbitHandMode ? 'grab' : 'crosshair';
    }
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // ---- Smooth Coastal Tide Surge, Zero-Pause Turnaround & Backwash Recoil ----
  let tideActive = false;
  let tidePhase = 0.0;
  let tideMaxReach = 18.5;
  let tideDuration = 12.5;
  let tideWetReach = 0.0;
  let tideIdleTimer = 0.0;

  function evalTideOffset(phase: number, maxReach: number): number {
    const recoil = -2.1; // natural backwash pull-back below normal waterline before lapping back up
    if (phase < 0.38) {
      // Brisk, fluid surge up the shore into an immediate crest
      const u = phase / 0.38;
      return Math.sin(u * Math.PI * 0.5) * maxReach;
    }
    if (phase < 0.80) {
      // Seamless turnaround straight into smooth drawdown past the resting waterline
      const u = (phase - 0.38) / 0.42;
      const k = 0.5 + 0.5 * Math.cos(u * Math.PI);
      return recoil + (maxReach - recoil) * k;
    }
    // Gentle wash back up from backwash trough to the normal resting shoreline (0.0)
    const u = Math.min(1.0, (phase - 0.80) / 0.20);
    const k = 0.5 - 0.5 * Math.cos(u * Math.PI);
    return recoil * (1.0 - k);
  }

  function triggerTideWash(reach = 20.5, duration = 12.5) {
    if (tideActive && tidePhase < 0.55) return;
    tideActive = true;
    tidePhase = 0.0;
    tideMaxReach = reach;
    tideDuration = duration;
    tideIdleTimer = 0.0;
    callbacks.onTideChange(true);
  }

  // ---- Pointer Click-and-Drag Sand Carving ----
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let isCarving = false;
  let lastCarvePt: { x: number; z: number } | null = null;

  function hitSand(clientX: number, clientY: number) {
    pointer.x = (clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(sandMesh, false);
    return hits.length > 0 ? hits[0].point : null;
  }

  let downSignPt: { x: number; y: number } | null = null;
  const onPointerDown = (e: PointerEvent) => {
    camAnim = null;
    downSignPt = { x: e.clientX, y: e.clientY };
    if (orbitHandMode || e.button === 2 || e.shiftKey) return;
    const pt = hitSand(e.clientX, e.clientY);
    if (pt) {
      isCarving = true;
      carveSandAt(pt.x, pt.z, null, null);
      lastCarvePt = { x: pt.x, z: pt.z };
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!isCarving && e.buttons === 0 && castleSigns.length > 0 && castleState === 'built') {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hoveringSign = raycaster.intersectObjects(castleSigns.map((s) => s.board), false).length > 0;
      host.style.cursor = hoveringSign ? 'pointer' : (orbitHandMode ? 'grab' : 'crosshair');
    }
    if (!isCarving || orbitHandMode) return;
    const pt = hitSand(e.clientX, e.clientY);
    if (pt) {
      carveSandAt(pt.x, pt.z, lastCarvePt ? lastCarvePt.x : null, lastCarvePt ? lastCarvePt.z : null);
      lastCarvePt = { x: pt.x, z: pt.z };
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (downSignPt && castleSigns.length > 0 && castleState === 'built') {
      const d = Math.hypot(e.clientX - downSignPt.x, e.clientY - downSignPt.y);
      if (d < 8) {
        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const signHits = raycaster.intersectObjects(castleSigns.map((s) => s.board), false);
        if (signHits.length > 0) {
          const si = signHits[0].object.userData.signIndex;
          const s = castleSigns[si];
          if (s) {
            hasClickedCastleSign = true;
            signArrowHintEl.classList.remove('visible');
            showChildCard(s.ch, s.color, s.parentLabel);
          }
        }
      }
    }
    downSignPt = null;
    isCarving = false;
    lastCarvePt = null;
  };

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey) e.preventDefault();
  };

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    constellationMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('resize', onResize);

  // URL preview params (?open=projects&instant=1, ?moon=1, ?tide=1, ?resume=1, ?tilt=1)
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('moon') === '1') {
    moonMode = true;
    sandMat.uniforms.uMoon.value = 1.0;
    skyMat.uniforms.uMoon.value = 1.0;
    constellationMat.uniforms.uMoon.value = 1.0;
    wordEls.forEach(({ el }) => el.classList.add('moonlit'));
    callbacks.onMoonChange(true);
  }
  if (urlParams.get('tide') === '1') {
    tideActive = true;
    tidePhase = 0.38;
    tideMaxReach = 14.0;
    tideDuration = 12.5;
    tideWetReach = 13.5;
    callbacks.onTideChange(true);
  } else if (!urlParams.get('open') && urlParams.get('tilt') !== '1' && urlParams.get('notide') !== '1') {
    // Opening entrance wave: starts already cresting over all carved words, immediately pulls back past the waterline, then washes gently back to normal
    tideActive = true;
    tidePhase = 0.34;
    tideMaxReach = isPortrait ? 24.5 : 20.2;
    tideDuration = 8.2;
    const initOffset = evalTideOffset(tidePhase, tideMaxReach);
    tideWetReach = Math.max(0.0, initOffset);
    sandMat.uniforms.uTideOffset.value = initOffset;
    sandMat.uniforms.uWetReach.value = tideWetReach;
    callbacks.onTideChange(true);
  }
  if (urlParams.get('resume') === '1') {
    callbacks.onResumeRequest();
  }
  if (urlParams.get('tilt') === '1') {
    camera.position.set(0.0, 5.2, 8.5);
    controls.target.set(0.0, 0.8, -14.0);
  } else if (urlParams.get('tilt') === 'sky') {
    camera.position.set(0.0, 2.5, 8.5);
    controls.target.set(4.5, 22.0, -14.0);
  } else if (urlParams.get('tilt') === 'moon') {
    camera.position.set(14.0, 2.6, 4.5);
    controls.target.set(-12.0, 4.2, -5.0);
  }
  if (urlParams.get('constellations') === '1') {
    moonMode = true;
    showConstellations = true;
    constellationFade = 1.0;
    sandMat.uniforms.uMoon.value = 1.0;
    skyMat.uniforms.uMoon.value = 1.0;
    constellationMat.uniforms.uMoon.value = 1.0;
    constellationLineMat.opacity = 0.30;
    constellationLines.visible = true;
    wordEls.forEach(({ el }) => el.classList.add('moonlit'));
    callbacks.onMoonChange(true);
    callbacks.onConstellationsChange?.(true);
    camera.position.set(0.0, 2.5, 8.5);
    controls.target.set(4.5, 22.0, -14.0);
  }
  const autoOpen = urlParams.get('open');
  if (autoOpen) {
    const found = SECTIONS.find((s) => s.id === autoOpen);
    if (found) {
      buildSectionCastle(found);
      if (urlParams.get('instant') === '1') {
        castleCur.set(castleTarget);
        castleProgress = 1.0;
        castleState = 'built';
        uploadHeightTexture();
        if (camAnim) {
          camera.position.copy(camAnim.ePos);
          controls.target.copy(camAnim.eTar);
          camAnim = null;
        }
        if (found.children.length > 0) showChildCard(found.children[0], found.color, found.label);
      }
    }
  }

  // ---- Main Simulation & Render Loop ----
  const clock = new THREE.Clock();
  const proj = new THREE.Vector3();
  const tmpCollapse = new Float32Array(GRID * GRID);
  let rafId = 0;
  let lastRenderTime = 0;
  let lastActiveAt = performance.now();
  let hasCarveActivity = false;
  let hasActiveGrains = false;

  const markActive = () => {
    lastActiveAt = performance.now();
  };
  controls.addEventListener('change', markActive);
  renderer.domElement.addEventListener('pointerdown', markActive, { passive: true });
  renderer.domElement.addEventListener('pointermove', markActive, { passive: true });
  window.addEventListener('wheel', markActive, { passive: true });

  const onVisibilityChange = () => {
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else if (!rafId) {
      clock.getDelta();
      lastRenderTime = 0;
      markActive();
      rafId = requestAnimationFrame(animate);
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  function animate(now = performance.now()) {
    if (document.hidden) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(animate);

    const isAnimating =
      camAnim !== null ||
      castleState === 'rising' ||
      castleState === 'collapsing' ||
      tideActive ||
      hasCarveActivity ||
      hasActiveGrains ||
      Math.abs((moonMode ? 1.0 : 0.0) - sandMat.uniforms.uMoon.value) > 0.005 ||
      Math.abs((showConstellations && moonMode ? 1.0 : 0.0) - constellationFade) > 0.005 ||
      now - lastActiveAt < 1400;

    // 60fps during interaction/motion, 24fps while idle so laptop fans stay quiet
    const minFrameMs = isAnimating ? 15.5 : 41.0;
    if (lastRenderTime && now - lastRenderTime < minFrameMs) {
      return;
    }
    lastRenderTime = now;

    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.getElapsedTime();

    sandMat.uniforms.uTime.value = t;
    skyMat.uniforms.uTime.value = t;
    constellationMat.uniforms.uTime.value = t;
    const targetMoon = moonMode ? 1.0 : 0.0;
    sandMat.uniforms.uMoon.value += (targetMoon - sandMat.uniforms.uMoon.value) * Math.min(1, dt * 3.0);
    skyMat.uniforms.uMoon.value = sandMat.uniforms.uMoon.value;
    constellationMat.uniforms.uMoon.value = sandMat.uniforms.uMoon.value;

    const targetConst = showConstellations && moonMode ? 1.0 : 0.0;
    constellationFade += (targetConst - constellationFade) * Math.min(1, dt * 3.5);
    constellationLines.visible = constellationFade > 0.01;
    constellationLineMat.opacity = constellationFade * 0.30;

    const mVal = sandMat.uniforms.uMoon.value;
    propSunLight.color.setRGB(0.98 - mVal * 0.16, 0.98 - mVal * 0.15, 0.97 - mVal * 0.12);
    propSunLight.intensity = 1.80 - mVal * 0.42;
    propHemiLight.color.setRGB(0.90 - mVal * 0.34, 0.90 - mVal * 0.34, 0.89 - mVal * 0.32);
    propHemiLight.groundColor.setRGB(0.24 - mVal * 0.08, 0.24 - mVal * 0.08, 0.25 - mVal * 0.08);

    if (castleState === 'rising') {
      castleProgress = Math.min(1.0, castleProgress + dt * 0.50);
      const ease = 1.0 - Math.pow(1.0 - castleProgress, 2.6);
      const oldSink = Math.max(0.0, 1.0 - dt * 1.5);
      let anyOldSinking = false;
      for (let i = 0; i < GRID * GRID; i++) {
        const tgt = castleTarget[i];
        if (tgt > 0.001) {
          const nextH = tgt * ease;
          if (Math.abs(nextH - castleCur[i]) > 0.002) {
            disturbMask[i] = Math.min(1.0, disturbMask[i] + dt * 1.4);
          }
          castleCur[i] = nextH;
        } else if (castleCur[i] > 0.002) {
          const slumped = castleCur[i] * oldSink;
          castleCur[i] = slumped < 0.006 ? 0.0 : slumped;
          if (castleCur[i] > 0.03) disturbMask[i] = Math.min(1.0, disturbMask[i] + dt * 1.6);
          if (castleCur[i] > 0.0) anyOldSinking = true;
        }
      }
      if (sinkingSection && anyOldSinking && Math.random() < 0.55) {
        spawnSandGrains(
          sinkingSection.pos.x + (Math.random() - 0.5) * 3.8,
          0.35,
          sinkingSection.pos.z + (Math.random() - 0.5) * 3.4,
          10,
          1.4
        );
      } else if (!anyOldSinking) {
        sinkingSection = null;
      }
      if (activeSection && Math.random() < 0.75) {
        spawnSandGrains(
          activeSection.pos.x + (Math.random() - 0.5) * 3.6,
          0.3 + ease * 1.6,
          activeSection.pos.z + (Math.random() - 0.5) * 3.2,
          10,
          1.2
        );
      }
      heightDirty = true;
      if (castleProgress >= 1.0) {
        castleState = 'built';
        if (activeSection && activeSection.children.length > 0) {
          showChildCard(activeSection.children[0], activeSection.color, activeSection.label);
        }
      }
    } else if (castleState === 'built' && sinkingSection) {
      const oldSink = Math.max(0.0, 1.0 - dt * 1.8);
      let anyOldSinking = false;
      for (let i = 0; i < GRID * GRID; i++) {
        if (castleTarget[i] <= 0.001 && castleCur[i] > 0.002) {
          const slumped = castleCur[i] * oldSink;
          castleCur[i] = slumped < 0.006 ? 0.0 : slumped;
          if (castleCur[i] > 0.0) anyOldSinking = true;
        }
      }
      heightDirty = true;
      if (!anyOldSinking) sinkingSection = null;
    } else if (castleState === 'collapsing') {
      tmpCollapse.set(castleCur);
      let maxRem = 0.0;
      const slumpRate = Math.min(0.18, dt * 4.8);
      const sinkFactor = Math.max(0.0, 1.0 - dt * 0.85);
      for (let iz = 1; iz < GRID - 1; iz++) {
        for (let ix = 1; ix < GRID - 1; ix++) {
          const k = idx(ix, iz);
          const c = tmpCollapse[k];
          if (
            c > 0.002 ||
            tmpCollapse[k - 1] > 0.002 ||
            tmpCollapse[k + 1] > 0.002 ||
            tmpCollapse[k - GRID] > 0.002 ||
            tmpCollapse[k + GRID] > 0.002
          ) {
            const avg =
              (tmpCollapse[k - 1] + tmpCollapse[k + 1] + tmpCollapse[k - GRID] + tmpCollapse[k + GRID]) * 0.25;
            const slumped = (c + (avg - c) * slumpRate * 3.6) * sinkFactor;
            castleCur[k] = slumped < 0.006 ? 0.0 : slumped;
            if (slumped > maxRem) maxRem = slumped;
            if (c > 0.04) disturbMask[k] = Math.min(1.0, disturbMask[k] + dt * 1.8);
          }
        }
      }
      if (activeSection && maxRem > 0.12 && Math.random() < 0.85) {
        spawnSandGrains(
          activeSection.pos.x + (Math.random() - 0.5) * 4.2,
          0.2 + maxRem * 0.75,
          activeSection.pos.z + (Math.random() - 0.5) * 3.8,
          16,
          1.6
        );
      }
      heightDirty = true;
      if (maxRem < 0.025) {
        castleCur.fill(0);
        clearCastleSigns();
        castleState = 'idle';
        activeSection = null;
        callbacks.onHintChange(DEFAULT_HINT);
      }
    }

    if (castleSigns.length > 0) {
      for (let i = 0; i < castleSigns.length; i++) {
        const s = castleSigns[i];
        const camYaw = Math.atan2(camera.position.x - s.wx, camera.position.z - s.wz);
        if (castleState === 'rising' || castleState === 'built') {
          const p = castleState === 'built' ? 1.0 : Math.max(0, (castleProgress - 0.35) / 0.65);
          const ease = 1.0 - Math.pow(1.0 - p, 2.4);
          const hGround = sampleHeight(s.wx, s.wz);
          s.grp.position.set(s.wx, hGround - 0.55 * (1.0 - ease), s.wz);
          s.grp.scale.setScalar(Math.max(0.01, ease));
          s.grp.rotation.set(0, camYaw, 0);
        } else if (castleState === 'collapsing') {
          const hGround = sampleHeight(s.wx, s.wz);
          const sink = Math.max(0, Math.min(1, (hGround - 0.32) / Math.max(0.4, s.targetY - 0.32)));
          s.grp.position.set(s.wx, hGround - 0.5 * (1.0 - sink), s.wz);
          s.grp.scale.setScalar(Math.max(0.01, sink));
          s.grp.rotation.set(s.collapseTiltX * (1.0 - sink), camYaw, s.collapseTiltZ * (1.0 - sink));
        }
      }
    }

    if (castleState === 'idle' && !tideActive) {
      tideIdleTimer += dt;
      if (tideIdleTimer >= 46.0) {
        triggerTideWash(18.0);
      }
    } else if (castleState !== 'idle') {
      tideIdleTimer = 0.0;
    }

    let curTideOffset = 0.0;
    if (tideActive) {
      tidePhase += dt / tideDuration;
      if (tidePhase >= 1.0) {
        tideActive = false;
        tidePhase = 0.0;
        tideDuration = 12.5;
        curTideOffset = 0.0;
        callbacks.onTideChange(false);
      } else {
        curTideOffset = evalTideOffset(tidePhase, tideMaxReach);
        if (curTideOffset > tideWetReach) tideWetReach = curTideOffset;
      }
    } else if (tideWetReach > 0.01) {
      tideWetReach = Math.max(0.0, tideWetReach - dt * 0.55);
    }
    sandMat.uniforms.uTideOffset.value = curTideOffset;
    sandMat.uniforms.uWetReach.value = tideWetReach;

    let anyMelt = false;
    if (heightDirty || hasCarveActivity || castleState === 'rising' || castleState === 'collapsing' || tideActive) {
      const meltDecay = Math.max(0.0, 1.0 - dt * 0.22);
      const meltBlur = Math.min(0.18, dt * 1.6);
      const tideWashDecay = Math.max(0.0, 1.0 - dt * 4.2);
      tmpCollapse.set(carveDelta);
      for (let iz = 1; iz < GRID - 1; iz++) {
        const wz = (0.5 - iz / (GRID - 1)) * WORLD_SIZE;
        const approxShore = -12.8 + 1.0 + curTideOffset;
        const underWater = wz < approxShore + 0.6;
        for (let ix = 1; ix < GRID - 1; ix++) {
          const k = idx(ix, iz);
          const v = tmpCollapse[k];
          if (Math.abs(v) > 0.0012) {
            const avg =
              (tmpCollapse[k - 1] + tmpCollapse[k + 1] + tmpCollapse[k - GRID] + tmpCollapse[k + GRID]) * 0.25;
            const decay = underWater ? tideWashDecay : meltDecay;
            const blur = underWater ? 0.32 : meltBlur;
            const next = (v + (avg - v) * blur) * decay;
            carveDelta[k] = Math.abs(next) < 0.0015 ? 0.0 : next;
            anyMelt = true;
          }
        }
      }
      for (let i = 0; i < GRID * GRID; i++) {
        if (disturbMask[i] > 0.002) {
          disturbMask[i] = Math.max(0.0, disturbMask[i] - dt * 0.28);
          anyMelt = true;
        }
      }
      hasCarveActivity = anyMelt;
    }
    if (heightDirty || anyMelt) uploadHeightTexture();

    let grainsDirty = false;
    for (let i = 0; i < GRAIN_MAX; i++) {
      const g = grainVel[i];
      if (g.life < g.maxLife) {
        g.life += dt;
        g.vy -= 5.8 * dt;
        grainPos[i * 3] += g.vx * dt;
        grainPos[i * 3 + 1] += g.vy * dt;
        grainPos[i * 3 + 2] += g.vz * dt;
        if (grainPos[i * 3 + 1] < 0.05 || g.life >= g.maxLife) {
          grainPos[i * 3 + 1] = -99;
          g.life = g.maxLife;
        }
        grainsDirty = true;
      }
    }
    hasActiveGrains = grainsDirty;
    if (grainsDirty) grainGeo.attributes.position.needsUpdate = true;

    if (camAnim) {
      camAnim.t = Math.min(1, camAnim.t + dt * 0.62);
      const ease = camAnim.t < 0.5
        ? 4 * camAnim.t * camAnim.t * camAnim.t
        : 1 - Math.pow(-2 * camAnim.t + 2, 3) / 2;
      camera.position.lerpVectors(camAnim.sPos, camAnim.ePos, ease);
      controls.target.lerpVectors(camAnim.sTar, camAnim.eTar, ease);
      if (camAnim.t >= 1) camAnim = null;
    }
    controls.update();
    if (!camAnim) {
      if (camera.position.y < MIN_CAM_Y) {
        const lift = MIN_CAM_Y - camera.position.y;
        camera.position.y += lift;
        controls.target.y += lift;
      } else if (controls.target.y > baseTargetY && camera.position.y > MIN_CAM_Y) {
        const drop = Math.min(controls.target.y - baseTargetY, camera.position.y - MIN_CAM_Y);
        camera.position.y -= drop;
        controls.target.y -= drop;
      }
    }

    // Project exact 3D word bounding corners to screen hitboxes. Keep other carved beach words
    // clickable while a castle is open for seamless castle-swapping, while foreground wooden signs
    // always win click precedence in el.onclick.
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    wordEls.forEach(({ sec, el, bounds }) => {
      if (activeSection && sec.id === activeSection.id && castleState !== 'idle') {
        if (el.style.display !== 'none') {
          el.style.display = 'none';
          el.disabled = true;
        }
        return;
      }
      const h = sampleHeight(sec.pos.x, sec.pos.z) + 0.05;
      const corners = [
        [sec.pos.x - bounds.halfW, h, sec.pos.z - bounds.halfD],
        [sec.pos.x + bounds.halfW, h, sec.pos.z - bounds.halfD],
        [sec.pos.x - bounds.halfW, h, sec.pos.z + bounds.halfD],
        [sec.pos.x + bounds.halfW, h, sec.pos.z + bounds.halfD],
      ];
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let behind = false;
      for (let c = 0; c < 4; c++) {
        proj.set(corners[c][0], corners[c][1], corners[c][2]).project(camera);
        if (proj.z >= 1) {
          behind = true;
          break;
        }
        const sx = (proj.x * 0.5 + 0.5) * vw;
        const sy = (-proj.y * 0.5 + 0.5) * vh;
        if (sx < minX) minX = sx;
        if (sx > maxX) maxX = sx;
        if (sy < minY) minY = sy;
        if (sy > maxY) maxY = sy;
      }
      if (!behind && maxX > 0 && minX < vw && maxY > 0 && minY < vh) {
        const w = Math.max(32, maxX - minX);
        const hh = Math.max(24, maxY - minY);
        const cx = (minX + maxX) * 0.5;
        const cy = (minY + maxY) * 0.5;
        el.style.left = `${cx - w * 0.5}px`;
        el.style.top = `${cy - hh * 0.5}px`;
        el.style.width = `${w}px`;
        el.style.height = `${hh}px`;
        el.style.display = 'block';
        el.disabled = false;
      } else {
        el.style.display = 'none';
        el.disabled = true;
      }
    });

    // Project constellation labels when explicit Constellations overlay is active
    const cLabelAlpha = constellationFade * sandMat.uniforms.uMoon.value;
    for (let i = 0; i < constellationLabelEls.length; i++) {
      const { lbl, el } = constellationLabelEls[i];
      if (cLabelAlpha < 0.03) {
        if (el.style.display !== 'none') el.style.display = 'none';
        continue;
      }
      proj.copy(lbl.pos).project(camera);
      if (proj.z < 1 && proj.x > -0.96 && proj.x < 0.96 && proj.y > -0.90 && proj.y < 0.94) {
        el.style.left = `${(proj.x * 0.5 + 0.5) * vw}px`;
        el.style.top = `${(-proj.y * 0.5 + 0.5) * vh}px`;
        el.style.opacity = `${(cLabelAlpha * 0.72).toFixed(3)}`;
        el.style.display = 'block';
      } else {
        el.style.display = 'none';
      }
    }

    // Project invisible keyboard-accessible buttons over each active 3D wooden sign
    const signBox = new THREE.Box3();
    const signPt = new THREE.Vector3();
    const showSignHits = castleSigns.length > 0 && castleState === 'built';
    for (let i = 0; i < castleSigns.length; i++) {
      const s = castleSigns[i];
      if (!s.hitEl) continue;
      if (!showSignHits) {
        if (s.hitEl.style.display !== 'none') {
          s.hitEl.style.display = 'none';
          s.hitEl.disabled = true;
        }
        continue;
      }
      signBox.setFromObject(s.board);
      let sMinX = Infinity, sMaxX = -Infinity, sMinY = Infinity, sMaxY = -Infinity;
      let sBehind = false;
      for (let bx = 0; bx < 2; bx++) {
        for (let by = 0; by < 2; by++) {
          for (let bz = 0; bz < 2; bz++) {
            signPt.set(
              bx ? signBox.max.x : signBox.min.x,
              by ? signBox.max.y : signBox.min.y,
              bz ? signBox.max.z : signBox.min.z
            ).project(camera);
            if (signPt.z >= 1) { sBehind = true; break; }
            const sx = (signPt.x * 0.5 + 0.5) * vw;
            const sy = (-signPt.y * 0.5 + 0.5) * vh;
            if (sx < sMinX) sMinX = sx;
            if (sx > sMaxX) sMaxX = sx;
            if (sy < sMinY) sMinY = sy;
            if (sy > sMaxY) sMaxY = sy;
          }
          if (sBehind) break;
        }
        if (sBehind) break;
      }
      if (!sBehind && sMaxX > 0 && sMinX < vw && sMaxY > 0 && sMinY < vh) {
        const sw = Math.max(36, sMaxX - sMinX);
        const sh = Math.max(24, sMaxY - sMinY);
        s.hitEl.style.left = `${sMinX}px`;
        s.hitEl.style.top = `${sMinY}px`;
        s.hitEl.style.width = `${sw}px`;
        s.hitEl.style.height = `${sh}px`;
        s.hitEl.style.display = 'block';
        s.hitEl.disabled = false;
        s.hitEl.setAttribute('aria-pressed', activeChildId === s.ch.id ? 'true' : 'false');
      } else {
        s.hitEl.style.display = 'none';
        s.hitEl.disabled = true;
      }
    }

    // Position one-time swirling white ink arrow hints
    if (!hasClickedSandWord && castleState === 'idle' && !tideActive && !showConstellations && controls.target.y < 3.0) {
      const targetSec = SECTIONS.find((s) => s.id === 'projects') || SECTIONS[0];
      const hSec = sampleHeight(targetSec.pos.x, targetSec.pos.z) + 0.05;
      proj.set(targetSec.pos.x, hSec, targetSec.pos.z).project(camera);
      if (proj.z < 1 && proj.x > -0.85 && proj.x < 0.85 && proj.y > -0.85 && proj.y < 0.85) {
        sandArrowHintEl.style.left = `${(proj.x * 0.5 + 0.5) * vw - 52}px`;
        sandArrowHintEl.style.top = `${(-proj.y * 0.5 + 0.5) * vh - 68}px`;
        sandArrowHintEl.classList.add('visible');
      } else {
        sandArrowHintEl.classList.remove('visible');
      }
    } else {
      sandArrowHintEl.classList.remove('visible');
    }

    if (!hasClickedCastleSign && castleState === 'built' && castleSigns.length > 0 && !showConstellations) {
      const hintSign = castleSigns.length > 1 ? castleSigns[1] : castleSigns[0];
      const hGround = sampleHeight(hintSign.wx, hintSign.wz);
      proj.set(hintSign.wx, hGround + 0.72, hintSign.wz).project(camera);
      if (proj.z < 1 && proj.x > -0.85 && proj.x < 0.85 && proj.y > -0.85 && proj.y < 0.85) {
        signArrowHintEl.style.left = `${(proj.x * 0.5 + 0.5) * vw - 58}px`;
        signArrowHintEl.style.top = `${(-proj.y * 0.5 + 0.5) * vh - 66}px`;
        signArrowHintEl.classList.add('visible');
      } else {
        signArrowHintEl.classList.remove('visible');
      }
    } else {
      signArrowHintEl.classList.remove('visible');
    }

    renderer.render(scene, camera);
  }
  animate();

  return {
    setOrbitMode(orbit: boolean) {
      orbitHandMode = orbit;
      syncMouseButtons();
      host.style.cursor = orbitHandMode ? 'grab' : 'crosshair';
    },
    triggerTide() {
      const reach = castleState === 'idle' ? (isPortrait ? 24.5 : 20.2) : 8.5;
      triggerTideWash(reach, 12.5);
    },
    setMoonMode(moon: boolean) {
      moonMode = moon;
      wordEls.forEach(({ el }) => el.classList.toggle('moonlit', moonMode));
      if (!moonMode && showConstellations) {
        showConstellations = false;
        callbacks.onConstellationsChange?.(false);
        if (!activeSection && controls.target.y > 4.0) {
          flyTo(HOME_CAM, HOME_TARGET);
        }
      }
    },
    setConstellationsVisible(visible: boolean) {
      if (visible && !moonMode) {
        moonMode = true;
        wordEls.forEach(({ el }) => el.classList.add('moonlit'));
        callbacks.onMoonChange(true);
      }
      showConstellations = visible;
      callbacks.onConstellationsChange?.(visible);
      markActive();
      if (visible) {
        // Gently tilt camera up toward Orion, Taurus, and Canis Major in the December New York sky
        flyTo(new THREE.Vector3(0.0, 2.5, 8.5), new THREE.Vector3(4.5, 22.0, -14.0));
        callbacks.onHintChange('DECEMBER NEW YORK SKY · DRAG TO ORBIT AROUND THE CONSTELLATIONS');
      } else {
        if (activeSection) {
          const sec = activeSection;
          const isShortLandscape = window.innerHeight <= 500 && window.innerWidth > window.innerHeight;
          const camDest = isPortrait
            ? new THREE.Vector3(sec.pos.x, 14.2, sec.pos.z + 13.5)
            : isShortLandscape
              ? new THREE.Vector3(sec.pos.x + 2.1, 8.2, sec.pos.z + 10.8)
              : new THREE.Vector3(sec.pos.x + 1.35, 7.6, sec.pos.z + 8.6);
          const lookDest = isPortrait
            ? new THREE.Vector3(sec.pos.x, 1.2, sec.pos.z)
            : isShortLandscape
              ? new THREE.Vector3(sec.pos.x + 1.65, 1.35, sec.pos.z)
              : new THREE.Vector3(sec.pos.x + 0.9, 1.45, sec.pos.z);
          flyTo(camDest, lookDest);
          callbacks.onHintChange(`${sec.label.toUpperCase()} CASTLE · CLICK ANY WOODEN SIGN TO INSPECT`);
        } else {
          flyTo(HOME_CAM, HOME_TARGET);
          callbacks.onHintChange(DEFAULT_HINT);
        }
      }
    },
    openSection(sectionId: string) {
      const sec = SECTIONS.find((s) => s.id === sectionId);
      if (sec) buildSectionCastle(sec);
    },
    selectChild(childId: string) {
      if (!activeSection) return;
      const ch = activeSection.children.find((c) => c.id === childId);
      if (ch) showChildCard(ch, activeSection.color, activeSection.label);
    },
    collapseBackToShore,
    clearSelectedSign() {
      activeChildId = null;
      highlightSign(null);
    },
    destroy() {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      controls.removeEventListener('change', markActive);
      renderer.domElement.removeEventListener('pointerdown', markActive);
      renderer.domElement.removeEventListener('pointermove', markActive);
      window.removeEventListener('wheel', markActive);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      clearSignHitButtons();
      constellationPoints.geometry.dispose();
      constellationMat.dispose();
      constellationLines.geometry.dispose();
      constellationLineMat.dispose();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === host) {
        host.removeChild(renderer.domElement);
      }
      wordEls.forEach(({ el }) => el.remove());
    },
  };
}
