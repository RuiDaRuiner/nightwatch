import * as THREE from 'three';
import { INTERACTIVE_OBJECTS } from '../content/officeLayout';
import { OfficeTextureSet } from './proceduralTextures';

export interface OfficeSceneHandles {
  root: THREE.Group;
  interactablesRayGroup: THREE.Group;
  highlightRing: THREE.Mesh;
  ceilingPanels: THREE.MeshStandardMaterial[];
  monitorScreenMat: THREE.MeshStandardMaterial;
  skylineMat: THREE.MeshBasicMaterial;
  rainPoints: THREE.Points | null;
  rainMat: THREE.PointsMaterial;
  dispose: () => void;
}

type WorkstationVariant = 'player' | 'marcus' | 'supervisor' | 'executive';

export function buildOfficeScene(
  textures: OfficeTextureSet,
  castShadows: boolean,
): OfficeSceneHandles {
  const root = new THREE.Group();
  const interactablesRayGroup = new THREE.Group();
  root.add(interactablesRayGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // =========================================================================
  // SHARED PBR MATERIALS (distinct matte, wood, fabric, brushed steel, glass)
  // =========================================================================
  const carpetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.carpetColor,
      bumpMap: textures.carpetBump,
      bumpScale: 0.018,
      roughness: 0.94,
      metalness: 0.02,
    }),
  );

  const pantryFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.pantryTileColor,
      roughness: 0.42,
      metalness: 0.06,
    }),
  );

  const vaultFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.vaultFloorColor,
      bumpMap: textures.vaultFloorBump,
      bumpScale: 0.012,
      roughness: 0.5,
      metalness: 0.24,
    }),
  );

  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.wallColor,
      roughness: 0.86,
      metalness: 0.03,
    }),
  );

  const wallAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.wallAccentColor,
      roughness: 0.78,
      metalness: 0.06,
    }),
  );

  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x202630,
      roughness: 0.44,
      metalness: 0.36,
    }),
  );

  const matteSlateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2d3542,
      roughness: 0.78,
      metalness: 0.08,
      bumpMap: textures.fabricBump,
      bumpScale: 0.008,
    }),
  );

  const brushedSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a0b0,
      roughness: 0.24,
      metalness: 0.86,
    }),
  );

  const woodDeskMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.woodDeskColor,
      bumpMap: textures.woodBump,
      bumpScale: 0.008,
      roughness: 0.56,
      metalness: 0.05,
    }),
  );

  const plasticBeigeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8c949c,
      roughness: 0.46,
      metalness: 0.12,
    }),
  );

  const darkPlasticMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1f27,
      roughness: 0.4,
      metalness: 0.16,
    }),
  );

  const monitorScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.crtScreenTexture,
      emissive: 0x19707a,
      emissiveMap: textures.crtScreenTexture,
      emissiveIntensity: 0.95,
      roughness: 0.15,
      metalness: 0.12,
    }),
  );

  const secondaryScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.crtSecondaryTexture,
      emissive: 0x1d4ed8,
      emissiveMap: textures.crtSecondaryTexture,
      emissiveIntensity: 0.82,
      roughness: 0.16,
      metalness: 0.12,
    }),
  );

  const execScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.execScreenTexture,
      emissive: 0x1e40af,
      emissiveMap: textures.execScreenTexture,
      emissiveIntensity: 0.88,
      roughness: 0.15,
      metalness: 0.12,
    }),
  );

  const diagScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.serverDiagTexture,
      emissive: 0x047857,
      emissiveMap: textures.serverDiagTexture,
      emissiveIntensity: 0.95,
      roughness: 0.16,
      metalness: 0.12,
    }),
  );

  const monitorOffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111518,
      roughness: 0.15,
      metalness: 0.25,
    }),
  );

  const glassPaneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8bb6d6,
      roughness: 0.08,
      metalness: 0.22,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );

  const paperWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85, metalness: 0.01 }),
  );
  const folderBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.72, metalness: 0.04 }),
  );
  const folderAmberMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72, metalness: 0.04 }),
  );
  const stickyYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.75 }),
  );

  // =========================================================================
  // 1. FLOORS, ANTI-STATIC SERVER FLOOR, HAZARD STRIPES & WOVEN RUGS
  // =========================================================================
  const mainFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(31.2, 0.2, 13.4)), carpetMat);
  mainFloor.position.set(0, -0.1, -0.5);
  mainFloor.receiveShadow = true;
  root.add(mainFloor);

  const pantryFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.9, 0.04, 7.5)), pantryFloorMat);
  pantryFloor.position.set(5.0, 0.0, 2.25);
  pantryFloor.receiveShadow = true;
  root.add(pantryFloor);

  // Pantry stainless doorway threshold transition strip
  const pantryThreshold = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.6, 0.015, 0.14)),
    brushedSteelMat,
  );
  pantryThreshold.position.set(5.1, 0.012, -1.5);
  root.add(pantryThreshold);

  const vaultFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.3, 0.03, 6.3)), vaultFloorMat);
  vaultFloor.position.set(-12.25, 0.0, -3.75);
  vaultFloor.receiveShadow = true;
  root.add(vaultFloor);

  // Server Vault safety caution threshold strip
  const cautionMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.cautionStripeTexture,
      roughness: 0.65,
      metalness: 0.08,
    }),
  );
  const vaultCautionBand = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.2, 0.018, 0.18)),
    cautionMat,
  );
  vaultCautionBand.position.set(-13.1, 0.015, -4.85);
  vaultCautionBand.receiveShadow = true;
  root.add(vaultCautionBand);

  // Executive Suite & Archive Lounge woven rugs with framed border trim
  const execRugMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d2838,
      roughness: 0.94,
      metalness: 0.02,
      bumpMap: textures.fabricBump,
      bumpScale: 0.01,
    }),
  );
  const rugBorderMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 }),
  );
  const addFramedRug = (x: number, z: number, w: number, d: number) => {
    const border = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.16, 0.012, d + 0.16)), rugBorderMat);
    border.position.set(x, 0.006, z);
    border.receiveShadow = true;
    const rug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.016, d)), execRugMat);
    rug.position.set(x, 0.008, z);
    rug.receiveShadow = true;
    root.add(border, rug);
  };
  addFramedRug(12.2, -3.7, 4.4, 3.8);
  addFramedRug(11.8, 3.2, 4.2, 3.4);
  addFramedRug(-6.3, 4.3, 4.1, 2.5);

  // =========================================================================
  // 2. WALLS, ARCHITECTURAL PANELS, WINDOWS & DOOR FRAMES
  // =========================================================================
  const H = 3.1;
  const addWall = (
    x: number,
    z: number,
    w: number,
    d: number,
    h = H,
    yCenter = H / 2,
    mat: THREE.Material = wallMat,
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, yCenter, z);
    mesh.castShadow = castShadows;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };

  // West outer wall (-15.55), East outer wall (+15.55), South cutaway perimeter wall (+6.1)
  addWall(-15.55, -0.5, 0.25, 13.4);
  addWall(15.55, -0.5, 0.25, 13.4);
  // Keep south perimeter wall low-cutaway (0.85m) across all wings so elevated 3/4 cameras never occlude!
  addWall(0, 6.1, 31.2, 0.25, 0.85, 0.425);
  const southCapTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(31.25, 0.05, 0.29)),
    darkTrimMat,
  );
  southCapTrim.position.set(0, 0.86, 6.1);
  root.add(southCapTrim);

  // North Wall (-7.05) with panoramic exterior windows, aluminum sills, mullions & edge louvers
  addWall(0, -7.05, 31.2, 0.25, 0.95, 0.475);
  addWall(0, -7.05, 31.2, 0.25, 0.45, 2.875);
  const northSill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(31.0, 0.06, 0.34)), darkTrimMat);
  northSill.position.set(0, 0.95, -7.02);
  northSill.receiveShadow = true;
  const northHeaderTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(31.0, 0.06, 0.3)), darkTrimMat);
  northHeaderTrim.position.set(0, 2.65, -7.02);
  root.add(northSill, northHeaderTrim);

  const mullionGeo = trackGeo(new THREE.BoxGeometry(0.45, 1.75, 0.28));
  const thinMullionGeo = trackGeo(new THREE.BoxGeometry(0.08, 1.72, 0.12));
  [-15.1, -12.2, -9.0, -4.5, -0.5, 1.0, 4.9, 9.0, 12.2, 15.1].forEach((mx) => {
    const m = new THREE.Mesh(mullionGeo, wallMat);
    m.position.set(mx, 1.8, -7.05);
    m.castShadow = castShadows;
    m.receiveShadow = true;
    root.add(m);
  });
  [-13.65, -10.6, -6.75, -2.5, 2.95, 6.95, 10.6, 13.65].forEach((mx) => {
    const tm = new THREE.Mesh(thinMullionGeo, darkTrimMat);
    tm.position.set(mx, 1.8, -7.0);
    root.add(tm);
  });
  const northGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(30.4, 1.7)), glassPaneMat);
  northGlass.position.set(0, 1.8, -6.96);
  root.add(northGlass);

  // Subtle architectural acoustic feature-wall panels aligned strictly to solid wall spans
  const addAccentPanel = (x: number, z: number, w: number, h: number, rotY = 0) => {
    const panel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), wallAccentMat);
    panel.position.set(x, h / 2 + 0.12, z);
    panel.rotation.y = rotY;
    panel.receiveShadow = true;
    root.add(panel);
  };
  addAccentPanel(-8.87, -1.1, 3.6, 2.55, Math.PI / 2); // SOC West Mid-Wall behind Whiteboard
  addAccentPanel(-8.87, 4.55, 2.4, 2.55, Math.PI / 2); // SOC West Lounge Sofa Wall
  addAccentPanel(15.41, -3.5, 5.4, 2.55, -Math.PI / 2); // Executive Suite East Wall
  addAccentPanel(9.13, 2.4, 5.0, 2.55, Math.PI / 2); // Archive Lounge West Wall

  const addDoorFrame = (x: number, z: number, rotY = 0, openingWidth = 2.66) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const half = openingWidth / 2 - 0.05;
    const leftJamb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 2.38, 0.11)), darkTrimMat);
    leftJamb.position.set(0, 1.19, -half);
    const rightJamb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 2.38, 0.11)), darkTrimMat);
    rightJamb.position.set(0, 1.19, half);
    const lintel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.3, 0.09, openingWidth + 0.06)),
      darkTrimMat,
    );
    lintel.position.set(0, 2.37, 0);
    const header = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 0.68, openingWidth)),
      wallMat,
    );
    header.position.set(0, 2.76, 0);
    const thresholdPlate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.26, 0.014, openingWidth - 0.12)),
      brushedSteelMat,
    );
    thresholdPlate.position.set(0, 0.008, 0);
    g.add(leftJamb, rightJamb, lintel, header, thresholdPlate);
    root.add(g);
  };

  // Partition: West Wing (x < -9.0) <-> SOC Floor (x > -9.0)
  addWall(-9.0, -6.05, 0.22, 1.9);
  addWall(-9.0, -1.1, 0.22, 4.0);
  addWall(-9.0, 4.55, 0.22, 2.9);
  addDoorFrame(-9.0, -4.1, 0, 2.1);
  addDoorFrame(-9.0, 2.0, 0, 2.25);

  // Partition: Server Room (z < -0.5) <-> Briefing / Lobby Room (z > -0.5)
  addWall(-14.35, -0.5, 2.3, 0.22);
  addWall(-10.1, -0.5, 2.2, 0.22);
  addDoorFrame(-12.2, -0.5, Math.PI / 2, 2.08);

  // Partition: SOC Floor <-> Corridor/Pantry (at x = 1.0)
  addWall(1.0, -5.6, 0.22, 2.8);
  addWall(1.0, -0.1, 0.22, 3.0);
  addWall(1.0, 5.0, 0.22, 2.0);
  addDoorFrame(1.0, -2.9, 0, 2.66);
  addDoorFrame(1.0, 2.7, 0, 2.66);

  // Partition: North Corridor <-> Pantry (at z = -1.5, Doorway 3 at x [3.8, 6.4])
  addWall(2.4, -1.5, 2.8, 0.22);
  addWall(7.7, -1.5, 2.6, 0.22);
  addDoorFrame(5.1, -1.5, Math.PI / 2, 2.66);

  // Partition: Corridor/Pantry (x < 9.0) <-> East Wing (x > 9.0)
  addWall(9.0, -5.2, 0.22, 3.6);
  addWall(9.0, 2.15, 0.22, 7.7);
  addDoorFrame(9.0, -2.55, 0, 1.76);

  // Partition: Executive Suite (z < -0.5) <-> Archive Lounge (z > -0.5)
  addWall(10.1, -0.5, 2.2, 0.22);
  addWall(14.35, -0.5, 2.3, 0.22);
  addDoorFrame(12.2, -0.5, Math.PI / 2, 2.08);

  // =========================================================================
  // 3. EXTERIOR CITY SKYLINE BACKDROP + WEATHER RAIN PARTICLES
  // =========================================================================
  const skylineMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.skylineNightTexture,
      color: 0xffffff,
      side: THREE.FrontSide,
    }),
  );
  const skylinePlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(58, 7.0)), skylineMat);
  skylinePlane.position.set(0, 1.5, -15.5);
  root.add(skylinePlane);

  const rainCount = 260;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = -16 + Math.random() * 32;
    rainPos[i * 3 + 1] = Math.random() * 5;
    rainPos[i * 3 + 2] = -7.6 - Math.random() * 3.8;
  }
  const rainGeo = trackGeo(new THREE.BufferGeometry());
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = trackMat(
    new THREE.PointsMaterial({
      color: 0x8ea8c8,
      size: 0.085,
      transparent: true,
      opacity: 0.45,
    }),
  );
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  root.add(rainPoints);

  // =========================================================================
  // 4. ERGONOMIC OFFICE CHAIRS (with InstancedMesh wheel casters & armrests)
  // =========================================================================
  const chairStemGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.038, 0.34, 8));
  const chairLegGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.035, 0.27));
  const chairSeatGeo = trackGeo(new THREE.BoxGeometry(0.47, 0.068, 0.45));
  const chairCushionGeo = trackGeo(new THREE.BoxGeometry(0.43, 0.035, 0.4));
  const chairSpineGeo = trackGeo(new THREE.BoxGeometry(0.075, 0.44, 0.048));
  const chairBackGeo = trackGeo(new THREE.BoxGeometry(0.43, 0.4, 0.055));
  const chairArmPostGeo = trackGeo(new THREE.BoxGeometry(0.035, 0.17, 0.04));
  const chairArmPadGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.028, 0.24));
  const chairHeadrestGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.11, 0.055));
  const casterWheelPositions: { x: number; y: number; z: number }[] = [];

  const buildOfficeChair = (x: number, z: number, rotY: number, isExecutive = false) => {
    const chair = new THREE.Group();
    chair.position.set(x, 0, z);
    chair.rotation.y = rotY;

    const stem = new THREE.Mesh(chairStemGeo, brushedSteelMat);
    stem.position.y = 0.22;
    chair.add(stem);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leg = new THREE.Mesh(chairLegGeo, darkTrimMat);
      leg.position.set(Math.sin(a) * 0.14, 0.055, Math.cos(a) * 0.14);
      leg.rotation.y = a;
      chair.add(leg);

      // Record world space caster coordinate for single InstancedMesh batch
      const localX = Math.sin(a) * 0.255;
      const localZ = Math.cos(a) * 0.255;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      casterWheelPositions.push({
        x: x + localX * cosR + localZ * sinR,
        y: 0.026,
        z: z - localX * sinR + localZ * cosR,
      });
    }

    const seatBase = new THREE.Mesh(chairSeatGeo, darkPlasticMat);
    seatBase.position.y = 0.42;
    seatBase.castShadow = castShadows;
    const seatCushion = new THREE.Mesh(chairCushionGeo, matteSlateMat);
    seatCushion.position.set(0, 0.455, 0.01);
    chair.add(seatBase, seatCushion);

    // Ergonomic Armrests
    [-0.24, 0.24].forEach((ax) => {
      const armPost = new THREE.Mesh(chairArmPostGeo, brushedSteelMat);
      armPost.position.set(ax, 0.51, -0.02);
      const armPad = new THREE.Mesh(chairArmPadGeo, darkPlasticMat);
      armPad.position.set(ax, 0.6, 0.02);
      chair.add(armPost, armPad);
    });

    const spine = new THREE.Mesh(chairSpineGeo, darkTrimMat);
    spine.position.set(0, 0.64, -0.25);
    chair.add(spine);

    const back = new THREE.Mesh(chairBackGeo, matteSlateMat);
    back.position.set(0, 0.79, -0.225);
    back.rotation.x = -0.1;
    back.castShadow = castShadows;
    chair.add(back);

    if (isExecutive) {
      const headrest = new THREE.Mesh(chairHeadrestGeo, darkPlasticMat);
      headrest.position.set(0, 1.07, -0.255);
      headrest.rotation.x = 0.08;
      chair.add(headrest);
    }

    root.add(chair);
  };

  // =========================================================================
  // 5. HERO WORKSTATIONS (Dual Screens, Pedestal Drawers, Lamps & Desk Story Props)
  // =========================================================================
  const deskLegGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.72, 0.055));

  const buildWorkstation = (
    x: number,
    z: number,
    variant: WorkstationVariant,
    monitorOn: boolean,
    withLamp: boolean,
    interactId?: string,
  ) => {
    const desk = new THREE.Group();
    desk.position.set(x, 0, z);

    // Layered beveled desktop & brushed under-frame
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.88, 0.055, 0.94)), woodDeskMat);
    top.position.y = 0.74;
    top.castShadow = castShadows;
    top.receiveShadow = true;
    desk.add(top);

    const frameApron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 0.04, 0.84)), darkTrimMat);
    frameApron.position.y = 0.695;
    desk.add(frameApron);

    const modesty = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.66, 0.44, 0.035)), darkTrimMat);
    modesty.position.set(0, 0.47, -0.36);
    desk.add(modesty);

    // Steel legs + leveling feet
    [
      [-0.85, -0.38],
      [0.85, -0.38],
      [-0.85, 0.38],
      [0.85, 0.38],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(deskLegGeo, brushedSteelMat);
      leg.position.set(lx, 0.36, lz);
      leg.castShadow = castShadows;
      desk.add(leg);
    });

    // Under-desk 3-drawer metal pedestal on right side
    const ped = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.56, 0.58)), darkTrimMat);
    ped.position.set(0.6, 0.3, 0.05);
    ped.castShadow = castShadows;
    desk.add(ped);
    for (let d = 0; d < 3; d++) {
      const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.018, 0.025)), brushedSteelMat);
      handle.position.set(0.6, 0.14 + d * 0.17, 0.35);
      desk.add(handle);
    }

    // Cable management spine dropping behind monitor
    const cableSpine = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 6)),
      darkPlasticMat,
    );
    cableSpine.position.set(-0.08, 0.41, -0.32);
    desk.add(cableSpine);

    // Desk blotter / mouse mat
    const matPad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.76, 0.008, 0.34)),
      matteSlateMat,
    );
    matPad.position.set(0.02, 0.771, 0.17);
    desk.add(matPad);

    // Primary workstation display (wide dual-bezel ergonomic monitor for hero fidelity)
    const standBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.025, 0.2)), darkTrimMat);
    standBase.position.set(-0.08, 0.78, -0.22);
    const standNeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.26, 0.05)), brushedSteelMat);
    standNeck.position.set(-0.08, 0.9, -0.24);
    const monFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.64, 0.4, 0.045)), darkPlasticMat);
    monFrame.position.set(-0.08, 1.06, -0.2);
    monFrame.castShadow = castShadows;
    const primaryMat =
      variant === 'executive' ? execScreenMat : monitorOn ? monitorScreenMat : monitorOffMat;
    const mainScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.59, 0.35)), primaryMat);
    mainScreen.position.set(-0.08, 1.06, -0.174);
    desk.add(standBase, standNeck, monFrame, mainScreen);

    // Angled secondary telemetry display (adds unmistakable SOC workstation depth!)
    const secMount = new THREE.Group();
    secMount.position.set(0.46, 1.04, -0.13);
    secMount.rotation.y = -0.34;
    const secArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.035, 0.035)), brushedSteelMat);
    secArm.position.set(-0.14, -0.08, -0.04);
    const secFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.34, 0.038)), darkPlasticMat);
    secFrame.castShadow = castShadows;
    const secScreen = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.4, 0.3)),
      monitorOn ? secondaryScreenMat : monitorOffMat,
    );
    secScreen.position.z = 0.022;
    secMount.add(secArm, secFrame, secScreen);
    desk.add(secMount);

    // Mechanical keyboard & ergonomic mouse
    const kbBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.02, 0.15)), darkPlasticMat);
    kbBody.position.set(-0.06, 0.782, 0.17);
    const kbKeys = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.41, 0.012, 0.12)), plasticBeigeMat);
    kbKeys.position.set(-0.06, 0.793, 0.17);
    const mouse = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.062, 0.024, 0.1)), darkPlasticMat);
    mouse.position.set(0.28, 0.785, 0.18);
    desk.add(kbBody, kbKeys, mouse);

    // Coffee mug on cork coaster (varied mug colors per analyst)
    const coaster = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.008, 10)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x7c5836, roughness: 0.85 })),
    );
    coaster.position.set(0.56, 0.772, 0.15);
    const mugColor =
      variant === 'player'
        ? 0xc2410c
        : variant === 'marcus'
          ? 0x15803d
          : variant === 'supervisor'
            ? 0x0284c7
            : 0x1e293b;
    const mug = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.042, 0.036, 0.095, 10)),
      trackMat(new THREE.MeshStandardMaterial({ color: mugColor, roughness: 0.28 })),
    );
    mug.position.set(0.56, 0.822, 0.15);
    desk.add(coaster, mug);

    // Personalized Storytelling Clutter per workstation
    if (variant === 'player') {
      // Spiral handover notebook + yellow sticky note on screen corner + pen
      const notebook = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.022, 0.24)), folderBlueMat);
      notebook.position.set(-0.56, 0.78, 0.19);
      notebook.rotation.y = 0.18;
      const note = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.065, 0.065, 0.005)), stickyYellowMat);
      note.position.set(-0.33, 1.18, -0.172);
      const pen = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.14, 6)), brushedSteelMat);
      pen.rotation.set(Math.PI / 2, 0, -0.35);
      pen.position.set(-0.44, 0.794, 0.23);
      desk.add(notebook, note, pen);
    } else if (variant === 'marcus') {
      // Reference binders + insulated thermos + VoIP desk phone
      const binder1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.045, 0.3)), darkTrimMat);
      binder1.position.set(-0.66, 0.79, 0.18);
      const binder2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.038, 0.28)), folderAmberMat);
      binder2.position.set(-0.66, 0.83, 0.18);
      binder2.rotation.y = -0.1;
      const thermos = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.21, 10)),
        brushedSteelMat,
      );
      thermos.position.set(0.72, 0.875, -0.18);
      desk.add(binder1, binder2, thermos);
    } else if (variant === 'supervisor') {
      // Elena's desk: stacked case files, small brass nameplate, sleek tablet
      const caseFolder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.025, 0.32)), folderAmberMat);
      caseFolder.position.set(-0.56, 0.782, 0.16);
      const sheet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.21, 0.006, 0.28)), paperWhiteMat);
      sheet.position.set(-0.55, 0.797, 0.16);
      const nameplate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.065, 0.045)), darkTrimMat);
      nameplate.position.set(-0.62, 0.8, -0.25);
      desk.add(caseFolder, sheet, nameplate);
    } else if (variant === 'executive') {
      const charterBook = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.045, 0.32)), folderBlueMat);
      charterBook.position.set(-0.58, 0.79, 0.18);
      const brassPlaque = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.075, 0.05)), brushedSteelMat);
      brassPlaque.position.set(-0.55, 0.805, -0.26);
      desk.add(charterBook, brassPlaque);
    }

    if (withLamp) {
      const lampBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.095, 0.03, 12)), darkTrimMat);
      lampBase.position.set(-0.68, 0.785, -0.18);
      const lowerArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.24, 0.028)), brushedSteelMat);
      lowerArm.position.set(-0.68, 0.9, -0.21);
      lowerArm.rotation.x = 0.22;
      const upperArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.2, 0.024)), brushedSteelMat);
      upperArm.position.set(-0.64, 1.07, -0.14);
      upperArm.rotation.z = -0.35;
      upperArm.rotation.x = -0.25;
      const lampShade = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.11, 0.11, 12)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xd97706,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.65,
            roughness: 0.35,
          }),
        ),
      );
      lampShade.position.set(-0.58, 1.13, -0.11);
      lampShade.rotation.z = -0.2;
      desk.add(lampBase, lowerArm, upperArm, lampShade);
    }

    if (interactId) {
      const proxy = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.9, 1.3, 1.1)),
        trackMat(new THREE.MeshBasicMaterial({ visible: false })),
      );
      proxy.position.set(0, 0.65, 0);
      proxy.userData.interactId = interactId;
      desk.add(proxy);
      interactablesRayGroup.add(proxy);
    }

    root.add(desk);
  };

  // Player Workstation (#01), Desk #02 (Marcus/Priya), Lead Desk #03 (Elena)
  buildWorkstation(-5.6, -4.0, 'player', true, true, 'player_workstation');
  buildOfficeChair(-5.6, -2.82, Math.PI, false);

  buildWorkstation(-1.8, -4.0, 'marcus', true, true);
  buildOfficeChair(-1.8, -2.82, Math.PI, false);

  buildWorkstation(-5.6, 1.15, 'supervisor', true, true, 'supervisor_desk');
  buildOfficeChair(-5.6, 2.28, Math.PI, false);

  // =========================================================================
  // 6. SERVER RACKS, INSTANCED LEDs, OVERHEAD CABLE TRAY & HVAC COOLING UNIT
  // =========================================================================
  const rackFrontMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.serverRackFrontTexture,
      roughness: 0.38,
      metalness: 0.45,
    }),
  );
  const rackBladeGeo = trackGeo(new THREE.BoxGeometry(0.94, 0.14, 0.04));

  // Collect LED transforms to render all rack LEDs in 2 InstancedMesh draw calls (amber & emerald/cyan)
  const emeraldLedMatrices: THREE.Matrix4[] = [];
  const amberLedMatrices: THREE.Matrix4[] = [];
  const ledDummy = new THREE.Object3D();

  const buildServerRack = (x: number, z: number, seedOffset = 0) => {
    const rack = new THREE.Group();
    rack.position.set(x, 0, z);
    const rackBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 2.22, 1.2)), darkPlasticMat);
    rackBody.position.y = 1.11;
    rackBody.castShadow = castShadows;
    rack.add(rackBody);

    // Top perforated exhaust crown
    const rackCrown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.08, 1.14)), darkTrimMat);
    rackCrown.position.y = 2.25;
    rack.add(rackCrown);

    // Front cabinet textured mesh door panel
    const frontDoor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.98, 2.02)), rackFrontMat);
    frontDoor.position.set(0, 1.1, 0.608);
    rack.add(frontDoor);

    for (let i = 0; i < 6; i++) {
      const blade = new THREE.Mesh(rackBladeGeo, darkTrimMat);
      blade.position.set(0, 0.38 + i * 0.28, 0.59);
      rack.add(blade);

      // Primary & secondary status LEDs pushed into InstancedMesh arrays
      ledDummy.position.set(x + 0.33, 0.38 + i * 0.28, z + 0.62);
      ledDummy.updateMatrix();
      if ((i + seedOffset) % 3 === 0) {
        amberLedMatrices.push(ledDummy.matrix.clone());
      } else {
        emeraldLedMatrices.push(ledDummy.matrix.clone());
      }

      ledDummy.position.set(x + 0.24, 0.38 + i * 0.28, z + 0.62);
      ledDummy.updateMatrix();
      emeraldLedMatrices.push(ledDummy.matrix.clone());
    }
    root.add(rack);
  };

  buildServerRack(-8.15, -5.95, 0);
  buildServerRack(-14.2, -5.85, 1);
  buildServerRack(-12.0, -5.85, 2);

  // Render all collected Server LEDs via InstancedMesh
  const ledGeo = trackGeo(new THREE.BoxGeometry(0.052, 0.026, 0.022));
  const amberLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.6,
    }),
  );
  const greenLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.55,
    }),
  );
  if (emeraldLedMatrices.length > 0) {
    const emeraldMesh = new THREE.InstancedMesh(ledGeo, greenLedMat, emeraldLedMatrices.length);
    emeraldLedMatrices.forEach((m, idx) => emeraldMesh.setMatrixAt(idx, m));
    emeraldMesh.instanceMatrix.needsUpdate = true;
    root.add(emeraldMesh);
  }
  if (amberLedMatrices.length > 0) {
    const amberMesh = new THREE.InstancedMesh(ledGeo, amberLedMat, amberLedMatrices.length);
    amberLedMatrices.forEach((m, idx) => amberMesh.setMatrixAt(idx, m));
    amberMesh.instanceMatrix.needsUpdate = true;
    root.add(amberMesh);
  }

  // Overhead steel cable tray linking Server Vault racks (-14.2..-11.8 at y=2.36)
  const cableTray = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.5, 0.06, 0.42)),
    brushedSteelMat,
  );
  cableTray.position.set(-13.1, 2.38, -5.85);
  const cableBundle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.45, 0.04, 0.24)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.65 })),
  );
  cableBundle.position.set(-13.1, 2.42, -5.85);
  root.add(cableTray, cableBundle);

  // Wall-mounted Precision HVAC Cooling Cabinet in Server Vault (-9.55, 0, -5.9)
  const hvacUnit = new THREE.Group();
  hvacUnit.position.set(-9.55, 0, -6.15);
  const hvacBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 1.9, 0.68)), plasticBeigeMat);
  hvacBody.position.y = 0.95;
  hvacBody.castShadow = castShadows;
  const hvacGrille = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.62, 0.04)), darkTrimMat);
  hvacGrille.position.set(0, 1.35, 0.34);
  hvacUnit.add(hvacBody, hvacGrille);
  root.add(hvacUnit);

  // Server Vault Diagnostics Console at (-14.45, 0, -2.7) facing +X
  const srvConsole = new THREE.Group();
  srvConsole.position.set(-14.45, 0, -2.7);
  const scPedestal = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.92, 1.15)), darkTrimMat);
  scPedestal.position.y = 0.46;
  scPedestal.castShadow = castShadows;
  const scTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.045, 1.2)), brushedSteelMat);
  scTop.position.y = 0.93;
  const scBezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.44, 0.58)), darkPlasticMat);
  scBezel.position.set(-0.08, 1.18, 0);
  const scScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.48, 0.36)), diagScreenMat);
  scScreen.rotation.y = Math.PI / 2;
  scScreen.position.set(0.036, 1.18, 0);
  const scKb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.025, 0.44)), darkPlasticMat);
  scKb.position.set(0.24, 0.96, 0);
  const scLogbook = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.025, 0.28)), folderAmberMat);
  scLogbook.position.set(0.18, 0.96, 0.4);
  srvConsole.add(scPedestal, scTop, scBezel, scScreen, scKb, scLogbook);
  root.add(srvConsole);

  // =========================================================================
  // 7. BRIEFING ROOM, LOBBY SIGNAGE, ENTRANCE DOOR & SECURITY DESK
  // =========================================================================
  const meetingTable = new THREE.Group();
  meetingTable.position.set(-11.95, 0, 2.4);
  const mtTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.08, 0.065, 1.72)), woodDeskMat);
  mtTop.position.y = 0.74;
  mtTop.castShadow = castShadows;
  mtTop.receiveShadow = true;
  const mtEdge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.12, 0.035, 1.76)), darkTrimMat);
  mtEdge.position.y = 0.715;
  const mtBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.69, 0.72)), darkTrimMat);
  mtBase.position.y = 0.345;
  // Center tabletop conference mic + 2 briefing folders + water carafe
  const confMic = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.04, 8)),
    darkPlasticMat,
  );
  confMic.position.set(0, 0.79, 0);
  const briefDoc1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.015, 0.32)), paperWhiteMat);
  briefDoc1.position.set(-0.55, 0.78, -0.42);
  briefDoc1.rotation.y = 0.12;
  const briefDoc2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.015, 0.32)), folderBlueMat);
  briefDoc2.position.set(0.55, 0.78, 0.42);
  briefDoc2.rotation.y = -0.15;
  const waterCarafe = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.055, 0.07, 0.2, 10)),
    glassPaneMat,
  );
  waterCarafe.position.set(0.32, 0.87, -0.15);
  meetingTable.add(mtTop, mtEdge, mtBase, confMic, briefDoc1, briefDoc2, waterCarafe);
  root.add(meetingTable);
  buildOfficeChair(-12.5, 1.22, 0);
  buildOfficeChair(-11.4, 1.22, 0);
  buildOfficeChair(-12.5, 3.58, Math.PI);
  buildOfficeChair(-11.4, 3.58, Math.PI);

  // Wall-mounted Briefing Status Display on Server/Meeting divider facing +Z
  const briefFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.74, 1.04, 0.07)), darkTrimMat);
  briefFrame.position.set(-10.15, 1.72, -0.35);
  const briefScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.6, 0.9)), secondaryScreenMat);
  briefScreen.position.set(-10.15, 1.72, -0.31);
  root.add(briefFrame, briefScreen);

  // Corporate Asterion Emblem Sign on West Lobby North Partition (-13.25, 2.02, -0.34 facing +Z)
  const lobbySignFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.56, 0.06)), darkTrimMat);
  lobbySignFrame.position.set(-14.2, 2.05, -0.35);
  const lobbySignFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.58, 0.48)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.lobbySignTexture,
        emissive: 0x0c4a6e,
        emissiveMap: textures.lobbySignTexture,
        emissiveIntensity: 0.45,
        roughness: 0.35,
      }),
    ),
  );
  lobbySignFace.position.set(-14.2, 2.05, -0.315);
  root.add(lobbySignFrame, lobbySignFace);

  // Lobby Security Desk at (-14.5, 0, 4.55)
  const recDesk = new THREE.Group();
  recDesk.position.set(-14.5, 0, 4.55);
  const rdBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.96, 1.3)), darkTrimMat);
  rdBody.position.y = 0.48;
  rdBody.castShadow = castShadows;
  const rdTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.06, 1.38)), woodDeskMat);
  rdTop.position.y = 0.99;
  const rdRiser = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.28, 1.24)), glassPaneMat);
  rdRiser.position.set(0.44, 1.16, 0);
  const rdMon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.36, 0.48)), darkPlasticMat);
  rdMon.position.set(-0.15, 1.22, -0.15);
  const rdScr = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.42, 0.3)), monitorScreenMat);
  rdScr.rotation.y = Math.PI / 2;
  rdScr.position.set(-0.075, 1.22, -0.15);
  const visitorLog = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.025, 0.32)), paperWhiteMat);
  visitorLog.position.set(0.14, 1.03, 0.32);
  recDesk.add(rdBody, rdTop, rdRiser, rdMon, rdScr, visitorLog);
  root.add(recDesk);

  // Main Lobby Entrance / Exit Door on West Perimeter (-15.4, 0, 2.2)
  const lobbyDoor = new THREE.Group();
  lobbyDoor.position.set(-15.4, 0, 2.2);
  const ldFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 2.4, 1.5)), darkTrimMat);
  ldFrame.position.y = 1.2;
  const ldSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 2.26, 1.26)), woodDeskMat);
  ldSlab.position.set(0.02, 1.13, 0);
  const ldGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 1.15, 0.48)), glassPaneMat);
  ldGlass.position.set(0.02, 1.48, 0.14);
  const ldPushBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.04, 0.85)), brushedSteelMat);
  ldPushBar.position.set(0.12, 1.02, 0);
  const ldReader = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 0.15, 0.09)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x064e3b,
        emissive: 0x10b981,
        emissiveIntensity: 1.4,
      }),
    ),
  );
  ldReader.position.set(0.12, 1.18, -0.82);
  const ldSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 0.2, 0.65)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x38bdf8, emissiveIntensity: 0.7 })),
  );
  ldSign.position.set(0.11, 2.52, 0);
  lobbyDoor.add(ldFrame, ldSlab, ldGlass, ldPushBar, ldReader, ldSign);
  root.add(lobbyDoor);

  // =========================================================================
  // 8. SOC LOUNGE, SHIFT WHITEBOARD & CORRIDOR CORKBOARD + SAFETY PROPS
  // =========================================================================
  const sofaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x303e52,
      roughness: 0.88,
      bumpMap: textures.fabricBump,
      bumpScale: 0.012,
    }),
  );
  const pillowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475b75, roughness: 0.84 }),
  );
  const sofa = new THREE.Group();
  sofa.position.set(-7.25, 0, 4.3);
  const sofaBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.34, 1.12)), sofaMat);
  sofaBase.position.y = 0.22;
  sofaBase.castShadow = castShadows;
  const sofaBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.58, 1.12)), sofaMat);
  sofaBack.position.set(-0.78, 0.52, 0);
  const armL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.44, 0.2)), sofaMat);
  armL.position.set(0, 0.44, -0.46);
  const armR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.44, 0.2)), sofaMat);
  armR.position.set(0, 0.44, 0.46);
  const cushion1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.26, 0.28)), pillowMat);
  cushion1.position.set(-0.56, 0.5, -0.22);
  cushion1.rotation.z = -0.22;
  sofa.add(sofaBase, sofaBack, armL, armR, cushion1);
  root.add(sofa);

  const loungeTable = new THREE.Group();
  loungeTable.position.set(-5.15, 0, 4.35);
  const ltTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.05, 0.86)), woodDeskMat);
  ltTop.position.y = 0.44;
  ltTop.castShadow = castShadows;
  const ltBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.42, 0.24)), darkTrimMat);
  ltBase.position.y = 0.21;
  const ltMag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.015, 0.3)), folderBlueMat);
  ltMag.position.set(-0.12, 0.472, 0.08);
  ltMag.rotation.y = 0.25;
  const ltMug = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.038, 0.034, 0.085, 8)),
    paperWhiteMat,
  );
  ltMug.position.set(0.18, 0.505, -0.14);
  loungeTable.add(ltTop, ltBase, ltMag, ltMug);
  root.add(loungeTable);

  // Shift Briefing Whiteboard on West SOC Partition Wall (-8.86, 1.45, -0.9)
  const wbGroup = new THREE.Group();
  wbGroup.position.set(-8.86, 1.45, -0.9);
  const wbFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.18, 1.84)), brushedSteelMat);
  const wbBoard = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.74, 1.08)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.whiteboardTexture, roughness: 0.34 })),
  );
  wbBoard.rotation.y = Math.PI / 2;
  wbBoard.position.x = 0.036;
  const wbTray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.04, 1.74)), brushedSteelMat);
  wbTray.position.set(0.06, -0.59, 0);
  const marker1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6)), folderBlueMat);
  marker1.rotation.x = Math.PI / 2;
  marker1.position.set(0.07, -0.56, -0.2);
  wbGroup.add(wbFrame, wbBoard, wbTray, marker1);
  root.add(wbGroup);

  // =========================================================================
  // 9. PANTRY COUNTER, APPLIANCES, CORKBOARD, CLOCK & FIRE EXTINGUISHER
  // =========================================================================
  const counter = new THREE.Group();
  counter.position.set(8.25, 0, 2.25);
  const counterBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.88, 3.82)), darkTrimMat);
  counterBody.position.y = 0.44;
  counterBody.castShadow = castShadows;
  counterBody.receiveShadow = true;
  const counterTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.02, 0.06, 3.88)), woodDeskMat);
  counterTop.position.y = 0.91;
  // Backsplash + stainless sink basin
  const backsplash = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.34, 3.82)), pantryFloorMat);
  backsplash.position.set(0.47, 1.1, 0);
  const sinkRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.02, 0.56)), brushedSteelMat);
  sinkRim.position.set(-0.08, 0.945, -1.55);
  const faucet = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.24, 8)), brushedSteelMat);
  faucet.position.set(0.14, 1.06, -1.55);
  counter.add(counterBody, counterTop, backsplash, sinkRim, faucet);
  root.add(counter);

  // Upper floating pantry mug shelf above counter
  const mugShelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.04, 1.4)), woodDeskMat);
  mugShelf.position.set(8.7, 1.85, 1.65);
  root.add(mugShelf);
  [1.2, 1.42, 1.65, 1.88].forEach((mz, idx) => {
    const shelfMug = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.04, 0.036, 0.09, 8)),
      idx % 2 === 0 ? paperWhiteMat : folderBlueMat,
    );
    shelfMug.position.set(8.66, 1.915, mz);
    root.add(shelfMug);
  });

  // Coffee Machine at (8.15, 0.94, 1.1)
  const coffee = new THREE.Group();
  coffee.position.set(8.15, 0.94, 1.1);
  const cBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.48, 0.42)), darkPlasticMat);
  cBody.position.y = 0.24;
  const cTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.1, 0.44)), brushedSteelMat);
  cTrim.position.y = 0.46;
  const cCarafe = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.16, 10)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x2c1608, roughness: 0.18 })),
  );
  cCarafe.position.set(-0.14, 0.11, 0);
  const cLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.03, 0.03, 0.06)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.8 })),
  );
  cLed.position.set(-0.21, 0.35, 0.1);
  coffee.add(cBody, cTrim, cCarafe, cLed);
  root.add(coffee);

  // Herbal Tea Kettle & Tin Tray at (8.15, 0.94, 1.9)
  const teaGroup = new THREE.Group();
  teaGroup.position.set(8.15, 0.94, 1.9);
  const teaBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 12)), darkTrimMat);
  teaBase.position.y = 0.015;
  const kettle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.25, 12)), brushedSteelMat);
  kettle.position.y = 0.15;
  const teaLid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 10)), darkTrimMat);
  teaLid.position.y = 0.29;
  const teaBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.08, 0.2)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.65 })),
  );
  teaBox.position.set(-0.08, 0.04, 0.22);
  teaGroup.add(teaBase, kettle, teaLid, teaBox);
  root.add(teaGroup);

  // Water Dispenser at (8.15, 0.94, 2.75)
  const water = new THREE.Group();
  water.position.set(8.15, 0.94, 2.75);
  const wTower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.42, 0.36)), plasticBeigeMat);
  wTower.position.y = 0.21;
  const wJug = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 12)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.15,
        transparent: true,
        opacity: 0.62,
      }),
    ),
  );
  wJug.position.y = 0.62;
  const wSpout = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.06, 0.08)), darkTrimMat);
  wSpout.position.set(-0.18, 0.26, 0);
  water.add(wTower, wJug, wSpout);
  root.add(water);

  // Pantry Cooler / Fridge at (8.22, 0, 4.45)
  const fridge = new THREE.Group();
  fridge.position.set(8.22, 0, 4.45);
  const fBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 1.95, 0.92)), brushedSteelMat);
  fBody.position.y = 0.975;
  fBody.castShadow = castShadows;
  const fHandle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.65, 0.05)), darkTrimMat);
  fHandle.position.set(-0.44, 1.15, -0.3);
  const fSeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.87, 0.03, 0.94)), darkTrimMat);
  fSeam.position.y = 1.38;
  fridge.add(fBody, fHandle, fSeam);
  root.add(fridge);

  // Pantry Dining Table & 2 Chairs
  const pTable = new THREE.Group();
  pTable.position.set(4.5, 0, 2.75);
  const ptTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.06, 1.1)), woodDeskMat);
  ptTop.position.y = 0.74;
  ptTop.castShadow = castShadows;
  const ptPed = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.14, 0.72, 10)), brushedSteelMat);
  ptPed.position.y = 0.36;
  const ptNapkins = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.1, 0.08)), brushedSteelMat);
  ptNapkins.position.set(0.18, 0.82, -0.1);
  pTable.add(ptTop, ptPed, ptNapkins);
  root.add(pTable);
  buildOfficeChair(3.35, 2.75, Math.PI / 2);
  buildOfficeChair(5.65, 2.75, -Math.PI / 2);

  // Cork Notice Board on Pantry/Corridor Wall (2.3, 1.55, -1.36 facing +Z)
  const corkBoard = new THREE.Group();
  corkBoard.position.set(2.4, 1.58, -1.37);
  const cbFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.84, 0.04)), woodDeskMat);
  const cbFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.14, 0.76)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.corkboardTexture, roughness: 0.88 })),
  );
  cbFace.position.z = 0.022;
  corkBoard.add(cbFrame, cbFace);
  root.add(corkBoard);

  // Wall Clock over North SOC/Corridor wall (-0.25, 2.32, 0) & Fire Extinguisher
  const wallClock = new THREE.Group();
  wallClock.position.set(2.4, 2.28, -1.62);
  const clkRim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16)),
    darkTrimMat,
  );
  clkRim.rotation.x = Math.PI / 2;
  const clkFace = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.17, 16)), paperWhiteMat);
  clkFace.position.z = -0.022;
  clkFace.rotation.y = Math.PI;
  wallClock.add(clkRim, clkFace);
  root.add(wallClock);

  const fireExt = new THREE.Group();
  fireExt.position.set(1.22, 0.65, -0.35);
  const feBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.45, 10)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.32, metalness: 0.25 })),
  );
  const feValve = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.09, 0.08)), darkTrimMat);
  feValve.position.y = 0.25;
  fireExt.add(feBody, feValve);
  root.add(fireExt);

  // =========================================================================
  // 10. RESTROOM DOOR, EXIT SIGN & EXECUTIVE WING / ARCHIVE LOUNGE
  // =========================================================================
  const rrDoor = new THREE.Group();
  rrDoor.position.set(8.92, 0, -4.2);
  const rrFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 2.35, 1.25)), darkTrimMat);
  rrFrame.position.y = 1.175;
  const rrSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 2.25, 1.08)), woodDeskMat);
  rrSlab.position.set(-0.02, 1.125, 0);
  const rrHandle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.04, 0.16)), brushedSteelMat);
  rrHandle.position.set(-0.12, 1.05, 0.36);
  const rrPlaque = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.04, 0.22, 0.56)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0f766e, emissive: 0x14b8a6, emissiveIntensity: 0.75 })),
  );
  rrPlaque.position.set(-0.1, 2.52, 0);
  rrDoor.add(rrFrame, rrSlab, rrHandle, rrPlaque);
  root.add(rrDoor);

  const exitSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.18, 0.48)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xef4444, emissiveIntensity: 1.1 })),
  );
  exitSign.position.set(1.0, 2.55, -2.9);
  root.add(exitSign);

  // Executive Suite Strategy Workstation at (12.45, 0, -4.65)
  buildWorkstation(12.45, -4.65, 'executive', true, true, 'executive_terminal');
  buildOfficeChair(12.45, -3.5, Math.PI, true);

  // Executive Bookcase at (14.8, 0, -5.7) with layered books & shelf dividers
  const execCase = new THREE.Group();
  execCase.position.set(14.8, 0, -5.7);
  const ecFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 2.08, 1.38)), woodDeskMat);
  ecFrame.position.y = 1.04;
  ecFrame.castShadow = castShadows;
  execCase.add(ecFrame);
  for (let s = 0; s < 3; s++) {
    const shelfBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.04, 1.3)), darkTrimMat);
    shelfBoard.position.set(-0.04, 0.4 + s * 0.52, 0);
    const binder = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.42, 0.28, 0.92)),
      s === 1 ? folderAmberMat : s === 2 ? folderBlueMat : darkTrimMat,
    );
    binder.position.set(-0.22, 0.56 + s * 0.52, 0);
    execCase.add(shelfBoard, binder);
  }
  root.add(execCase);

  // Framed Corporate Charter Art on Executive South Divider Wall (10.1, 1.68, -0.64)
  const artFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.85, 0.05)), darkTrimMat);
  artFrame.position.set(10.1, 1.68, -0.64);
  const artCanvas = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.96, 0.72)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.65 })),
  );
  artCanvas.position.set(10.1, 1.68, -0.67);
  artCanvas.rotation.y = Math.PI;
  root.add(artFrame, artCanvas);

  // Executive Standing Floor Lamp at (10.0, 0, -5.8)
  const floorLamp = new THREE.Group();
  floorLamp.position.set(10.0, 0, -5.8);
  const flBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 0.04, 12)), darkTrimMat);
  flBase.position.y = 0.02;
  const flPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 1.65, 8)), brushedSteelMat);
  flPole.position.y = 0.84;
  const flShade = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.16, 0.24, 0.28, 12)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.68,
        roughness: 0.45,
      }),
    ),
  );
  flShade.position.y = 1.68;
  floorLamp.add(flBase, flPole, flShade);
  root.add(floorLamp);

  // Archive Lounge Steel Archive Cabinets at (14.8, 0, 2.05)
  const archiveCab = new THREE.Group();
  archiveCab.position.set(14.8, 0, 2.05);
  const acBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 1.55, 1.9)), brushedSteelMat);
  acBody.position.y = 0.775;
  acBody.castShadow = castShadows;
  archiveCab.add(acBody);
  for (let d = 0; d < 3; d++) {
    const drawerTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.36, 1.7)), darkTrimMat);
    drawerTrim.position.set(-0.43, 0.32 + d * 0.44, 0);
    const pullHandle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.04, 0.36)), brushedSteelMat);
    pullHandle.position.set(-0.46, 0.36 + d * 0.44, 0);
    archiveCab.add(drawerTrim, pullHandle);
  }
  const ledgerBinder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.08, 0.42)), folderAmberMat);
  ledgerBinder.position.set(-0.08, 1.59, -0.25);
  const archiveBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.24, 0.42)), paperWhiteMat);
  archiveBox.position.set(-0.05, 1.67, 0.45);
  archiveCab.add(ledgerBinder, archiveBox);

  const acProxy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.1, 1.6, 2.0)),
    trackMat(new THREE.MeshBasicMaterial({ visible: false })),
  );
  acProxy.position.set(0, 0.8, 0);
  acProxy.userData.interactId = 'archive_cabinet';
  archiveCab.add(acProxy);
  interactablesRayGroup.add(acProxy);
  root.add(archiveCab);

  // Archive Reading Sofa & Side Table
  const archiveSofa = new THREE.Group();
  archiveSofa.position.set(10.55, 0, 4.35);
  const asBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.34, 1.05)), sofaMat);
  asBase.position.y = 0.22;
  asBase.castShadow = castShadows;
  const asBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.56, 0.28)), sofaMat);
  asBack.position.set(0, 0.52, 0.38);
  const asPillow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.24, 0.18)), pillowMat);
  asPillow.position.set(-0.42, 0.5, 0.16);
  asPillow.rotation.x = 0.2;
  archiveSofa.add(asBase, asBack, asPillow);
  root.add(archiveSofa);

  const archiveTable = new THREE.Group();
  archiveTable.position.set(12.15, 0, 4.35);
  const atTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, 0.05, 0.7)), woodDeskMat);
  atTop.position.y = 0.44;
  const atBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.42, 0.22)), darkTrimMat);
  atBase.position.y = 0.21;
  const atLedger = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.025, 0.32)), folderAmberMat);
  atLedger.position.set(0.05, 0.478, -0.05);
  atLedger.rotation.y = 0.25;
  archiveTable.add(atTop, atBase, atLedger);
  root.add(archiveTable);

  // Render all chair wheel casters in ONE InstancedMesh draw call
  if (casterWheelPositions.length > 0) {
    const casterGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.028, 6));
    casterGeo.rotateZ(Math.PI / 2);
    const casterInstanced = new THREE.InstancedMesh(
      casterGeo,
      darkPlasticMat,
      casterWheelPositions.length,
    );
    const cDummy = new THREE.Object3D();
    casterWheelPositions.forEach((pos, idx) => {
      cDummy.position.set(pos.x, pos.y, pos.z);
      cDummy.updateMatrix();
      casterInstanced.setMatrixAt(idx, cDummy.matrix);
    });
    casterInstanced.instanceMatrix.needsUpdate = true;
    root.add(casterInstanced);
  }

  // =========================================================================
  // 11. BOTANICAL POTTED PLANTS (shared geometries & dual-tone foliage)
  // =========================================================================
  const plantPotGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.16, 0.36, 12));
  const plantRimGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.23, 0.04, 12));
  const plantSoilGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 10));
  const plantBladeGeo = trackGeo(new THREE.ConeGeometry(0.095, 0.54, 5));
  const plantPotMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.78 }));
  const plantSoilMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x291f18, roughness: 0.96 }));
  const plantLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x27573a, roughness: 0.68 }));
  const plantLeafInnerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x36734c, roughness: 0.62 }),
  );

  const buildPlant = (x: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, 0, z);
    const pot = new THREE.Mesh(plantPotGeo, plantPotMat);
    pot.position.y = 0.18;
    const rim = new THREE.Mesh(plantRimGeo, darkTrimMat);
    rim.position.y = 0.36;
    const soil = new THREE.Mesh(plantSoilGeo, plantSoilMat);
    soil.position.y = 0.365;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const blade = new THREE.Mesh(plantBladeGeo, plantLeafMat);
      blade.position.set(Math.cos(a) * 0.1, 0.53, Math.sin(a) * 0.1);
      blade.rotation.z = -Math.cos(a) * 0.48;
      blade.rotation.x = Math.sin(a) * 0.48;
      p.add(blade);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const bladeIn = new THREE.Mesh(plantBladeGeo, plantLeafInnerMat);
      bladeIn.scale.set(0.75, 0.85, 0.75);
      bladeIn.position.set(Math.cos(a) * 0.05, 0.58, Math.sin(a) * 0.05);
      bladeIn.rotation.z = -Math.cos(a) * 0.24;
      bladeIn.rotation.x = Math.sin(a) * 0.24;
      p.add(bladeIn);
    }
    p.add(pot, rim, soil);
    root.add(p);
  };
  buildPlant(-8.3, 5.2);
  buildPlant(-9.65, 5.2);
  buildPlant(1.65, -6.2);
  buildPlant(1.65, 5.2);
  buildPlant(9.6, 5.2);
  buildPlant(14.8, 5.2);

  // =========================================================================
  // 12. WALL-MOUNTED FLUORESCENT SCONCES (zero camera occlusion)
  // =========================================================================
  const ceilingPanels: THREE.MeshStandardMaterial[] = [];
  const sconceHousingGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.1, 0.12));
  const sconceDiffGeo = trackGeo(new THREE.PlaneGeometry(1.06, 0.08));
  const sconceConfigs: { x: number; z: number; rotY: number }[] = [
    { x: -15.35, z: -3.6, rotY: Math.PI / 2 },
    { x: -15.35, z: 1.9, rotY: Math.PI / 2 },
    { x: -8.84, z: -3.6, rotY: Math.PI / 2 },
    { x: -8.84, z: 1.4, rotY: Math.PI / 2 },
    { x: 0.84, z: -5.5, rotY: -Math.PI / 2 },
    { x: 8.92, z: -4.2, rotY: -Math.PI / 2 },
    { x: 8.92, z: 2.2, rotY: -Math.PI / 2 },
    { x: 9.16, z: -5.2, rotY: Math.PI / 2 },
    { x: 15.32, z: -3.5, rotY: -Math.PI / 2 },
    { x: 15.32, z: 2.2, rotY: -Math.PI / 2 },
  ];
  sconceConfigs.forEach(({ x, z, rotY }) => {
    const sconce = new THREE.Group();
    sconce.position.set(x, 2.65, z);
    sconce.rotation.y = rotY;
    const housing = new THREE.Mesh(sconceHousingGeo, darkTrimMat);
    const panelMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdbeafe,
        emissive: 0xcbd5e1,
        emissiveIntensity: 0.45,
        roughness: 0.3,
      }),
    );
    ceilingPanels.push(panelMat);
    const diffuser = new THREE.Mesh(sconceDiffGeo, panelMat);
    diffuser.position.set(0, -0.02, 0.065);
    sconce.add(housing, diffuser);
    root.add(sconce);
  });

  // =========================================================================
  // 13. INTERACTIVE OBJECT GROUND RING INDICATOR
  // =========================================================================
  const ringMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const highlightRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.45, 0.56, 24)), ringMat);
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.set(INTERACTIVE_OBJECTS[0].position.x, 0.03, INTERACTIVE_OBJECTS[0].position.z);
  highlightRing.visible = false;
  root.add(highlightRing);

  return {
    root,
    interactablesRayGroup,
    highlightRing,
    ceilingPanels,
    monitorScreenMat,
    skylineMat,
    rainPoints,
    rainMat,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
