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
  vaultFloorColor: THREE.CanvasTexture;
  vaultFloorBump: THREE.CanvasTexture;
  wallColor: THREE.CanvasTexture;
  wallAccentColor: THREE.CanvasTexture;
  woodDeskColor: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  crtScreenTexture: THREE.CanvasTexture;
  crtSecondaryTexture: THREE.CanvasTexture;
  execScreenTexture: THREE.CanvasTexture;
  serverDiagTexture: THREE.CanvasTexture;
  whiteboardTexture: THREE.CanvasTexture;
  corkboardTexture: THREE.CanvasTexture;
  lobbySignTexture: THREE.CanvasTexture;
  serverRackFrontTexture: THREE.CanvasTexture;
  cautionStripeTexture: THREE.CanvasTexture;
  skylineNightTexture: THREE.CanvasTexture;
  contactShadowTexture: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralOfficeTextures(
  renderer: THREE.WebGLRenderer,
): OfficeTextureSet {
  // 1. Corporate dark slate carpet tile with alternating cross-hatch weave (256x256)
  const [carpetC, cCtx] = createCanvas(256, 256);
  cCtx.fillStyle = '#242b36';
  cCtx.fillRect(0, 0, 256, 256);
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const horiz = (tx + ty) % 2 === 0;
      const ox = tx * 128;
      const oy = ty * 128;
      cCtx.fillStyle = horiz ? '#262d38' : '#212731';
      cCtx.fillRect(ox, oy, 128, 128);
      for (let y = 0; y < 128; y += 4) {
        for (let x = 0; x < 128; x += 4) {
          const n = ((x * 37 + y * 17 + tx * 11) % 15) - 7;
          const stripe = horiz ? ((y / 4) % 2 === 0 ? 3 : -2) : ((x / 4) % 2 === 0 ? 3 : -2);
          const base = 36 + Math.floor(n * 0.55) + stripe;
          cCtx.fillStyle = `rgb(${base}, ${base + 6}, ${base + 14})`;
          cCtx.fillRect(ox + x, oy + y, 3, 3);
        }
      }
    }
  }
  cCtx.strokeStyle = 'rgba(10, 14, 21, 0.52)';
  cCtx.lineWidth = 2;
  cCtx.strokeRect(1, 1, 254, 254);
  cCtx.beginPath();
  cCtx.moveTo(128, 0);
  cCtx.lineTo(128, 256);
  cCtx.moveTo(0, 128);
  cCtx.lineTo(256, 128);
  cCtx.stroke();
  const carpetColor = configureTexture(carpetC, renderer, true, 8, 5, false);

  // Carpet loop weave bump map
  const [carpetB, bCtx] = createCanvas(256, 256);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const horiz = ((Math.floor(x / 128) + Math.floor(y / 128)) % 2) === 0;
      const weave = horiz ? (y % 4 === 0 ? 18 : -10) : (x % 4 === 0 ? 18 : -10);
      const grain = ((x * 13 + y * 29) % 20) - 10;
      const v = Math.max(40, Math.min(220, 128 + weave + grain));
      bCtx.fillStyle = `rgb(${v},${v},${v})`;
      bCtx.fillRect(x, y, 2, 2);
    }
  }
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 3;
  bCtx.strokeRect(0, 0, 256, 256);
  bCtx.beginPath();
  bCtx.moveTo(128, 0);
  bCtx.lineTo(128, 256);
  bCtx.moveTo(0, 128);
  bCtx.lineTo(256, 128);
  bCtx.stroke();
  const carpetBump = configureTexture(carpetB, renderer, false, 8, 5, false);

  // 2. Pantry matte ceramic tile with recessed warm grout (256x256)
  const [tileC, tCtx] = createCanvas(256, 256);
  tCtx.fillStyle = '#252a30';
  tCtx.fillRect(0, 0, 256, 256);
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const alt = (tx + ty) % 2 === 0;
      tCtx.fillStyle = alt ? '#4d555e' : '#404850';
      tCtx.fillRect(tx * 64 + 2, ty * 64 + 2, 60, 60);
      tCtx.strokeStyle = 'rgba(255,255,255,0.06)';
      tCtx.lineWidth = 1;
      tCtx.strokeRect(tx * 64 + 3, ty * 64 + 3, 58, 58);
    }
  }
  for (let i = 0; i < 620; i++) {
    const px = (i * 73) % 256;
    const py = (i * 139) % 256;
    tCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(15,20,25,0.08)';
    tCtx.fillRect(px, py, 2, 2);
  }
  const pantryTileColor = configureTexture(tileC, renderer, true, 3, 3, false);

  // 2B. Server & Evidence Vault raised anti-static floor panels
  const [vaultC, vCtx] = createCanvas(256, 256);
  vCtx.fillStyle = '#181e27';
  vCtx.fillRect(0, 0, 256, 256);
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const ox = tx * 128;
      const oy = ty * 128;
      vCtx.fillStyle = (tx + ty) % 2 === 0 ? '#1f2632' : '#1b222c';
      vCtx.fillRect(ox + 2, oy + 2, 124, 124);
      vCtx.strokeStyle = '#334155';
      vCtx.lineWidth = 1;
      vCtx.strokeRect(ox + 4, oy + 4, 120, 120);
      // Corner fastener bolts + airflow perforations
      vCtx.fillStyle = '#475569';
      vCtx.fillRect(ox + 8, oy + 8, 4, 4);
      vCtx.fillRect(ox + 116, oy + 8, 4, 4);
      vCtx.fillRect(ox + 8, oy + 116, 4, 4);
      vCtx.fillRect(ox + 116, oy + 116, 4, 4);
      if ((tx + ty) % 2 === 1) {
        vCtx.fillStyle = '#0d1219';
        for (let py = 30; py < 98; py += 10) {
          for (let px = 30; px < 98; px += 10) {
            vCtx.fillRect(ox + px, oy + py, 4, 4);
          }
        }
      }
    }
  }
  const vaultFloorColor = configureTexture(vaultC, renderer, true, 3, 3, false);

  const [vaultB, vbCtx] = createCanvas(256, 256);
  vbCtx.fillStyle = '#888888';
  vbCtx.fillRect(0, 0, 256, 256);
  vbCtx.strokeStyle = '#303030';
  vbCtx.lineWidth = 4;
  vbCtx.strokeRect(0, 0, 256, 256);
  vbCtx.beginPath();
  vbCtx.moveTo(128, 0);
  vbCtx.lineTo(128, 256);
  vbCtx.moveTo(0, 128);
  vbCtx.lineTo(256, 128);
  vbCtx.stroke();
  const vaultFloorBump = configureTexture(vaultB, renderer, false, 3, 3, false);

  // 3. Architectural office wall with subtle plaster tooth, acoustic panel seams & dark baseboard
  const [wallC, wCtx] = createCanvas(512, 256);
  wCtx.fillStyle = '#58616d';
  wCtx.fillRect(0, 0, 512, 256);
  const grad = wCtx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(15, 20, 28, 0.32)');
  grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.05)');
  grad.addColorStop(0.86, 'rgba(15, 20, 28, 0.14)');
  grad.addColorStop(1, 'rgba(10, 12, 18, 0.4)');
  wCtx.fillStyle = grad;
  wCtx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 1200; i++) {
    const px = (i * 97) % 512;
    const py = (i * 61) % 220;
    wCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.026)';
    wCtx.fillRect(px, py, 2, 2);
  }
  wCtx.strokeStyle = 'rgba(22, 28, 36, 0.32)';
  wCtx.lineWidth = 2;
  for (let x = 128; x < 512; x += 128) {
    wCtx.beginPath();
    wCtx.moveTo(x, 0);
    wCtx.lineTo(x, 224);
    wCtx.stroke();
  }
  // Chair rail / subtle brushed band & dark skirting baseboard
  wCtx.fillStyle = '#333b46';
  wCtx.fillRect(0, 168, 512, 6);
  wCtx.fillStyle = '#1f252e';
  wCtx.fillRect(0, 226, 512, 30);
  const wallColor = configureTexture(wallC, renderer, true, 2, 1, false);

  // 3B. Deep Navy / Walnut-slat Acoustic Accent Wall Texture (SOC / Executive / Lobby)
  const [wallAccC, waCtx] = createCanvas(512, 256);
  waCtx.fillStyle = '#242e3d';
  waCtx.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 16) {
    waCtx.fillStyle = '#2d394b';
    waCtx.fillRect(x + 2, 12, 10, 206);
    waCtx.fillStyle = '#141a24';
    waCtx.fillRect(x + 12, 12, 4, 206);
  }
  waCtx.fillStyle = '#19202b';
  waCtx.fillRect(0, 0, 512, 14);
  waCtx.fillRect(0, 222, 512, 34);
  const wallAccentColor = configureTexture(wallAccC, renderer, true, 2, 1, false);

  // 4. Rich Walnut Wood Laminate Desk Texture + Grain Bump
  const [woodC, wdCtx] = createCanvas(256, 256);
  wdCtx.fillStyle = '#5c4433';
  wdCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const wave = Math.sin(y * 0.14) * 5 + Math.cos(y * 0.05) * 4;
    const tone = ((y * 19) % 12) - 6 + Math.round(wave);
    wdCtx.fillStyle = `rgb(${94 + tone}, ${69 + Math.round(tone * 0.8)}, ${51 + Math.round(tone * 0.6)})`;
    wdCtx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 45; i++) {
    const rx = (i * 53) % 240;
    const ry = (i * 37) % 250;
    wdCtx.fillStyle = 'rgba(42, 28, 18, 0.22)';
    wdCtx.fillRect(rx, ry, 28 + (i % 24), 2);
  }
  const woodDeskColor = configureTexture(woodC, renderer, true, 1, 1, false);

  const [woodB, wb2Ctx] = createCanvas(256, 256);
  wb2Ctx.fillStyle = '#808080';
  wb2Ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const v = 128 + Math.round(Math.sin(y * 0.22) * 14 + (((y * 17) % 12) - 6));
    wb2Ctx.fillStyle = `rgb(${v},${v},${v})`;
    wb2Ctx.fillRect(0, y, 256, 2);
  }
  const woodBump = configureTexture(woodB, renderer, false, 1, 1, false);

  // 4B. Fine Twill Fabric Bump (for chairs, sofas, clothing sheen)
  const [fabC, fabCtx] = createCanvas(128, 128);
  fabCtx.fillStyle = '#808080';
  fabCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const diag = ((x + y) % 6 === 0) ? 20 : ((x + y) % 6 === 2 ? -14 : 4);
      const v = 128 + diag;
      fabCtx.fillStyle = `rgb(${v},${v},${v})`;
      fabCtx.fillRect(x, y, 2, 2);
    }
  }
  const fabricBump = configureTexture(fabC, renderer, false, 3, 3, false);

  // 5A. Primary SOC Monitor Screen Texture (NIGHTWATCH SIEM + Waveform)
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
  // Right panel host health bars
  for (let i = 0; i < 5; i++) {
    crtCtx.fillStyle = i === 1 ? '#f59e0b' : '#10b981';
    crtCtx.fillRect(172, 42 + i * 14, 58 - i * 6, 7);
  }
  // Telemetry waveform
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

  // 5B. Secondary Telemetry / Network Graph Monitor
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

  // 5C. Executive Governance Dashboard Screen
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
  // Bar graph
  const bars = [48, 62, 54, 72, 68, 84, 78, 90];
  bars.forEach((h, i) => {
    execCtx.fillStyle = i > 5 ? '#38bdf8' : '#64748b';
    execCtx.fillRect(18 + i * 28, 174 - h * 0.65, 18, h * 0.65);
  });
  const execScreenTexture = configureTexture(execC, renderer, true, 1, 1, false);

  // 5D. Server Vault Diagnostics Terminal Screen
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

  // 6. High-res Shift Briefing Whiteboard with diagrams & sticky notes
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
  // Hand-drawn topology sketch
  wbCtx.strokeStyle = '#1d4ed8';
  wbCtx.lineWidth = 2;
  wbCtx.strokeRect(320, 175, 152, 108);
  wbCtx.strokeRect(338, 194, 42, 26);
  wbCtx.strokeRect(410, 234, 42, 26);
  wbCtx.beginPath();
  wbCtx.moveTo(380, 207);
  wbCtx.lineTo(410, 247);
  wbCtx.stroke();
  // Sticky notes pinned to whiteboard corners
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

  // 6B. Cork Notice Board Texture (Pantry / Corridor)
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

  // 6C. Corporate Asterion Lobby Emblem Sign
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

  // 6D. Server Rack Perforated Mesh Front Texture
  const [rackC, rkCtx] = createCanvas(256, 512);
  rkCtx.fillStyle = '#151921';
  rkCtx.fillRect(0, 0, 256, 512);
  rkCtx.strokeStyle = '#2d3645';
  rkCtx.lineWidth = 6;
  rkCtx.strokeRect(6, 6, 244, 500);
  for (let u = 0; u < 12; u++) {
    const uy = 24 + u * 39;
    rkCtx.fillStyle = '#1c222d';
    rkCtx.fillRect(20, uy, 216, 33);
    rkCtx.fillStyle = '#0c1016';
    for (let px = 28; px < 192; px += 6) {
      for (let py = uy + 6; py < uy + 28; py += 6) {
        rkCtx.fillRect(px, py, 3, 3);
      }
    }
    // Status LED dots
    rkCtx.fillStyle = u % 4 === 1 ? '#f59e0b' : '#10b981';
    rkCtx.fillRect(206, uy + 10, 8, 5);
    rkCtx.fillStyle = '#38bdf8';
    rkCtx.fillRect(218, uy + 10, 8, 5);
  }
  const serverRackFrontTexture = configureTexture(rackC, renderer, true, 1, 1, false);

  // 6E. Hazard Floor Stripe for Server Vault doorway/perimeter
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

  // 7. Distant Night City Skyline backdrop texture (1024x384)
  const [skyC, skyCtx] = createCanvas(1024, 384);
  const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 384);
  skyGrad.addColorStop(0, '#050811');
  skyGrad.addColorStop(0.55, '#0c1526');
  skyGrad.addColorStop(0.85, '#162238');
  skyGrad.addColorStop(1, '#1c2a42');
  skyCtx.fillStyle = skyGrad;
  skyCtx.fillRect(0, 0, 1024, 384);

  // Subtle harbor moonlit horizon glow
  const moonGlow = skyCtx.createRadialGradient(780, 96, 10, 780, 96, 180);
  moonGlow.addColorStop(0, 'rgba(147, 197, 253, 0.25)');
  moonGlow.addColorStop(1, 'rgba(147, 197, 253, 0)');
  skyCtx.fillStyle = moonGlow;
  skyCtx.fillRect(580, 0, 400, 280);

  // Background silhouette layer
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

  // Foreground tower silhouettes with crisp lit office windows & aviation beacons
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

  // 8. Soft radial contact shadow disc (128x128)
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
    pantryTileColor,
    vaultFloorColor,
    vaultFloorBump,
    wallColor,
    wallAccentColor,
    woodDeskColor,
    woodBump,
    fabricBump,
    crtScreenTexture,
    crtSecondaryTexture,
    execScreenTexture,
    serverDiagTexture,
    whiteboardTexture,
    corkboardTexture,
    lobbySignTexture,
    serverRackFrontTexture,
    cautionStripeTexture,
    skylineNightTexture,
    contactShadowTexture,
  ];

  return {
    carpetColor,
    carpetBump,
    pantryTileColor,
    vaultFloorColor,
    vaultFloorBump,
    wallColor,
    wallAccentColor,
    woodDeskColor,
    woodBump,
    fabricBump,
    crtScreenTexture,
    crtSecondaryTexture,
    execScreenTexture,
    serverDiagTexture,
    whiteboardTexture,
    corkboardTexture,
    lobbySignTexture,
    serverRackFrontTexture,
    cautionStripeTexture,
    skylineNightTexture,
    contactShadowTexture,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
    },
  };
}
