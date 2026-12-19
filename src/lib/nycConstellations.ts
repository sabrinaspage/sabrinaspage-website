import * as THREE from 'three';

export interface CatalogStar {
  name: string;
  constellation: string;
  raHours: number;  // J2000 Right Ascension in decimal hours (0..24)
  decDeg: number;   // J2000 Declination in decimal degrees (-90..+90)
  mag: number;      // Apparent visual magnitude (lower = brighter)
  bv?: number;      // Approximate B-V color index (subtle warm/cool tint)
}

/**
 * Real J2000 bright stars visible from New York City (40.7128° N) on a
 * December evening (~10:30 PM EST, Local Sidereal Time ~4.9h).
 * Facing south over the Atlantic (-Z), Orion sits prominently above the ocean
 * with Taurus & the Pleiades just above-right, Sirius gleaming lower-left,
 * Gemini to the east (+X), Auriga high overhead, Cassiopeia in the northwest,
 * and the Big Dipper / Polaris in the north (+Z).
 */
export const NYC_WINTER_STARS: CatalogStar[] = [
  // ---- Orion ----
  { name: 'Betelgeuse', constellation: 'Ori', raHours: 5.9195, decDeg: 7.4071, mag: 0.42, bv: 1.85 },
  { name: 'Rigel', constellation: 'Ori', raHours: 5.2423, decDeg: -8.2016, mag: 0.13, bv: -0.03 },
  { name: 'Bellatrix', constellation: 'Ori', raHours: 5.4189, decDeg: 6.3497, mag: 1.64, bv: -0.22 },
  { name: 'Alnilam', constellation: 'Ori', raHours: 5.6036, decDeg: -1.2019, mag: 1.69, bv: -0.18 },
  { name: 'Alnitak', constellation: 'Ori', raHours: 5.6793, decDeg: -1.9426, mag: 1.77, bv: -0.21 },
  { name: 'Saiph', constellation: 'Ori', raHours: 5.7959, decDeg: -9.6696, mag: 2.09, bv: -0.18 },
  { name: 'Mintaka', constellation: 'Ori', raHours: 5.5334, decDeg: -0.2991, mag: 2.23, bv: -0.22 },
  { name: 'Hatysa', constellation: 'Ori', raHours: 5.5906, decDeg: -5.9099, mag: 2.77, bv: -0.24 },
  { name: 'Meissa', constellation: 'Ori', raHours: 5.5856, decDeg: 9.9342, mag: 3.39, bv: -0.18 },
  { name: 'Tabit', constellation: 'Ori', raHours: 4.8306, decDeg: 6.9613, mag: 3.19, bv: 0.45 },
  { name: 'Eta Orionis', constellation: 'Ori', raHours: 5.4079, decDeg: -2.3971, mag: 3.35, bv: -0.17 },
  { name: 'Sigma Orionis', constellation: 'Ori', raHours: 5.6458, decDeg: -2.6001, mag: 3.80, bv: -0.24 },

  // ---- Canis Major ----
  { name: 'Sirius', constellation: 'CMa', raHours: 6.7525, decDeg: -16.7161, mag: -1.46, bv: 0.00 },
  { name: 'Adhara', constellation: 'CMa', raHours: 6.9771, decDeg: -28.9721, mag: 1.50, bv: -0.21 },
  { name: 'Wezen', constellation: 'CMa', raHours: 7.1399, decDeg: -26.3932, mag: 1.83, bv: 0.68 },
  { name: 'Mirzam', constellation: 'CMa', raHours: 6.3783, decDeg: -17.9559, mag: 1.98, bv: -0.23 },
  { name: 'Aludra', constellation: 'CMa', raHours: 7.4016, decDeg: -29.3031, mag: 2.45, bv: -0.08 },
  { name: 'Furud', constellation: 'CMa', raHours: 6.3385, decDeg: -30.0634, mag: 3.02, bv: -0.19 },

  // ---- Canis Minor ----
  { name: 'Procyon', constellation: 'CMi', raHours: 7.6550, decDeg: 5.2250, mag: 0.34, bv: 0.42 },
  { name: 'Gomeisa', constellation: 'CMi', raHours: 7.4525, decDeg: 8.2893, mag: 2.89, bv: -0.09 },

  // ---- Taurus & Pleiades (M45) ----
  { name: 'Aldebaran', constellation: 'Tau', raHours: 4.5987, decDeg: 16.5093, mag: 0.86, bv: 1.54 },
  { name: 'Elnath', constellation: 'Tau', raHours: 5.4382, decDeg: 28.6075, mag: 1.65, bv: -0.13 },
  { name: 'Alcyone', constellation: 'Tau', raHours: 3.7914, decDeg: 24.1051, mag: 2.87, bv: -0.09 },
  { name: 'Tianguan', constellation: 'Tau', raHours: 5.6274, decDeg: 21.1425, mag: 3.03, bv: -0.19 },
  { name: 'Ain', constellation: 'Tau', raHours: 4.4769, decDeg: 19.1804, mag: 3.53, bv: 1.01 },
  { name: 'Hyadum I', constellation: 'Tau', raHours: 4.3299, decDeg: 15.6276, mag: 3.65, bv: 0.99 },
  { name: 'Hyadum II', constellation: 'Tau', raHours: 4.3822, decDeg: 17.5425, mag: 3.77, bv: 0.98 },
  { name: 'Atlas', constellation: 'Tau', raHours: 3.8194, decDeg: 24.0534, mag: 3.63, bv: -0.09 },
  { name: 'Electra', constellation: 'Tau', raHours: 3.7475, decDeg: 24.1133, mag: 3.70, bv: -0.11 },
  { name: 'Maia', constellation: 'Tau', raHours: 3.7639, decDeg: 24.3677, mag: 3.87, bv: -0.07 },
  { name: 'Merope', constellation: 'Tau', raHours: 3.7722, decDeg: 23.9484, mag: 4.18, bv: -0.06 },
  { name: 'Taygeta', constellation: 'Tau', raHours: 3.7533, decDeg: 24.4673, mag: 4.30, bv: -0.11 },
  { name: 'Lambda Tauri', constellation: 'Tau', raHours: 4.0112, decDeg: 12.4903, mag: 3.47, bv: -0.12 },

  // ---- Gemini ----
  { name: 'Pollux', constellation: 'Gem', raHours: 7.7553, decDeg: 28.0262, mag: 1.14, bv: 1.00 },
  { name: 'Castor', constellation: 'Gem', raHours: 7.5767, decDeg: 31.8883, mag: 1.58, bv: 0.03 },
  { name: 'Alhena', constellation: 'Gem', raHours: 6.6285, decDeg: 16.3993, mag: 1.93, bv: 0.00 },
  { name: 'Tejat', constellation: 'Gem', raHours: 6.3827, decDeg: 22.5136, mag: 2.87, bv: 1.64 },
  { name: 'Mebsuta', constellation: 'Gem', raHours: 6.7322, decDeg: 25.1311, mag: 3.06, bv: 1.40 },
  { name: 'Propus', constellation: 'Gem', raHours: 6.2481, decDeg: 22.5068, mag: 3.31, bv: 1.60 },
  { name: 'Alzirr', constellation: 'Gem', raHours: 6.7547, decDeg: 12.8956, mag: 3.35, bv: 0.43 },
  { name: 'Wasat', constellation: 'Gem', raHours: 7.3354, decDeg: 21.9823, mag: 3.53, bv: 0.34 },

  // ---- Auriga ----
  { name: 'Capella', constellation: 'Aur', raHours: 5.2782, decDeg: 45.9980, mag: 0.08, bv: 0.80 },
  { name: 'Menkalinan', constellation: 'Aur', raHours: 5.9921, decDeg: 44.9474, mag: 1.90, bv: 0.03 },
  { name: 'Mahasim', constellation: 'Aur', raHours: 5.9955, decDeg: 37.2126, mag: 2.62, bv: -0.08 },
  { name: 'Hassaleh', constellation: 'Aur', raHours: 4.9499, decDeg: 33.1661, mag: 2.69, bv: 1.53 },
  { name: 'Almaaz', constellation: 'Aur', raHours: 5.0329, decDeg: 43.8233, mag: 2.99, bv: 0.54 },

  // ---- Perseus ----
  { name: 'Mirfak', constellation: 'Per', raHours: 3.4054, decDeg: 49.8612, mag: 1.79, bv: 0.48 },
  { name: 'Algol', constellation: 'Per', raHours: 3.1361, decDeg: 40.9556, mag: 2.12, bv: -0.05 },
  { name: 'Atik', constellation: 'Per', raHours: 3.9020, decDeg: 31.8836, mag: 2.85, bv: 0.12 },
  { name: 'Adid Australis', constellation: 'Per', raHours: 3.9642, decDeg: 40.0102, mag: 2.89, bv: -0.18 },
  { name: 'Gamma Persei', constellation: 'Per', raHours: 3.0799, decDeg: 53.5064, mag: 2.93, bv: 0.70 },
  { name: 'Delta Persei', constellation: 'Per', raHours: 3.7153, decDeg: 47.7875, mag: 3.01, bv: -0.13 },

  // ---- Cassiopeia (iconic W) ----
  { name: 'Schedar', constellation: 'Cas', raHours: 0.6751, decDeg: 56.5373, mag: 2.24, bv: 1.17 },
  { name: 'Caph', constellation: 'Cas', raHours: 0.1529, decDeg: 59.1498, mag: 2.28, bv: 0.34 },
  { name: 'Tsih', constellation: 'Cas', raHours: 0.9451, decDeg: 60.7167, mag: 2.15, bv: -0.15 },
  { name: 'Ruchbah', constellation: 'Cas', raHours: 1.4303, decDeg: 60.2353, mag: 2.68, bv: 0.13 },
  { name: 'Segin', constellation: 'Cas', raHours: 1.9066, decDeg: 63.6701, mag: 3.38, bv: -0.15 },

  // ---- Ursa Major (Big Dipper) ----
  { name: 'Alioth', constellation: 'UMa', raHours: 12.9005, decDeg: 55.9598, mag: 1.77, bv: -0.02 },
  { name: 'Dubhe', constellation: 'UMa', raHours: 11.0621, decDeg: 61.7510, mag: 1.79, bv: 1.07 },
  { name: 'Alkaid', constellation: 'UMa', raHours: 13.7923, decDeg: 49.3133, mag: 1.86, bv: -0.19 },
  { name: 'Mizar', constellation: 'UMa', raHours: 13.3988, decDeg: 54.9254, mag: 2.23, bv: 0.02 },
  { name: 'Merak', constellation: 'UMa', raHours: 11.0307, decDeg: 56.3824, mag: 2.37, bv: -0.02 },
  { name: 'Phecda', constellation: 'UMa', raHours: 11.8972, decDeg: 53.6948, mag: 2.44, bv: 0.00 },
  { name: 'Megrez', constellation: 'UMa', raHours: 12.2570, decDeg: 57.0326, mag: 3.31, bv: 0.08 },

  // ---- Ursa Minor (Polaris & Little Dipper) ----
  { name: 'Polaris', constellation: 'UMi', raHours: 2.5303, decDeg: 89.2641, mag: 1.98, bv: 0.60 },
  { name: 'Kochab', constellation: 'UMi', raHours: 14.8451, decDeg: 74.1555, mag: 2.08, bv: 1.47 },
  { name: 'Pherkad', constellation: 'UMi', raHours: 15.3455, decDeg: 71.8340, mag: 3.05, bv: 0.05 },

  // ---- Andromeda & Pegasus ----
  { name: 'Alpheratz', constellation: 'And', raHours: 0.1398, decDeg: 29.0904, mag: 2.07, bv: -0.11 },
  { name: 'Mirach', constellation: 'And', raHours: 1.1622, decDeg: 35.6206, mag: 2.06, bv: 1.58 },
  { name: 'Almach', constellation: 'And', raHours: 2.0650, decDeg: 42.3297, mag: 2.10, bv: 1.37 },
  { name: 'Scheat', constellation: 'Peg', raHours: 23.0629, decDeg: 28.0828, mag: 2.42, bv: 1.67 },
  { name: 'Markab', constellation: 'Peg', raHours: 23.0793, decDeg: 15.2053, mag: 2.49, bv: -0.04 },
  { name: 'Algenib', constellation: 'Peg', raHours: 0.2206, decDeg: 15.1836, mag: 2.83, bv: -0.23 },

  // ---- Aries & Cetus & Eridanus ----
  { name: 'Hamal', constellation: 'Ari', raHours: 2.1196, decDeg: 23.4624, mag: 2.00, bv: 1.15 },
  { name: 'Sheratan', constellation: 'Ari', raHours: 1.9107, decDeg: 20.8080, mag: 2.64, bv: 0.13 },
  { name: 'Diphda', constellation: 'Cet', raHours: 0.7265, decDeg: -17.9866, mag: 2.04, bv: 1.02 },
  { name: 'Menkar', constellation: 'Cet', raHours: 3.0380, decDeg: 4.0897, mag: 2.53, bv: 1.64 },
  { name: 'Cursa', constellation: 'Eri', raHours: 5.1308, decDeg: -5.0864, mag: 2.79, bv: 0.13 },
  { name: 'Zaurak', constellation: 'Eri', raHours: 3.9672, decDeg: -13.5085, mag: 2.95, bv: 1.59 },

  // ---- Cygnus & Cepheus (setting NW / high N) ----
  { name: 'Deneb', constellation: 'Cyg', raHours: 20.6905, decDeg: 45.2803, mag: 1.25, bv: 0.09 },
  { name: 'Sadr', constellation: 'Cyg', raHours: 20.3705, decDeg: 40.2567, mag: 2.23, bv: 0.68 },
  { name: 'Gienah Cygni', constellation: 'Cyg', raHours: 20.7702, decDeg: 33.9703, mag: 2.48, bv: 1.03 },
  { name: 'Fawaris', constellation: 'Cyg', raHours: 19.7496, decDeg: 45.1308, mag: 2.87, bv: -0.03 },
  { name: 'Alderamin', constellation: 'Cep', raHours: 21.3096, decDeg: 62.5856, mag: 2.45, bv: 0.22 },
  { name: 'Alfirk', constellation: 'Cep', raHours: 21.4777, decDeg: 70.5607, mag: 3.23, bv: -0.22 },
  { name: 'Errai', constellation: 'Cep', raHours: 23.6558, decDeg: 77.6323, mag: 3.21, bv: 1.03 },

  // ---- Lepus (below Orion) ----
  { name: 'Arneb', constellation: 'Lep', raHours: 5.5455, decDeg: -17.8223, mag: 2.58, bv: 0.21 },
  { name: 'Nihal', constellation: 'Lep', raHours: 5.4707, decDeg: -20.7594, mag: 2.84, bv: 0.82 },

  // ---- Draco (circumpolar north) ----
  { name: 'Eltanin', constellation: 'Dra', raHours: 17.9434, decDeg: 51.4889, mag: 2.24, bv: 1.52 },
  { name: 'Rastaban', constellation: 'Dra', raHours: 17.5072, decDeg: 52.3014, mag: 2.79, bv: 0.98 },
  { name: 'Thuban', constellation: 'Dra', raHours: 14.0731, decDeg: 64.3758, mag: 3.67, bv: -0.05 },

  // ---- Leo (rising east) ----
  { name: 'Regulus', constellation: 'Leo', raHours: 10.1395, decDeg: 11.9672, mag: 1.35, bv: -0.11 },
  { name: 'Algieba', constellation: 'Leo', raHours: 10.3329, decDeg: 19.8415, mag: 2.08, bv: 1.15 },
];

