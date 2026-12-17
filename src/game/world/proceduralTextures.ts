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

  // 5. CRT Monitor Screen Texture (NIGHTWATCH SOC mini interface)
  const [crtC, crtCtx] = createCanvas(256, 192);
  crtCtx.fillStyle = '#071412';
  crtCtx.fillRect(0, 0, 256, 192);
  // Header bar
  crtCtx.fillStyle = '#0f2d28';
  crtCtx.fillRect(0, 0, 256, 24);
  crtCtx.fillStyle = '#38d399';
  crtCtx.font = 'bold 11px monospace';
  crtCtx.fillText('NIGHTWATCH // ASTERION SOC', 10, 16);
  // Telemetry boxes
  crtCtx.strokeStyle = '#1f5b4e';
  crtCtx.lineWidth = 2;
  crtCtx.strokeRect(10, 34, 146, 86);
  crtCtx.strokeRect(164, 34, 82, 86);
  crtCtx.strokeRect(10, 128, 236, 52);
  // Alert lines
  crtCtx.fillStyle = '#f59e0b';
  crtCtx.fillRect(18, 46, 120, 8);
  crtCtx.fillStyle = '#2dd4bf';
  crtCtx.fillRect(18, 64, 96, 6);
  crtCtx.fillRect(18, 78, 110, 6);
  crtCtx.fillRect(18, 92, 80, 6);
  // Waveform
  crtCtx.strokeStyle = '#34d399';
  crtCtx.beginPath();
  for (let x = 18; x < 238; x += 8) {
    const y = 154 + Math.sin(x * 0.25) * 14;
    if (x === 18) crtCtx.moveTo(x, y);
    else crtCtx.lineTo(x, y);
  }
  crtCtx.stroke();
  // CRT scanlines
  crtCtx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 0; y < 192; y += 3) {
    crtCtx.fillRect(0, y, 256, 1);
  }
  const crtScreenTexture = configureTexture(crtC, renderer, true, 1, 1, true);

  // 6. Whiteboard texture
  const [wbC, wbCtx] = createCanvas(256, 160);
  wbCtx.fillStyle = '#d6dce2';
  wbCtx.fillRect(0, 0, 256, 160);
  wbCtx.fillStyle = '#1e293b';
  wbCtx.font = 'bold 12px monospace';
  wbCtx.fillText('NIGHT SHIFT BRIEFING', 14, 24);
  wbCtx.fillStyle = '#334155';
  wbCtx.font = '10px monospace';
  wbCtx.fillText('- VPN GW02 maintenance @ 01:00', 14, 48);
  wbCtx.fillText('- IT patched FIN workstations', 14, 66);
  wbCtx.fillText('- Coffee brewer filter changed', 14, 84);
  wbCtx.fillStyle = '#b45309';
  wbCtx.fillText('-> Escalate confirmed anomalies', 14, 114);
  wbCtx.strokeStyle = '#64748b';
  wbCtx.lineWidth = 2;
  wbCtx.strokeRect(8, 8, 240, 144);
  const whiteboardTexture = configureTexture(wbC, renderer, true, 1, 1, false);

  // 7. Distant Night City Skyline backdrop texture (512x256)
  const [skyC, skyCtx] = createCanvas(512, 256);
  const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0, '#070b14');
  skyGrad.addColorStop(0.7, '#111a2b');
  skyGrad.addColorStop(1, '#1a2436');
  skyCtx.fillStyle = skyGrad;
  skyCtx.fillRect(0, 0, 512, 256);
  // Building silhouettes with scattered warm & cool office windows
  const buildings = [
    { x: 10, w: 58, h: 165 },
    { x: 74, w: 72, h: 200 },
    { x: 152, w: 54, h: 140 },
    { x: 212, w: 84, h: 215 },
    { x: 302, w: 62, h: 175 },
    { x: 370, w: 76, h: 190 },
    { x: 452, w: 52, h: 150 },
  ];
  for (const b of buildings) {
    const topY = 256 - b.h;
    skyCtx.fillStyle = '#090d16';
    skyCtx.fillRect(b.x, topY, b.w, b.h);
    for (let wy = topY + 12; wy < 245; wy += 14) {
      for (let wx = b.x + 8; wx < b.x + b.w - 10; wx += 12) {
        const hash = (wx * 31 + wy * 17) % 11;
        if (hash < 3) {
          skyCtx.fillStyle = hash === 0 ? 'rgba(245, 195, 110, 0.72)' : 'rgba(130, 175, 220, 0.48)';
          skyCtx.fillRect(wx, wy, 6, 8);
        }
      }
    }
  }
  const skylineNightTexture = configureTexture(skyC, renderer, true, 1, 1, true);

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
      contactShadowTexture.dispose();
    },
  };
}
