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

export interface OfficeTextureSet {
  carpetColor: THREE.CanvasTexture;
  carpetBump: THREE.CanvasTexture;
  pantryTileColor: THREE.CanvasTexture;
  wallColor: THREE.CanvasTexture;
  woodDeskColor: THREE.CanvasTexture;
  crtScreenTexture: THREE.CanvasTexture;
  whiteboardTexture: THREE.CanvasTexture;
  skylineNightTexture: THREE.CanvasTexture;
  lobbyPlaqueTexture: THREE.CanvasTexture;
  contactShadowTexture: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralOfficeTextures(
  renderer: THREE.WebGLRenderer,
): OfficeTextureSet {
  // 1. Corporate dark slate carpet tile (256x256, repeat 9x7)
  const [carpetC, cCtx] = createCanvas(256, 256);
  cCtx.fillStyle = '#252b35';
  cCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const n = ((x * 37 + y * 17) % 19) - 9;
      const base = 36 + Math.floor(n * 0.6);
      cCtx.fillStyle = `rgb(${base}, ${base + 5}, ${base + 13})`;
      cCtx.fillRect(x, y, 3, 3);
    }
  }
  // Subtle tile seam lines
  cCtx.strokeStyle = 'rgba(12, 15, 22, 0.45)';
  cCtx.lineWidth = 2;
  cCtx.strokeRect(1, 1, 254, 254);
  cCtx.beginPath();
  cCtx.moveTo(128, 0);
  cCtx.lineTo(128, 256);
  cCtx.moveTo(0, 128);
  cCtx.lineTo(256, 128);
  cCtx.stroke();
  const carpetColor = configureTexture(carpetC, renderer, true, 7, 5, true);

  // Carpet bump map (grayscale)
  const [carpetB, bCtx] = createCanvas(128, 128);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const v = 115 + ((x * 13 + y * 29) % 30);
      bCtx.fillStyle = `rgb(${v},${v},${v})`;
      bCtx.fillRect(x, y, 2, 2);
    }
  }
  const carpetBump = configureTexture(carpetB, renderer, false, 14, 10, false);

  // 2. Pantry speckled linoleum tile (256x256)
  const [tileC, tCtx] = createCanvas(256, 256);
  tCtx.fillStyle = '#40474f';
  tCtx.fillRect(0, 0, 256, 256);
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const alt = (tx + ty) % 2 === 0;
      tCtx.fillStyle = alt ? '#485059' : '#3a4149';
      tCtx.fillRect(tx * 64 + 1, ty * 64 + 1, 62, 62);
    }
  }
  for (let i = 0; i < 420; i++) {
    const px = (i * 73) % 256;
    const py = (i * 139) % 256;
    tCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
    tCtx.fillRect(px, py, 2, 2);
  }
  const pantryTileColor = configureTexture(tileC, renderer, true, 3, 3, true);

  // 3. Plaster office wall with subtle panel joints & dark skirting baseboard
  const [wallC, wCtx] = createCanvas(256, 256);
  wCtx.fillStyle = '#5b636e';
  wCtx.fillRect(0, 0, 256, 256);
  // Subtle vertical panel gradient
  const grad = wCtx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(18, 22, 28, 0.25)');
  grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.04)');
  grad.addColorStop(1, 'rgba(12, 14, 18, 0.35)');
  wCtx.fillStyle = grad;
  wCtx.fillRect(0, 0, 256, 256);
  wCtx.strokeStyle = 'rgba(20, 24, 30, 0.25)';
  wCtx.lineWidth = 2;
  wCtx.beginPath();
  wCtx.moveTo(128, 0);
  wCtx.lineTo(128, 256);
  wCtx.stroke();
  // Dark baseboard at bottom
  wCtx.fillStyle = '#242930';
  wCtx.fillRect(0, 228, 256, 28);
  const wallColor = configureTexture(wallC, renderer, true, 2, 1, false);

  // 4. Wood laminate desk grain
  const [woodC, wdCtx] = createCanvas(256, 256);
  wdCtx.fillStyle = '#5f4938';
  wdCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    const tone = ((y * 19) % 14) - 7;
    wdCtx.fillStyle = `rgb(${95 + tone}, ${72 + tone}, ${54 + tone})`;
    wdCtx.fillRect(0, y, 256, 2);
  }
  const woodDeskColor = configureTexture(woodC, renderer, true, 1, 1, false);

  // 5. Modern Widescreen Workstation Monitor Texture (Asterion AWOS / SOC UI)
  const [crtC, crtCtx] = createCanvas(384, 192);
  crtCtx.fillStyle = '#070e18';
  crtCtx.fillRect(0, 0, 384, 192);
  // Top chrome bar
  crtCtx.fillStyle = '#0d1828';
  crtCtx.fillRect(0, 0, 384, 22);
  crtCtx.fillStyle = '#14b8a6';
  crtCtx.fillRect(10, 7, 8, 8);
  crtCtx.fillStyle = '#e2e8f0';
  crtCtx.font = 'bold 10px sans-serif';
  crtCtx.fillText('ASTERION  ·  SOC OPERATIONS', 24, 15);
  crtCtx.fillStyle = '#64748b';
  crtCtx.font = '9px monospace';
  crtCtx.fillText('LIVE  ●', 330, 14);
  crtCtx.fillStyle = '#14b8a6';
  crtCtx.beginPath();
  crtCtx.arc(366, 11, 3, 0, Math.PI * 2);
  crtCtx.fill();
  // Left alert rail
  crtCtx.fillStyle = '#0b1422';
  crtCtx.fillRect(10, 30, 134, 152);
  crtCtx.strokeStyle = '#1c2e44';
  crtCtx.lineWidth = 1.2;
  crtCtx.strokeRect(10, 30, 134, 152);
  const rows: Array<[string, number]> = [
    ['#f59e0b', 88],
    ['#14b8a6', 74],
    ['#38bdf8', 94],
    ['#64748b', 68],
    ['#14b8a6', 82],
    ['#64748b', 58],
    ['#475569', 76],
  ];
  rows.forEach(([dot, w], i) => {
    const ry = 42 + i * 19;
    crtCtx.fillStyle = dot;
    crtCtx.fillRect(18, ry, 8, 7);
    crtCtx.fillStyle = i === 0 ? '#cbd5e1' : '#64748b';
    crtCtx.fillRect(32, ry, w, 7);
  });
  // Center live telemetry waveform panel
  crtCtx.fillStyle = '#0b1422';
  crtCtx.fillRect(152, 30, 138, 96);
  crtCtx.strokeRect(152, 30, 138, 96);
  crtCtx.strokeStyle = '#162436';
  for (let gy = 50; gy < 120; gy += 20) {
    crtCtx.beginPath();
    crtCtx.moveTo(156, gy);
    crtCtx.lineTo(286, gy);
    crtCtx.stroke();
  }
  crtCtx.strokeStyle = '#14b8a6';
  crtCtx.lineWidth = 2;
  crtCtx.beginPath();
  for (let x = 158; x <= 284; x += 5) {
    const y = 78 + Math.sin(x * 0.16) * 16 + Math.cos(x * 0.07) * 7;
    if (x === 158) crtCtx.moveTo(x, y);
    else crtCtx.lineTo(x, y);
  }
  crtCtx.stroke();
  crtCtx.strokeStyle = '#38bdf8';
  crtCtx.lineWidth = 1.4;
  crtCtx.beginPath();
  for (let x = 158; x <= 284; x += 5) {
    const y = 96 + Math.cos(x * 0.13) * 8 + Math.sin(x * 0.05) * 4;
    if (x === 158) crtCtx.moveTo(x, y);
    else crtCtx.lineTo(x, y);
  }
  crtCtx.stroke();
  // Bottom center log strip
  crtCtx.fillStyle = '#0b1422';
  crtCtx.fillRect(152, 134, 138, 48);
  crtCtx.strokeStyle = '#1c2e44';
  crtCtx.lineWidth = 1.2;
  crtCtx.strokeRect(152, 134, 138, 48);
  crtCtx.fillStyle = '#14b8a6';
  crtCtx.fillRect(160, 144, 52, 5);
  crtCtx.fillStyle = '#475569';
  crtCtx.fillRect(160, 156, 118, 5);
  crtCtx.fillRect(160, 167, 94, 5);
  // Right KPI column
  crtCtx.fillStyle = '#0b1422';
  crtCtx.fillRect(298, 30, 76, 152);
  crtCtx.strokeRect(298, 30, 76, 152);
  crtCtx.fillStyle = '#14b8a6';
  crtCtx.fillRect(306, 42, 60, 14);
  crtCtx.fillStyle = '#1e293b';
  crtCtx.fillRect(306, 68, 60, 8);
  crtCtx.fillStyle = '#0ea5e9';
  crtCtx.fillRect(306, 68, 42, 8);
  crtCtx.fillStyle = '#1e293b';
  crtCtx.fillRect(306, 86, 60, 8);
  crtCtx.fillStyle = '#f59e0b';
  crtCtx.fillRect(306, 86, 26, 8);
  crtCtx.fillStyle = '#1e293b';
  crtCtx.fillRect(306, 104, 60, 8);
  crtCtx.fillStyle = '#14b8a6';
  crtCtx.fillRect(306, 104, 51, 8);
  crtCtx.fillStyle = '#162436';
  crtCtx.fillRect(306, 128, 60, 42);
  crtCtx.fillStyle = '#334155';
  crtCtx.fillRect(312, 136, 48, 8);
  crtCtx.fillStyle = '#14b8a6';
  crtCtx.fillRect(312, 150, 34, 6);
  const crtScreenTexture = configureTexture(crtC, renderer, true, 1, 1, false);

  // 6. Whiteboard texture
  const [wbC, wbCtx] = createCanvas(256, 160);
  wbCtx.fillStyle = '#d8dee6';
  wbCtx.fillRect(0, 0, 256, 160);
  wbCtx.fillStyle = '#0f172a';
  wbCtx.fillRect(8, 8, 240, 26);
  wbCtx.fillStyle = '#e2e8f0';
  wbCtx.font = 'bold 11px sans-serif';
  wbCtx.fillText('ASTERION  ·  NIGHT SHIFT BOARD', 18, 25);
  wbCtx.fillStyle = '#334155';
  wbCtx.font = '10px monospace';
  wbCtx.fillText('• VPN GW02 window (#CHG-219)', 16, 54);
  wbCtx.fillText('• FIN patch rollout verified', 16, 74);
  wbCtx.fillText('• Day handover @ 06:00 UTC', 16, 94);
  wbCtx.fillStyle = '#0f766e';
  wbCtx.fillRect(16, 110, 224, 2);
  wbCtx.fillStyle = '#b45309';
  wbCtx.font = 'bold 10px monospace';
  wbCtx.fillText('ESCALATE VERIFIED ANOMALIES ONLY', 16, 130);
  wbCtx.strokeStyle = '#94a3b8';
  wbCtx.lineWidth = 2;
  wbCtx.strokeRect(8, 8, 240, 144);
  const whiteboardTexture = configureTexture(wbC, renderer, true, 1, 1, false);

  // 7. Distant Layered City Skyline backdrop texture (512x256)
  const [skyC, skyCtx] = createCanvas(512, 256);
  const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0, '#09111f');
  skyGrad.addColorStop(0.55, '#132033');
  skyGrad.addColorStop(0.85, '#1c2b40');
  skyGrad.addColorStop(1, '#263449');
  skyCtx.fillStyle = skyGrad;
  skyCtx.fillRect(0, 0, 512, 256);

  // Faint distant skyline silhouette layer (atmospheric depth)
  const backTowers = [
    { x: 0, w: 46, h: 118 },
    { x: 52, w: 68, h: 150 },
    { x: 126, w: 42, h: 108 },
    { x: 174, w: 74, h: 172 },
    { x: 256, w: 58, h: 138 },
    { x: 320, w: 80, h: 164 },
    { x: 406, w: 56, h: 126 },
    { x: 466, w: 52, h: 144 },
  ];
  for (const b of backTowers) {
    skyCtx.fillStyle = 'rgba(13, 21, 34, 0.72)';
    skyCtx.fillRect(b.x, 256 - b.h, b.w, b.h);
  }

  // Foreground tower silhouettes with warm/cool lit windows & subtle rooftop beacons
  const buildings = [
    { x: 12, w: 56, h: 162 },
    { x: 76, w: 72, h: 204 },
    { x: 156, w: 52, h: 134 },
    { x: 216, w: 84, h: 218 },
    { x: 308, w: 60, h: 174 },
    { x: 376, w: 74, h: 192 },
    { x: 458, w: 48, h: 148 },
  ];
  for (const b of buildings) {
    const topY = 256 - b.h;
    skyCtx.fillStyle = '#070c15';
    skyCtx.fillRect(b.x, topY, b.w, b.h);
    // Subtle rooftop beacon on tallest towers
    if (b.h >= 190) {
      skyCtx.fillStyle = '#1e293b';
      skyCtx.fillRect(b.x + b.w / 2 - 1, topY - 10, 2, 10);
      skyCtx.fillStyle = 'rgba(248, 113, 113, 0.8)';
      skyCtx.fillRect(b.x + b.w / 2 - 2, topY - 12, 4, 3);
    }
    for (let wy = topY + 12; wy < 245; wy += 13) {
      for (let wx = b.x + 8; wx < b.x + b.w - 10; wx += 11) {
        const hash = (wx * 31 + wy * 17) % 13;
        if (hash < 3) {
          skyCtx.fillStyle =
            hash === 0
              ? 'rgba(245, 200, 118, 0.72)'
              : hash === 1
                ? 'rgba(130, 180, 224, 0.5)'
                : 'rgba(45, 212, 191, 0.34)';
          skyCtx.fillRect(wx, wy, 5, 7);
        }
      }
    }
  }
  const skylineNightTexture = configureTexture(skyC, renderer, true, 1, 1, false);

  // 7B. Corporate Wall Signage Plaque (Asterion Technologies)
  const [plqC, plqCtx] = createCanvas(256, 96);
  plqCtx.fillStyle = '#111824';
  plqCtx.fillRect(0, 0, 256, 96);
  plqCtx.strokeStyle = '#334155';
  plqCtx.lineWidth = 3;
  plqCtx.strokeRect(3, 3, 250, 90);
  // Subtle Asterion geometric mark
  plqCtx.strokeStyle = '#14b8a6';
  plqCtx.lineWidth = 2.5;
  plqCtx.beginPath();
  plqCtx.moveTo(26, 62);
  plqCtx.lineTo(38, 30);
  plqCtx.lineTo(50, 62);
  plqCtx.moveTo(31, 50);
  plqCtx.lineTo(45, 50);
  plqCtx.stroke();
  plqCtx.fillStyle = '#e2e8f0';
  plqCtx.font = 'bold 17px sans-serif';
  plqCtx.fillText('ASTERION', 64, 46);
  plqCtx.fillStyle = '#94a3b8';
  plqCtx.font = '10px sans-serif';
  plqCtx.fillText('SECURITY OPERATIONS  ·  FL 04', 64, 66);
  const lobbyPlaqueTexture = configureTexture(plqC, renderer, true, 1, 1, false);

  // 8. Soft radial contact shadow disc
  const [shadC, sCtx] = createCanvas(64, 64);
  const rad = sCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
  rad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  rad.addColorStop(0.6, 'rgba(0, 0, 0, 0.28)');
  rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = rad;
  sCtx.fillRect(0, 0, 64, 64);
  const contactShadowTexture = configureTexture(shadC, renderer, true, 1, 1, false);

  return {
    carpetColor,
    carpetBump,
    pantryTileColor,
    wallColor,
    woodDeskColor,
    crtScreenTexture,
    whiteboardTexture,
    skylineNightTexture,
    lobbyPlaqueTexture,
    contactShadowTexture,
    dispose: () => {
      carpetColor.dispose();
      carpetBump.dispose();
      pantryTileColor.dispose();
      wallColor.dispose();
      woodDeskColor.dispose();
      crtScreenTexture.dispose();
      whiteboardTexture.dispose();
      skylineNightTexture.dispose();
      lobbyPlaqueTexture.dispose();
      contactShadowTexture.dispose();
    },
  };
}