/**
 * Convert equatorial (RA hours, Dec deg) to local horizontal Cartesian vector
 * for New York City (40.7128° N) with South aligned to -Z (looking out over
 * the Atlantic Ocean), East to +X, North to +Z, West to -X, and Zenith to +Y.
 */
function raDecToLocalVec(
  raHours: number,
  decDeg: number,
  latDeg: number,
  lstHours: number
): THREE.Vector3 {
  const deg2rad = Math.PI / 180;
  const lat = latDeg * deg2rad;
  const dec = decDeg * deg2rad;
  const ha = ((lstHours - raHours) * 15) * deg2rad; // Hour angle in radians

  const sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(ha);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));

  const cosAlt = Math.max(1e-5, Math.cos(alt));
  const cosAz = (Math.sin(dec) - Math.sin(alt) * Math.sin(lat)) / (cosAlt * Math.cos(lat));
  let az = Math.acos(Math.max(-1, Math.min(1, cosAz)));
  if (Math.sin(ha) > 0) az = Math.PI * 2 - az; // Azimuth measured East from North (0=N, pi/2=E, pi=S, 3pi/2=W)

  // Map: North -> +Z, East -> +X, South -> -Z, West -> -X, Up -> +Y
  const horiz = Math.cos(alt);
  const x = horiz * Math.sin(az);
  const y = Math.sin(alt);
  const z = horiz * Math.cos(az);
  return new THREE.Vector3(x, y, z);
}

