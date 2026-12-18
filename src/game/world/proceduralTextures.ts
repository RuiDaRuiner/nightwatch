import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  renderer: THREE.WebGLRenderer,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
  pixelated = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  if (pixelated) {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Converts a grayscale height canvas into a seamless wrapping tangent-space normal canvas.
 */
function heightToNormalCanvas(src: HTMLCanvasElement, strength = 2.2): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const srcCtx = src.getContext('2d')!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;
  const [outCanvas, outCtx] = createCanvas(w, h);
  const outImg = outCtx.createImageData(w, h);
  const out = outImg.data;

  const sampleLuma = (x: number, y: number): number => {
    const wx = (x + w) % w;
    const wy = (y + h) % h;
    return srcData[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sampleLuma(x - 1, y - 1);
      const t = sampleLuma(x, y - 1);
      const tr = sampleLuma(x + 1, y - 1);
      const l = sampleLuma(x - 1, y);
      const r = sampleLuma(x + 1, y);
      const bl = sampleLuma(x - 1, y + 1);
      const b = sampleLuma(x, y + 1);
      const br = sampleLuma(x + 1, y + 1);

      const dx = tr + 2 * r + br - (tl + 2 * l + bl);
      const dy = bl + 2 * b + br - (tl + 2 * t + tr);

      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * w + x) * 4;
      out[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

export interface OfficeTextureSet {
  carpetColor: THREE.CanvasTexture;
  carpetBump: THREE.CanvasTexture;
  carpetNormal: THREE.CanvasTexture;
  carpetRoughness: THREE.CanvasTexture;
  pantryTileColor: THREE.CanvasTexture;
  pantryTileNormal: THREE.CanvasTexture;
  pantryTileRoughness: THREE.CanvasTexture;
  vaultFloorColor: THREE.CanvasTexture;
  vaultFloorBump: THREE.CanvasTexture;
  vaultFloorNormal: THREE.CanvasTexture;
  wallColor: THREE.CanvasTexture;
  wallNormal: THREE.CanvasTexture;
  wallAccentColor: THREE.CanvasTexture;
  wallAccentNormal: THREE.CanvasTexture;
  woodDeskColor: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  woodNormal: THREE.CanvasTexture;
  woodRoughness: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  fabricNormal: THREE.CanvasTexture;
  metalRoughness: THREE.CanvasTexture;
  crtScreenTexture: THREE.CanvasTexture;
  crtSecondaryTexture: THREE.CanvasTexture;
  execScreenTexture: THREE.CanvasTexture;
  serverDiagTexture: THREE.CanvasTexture;
  whiteboardTexture: THREE.CanvasTexture;
  corkboardTexture: THREE.CanvasTexture;
  lobbySignTexture: THREE.CanvasTexture;
  serverRackFrontTexture: THREE.CanvasTexture;
  cautionStripeTexture: THREE.CanvasTexture;
  teamPhotoWallTexture: THREE.CanvasTexture;
  safetyPosterTexture: THREE.CanvasTexture;
  execCharterTexture: THREE.CanvasTexture;
  wallClockTexture: THREE.CanvasTexture;
  skylineNightTexture: THREE.CanvasTexture;
  contactShadowTexture: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralOfficeTextures(
  renderer: THREE.WebGLRenderer,
): OfficeTextureSet {
  // -------------------------------------------------------------------------
  // 1. MULTI-TILE CORPORATE CARPET (Color + Height/Bump + Normal + Roughness)
  // Breaks repetitive grid with 4x4 subtle tone shifts, loop weave & wear paths
  // -------------------------------------------------------------------------
  const [carpetC, cCtx] = createCanvas(512, 512);
  const [carpetB, bCtx] = createCanvas(512, 512);
  const [carpetR, crCtx] = createCanvas(512, 512);

  cCtx.fillStyle = '#232a35';
  cCtx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);
  crCtx.fillStyle = '#ececec';
  crCtx.fillRect(0, 0, 512, 512);

  const tileSize = 128;
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const horiz = (tx + ty) % 2 === 0;
      const ox = tx * tileSize;
      const oy = ty * tileSize;
      const tileTone = ((tx * 7 + ty * 13) % 5) - 2;
      const baseRgb = 35 + tileTone * 2;
      cCtx.fillStyle = `rgb(${baseRgb}, ${baseRgb + 6}, ${baseRgb + 15})`;
      cCtx.fillRect(ox, oy, tileSize, tileSize);

      // Subtle traffic sheen variation on roughness map
      const rBase = 232 + tileTone * 4;
      crCtx.fillStyle = `rgb(${rBase},${rBase},${rBase})`;
      crCtx.fillRect(ox, oy, tileSize, tileSize);

      for (let y = 0; y < tileSize; y += 4) {
        for (let x = 0; x < tileSize; x += 4) {
          const n = ((x * 37 + y * 17 + tx * 19 + ty * 23) % 15) - 7;
          const stripe = horiz ? ((y / 4) % 2 === 0 ? 3 : -2) : ((x / 4) % 2 === 0 ? 3 : -2);
          const tone = Math.max(24, Math.min(62, baseRgb + Math.floor(n * 0.65) + stripe));
          cCtx.fillStyle = `rgb(${tone}, ${tone + 6}, ${tone + 15})`;
          cCtx.fillRect(ox + x, oy + y, 3, 3);

          const hVal = Math.max(45, Math.min(220, 128 + stripe * 7 + n * 2));
          bCtx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
          bCtx.fillRect(ox + x, oy + y, 3, 3);

          const rVal = Math.max(195, Math.min(252, rBase - stripe * 3 + n));
          crCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
          crCtx.fillRect(ox + x, oy + y, 3, 3);
        }
      }

      // Clean tile seams
      cCtx.strokeStyle = 'rgba(10, 14, 21, 0.45)';
      cCtx.lineWidth = 2;
      cCtx.strokeRect(ox + 1, oy + 1, tileSize - 2, tileSize - 2);
      bCtx.strokeStyle = '#363636';
      bCtx.lineWidth = 2;
      bCtx.strokeRect(ox + 1, oy + 1, tileSize - 2, tileSize - 2);
    }
  }
  const carpetColor = configureTexture(carpetC, renderer, true, 6, 3.5, false);
  const carpetBump = configureTexture(carpetB, renderer, false, 6, 3.5, false);
  const carpetNormal = configureTexture(
    heightToNormalCanvas(carpetB, 2.0),
    renderer,
    false,
    6,
    3.5,
    false,
  );
  const carpetRoughness = configureTexture(carpetR, renderer, false, 6, 3.5, false);

  // -------------------------------------------------------------------------
  // 2. PANTRY MATTE/SATIN CERAMIC TILE (Color + Normal + Roughness)
  // Glossy ceramic centers vs matte recessed grout
  // -------------------------------------------------------------------------
  const [tileC, tCtx] = createCanvas(256, 256);
  const [tileH, thCtx] = createCanvas(256, 256);
  const [tileR, trCtx] = createCanvas(256, 256);

  tCtx.fillStyle = '#252a30';
  tCtx.fillRect(0, 0, 256, 256);
  thCtx.fillStyle = '#3a3a3a';
  thCtx.fillRect(0, 0, 256, 256);
  trCtx.fillStyle = '#ebebeb'; // Chalky grout roughness
  trCtx.fillRect(0, 0, 256, 256);

  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const alt = (tx + ty) % 2 === 0;
      const tone = ((tx * 11 + ty * 7) % 5) - 2;
      const r = (alt ? 77 : 65) + tone * 2;
      const g = (alt ? 85 : 73) + tone * 2;
      const b = (alt ? 94 : 81) + tone * 2;
      tCtx.fillStyle = `rgb(${r},${g},${b})`;
      tCtx.fillRect(tx * 64 + 3, ty * 64 + 3, 58, 58);

      tCtx.strokeStyle = 'rgba(255,255,255,0.08)';
      tCtx.lineWidth = 1;
      tCtx.strokeRect(tx * 64 + 4, ty * 64 + 4, 56, 56);

      thCtx.fillStyle = '#d4d4d4';
      thCtx.fillRect(tx * 64 + 3, ty * 64 + 3, 58, 58);
      thCtx.strokeStyle = '#a0a0a0';
      thCtx.lineWidth = 2;
      thCtx.strokeRect(tx * 64 + 3, ty * 64 + 3, 58, 58);

      const tileRough = 86 + tone * 5; // Satin ceramic reflection
      trCtx.fillStyle = `rgb(${tileRough},${tileRough},${tileRough})`;
      trCtx.fillRect(tx * 64 + 3, ty * 64 + 3, 58, 58);
    }
  }
  for (let i = 0; i < 650; i++) {
    const px = (i * 73) % 256;
    const py = (i * 139) % 256;
    tCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(15,20,25,0.08)';
    tCtx.fillRect(px, py, 2, 2);
  }
  const pantryTileColor = configureTexture(tileC, renderer, true, 3, 3, false);
  const pantryTileNormal = configureTexture(
    heightToNormalCanvas(tileH, 2.4),
    renderer,
    false,
    3,
    3,
    false,
  );
  const pantryTileRoughness = configureTexture(tileR, renderer, false, 3, 3, false);

  // -------------------------------------------------------------------------
  // 2B. SERVER VAULT RAISED ANTI-STATIC FLOOR (Color + Bump + Normal)
  // -------------------------------------------------------------------------
  const [vaultC, vCtx] = createCanvas(256, 256);
  const [vaultB, vbCtx] = createCanvas(256, 256);
  vCtx.fillStyle = '#161c25';
  vCtx.fillRect(0, 0, 256, 256);
  vbCtx.fillStyle = '#383838';
  vbCtx.fillRect(0, 0, 256, 256);

  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const ox = tx * 128;
      const oy = ty * 128;
      vCtx.fillStyle = (tx + ty) % 2 === 0 ? '#202836' : '#1b222e';
      vCtx.fillRect(ox + 2, oy + 2, 124, 124);
      vCtx.strokeStyle = '#334155';
      vCtx.lineWidth = 1;
      vCtx.strokeRect(ox + 4, oy + 4, 120, 120);

      vbCtx.fillStyle = '#b4b4b4';
      vbCtx.fillRect(ox + 3, oy + 3, 122, 122);

      // Corner hex bolts
      vCtx.fillStyle = '#64748b';
      vbCtx.fillStyle = '#e5e5e5';
      [
        [8, 8],
        [116, 8],
        [8, 116],
        [116, 116],
      ].forEach(([bx, by]) => {
        vCtx.fillRect(ox + bx, oy + by, 4, 4);
        vbCtx.fillRect(ox + bx, oy + by, 4, 4);
      });

      // Airflow vent grille holes on alternating tiles
      if ((tx + ty) % 2 === 1) {
        vCtx.fillStyle = '#0a0f16';
        vbCtx.fillStyle = '#242424';
        for (let py = 30; py < 98; py += 10) {
          for (let px = 30; px < 98; px += 10) {
            vCtx.fillRect(ox + px, oy + py, 4, 4);
            vbCtx.fillRect(ox + px, oy + py, 4, 4);
          }
        }
      }
    }
  }
  const vaultFloorColor = configureTexture(vaultC, renderer, true, 3, 3, false);
  const vaultFloorBump = configureTexture(vaultB, renderer, false, 3, 3, false);
  const vaultFloorNormal = configureTexture(
    heightToNormalCanvas(vaultB, 2.6),
    renderer,
    false,
    3,
    3,
    false,
  );

  // -------------------------------------------------------------------------
  // 3. ARCHITECTURAL WALLS + PLASTER NORMAL & ACOUSTIC WALNUT SLAT PANEL
  // -------------------------------------------------------------------------
  const [wallC, wCtx] = createCanvas(512, 256);
  const [wallH, whCtx] = createCanvas(512, 256);

  wCtx.fillStyle = '#5a6370';
  wCtx.fillRect(0, 0, 512, 256);
  whCtx.fillStyle = '#909090';
  whCtx.fillRect(0, 0, 512, 256);

  const grad = wCtx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(15, 20, 28, 0.32)');
  grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.06)');
  grad.addColorStop(0.86, 'rgba(15, 20, 28, 0.14)');
  grad.addColorStop(1, 'rgba(10, 12, 18, 0.42)');
  wCtx.fillStyle = grad;
  wCtx.fillRect(0, 0, 512, 256);

  for (let i = 0; i < 1600; i++) {
    const px = (i * 97) % 512;
    const py = (i * 61) % 220;
    const light = i % 2 === 0;
    wCtx.fillStyle = light ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.03)';
    wCtx.fillRect(px, py, 2, 2);
    whCtx.fillStyle = light ? '#9a9a9a' : '#868686';
    whCtx.fillRect(px, py, 2, 2);
  }
  wCtx.strokeStyle = 'rgba(22, 28, 36, 0.34)';
  wCtx.lineWidth = 2;
  whCtx.strokeStyle = '#525252';
  whCtx.lineWidth = 2;
  for (let x = 128; x < 512; x += 128) {
    wCtx.beginPath();
    wCtx.moveTo(x, 0);
    wCtx.lineTo(x, 224);
    wCtx.stroke();
    whCtx.beginPath();
    whCtx.moveTo(x, 0);
    whCtx.lineTo(x, 224);
    whCtx.stroke();
  }
  // Chair rail + skirting baseboard relief
  wCtx.fillStyle = '#333b46';
  wCtx.fillRect(0, 168, 512, 7);
  wCtx.fillStyle = '#1f252e';
  wCtx.fillRect(0, 224, 512, 32);

  whCtx.fillStyle = '#bdbdbd';
  whCtx.fillRect(0, 168, 512, 7);
  whCtx.fillStyle = '#c8c8c8';
  whCtx.fillRect(0, 224, 512, 32);

  const wallColor = configureTexture(wallC, renderer, true, 2, 1, false);
  const wallNormal = configureTexture(heightToNormalCanvas(wallH, 2.0), renderer, false, 2, 1, false);

  // 3B. Deep Navy / Walnut-slat Acoustic Accent Wall + 3D relief Normal
  const [wallAccC, waCtx] = createCanvas(512, 256);
  const [wallAccH, wahCtx] = createCanvas(512, 256);
  waCtx.fillStyle = '#1e2837';
  waCtx.fillRect(0, 0, 512, 256);
  wahCtx.fillStyle = '#343434';
  wahCtx.fillRect(0, 0, 512, 256);

  for (let x = 0; x < 512; x += 16) {
    waCtx.fillStyle = x % 32 === 0 ? '#313e52' : '#2a3648';
    waCtx.fillRect(x + 2, 12, 10, 206);
    waCtx.fillStyle = '#111722';
    waCtx.fillRect(x + 12, 12, 4, 206);

    wahCtx.fillStyle = '#d8d8d8';
    wahCtx.fillRect(x + 2, 12, 10, 206);
  }
  waCtx.fillStyle = '#19202b';
  waCtx.fillRect(0, 0, 512, 14);
  waCtx.fillRect(0, 222, 512, 34);
  wahCtx.fillStyle = '#909090';
  wahCtx.fillRect(0, 0, 512, 14);
  wahCtx.fillRect(0, 222, 512, 34);

  const wallAccentColor = configureTexture(wallAccC, renderer, true, 2, 1, false);
  const wallAccentNormal = configureTexture(
    heightToNormalCanvas(wallAccH, 3.0),
    renderer,
    false,
    2,
    1,
    false,
  );

  // -------------------------------------------------------------------------
  // 4. RICH WALNUT WOOD DESK TEXTURE + NORMAL + ROUGHNESS
  // -------------------------------------------------------------------------
  const [woodC, wdCtx] = createCanvas(256, 256);
  const [woodB, wb2Ctx] = createCanvas(256, 256);
  const [woodR, wrCtx] = createCanvas(256, 256);

  wdCtx.fillStyle = '#5c4433';
  wdCtx.fillRect(0, 0, 256, 256);
  wb2Ctx.fillStyle = '#808080';
  wb2Ctx.fillRect(0, 0, 256, 256);
  wrCtx.fillStyle = '#929292';
  wrCtx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 2) {
    const wave = Math.sin(y * 0.14) * 6 + Math.cos(y * 0.05) * 4;
    const tone = ((y * 19) % 12) - 6 + Math.round(wave);
    wdCtx.fillStyle = `rgb(${96 + tone}, ${70 + Math.round(tone * 0.8)}, ${52 + Math.round(tone * 0.6)})`;
    wdCtx.fillRect(0, y, 256, 2);

    const v = 128 + Math.round(Math.sin(y * 0.22) * 16 + (((y * 17) % 12) - 6));
    wb2Ctx.fillStyle = `rgb(${v},${v},${v})`;
    wb2Ctx.fillRect(0, y, 256, 2);

    const rv = Math.max(96, Math.min(185, 138 - tone * 3));
    wrCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    wrCtx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 48; i++) {
    const rx = (i * 53) % 240;
    const ry = (i * 37) % 250;
    wdCtx.fillStyle = 'rgba(42, 28, 18, 0.24)';
    wdCtx.fillRect(rx, ry, 28 + (i % 24), 2);
  }
  const woodDeskColor = configureTexture(woodC, renderer, true, 1, 1, false);
  const woodBump = configureTexture(woodB, renderer, false, 1, 1, false);
  const woodNormal = configureTexture(heightToNormalCanvas(woodB, 1.8), renderer, false, 1, 1, false);
  const woodRoughness = configureTexture(woodR, renderer, false, 1, 1, false);

  // 4B. Fine Twill Fabric Height + Tangent Normal (for clothing, chairs, sofas)
  const [fabC, fabCtx] = createCanvas(128, 128);
  fabCtx.fillStyle = '#808080';
  fabCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const diag = (x + y) % 6 === 0 ? 24 : (x + y) % 6 === 2 ? -18 : 4;
      const v = 128 + diag;
      fabCtx.fillStyle = `rgb(${v},${v},${v})`;
      fabCtx.fillRect(x, y, 2, 2);
    }
  }
  const fabricBump = configureTexture(fabC, renderer, false, 3, 3, false);
  const fabricNormal = configureTexture(heightToNormalCanvas(fabC, 1.7), renderer, false, 3, 3, false);

  // 4C. Anisotropic Brushed Metal Roughness Map
  const [metR, mrCtx] = createCanvas(128, 128);
  mrCtx.fillStyle = '#505050';
  mrCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y++) {
    const streak = ((y * 29) % 30) - 15;
    const v = Math.max(40, Math.min(130, 74 + streak));
    mrCtx.fillStyle = `rgb(${v},${v},${v})`;
    mrCtx.fillRect(0, y, 128, 1);
  }
  const metalRoughness = configureTexture(metR, renderer, false, 2, 2, false);

  // -------------------------------------------------------------------------
  // 5. MONITOR SCREENS (SIEM, NetFlow, Executive Governance, Diagnostics)
  // -------------------------------------------------------------------------
  const [crtC, crtCtx] = createCanvas(256, 192);
  crtCtx.fillStyle = '#061317';
  crtCtx.fillRect(0, 0, 256, 192);
  crtCtx.fillStyle = '#0d2b33';
  crtCtx.fillRect(0, 0, 256, 22);
  crtCtx.fillStyle = '#38bdf8';
  crtCtx.font = 'bold 10px monospace';
  crtCtx.fillText('NIGHTWATCH // ASTERION SIEM', 10, 15);
  crtCtx.strokeStyle = '#164e63';
  crtCtx.lineWidth = 2;
  crtCtx.strokeRect(10, 30, 144, 86);
  crtCtx.strokeRect(162, 30, 84, 86);
  crtCtx.strokeRect(10, 124, 236, 56);
  crtCtx.fillStyle = '#f59e0b';
  crtCtx.fillRect(18, 42, 118, 7);
  crtCtx.fillStyle = '#2dd4bf';
  crtCtx.fillRect(18, 58, 96, 5);
  crtCtx.fillRect(18, 70, 112, 5);
  crtCtx.fillRect(18, 82, 82, 5);
  crtCtx.fillStyle = '#38bdf8';
  crtCtx.fillRect(18, 94, 102, 5);
  for (let i = 0; i < 5; i++) {
    crtCtx.fillStyle = i === 1 ? '#f59e0b' : '#10b981';
    crtCtx.fillRect(172, 42 + i * 14, 58 - i * 6, 7);
  }
  crtCtx.strokeStyle = '#34d399';
  crtCtx.lineWidth = 1.5;
  crtCtx.beginPath();
  for (let x = 18; x < 238; x += 6) {
    const y = 152 + Math.sin(x * 0.24) * 14 + Math.cos(x * 0.11) * 5;
    if (x === 18) crtCtx.moveTo(x, y);
    else crtCtx.lineTo(x, y);
  }
  crtCtx.stroke();
  crtCtx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 0; y < 192; y += 3) {
    crtCtx.fillRect(0, y, 256, 1);
  }
  const crtScreenTexture = configureTexture(crtC, renderer, true, 1, 1, false);

  const [crt2C, crt2Ctx] = createCanvas(256, 192);
  crt2Ctx.fillStyle = '#08111b';
  crt2Ctx.fillRect(0, 0, 256, 192);
  crt2Ctx.fillStyle = '#13243a';
  crt2Ctx.fillRect(0, 0, 256, 20);
  crt2Ctx.fillStyle = '#93c5fd';
  crt2Ctx.font = 'bold 9px monospace';
  crt2Ctx.fillText('NETFLOW TOPOLOGY // GW-02', 10, 14);
  crt2Ctx.strokeStyle = '#1e40af';
  crt2Ctx.lineWidth = 1.5;
  const nodes = [
    [60, 62],
    [128, 48],
    [194, 72],
    [82, 118],
    [166, 126],
  ];
  for (let i = 0; i < nodes.length; i++) {
    const [nx, ny] = nodes[i];
    const [nx2, ny2] = nodes[(i + 1) % nodes.length];
    crt2Ctx.beginPath();
    crt2Ctx.moveTo(nx, ny);
    crt2Ctx.lineTo(nx2, ny2);
    crt2Ctx.stroke();
  }
  for (let i = 0; i < nodes.length; i++) {
    const [nx, ny] = nodes[i];
    crt2Ctx.fillStyle = i === 2 ? '#f59e0b' : '#38bdf8';
    crt2Ctx.fillRect(nx - 6, ny - 6, 12, 12);
  }
  for (let r = 0; r < 4; r++) {
    crt2Ctx.fillStyle = r === 0 ? '#60a5fa' : '#334155';
    crt2Ctx.fillRect(14, 144 + r * 10, 224 - r * 28, 5);
  }
  const crtSecondaryTexture = configureTexture(crt2C, renderer, true, 1, 1, false);

  const [execC, execCtx] = createCanvas(256, 192);
  execCtx.fillStyle = '#0c1220';
  execCtx.fillRect(0, 0, 256, 192);
  execCtx.fillStyle = '#1e293b';
  execCtx.fillRect(0, 0, 256, 22);
  execCtx.fillStyle = '#fbbf24';
  execCtx.font = 'bold 10px monospace';
  execCtx.fillText('ASTERION EXECUTIVE POSTURE', 10, 15);
  execCtx.strokeStyle = '#334155';
  execCtx.strokeRect(12, 34, 72, 62);
  execCtx.strokeRect(92, 34, 72, 62);
  execCtx.strokeRect(172, 34, 72, 62);
  execCtx.fillStyle = '#34d399';
  execCtx.font = 'bold 16px monospace';
  execCtx.fillText('94%', 30, 72);
  execCtx.fillStyle = '#38bdf8';
  execCtx.fillText('SLA', 110, 72);
  execCtx.fillStyle = '#fbbf24';
  execCtx.fillText('LOW', 190, 72);
  const bars = [48, 62, 54, 72, 68, 84, 78, 90];
  bars.forEach((h, i) => {
    execCtx.fillStyle = i > 5 ? '#38bdf8' : '#64748b';
    execCtx.fillRect(18 + i * 28, 174 - h * 0.65, 18, h * 0.65);
  });
  const execScreenTexture = configureTexture(execC, renderer, true, 1, 1, false);

  const [srvC, srvCtx] = createCanvas(256, 192);
  srvCtx.fillStyle = '#05120e';
  srvCtx.fillRect(0, 0, 256, 192);
  srvCtx.fillStyle = '#0d2e24';
  srvCtx.fillRect(0, 0, 256, 22);
  srvCtx.fillStyle = '#34d399';
  srvCtx.font = 'bold 10px monospace';
  srvCtx.fillText('VAULT RACK DIAGNOSTICS', 10, 15);
  for (let row = 0; row < 6; row++) {
    srvCtx.fillStyle = '#0f241e';
    srvCtx.fillRect(12, 34 + row * 24, 232, 18);
    srvCtx.fillStyle = row === 3 ? '#f59e0b' : '#10b981';
    srvCtx.fillRect(18, 39 + row * 24, 8, 8);
    srvCtx.fillStyle = '#6ee7b7';
    srvCtx.fillRect(34, 41 + row * 24, 110 + (row % 3) * 26, 4);
  }
  const serverDiagTexture = configureTexture(srvC, renderer, true, 1, 1, false);

  // -------------------------------------------------------------------------
  // 6. ENVIRONMENTAL SIGNAGE, BOARDS, PHOTOS, CHARTER ART & CLOCK
  // -------------------------------------------------------------------------
  const [wbC, wbCtx] = createCanvas(512, 320);
  wbCtx.fillStyle = '#dde3e9';
  wbCtx.fillRect(0, 0, 512, 320);
  wbCtx.strokeStyle = '#94a3b8';
  wbCtx.lineWidth = 3;
  wbCtx.strokeRect(10, 10, 492, 300);
  wbCtx.fillStyle = '#0f172a';
  wbCtx.font = 'bold 20px monospace';
  wbCtx.fillText('NIGHT SHIFT BRIEFING // SOC OPS', 24, 42);
  wbCtx.fillStyle = '#334155';
  wbCtx.font = '15px monospace';
  wbCtx.fillText('- VPN GW-02 scheduled window @ 01:00', 24, 82);
  wbCtx.fillText('- Finance endpoints patched last cycle', 24, 110);
  wbCtx.fillText('- Verify backup vaults in West Wing', 24, 138);
  wbCtx.fillStyle = '#b45309';
  wbCtx.font = 'bold 15px monospace';
  wbCtx.fillText('! Escalate verified IOC anomalies', 24, 182);
  wbCtx.strokeStyle = '#1d4ed8';
  wbCtx.lineWidth = 2;
  wbCtx.strokeRect(320, 175, 152, 108);
  wbCtx.strokeRect(338, 194, 42, 26);
  wbCtx.strokeRect(410, 234, 42, 26);
  wbCtx.beginPath();
  wbCtx.moveTo(380, 207);
  wbCtx.lineTo(410, 247);
  wbCtx.stroke();
  wbCtx.fillStyle = '#fde047';
  wbCtx.fillRect(28, 224, 72, 68);
  wbCtx.fillStyle = '#93c5fd';
  wbCtx.fillRect(116, 230, 68, 62);
  wbCtx.fillStyle = '#1e293b';
  wbCtx.font = '11px monospace';
  wbCtx.fillText('COFFEE', 40, 250);
  wbCtx.fillText('FILTER', 40, 266);
  wbCtx.fillText('OK!', 46, 282);
  const whiteboardTexture = configureTexture(wbC, renderer, true, 1, 1, false);

  const [corkC, corkCtx] = createCanvas(256, 192);
  corkCtx.fillStyle = '#8b6542';
  corkCtx.fillRect(0, 0, 256, 192);
  for (let i = 0; i < 650; i++) {
    corkCtx.fillStyle = i % 2 === 0 ? 'rgba(55,35,18,0.18)' : 'rgba(220,185,140,0.14)';
    corkCtx.fillRect((i * 47) % 256, (i * 83) % 192, 2, 2);
  }
  corkCtx.fillStyle = '#f8fafc';
  corkCtx.fillRect(18, 20, 96, 112);
  corkCtx.fillStyle = '#fef08a';
  corkCtx.fillRect(130, 26, 102, 74);
  corkCtx.fillStyle = '#bae6fd';
  corkCtx.fillRect(138, 112, 86, 60);
  corkCtx.fillStyle = '#dc2626';
  corkCtx.fillRect(62, 24, 8, 8);
  corkCtx.fillRect(178, 30, 8, 8);
  corkCtx.fillStyle = '#1e293b';
  corkCtx.font = 'bold 9px monospace';
  corkCtx.fillText('SHIFT ROSTER', 26, 42);
  corkCtx.fillText('NO TAILGATE', 142, 48);
  const corkboardTexture = configureTexture(corkC, renderer, true, 1, 1, false);

  const [signC, signCtx] = createCanvas(512, 160);
  signCtx.fillStyle = '#0f172a';
  signCtx.fillRect(0, 0, 512, 160);
  signCtx.strokeStyle = '#38bdf8';
  signCtx.lineWidth = 4;
  signCtx.strokeRect(8, 8, 496, 144);
  signCtx.fillStyle = '#38bdf8';
  signCtx.beginPath();
  signCtx.moveTo(46, 36);
  signCtx.lineTo(76, 116);
  signCtx.lineTo(60, 116);
  signCtx.lineTo(46, 76);
  signCtx.lineTo(32, 116);
  signCtx.lineTo(16, 116);
  signCtx.closePath();
  signCtx.fill();
  signCtx.fillStyle = '#e2e8f0';
  signCtx.font = 'bold 30px sans-serif';
  signCtx.fillText('ASTERION TECHNOLOGIES', 96, 76);
  signCtx.fillStyle = '#94a3b8';
  signCtx.font = 'bold 16px monospace';
  signCtx.fillText('NIGHTWATCH SECURITY OPERATIONS', 98, 112);
  const lobbySignTexture = configureTexture(signC, renderer, true, 1, 1, false);

  const [rackC, rkCtx] = createCanvas(256, 512);
  rkCtx.fillStyle = '#151921';
  rkCtx.fillRect(0, 0, 256, 512);
  rkCtx.strokeStyle = '#2d3645';
  rkCtx.lineWidth = 6;
  rkCtx.strokeRect(6, 6, 244, 500);
  // Asset tag header plate
  rkCtx.fillStyle = '#0f172a';
  rkCtx.fillRect(20, 12, 216, 14);
  rkCtx.fillStyle = '#38bdf8';
  rkCtx.font = 'bold 9px monospace';
  rkCtx.fillText('ASTERION // NODE-CORE RACK', 26, 22);
  for (let u = 0; u < 11; u++) {
    const uy = 38 + u * 42;
    rkCtx.fillStyle = '#1c222d';
    rkCtx.fillRect(20, uy, 216, 35);
    rkCtx.fillStyle = '#0c1016';
    for (let px = 28; px < 192; px += 6) {
      for (let py = uy + 6; py < uy + 29; py += 6) {
        rkCtx.fillRect(px, py, 3, 3);
      }
    }
    rkCtx.fillStyle = u % 4 === 1 ? '#f59e0b' : '#10b981';
    rkCtx.fillRect(206, uy + 10, 8, 5);
    rkCtx.fillStyle = '#38bdf8';
    rkCtx.fillRect(218, uy + 10, 8, 5);
  }
  const serverRackFrontTexture = configureTexture(rackC, renderer, true, 1, 1, false);

  const [hazC, hCtx] = createCanvas(128, 128);
  hCtx.fillStyle = '#1e242d';
  hCtx.fillRect(0, 0, 128, 128);
  hCtx.fillStyle = '#d97706';
  for (let x = -128; x < 256; x += 32) {
    hCtx.beginPath();
    hCtx.moveTo(x, 0);
    hCtx.lineTo(x + 16, 0);
    hCtx.lineTo(x + 144, 128);
    hCtx.lineTo(x + 128, 128);
    hCtx.closePath();
    hCtx.fill();
  }
  const cautionStripeTexture = configureTexture(hazC, renderer, true, 8, 1, false);

  // 6F. Employee Roster Portrait Wall Gallery (North Corridor / Lobby)
  const [empC, empCtx] = createCanvas(512, 256);
  empCtx.fillStyle = '#151c26';
  empCtx.fillRect(0, 0, 512, 256);
  empCtx.strokeStyle = '#334155';
  empCtx.lineWidth = 4;
  empCtx.strokeRect(8, 8, 496, 240);
  empCtx.fillStyle = '#e2e8f0';
  empCtx.font = 'bold 18px monospace';
  empCtx.fillText('ASTERION SOC // OPERATIONS ROSTER', 24, 36);

  const cards = [
    { name: 'ELENA PARK', role: 'IR LEAD', bg: '#3f2230', skin: '#dab497', hair: '#181316', badge: '#38bdf8' },
    { name: 'MARCUS VANCE', role: 'SR ANALYST', bg: '#26332c', skin: '#a47252', hair: '#171518', badge: '#10b981' },
    { name: 'DEVON REYES', role: 'SYS ENG', bg: '#262d38', skin: '#8b5f44', hair: '#131317', badge: '#f59e0b' },
    { name: 'PRIYA NAIR', role: 'DAY ANALYST', bg: '#203b42', skin: '#b17d57', hair: '#141217', badge: '#a855f7' },
  ];
  cards.forEach((c, idx) => {
    const cx = 22 + idx * 120;
    const cy = 54;
    empCtx.fillStyle = '#0f172a';
    empCtx.fillRect(cx, cy, 108, 174);
    empCtx.strokeStyle = c.badge;
    empCtx.lineWidth = 2;
    empCtx.strokeRect(cx + 2, cy + 2, 104, 170);
    // Portrait vignette background
    empCtx.fillStyle = c.bg;
    empCtx.fillRect(cx + 10, cy + 12, 88, 102);
    // Stylized shoulder & head silhouette inside frame
    empCtx.fillStyle = c.badge;
    empCtx.fillRect(cx + 26, cy + 84, 56, 30);
    empCtx.fillStyle = c.skin;
    empCtx.beginPath();
    empCtx.arc(cx + 54, cy + 56, 20, 0, Math.PI * 2);
    empCtx.fill();
    empCtx.fillStyle = c.hair;
    empCtx.beginPath();
    empCtx.arc(cx + 54, cy + 50, 21, Math.PI, Math.PI * 2);
    empCtx.fill();
    if (idx === 0 || idx === 3) {
      empCtx.fillRect(cx + 33, cy + 50, 7, 36);
      empCtx.fillRect(cx + 68, cy + 50, 7, 36);
    }
    empCtx.fillStyle = '#f8fafc';
    empCtx.font = 'bold 11px monospace';
    empCtx.fillText(c.name, cx + 10, cy + 136);
    empCtx.fillStyle = c.badge;
    empCtx.font = 'bold 10px monospace';
    empCtx.fillText(c.role, cx + 10, cy + 154);
  });
  const teamPhotoWallTexture = configureTexture(empC, renderer, true, 1, 1, false);

  // 6G. Safety & Security Compliance Wall Poster
  const [safC, safCtx] = createCanvas(256, 320);
  safCtx.fillStyle = '#e2e8f0';
  safCtx.fillRect(0, 0, 256, 320);
  safCtx.fillStyle = '#0f172a';
  safCtx.fillRect(0, 0, 256, 54);
  safCtx.fillStyle = '#38bdf8';
  safCtx.font = 'bold 16px monospace';
  safCtx.fillText('SECURITY PROTOCOL', 26, 33);
  safCtx.strokeStyle = '#334155';
  safCtx.lineWidth = 3;
  safCtx.strokeRect(20, 74, 216, 130);
  // Schematic floor outline
  safCtx.strokeStyle = '#0284c7';
  safCtx.strokeRect(42, 94, 68, 86);
  safCtx.strokeRect(110, 94, 64, 86);
  safCtx.strokeRect(174, 94, 42, 86);
  safCtx.fillStyle = '#10b981';
  safCtx.fillRect(36, 128, 12, 18);
  safCtx.fillStyle = '#dc2626';
  safCtx.fillRect(104, 152, 10, 10);
  safCtx.fillStyle = '#1e293b';
  safCtx.font = 'bold 13px monospace';
  safCtx.fillText('1. BADGE ALWAYS VISIBLE', 24, 236);
  safCtx.fillText('2. ESCALATE ANOMALIES', 24, 260);
  safCtx.fillText('3. WEST EXIT -> LOBBY', 24, 284);
  const safetyPosterTexture = configureTexture(safC, renderer, true, 1, 1, false);

  // 6H. Executive Suite Cyber Threat Map / Governance Charter Art
  const [exArtC, exArtCtx] = createCanvas(512, 320);
  exArtCtx.fillStyle = '#0b1322';
  exArtCtx.fillRect(0, 0, 512, 320);
  exArtCtx.strokeStyle = '#1e3a5f';
  exArtCtx.lineWidth = 2;
  for (let gx = 32; gx < 512; gx += 48) {
    exArtCtx.beginPath();
    exArtCtx.moveTo(gx, 20);
    exArtCtx.lineTo(gx, 260);
    exArtCtx.stroke();
  }
  for (let gy = 32; gy < 260; gy += 48) {
    exArtCtx.beginPath();
    exArtCtx.moveTo(20, gy);
    exArtCtx.lineTo(492, gy);
    exArtCtx.stroke();
  }
  // Global network arcs
  exArtCtx.strokeStyle = '#38bdf8';
  exArtCtx.lineWidth = 2.5;
  const hubs = [
    [96, 110],
    [220, 88],
    [290, 150],
    [408, 102],
    [168, 196],
  ];
  for (let i = 0; i < hubs.length; i++) {
    const [hx, hy] = hubs[i];
    const [hx2, hy2] = hubs[(i + 1) % hubs.length];
    exArtCtx.beginPath();
    exArtCtx.moveTo(hx, hy);
    exArtCtx.quadraticCurveTo((hx + hx2) / 2, Math.min(hy, hy2) - 36, hx2, hy2);
    exArtCtx.stroke();
  }
  hubs.forEach(([hx, hy], idx) => {
    exArtCtx.fillStyle = idx === 2 ? '#f59e0b' : '#38bdf8';
    exArtCtx.beginPath();
    exArtCtx.arc(hx, hy, 7, 0, Math.PI * 2);
    exArtCtx.fill();
  });
  exArtCtx.fillStyle = '#94a3b8';
  exArtCtx.font = 'bold 16px monospace';
  exArtCtx.fillText('ASTERION GLOBAL DEFENSE POSTURE', 26, 294);
  const execCharterTexture = configureTexture(exArtC, renderer, true, 1, 1, false);

  // 6I. Analog Wall Clock Face Texture
  const [clkC, clkCtx] = createCanvas(256, 256);
  clkCtx.fillStyle = '#e8edf3';
  clkCtx.fillRect(0, 0, 256, 256);
  clkCtx.strokeStyle = '#1e293b';
  clkCtx.lineWidth = 6;
  clkCtx.beginPath();
  clkCtx.arc(128, 128, 114, 0, Math.PI * 2);
  clkCtx.stroke();
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    clkCtx.strokeStyle = h % 3 === 0 ? '#0f172a' : '#64748b';
    clkCtx.lineWidth = h % 3 === 0 ? 5 : 3;
    clkCtx.beginPath();
    clkCtx.moveTo(128 + Math.sin(a) * 88, 128 - Math.cos(a) * 88);
    clkCtx.lineTo(128 + Math.sin(a) * 104, 128 - Math.cos(a) * 104);
    clkCtx.stroke();
  }
  clkCtx.fillStyle = '#334155';
  clkCtx.font = 'bold 13px monospace';
  clkCtx.fillText('ASTERION', 95, 86);
  // Hour & minute hands (pointing ~23:10 night shift aesthetic)
  clkCtx.strokeStyle = '#0f172a';
  clkCtx.lineWidth = 7;
  clkCtx.beginPath();
  clkCtx.moveTo(128, 128);
  clkCtx.lineTo(96, 82);
  clkCtx.stroke();
  clkCtx.lineWidth = 4;
  clkCtx.beginPath();
  clkCtx.moveTo(128, 128);
  clkCtx.lineTo(186, 86);
  clkCtx.stroke();
  clkCtx.fillStyle = '#ef4444';
  clkCtx.beginPath();
  clkCtx.arc(128, 128, 7, 0, Math.PI * 2);
  clkCtx.fill();
  const wallClockTexture = configureTexture(clkC, renderer, true, 1, 1, false);

  // -------------------------------------------------------------------------
  // 7. DISTANT NIGHT CITY SKYLINE BACKDROP
  // -------------------------------------------------------------------------
  const [skyC, skyCtx] = createCanvas(1024, 384);
  const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 384);
  skyGrad.addColorStop(0, '#050811');
  skyGrad.addColorStop(0.55, '#0c1526');
  skyGrad.addColorStop(0.85, '#162238');
  skyGrad.addColorStop(1, '#1c2a42');
  skyCtx.fillStyle = skyGrad;
  skyCtx.fillRect(0, 0, 1024, 384);

  const moonGlow = skyCtx.createRadialGradient(780, 96, 10, 780, 96, 180);
  moonGlow.addColorStop(0, 'rgba(147, 197, 253, 0.25)');
  moonGlow.addColorStop(1, 'rgba(147, 197, 253, 0)');
  skyCtx.fillStyle = moonGlow;
  skyCtx.fillRect(580, 0, 400, 280);

  const backTowers = [
    { x: 40, w: 92, h: 215 },
    { x: 185, w: 112, h: 265 },
    { x: 350, w: 88, h: 230 },
    { x: 520, w: 120, h: 280 },
    { x: 705, w: 98, h: 245 },
    { x: 865, w: 110, h: 260 },
  ];
  for (const b of backTowers) {
    skyCtx.fillStyle = '#0c1322';
    skyCtx.fillRect(b.x, 384 - b.h, b.w, b.h);
  }

  const buildings = [
    { x: 12, w: 78, h: 235 },
    { x: 96, w: 96, h: 285 },
    { x: 202, w: 76, h: 195 },
    { x: 288, w: 108, h: 310 },
    { x: 406, w: 82, h: 245 },
    { x: 498, w: 104, h: 290 },
    { x: 614, w: 86, h: 220 },
    { x: 710, w: 112, h: 300 },
    { x: 834, w: 92, h: 250 },
    { x: 938, w: 76, h: 215 },
  ];
  for (const b of buildings) {
    const topY = 384 - b.h;
    skyCtx.fillStyle = '#070b14';
    skyCtx.fillRect(b.x, topY, b.w, b.h);
    if (b.h > 270) {
      skyCtx.fillStyle = '#ef4444';
      skyCtx.fillRect(b.x + Math.floor(b.w / 2), topY - 4, 4, 4);
    }
    for (let wy = topY + 14; wy < 368; wy += 14) {
      for (let wx = b.x + 10; wx < b.x + b.w - 12; wx += 14) {
        const hash = (wx * 31 + wy * 17) % 13;
        if (hash < 3) {
          skyCtx.fillStyle = hash === 0 ? 'rgba(245, 195, 110, 0.78)' : 'rgba(130, 185, 235, 0.52)';
          skyCtx.fillRect(wx, wy, 7, 8);
        }
      }
    }
  }
  const skylineNightTexture = configureTexture(skyC, renderer, true, 1, 1, false);

  // -------------------------------------------------------------------------
  // 8. SOFT RADIAL CONTACT SHADOW DISC
  // -------------------------------------------------------------------------
  const [shadC, sCtx] = createCanvas(128, 128);
  const rad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  rad.addColorStop(0, 'rgba(0, 0, 0, 0.68)');
  rad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = rad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadowTexture = configureTexture(shadC, renderer, true, 1, 1, false);

  const allTextures = [
    carpetColor,
    carpetBump,
    carpetNormal,
    carpetRoughness,
    pantryTileColor,
    pantryTileNormal,
    pantryTileRoughness,
    vaultFloorColor,
    vaultFloorBump,
    vaultFloorNormal,
    wallColor,
    wallNormal,
    wallAccentColor,
    wallAccentNormal,
    woodDeskColor,
    woodBump,
    woodNormal,
    woodRoughness,
    fabricBump,
    fabricNormal,
    metalRoughness,
    crtScreenTexture,
    crtSecondaryTexture,
    execScreenTexture,
    serverDiagTexture,
    whiteboardTexture,
    corkboardTexture,
    lobbySignTexture,
    serverRackFrontTexture,
    cautionStripeTexture,
    teamPhotoWallTexture,
    safetyPosterTexture,
    execCharterTexture,
    wallClockTexture,
    skylineNightTexture,
    contactShadowTexture,
  ];

  return {
    carpetColor,
    carpetBump,
    carpetNormal,
    carpetRoughness,
    pantryTileColor,
    pantryTileNormal,
    pantryTileRoughness,
    vaultFloorColor,
    vaultFloorBump,
    vaultFloorNormal,
    wallColor,
    wallNormal,
    wallAccentColor,
    wallAccentNormal,
    woodDeskColor,
    woodBump,
    woodNormal,
    woodRoughness,
    fabricBump,
    fabricNormal,
    metalRoughness,
    crtScreenTexture,
    crtSecondaryTexture,
    execScreenTexture,
    serverDiagTexture,
    whiteboardTexture,
    corkboardTexture,
    lobbySignTexture,
    serverRackFrontTexture,
    cautionStripeTexture,
    teamPhotoWallTexture,
    safetyPosterTexture,
    execCharterTexture,
    wallClockTexture,
    skylineNightTexture,
    contactShadowTexture,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
    },
  };
}