export interface ConstellationLabelAnchor {
  name: string;
  pos: THREE.Vector3;
}

const CONSTELLATION_EDGES: Array<[string, string]> = [
  // Orion
  ['Betelgeuse', 'Bellatrix'],
  ['Betelgeuse', 'Meissa'],
  ['Bellatrix', 'Meissa'],
  ['Betelgeuse', 'Alnitak'],
  ['Bellatrix', 'Mintaka'],
  ['Mintaka', 'Alnilam'],
  ['Alnilam', 'Alnitak'],
  ['Mintaka', 'Rigel'],
  ['Alnitak', 'Saiph'],
  ['Rigel', 'Saiph'],
  // Canis Major
  ['Sirius', 'Mirzam'],
  ['Sirius', 'Wezen'],
  ['Wezen', 'Adhara'],
  ['Wezen', 'Aludra'],
  ['Adhara', 'Furud'],
  // Taurus (V-shaped Hyades + horns)
  ['Aldebaran', 'Hyadum I'],
  ['Hyadum I', 'Hyadum II'],
  ['Hyadum II', 'Ain'],
  ['Aldebaran', 'Tianguan'],
  ['Ain', 'Elnath'],
  // Gemini
  ['Castor', 'Pollux'],
  ['Castor', 'Mebsuta'],
  ['Mebsuta', 'Tejat'],
  ['Tejat', 'Propus'],
  ['Pollux', 'Wasat'],
  ['Wasat', 'Alhena'],
  ['Alhena', 'Alzirr'],
  // Auriga (pentagon)
  ['Capella', 'Menkalinan'],
  ['Menkalinan', 'Mahasim'],
  ['Mahasim', 'Elnath'],
  ['Elnath', 'Hassaleh'],
  ['Hassaleh', 'Almaaz'],
  ['Almaaz', 'Capella'],
  // Perseus
  ['Mirfak', 'Gamma Persei'],
  ['Mirfak', 'Delta Persei'],
  ['Mirfak', 'Algol'],
  ['Delta Persei', 'Adid Australis'],
  ['Adid Australis', 'Atik'],
  // Cassiopeia (iconic W)
  ['Caph', 'Schedar'],
  ['Schedar', 'Tsih'],
  ['Tsih', 'Ruchbah'],
  ['Ruchbah', 'Segin'],
  // Ursa Major (Big Dipper)
  ['Dubhe', 'Merak'],
  ['Merak', 'Phecda'],
  ['Phecda', 'Megrez'],
  ['Megrez', 'Dubhe'],
  ['Megrez', 'Alioth'],
  ['Alioth', 'Mizar'],
  ['Mizar', 'Alkaid'],
  // Cygnus (Northern Cross)
  ['Deneb', 'Sadr'],
  ['Sadr', 'Gienah Cygni'],
  ['Sadr', 'Fawaris'],
];

const CONSTELLATION_LABEL_SPECS: Array<{ name: string; stars: string[]; yOffset?: number }> = [
  { name: 'ORION', stars: ['Betelgeuse', 'Rigel', 'Alnilam'], yOffset: 0.01 },
  { name: 'TAURUS', stars: ['Aldebaran', 'Ain', 'Elnath'], yOffset: 0.02 },
  { name: 'PLEIADES', stars: ['Alcyone', 'Atlas', 'Electra'], yOffset: 0.03 },
  { name: 'CANIS MAJOR', stars: ['Sirius', 'Mirzam', 'Wezen'], yOffset: 0.01 },
  { name: 'GEMINI', stars: ['Castor', 'Pollux', 'Wasat'], yOffset: 0.02 },
  { name: 'AURIGA', stars: ['Capella', 'Menkalinan', 'Mahasim'], yOffset: 0.02 },
  { name: 'PERSEUS', stars: ['Mirfak', 'Algol', 'Delta Persei'], yOffset: 0.02 },
  { name: 'CASSIOPEIA', stars: ['Caph', 'Schedar', 'Tsih', 'Ruchbah', 'Segin'], yOffset: 0.03 },
  { name: 'URSA MAJOR', stars: ['Dubhe', 'Merak', 'Alioth', 'Mizar'], yOffset: 0.02 },
  { name: 'POLARIS', stars: ['Polaris'], yOffset: 0.025 },
  { name: 'CYGNUS', stars: ['Deneb', 'Sadr', 'Gienah Cygni'], yOffset: 0.02 },
];

/**
 * Build a GPU-lightweight THREE.Points star dome containing real December NYC
 * constellations plus subtle faint field stars, optional hairline silver
 * constellation stick-figure lines, and label anchor vectors for Night Ink mode.
 */
export function createNYCConstellationField(radius = 232): {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
  lines: THREE.LineSegments;
  lineMaterial: THREE.LineBasicMaterial;
  labels: ConstellationLabelAnchor[];
} {
  const NYC_LAT = 40.7128;
  const DEC_EVENING_LST = 4.9; // ~10:30 PM EST on Dec 18 in New York

  const positions: number[] = [];
  const sizes: number[] = [];
  const alphas: number[] = [];
  const phases: number[] = [];
  const tints: number[] = [];
  const starPosByName = new Map<string, THREE.Vector3>();

  // Lift the celestial vault higher above the ocean horizon while preserving
  // each constellation's azimuth and recognizable shape.
  const liftVault = (dir: THREE.Vector3): THREE.Vector3 => {
    const alt = Math.asin(Math.max(-1, Math.min(1, dir.y)));
    const liftedAlt = Math.min(Math.PI * 0.495, alt * 0.74 + 0.28);
    const horizLen = Math.hypot(dir.x, dir.z) || 1;
    const newHoriz = Math.cos(liftedAlt);
    return new THREE.Vector3(
      (dir.x / horizLen) * newHoriz,
      Math.sin(liftedAlt),
      (dir.z / horizLen) * newHoriz
    );
  };

  // 1. Real catalog stars above the horizon
  for (let i = 0; i < NYC_WINTER_STARS.length; i++) {
    const s = NYC_WINTER_STARS[i];
    const rawDir = raDecToLocalVec(s.raHours, s.decDeg, NYC_LAT, DEC_EVENING_LST);
    if (rawDir.y < 0.04) continue; // below horizon
    const dir = liftVault(rawDir);

    const worldPos = dir.clone().multiplyScalar(radius);
    starPosByName.set(s.name, worldPos);
    positions.push(worldPos.x, worldPos.y, worldPos.z);

    // Finer pinpoint scale so constellations read as distant, high-altitude stars
    const magNorm = Math.max(0, Math.min(1, (4.6 - s.mag) / 6.0));
    const size = 2.5 + Math.pow(magNorm, 1.45) * 5.6;
    const alpha = 0.62 + Math.pow(magNorm, 0.85) * 0.36;

    sizes.push(size);
    alphas.push(alpha);
    phases.push((i * 1.6180339) % 6.28318);

    // Whisper-subtle spectral tint while staying faithful to monochrome Night Ink
    const bv = s.bv ?? 0.2;
    const warm = Math.max(0, Math.min(1, (bv - 0.5) / 1.4));
    const cool = Math.max(0, Math.min(1, (-bv) / 0.3));
    const r = 0.94 + warm * 0.06 - cool * 0.07;
    const g = 0.95 + warm * 0.01 - cool * 0.02;
    const b = 0.97 - warm * 0.11 + cool * 0.03;
    tints.push(r, g, b);
  }

  // 2. Deterministic crisp background starfield across the upper hemisphere
  // so Night Ink feels like a lush dark-shore sky while catalog constellations stay dominant
  let seed = 194611;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 950; i++) {
    const u = rnd();
    const v = rnd();
    const theta = u * Math.PI * 2;
    const y = 0.14 + Math.pow(v, 0.82) * 0.86;
    const horiz = Math.sqrt(Math.max(0, 1 - y * y));
    const x = horiz * Math.cos(theta);
    const z = horiz * Math.sin(theta);

    const sparkle = Math.pow(rnd(), 2.3);
    positions.push(x * radius, y * radius, z * radius);
    sizes.push(1.05 + sparkle * 1.65);
    alphas.push(0.20 + sparkle * 0.38);
    phases.push(rnd() * Math.PI * 2);
    tints.push(0.92 + rnd() * 0.06, 0.93 + rnd() * 0.05, 0.96 + rnd() * 0.04);
  }

  // 3. Delicate winter Milky Way band sweeping through Cassiopeia -> Perseus -> Auriga -> Gemini/Orion -> Canis Major
  const mwBasisU = new THREE.Vector3(0.42, 0.58, -0.70).normalize();
  const mwBasisV = new THREE.Vector3(-0.76, 0.64, 0.12).normalize();
  const mwNormal = new THREE.Vector3().crossVectors(mwBasisU, mwBasisV).normalize();
  for (let i = 0; i < 420; i++) {
    const ang = rnd() * Math.PI * 2;
    const spread = (rnd() + rnd() + rnd() - 1.5) * 0.18;
    const rawDir = new THREE.Vector3()
      .addScaledVector(mwBasisU, Math.cos(ang))
      .addScaledVector(mwBasisV, Math.sin(ang))
      .addScaledVector(mwNormal, spread)
      .normalize();
    if (rawDir.y < 0.04) continue;
    const dir = liftVault(rawDir);

    const sparkle = Math.pow(rnd(), 2.6);
    positions.push(dir.x * radius, dir.y * radius, dir.z * radius);
    sizes.push(0.9 + sparkle * 1.45);
    alphas.push(0.14 + sparkle * 0.28);
    phases.push(rnd() * Math.PI * 2);
    tints.push(0.90, 0.92, 0.98);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
  geometry.setAttribute('aAlpha', new THREE.Float32BufferAttribute(alphas, 1));
  geometry.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
  geometry.setAttribute('aTint', new THREE.Float32BufferAttribute(tints, 3));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uMoon: { value: 0.0 },
      uTime: { value: 0.0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aAlpha;
      attribute float aPhase;
      attribute vec3 aTint;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;
      varying vec3 vTint;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        float twinkle = 0.84 + 0.16 * sin(uTime * (1.25 + fract(aPhase) * 1.6) + aPhase * 7.0);
        // Atmospheric horizon dimming so low sky stays clear and deep
        float horizonFade = smoothstep(0.14, 0.30, normalize(position).y);
        vAlpha = aAlpha * twinkle * horizonFade;
        vTint = aTint;
        gl_PointSize = aSize * uPixelRatio;
      }
    `,
    fragmentShader: `
      uniform float uMoon;
      varying float vAlpha;
      varying vec3 vTint;
      void main() {
        if (uMoon < 0.02) discard;
        vec2 c = gl_PointCoord - 0.5;
        float r = length(c);
        if (r > 0.5) discard;
        // Crisp distant pinpoint core with subtle optical halo
        float core = exp(-r * r * 38.0);
        float halo = exp(-r * r * 9.0) * 0.24;
        float a = (core + halo) * vAlpha * uMoon;
        gl_FragColor = vec4(vTint, a);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;

  // 3. Delicate hairline silver constellation stick-figure lines
  const linePositions: number[] = [];
  for (const [aName, bName] of CONSTELLATION_EDGES) {
    const a = starPosByName.get(aName);
    const b = starPosByName.get(bName);
    if (!a || !b) continue;
    linePositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
  }
  const lineGeometry = new THREE.BufferGeometry();
  lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  const lineMaterial = new THREE.LineBasicMaterial({
    color: 0xdbe2f0,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
  lines.frustumCulled = false;
  lines.visible = false;

  // 4. Label anchor positions for each visible constellation
  const labels: ConstellationLabelAnchor[] = [];
  for (const spec of CONSTELLATION_LABEL_SPECS) {
    const sum = new THREE.Vector3();
    let count = 0;
    for (const sName of spec.stars) {
      const p = starPosByName.get(sName);
      if (p) {
        sum.add(p);
        count++;
      }
    }
    if (count > 0) {
      const center = sum.divideScalar(count).normalize();
      if (spec.yOffset) center.y = Math.min(0.98, center.y + spec.yOffset);
      center.normalize().multiplyScalar(radius);
      labels.push({ name: spec.name, pos: center });
    }
  }

  return { points, material, lines, lineMaterial, labels };
}
