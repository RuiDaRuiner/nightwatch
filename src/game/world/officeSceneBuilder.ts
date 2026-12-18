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
  serverLedMats: { amber: THREE.MeshStandardMaterial; teal: THREE.MeshStandardMaterial };
  lampShadeMats: THREE.MeshStandardMaterial[];
  rainPoints: THREE.LineSegments | null;
  rainMat: THREE.LineBasicMaterial;
  dispose: () => void;
}

export function buildOfficeScene(
  textures: OfficeTextureSet,
  castShadows: boolean,
): OfficeSceneHandles {
  const root = new THREE.Group();
  const interactablesRayGroup = new THREE.Group();
  root.add(interactablesRayGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const localTextures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Shared PBR Materials
  const carpetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.carpetColor,
      bumpMap: textures.carpetBump,
      bumpScale: 0.015,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );

  const pantryFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.pantryTileColor,
      roughness: 0.45,
      metalness: 0.08,
    }),
  );

  const vaultFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d232c,
      roughness: 0.56,
      metalness: 0.18,
    }),
  );

  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.wallColor,
      roughness: 0.85,
      metalness: 0.04,
    }),
  );

  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x222730,
      roughness: 0.48,
      metalness: 0.35,
    }),
  );

  const brushedSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8d97a5,
      roughness: 0.26,
      metalness: 0.85,
    }),
  );

  const woodDeskMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.woodDeskColor,
      roughness: 0.62,
      metalness: 0.05,
    }),
  );

  const plasticBeigeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9aa097,
      roughness: 0.52,
      metalness: 0.08,
    }),
  );

  const darkPlasticMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d2229,
      roughness: 0.44,
      metalness: 0.14,
    }),
  );

  const monitorScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      map: textures.crtScreenTexture,
      emissive: 0x0f766e,
      emissiveMap: textures.crtScreenTexture,
      emissiveIntensity: 0.92,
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
      color: 0x7da8cf,
      roughness: 0.08,
      metalness: 0.34,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );

  const lampShadeMats: THREE.MeshStandardMaterial[] = [];

  // 1. FLOORS (West Wing x=-15.6..East Wing x=15.6 => width 31.2, centered at x=0)
  const mainFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(31.2, 0.2, 13.4)), carpetMat);
  mainFloor.position.set(0, -0.1, -0.5);
  mainFloor.receiveShadow = true;
  root.add(mainFloor);

  // Pantry linoleum tile (+0.02m Y to avoid Z-fighting)
  const pantryFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.9, 0.04, 7.5)), pantryFloorMat);
  pantryFloor.position.set(5.0, 0.0, 2.25);
  pantryFloor.receiveShadow = true;
  root.add(pantryFloor);

  // Server & Evidence Vault raised anti-static floor (+0.015m Y)
  const vaultFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.3, 0.03, 6.3)), vaultFloorMat);
  vaultFloor.position.set(-12.25, 0.0, -3.75);
  vaultFloor.receiveShadow = true;
  root.add(vaultFloor);

  // Executive Suite & Archive Lounge woven accent rug
  const execRugMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.94, metalness: 0.02 }),
  );
  const execRug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.016, 3.8)), execRugMat);
  execRug.position.set(12.2, 0.008, -3.7);
  execRug.receiveShadow = true;
  root.add(execRug);

  const archiveRug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.016, 2.8)), execRugMat);
  archiveRug.position.set(10.85, 0.008, 3.85);
  archiveRug.receiveShadow = true;
  root.add(archiveRug);

  // SOC Operations Floor zone rugs anchoring analyst pods and SW break lounge
  const socPodRugMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x162232, roughness: 0.94, metalness: 0.04 }),
  );
  const socTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.72, metalness: 0.1 }),
  );
  const socPodRug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.014, 3.6)), socPodRugMat);
  socPodRug.position.set(-3.7, 0.007, -3.55);
  socPodRug.receiveShadow = true;
  root.add(socPodRug);
  const socPodTrimN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.24, 0.016, 0.05)), socTrimMat);
  socPodTrimN.position.set(-3.7, 0.008, -5.35);
  const socPodTrimS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.24, 0.016, 0.05)), socTrimMat);
  socPodTrimS.position.set(-3.7, 0.008, -1.75);
  root.add(socPodTrimN, socPodTrimS);

  const socLowerRug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.014, 2.8)), socPodRugMat);
  socLowerRug.position.set(-3.7, 0.007, 1.5);
  socLowerRug.receiveShadow = true;
  root.add(socLowerRug);
  const socLowerTrimN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.24, 0.016, 0.05)), socTrimMat);
  socLowerTrimN.position.set(-3.7, 0.008, 0.1);
  const socLowerTrimS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.24, 0.016, 0.05)), socTrimMat);
  socLowerTrimS.position.set(-3.7, 0.008, 2.9);
  root.add(socLowerTrimN, socLowerTrimS);

  const loungeRugMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x242933, roughness: 0.96, metalness: 0.02 }),
  );
  const socLoungeRug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 0.015, 2.6)), loungeRugMat);
  socLoungeRug.position.set(-6.35, 0.0075, 4.3);
  socLoungeRug.receiveShadow = true;
  root.add(socLoungeRug);

  // 2. WALLS & ARCHITECTURAL FRAMING (height = 3.1m)
  const H = 3.1;
  const addWall = (x: number, z: number, w: number, d: number, h = H, yCenter = H / 2) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), wallMat);
    mesh.position.set(x, yCenter, z);
    mesh.castShadow = castShadows;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };

  // West outer wall (-15.55), East outer wall (+15.55), South cutaway perimeter wall (+6.1)
  addWall(-15.55, -0.5, 0.25, 13.4);
  addWall(15.55, -0.5, 0.25, 13.4);
  // Keep south perimeter wall low-cutaway (0.85m) across all wings with a clean architectural cap rail
  addWall(0, 6.1, 31.2, 0.25, 0.85, 0.425);
  const southCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(31.24, 0.06, 0.3)), darkTrimMat);
  southCap.position.set(0, 0.88, 6.1);
  root.add(southCap);

  // North Wall (-7.05) with panoramic exterior windows across all north-facing rooms
  addWall(0, -7.05, 31.2, 0.25, 0.95, 0.475);
  addWall(0, -7.05, 31.2, 0.25, 0.45, 2.875);
  [-15.1, -12.2, -9.0, -4.5, -0.5, 1.0, 4.9, 9.0, 12.2, 15.1].forEach((mx) => {
    addWall(mx, -7.05, 0.45, 0.28, 1.75, 1.8);
  });
  const northGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(30.4, 1.7)), glassPaneMat);
  northGlass.position.set(0, 1.8, -6.96);
  root.add(northGlass);

  const addDoorFrame = (x: number, z: number, rotY = 0, openingWidth = 2.66) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const half = openingWidth / 2 - 0.05;
    const leftJamb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 2.35, 0.1)), darkTrimMat);
    leftJamb.position.set(0, 1.175, -half);
    const rightJamb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 2.35, 0.1)), darkTrimMat);
    rightJamb.position.set(0, 1.175, half);
    const header = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 0.75, openingWidth)),
      wallMat,
    );
    header.position.set(0, 2.725, 0);
    g.add(leftJamb, rightJamb, header);
    root.add(g);
  };

  // Partition: West Wing (x < -9.0) <-> SOC Floor (x > -9.0)
  // Doorway 4 at z [-5.1, -3.1], Doorway 5 at z [0.9, 3.1]
  addWall(-9.0, -6.05, 0.22, 1.9);
  addWall(-9.0, -1.1, 0.22, 4.0);
  addWall(-9.0, 4.55, 0.22, 2.9);
  addDoorFrame(-9.0, -4.1, 0, 2.1);
  addDoorFrame(-9.0, 2.0, 0, 2.25);

  // Low-cutaway helper for horizontal E-W interior dividers so elevated cameras never lose sight of northern rooms
  const CUTAWAY_H = 1.0;
  const addCutawayWall = (x: number, z: number, w: number, d: number) => {
    addWall(x, z, w, d, CUTAWAY_H, CUTAWAY_H / 2);
    const cap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.04, 0.06, d + 0.05)),
      darkTrimMat,
    );
    cap.position.set(x, CUTAWAY_H + 0.03, z);
    root.add(cap);
  };
  const addCutawayDoorway = (x: number, z: number, openingWidth: number) => {
    const half = openingWidth / 2 - 0.05;
    [-half, half].forEach((offset) => {
      const jamb = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.1, CUTAWAY_H + 0.06, 0.28)),
        darkTrimMat,
      );
      jamb.position.set(x + offset, (CUTAWAY_H + 0.06) / 2, z);
      root.add(jamb);
    });
    const threshold = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(openingWidth - 0.1, 0.018, 0.26)),
      brushedSteelMat,
    );
    threshold.position.set(x, 0.009, z);
    root.add(threshold);
  };

  // Partition: Server Room (z < -0.5) <-> Briefing / Lobby Room (z > -0.5) — cutaway so Server Vault stays fully visible
  // Doorway 6 at x [-13.2, -11.2]
  addCutawayWall(-14.35, -0.5, 2.3, 0.22);
  addCutawayWall(-10.1, -0.5, 2.2, 0.22);
  addCutawayDoorway(-12.2, -0.5, 2.08);

  // Partition: SOC Floor <-> Corridor/Pantry (at x = 1.0)
  // Doorway 1 at z [-4.2, -1.6], Doorway 2 at z [1.4, 4.0]
  addWall(1.0, -5.6, 0.22, 2.8);
  addWall(1.0, -0.1, 0.22, 3.0);
  addWall(1.0, 5.0, 0.22, 2.0);
  addDoorFrame(1.0, -2.9, 0, 2.66);
  addDoorFrame(1.0, 2.7, 0, 2.66);

  // Partition: North Corridor <-> Pantry (at z = -1.5, Doorway 3 at x [3.8, 6.4]) — cutaway for unobstructed corridor view
  addCutawayWall(2.4, -1.5, 2.8, 0.22);
  addCutawayWall(7.7, -1.5, 2.6, 0.22);
  addCutawayDoorway(5.1, -1.5, 2.66);

  // Partition: Corridor/Pantry (x < 9.0) <-> East Wing (x > 9.0)
  // Doorway 7 at z [-3.4, -1.7] (clear of restroom door at z=-4.2)
  addWall(9.0, -5.2, 0.22, 3.6);
  addWall(9.0, 2.15, 0.22, 7.7);
  addDoorFrame(9.0, -2.55, 0, 1.76);

  // Partition: Executive Suite (z < -0.5) <-> Archive Lounge (z > -0.5) — cutaway so Executive Suite stays fully visible
  // Doorway 8 at x [11.2, 13.2]
  addCutawayWall(10.1, -0.5, 2.2, 0.22);
  addCutawayWall(14.35, -0.5, 2.3, 0.22);
  addCutawayDoorway(12.2, -0.5, 2.08);

  // 3. EXTERIOR CITY SKYLINE BACKDROP + WEATHER RAIN PARTICLES
  const skylineMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.skylineNightTexture,
      color: 0xffffff,
      side: THREE.FrontSide,
    }),
  );
  const skylinePlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(58, 6.6)), skylineMat);
  skylinePlane.position.set(0, 1.4, -15.5);
  root.add(skylinePlane);

  const rainCount = 220;
  const rainPos = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const x = -16 + Math.random() * 32;
    const y = Math.random() * 5.2;
    const z = -7.45 - Math.random() * 3.8;
    const streakLen = 0.28 + Math.random() * 0.24;
    rainPos[i * 6] = x;
    rainPos[i * 6 + 1] = y;
    rainPos[i * 6 + 2] = z;
    rainPos[i * 6 + 3] = x - 0.04;
    rainPos[i * 6 + 4] = y - streakLen;
    rainPos[i * 6 + 5] = z;
  }
  const rainGeo = trackGeo(new THREE.BufferGeometry());
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x9ab4d6,
      transparent: true,
      opacity: 0.42,
    }),
  );
  const rainPoints = new THREE.LineSegments(rainGeo, rainMat);
  rainPoints.visible = false;
  root.add(rainPoints);

  // 4. COMPOSITE HERO PROPS (shared geometry primitives for lighter GPU footprint)
  const chairStemGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.04, 0.38, 8));
  const chairLegGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.04, 0.28));
  const chairSeatGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.07, 0.44));
  const chairSpineGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.42, 0.05));
  const chairBackGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.38, 0.06));
  const deskLegGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.72, 0.06));

  const buildOfficeChair = (x: number, z: number, rotY: number) => {
    const chair = new THREE.Group();
    chair.position.set(x, 0, z);
    chair.rotation.y = rotY;

    const stem = new THREE.Mesh(chairStemGeo, brushedSteelMat);
    stem.position.y = 0.22;
    chair.add(stem);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leg = new THREE.Mesh(chairLegGeo, darkTrimMat);
      leg.position.set(Math.sin(a) * 0.14, 0.04, Math.cos(a) * 0.14);
      leg.rotation.y = a;
      chair.add(leg);
    }
    const seat = new THREE.Mesh(chairSeatGeo, darkPlasticMat);
    seat.position.y = 0.44;
    seat.castShadow = castShadows;
    chair.add(seat);

    const spine = new THREE.Mesh(chairSpineGeo, darkTrimMat);
    spine.position.set(0, 0.64, -0.2);
    chair.add(spine);

    const back = new THREE.Mesh(chairBackGeo, darkPlasticMat);
    back.position.set(0, 0.78, -0.18);
    back.castShadow = castShadows;
    chair.add(back);

    root.add(chair);
  };

  const buildWorkstation = (
    x: number,
    z: number,
    monitorOn: boolean,
    withLamp: boolean,
    interactId?: string,
  ) => {
    const desk = new THREE.Group();
    desk.position.set(x, 0, z);

    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.06, 0.92)), woodDeskMat);
    top.position.y = 0.74;
    top.castShadow = castShadows;
    top.receiveShadow = true;
    desk.add(top);

    const modesty = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 0.45, 0.04)), darkTrimMat);
    modesty.position.set(0, 0.49, -0.35);
    desk.add(modesty);

    [
      [-0.84, -0.38],
      [0.84, -0.38],
      [-0.84, 0.38],
      [0.84, 0.38],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(deskLegGeo, brushedSteelMat);
      leg.position.set(lx, 0.36, lz);
      leg.castShadow = castShadows;
      desk.add(leg);
    });

    // Modern matte-obsidian desk mat
    const deskMat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.84, 0.008, 0.34)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.96, metalness: 0.02 })),
    );
    deskMat.position.set(0.02, 0.774, 0.17);
    desk.add(deskMat);

    // Sleek minimalist monitor base & slim brushed-steel neck
    const monBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.016, 0.18)), brushedSteelMat);
    monBase.position.set(-0.02, 0.778, -0.2);
    const monNeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.25, 0.032)), darkTrimMat);
    monNeck.position.set(-0.02, 0.9, -0.23);
    monNeck.rotation.x = 0.08;
    desk.add(monBase, monNeck);

    // Thin bezel-less matte-obsidian ultrawide monitor
    const monBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.39, 0.028)), darkTrimMat);
    monBody.position.set(-0.02, 1.07, -0.2);
    monBody.castShadow = castShadows;
    desk.add(monBody);

    const screen = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.74, 0.35)),
      monitorOn ? monitorScreenMat : monitorOffMat,
    );
    screen.position.set(-0.02, 1.072, -0.184);
    desk.add(screen);

    if (monitorOn) {
      const ledBar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.04, 0.008, 0.008)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x14b8a6,
            emissive: 0x14b8a6,
            emissiveIntensity: 1.4,
            roughness: 0.25,
          }),
        ),
      );
      ledBar.position.set(0.31, 0.884, -0.186);
      desk.add(ledBar);
    }

    // Low-profile anodized mechanical keyboard & wireless ergonomic mouse
    const kb = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.39, 0.016, 0.13)),
      darkTrimMat,
    );
    kb.position.set(-0.06, 0.786, 0.18);
    const kbKeys = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.36, 0.008, 0.1)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x263142, roughness: 0.62, metalness: 0.18 })),
    );
    kbKeys.position.set(-0.06, 0.796, 0.18);
    const mouse = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.056, 0.02, 0.096)),
      darkTrimMat,
    );
    mouse.position.set(0.24, 0.788, 0.18);
    desk.add(kb, kbKeys, mouse);

    // Compact modern small-form-factor PC tower tucked beneath right side of desk
    const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.19, 0.44, 0.42)), darkTrimMat);
    tower.position.set(0.62, 0.22, -0.12);
    tower.castShadow = castShadows;
    const towerTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.36, 0.02)), brushedSteelMat);
    towerTrim.position.set(0.555, 0.22, 0.095);
    const towerLed = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.03, 0.012, 0.012)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x14b8a6,
          emissive: 0x14b8a6,
          emissiveIntensity: 1.5,
          roughness: 0.2,
        }),
      ),
    );
    towerLed.position.set(0.65, 0.38, 0.094);
    desk.add(tower, towerTrim, towerLed);

    const mug = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.038, 0.034, 0.09, 10)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.32 })),
    );
    mug.position.set(0.62, 0.815, 0.2);
    desk.add(mug);

    if (withLamp) {
      const lampBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.028, 10)), darkTrimMat);
      lampBase.position.set(-0.64, 0.784, -0.15);
      const lampArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.36, 0.028)), brushedSteelMat);
      lampArm.position.set(-0.64, 0.97, -0.15);
      const lampShadeMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xd97706,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.65,
          roughness: 0.32,
        }),
      );
      lampShadeMats.push(lampShadeMat);
      const lampShade = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.11, 0.11, 10)),
        lampShadeMat,
      );
      lampShade.position.set(-0.58, 1.14, -0.12);
      desk.add(lampBase, lampArm, lampShade);
    }

    // Secondary slim vertical portrait monitor cleanly clear of the ultrawide
    if (monitorOn) {
      const sideBezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.27, 0.42, 0.024)), darkTrimMat);
      sideBezel.position.set(0.56, 1.04, -0.15);
      sideBezel.rotation.y = -0.34;
      const sideScr = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.24, 0.38)), monitorScreenMat);
      sideScr.position.set(0.553, 1.04, -0.136);
      sideScr.rotation.y = -0.34;
      const sideStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.24, 0.028)), brushedSteelMat);
      sideStand.position.set(0.57, 0.89, -0.17);
      const sideBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.014, 0.14)), darkTrimMat);
      sideBase.position.set(0.57, 0.777, -0.17);
      desk.add(sideBase, sideStand, sideBezel, sideScr);

      // Incident folder stack tucked neatly on desk edge
      const folderA = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.24, 0.02, 0.3)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 })),
      );
      folderA.position.set(-0.63, 0.78, 0.22);
      folderA.rotation.y = 0.14;
      const folderB = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.22, 0.018, 0.28)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 })),
      );
      folderB.position.set(-0.61, 0.799, 0.21);
      folderB.rotation.y = -0.06;
      desk.add(folderA, folderB);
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

  // Symmetrical 2x2 SOC Operations Pod: Player (#01), Marcus/Priya (#02), Lead (#03), Aux Analyst (#04)
  buildWorkstation(-5.6, -4.0, true, true, 'player_workstation');
  buildOfficeChair(-5.6, -2.82, Math.PI);

  buildWorkstation(-1.8, -4.0, true, true);
  buildOfficeChair(-1.8, -2.82, Math.PI);

  buildWorkstation(-5.6, 1.15, true, false, 'supervisor_desk');
  buildOfficeChair(-5.6, 2.28, Math.PI);

  buildWorkstation(-1.8, 1.15, true, true);
  buildOfficeChair(-1.8, 2.28, Math.PI);

  // Under-desk wastebaskets & subtle analyst duffel tucked beside desks for lived-in realism
  const binGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.11, 0.34, 8));
  [
    [-6.65, -4.15],
    [-0.78, -4.15],
    [-0.78, 1.0],
  ].forEach(([bx, bz]) => {
    const bin = new THREE.Mesh(binGeo, darkTrimMat);
    bin.position.set(bx, 0.17, bz);
    root.add(bin);
  });
  const bag = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.36, 0.2)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88 })),
  );
  bag.position.set(-4.65, 0.18, -3.55);
  bag.rotation.y = 0.28;
  root.add(bag);

  const rackBladeGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.16, 0.05));
  const rackLedGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.03, 0.02));
  const amberLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.25,
    }),
  );
  const greenLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      emissive: 0x14b8a6,
      emissiveIntensity: 1.25,
    }),
  );

  const buildServerRack = (x: number, z: number, seedOffset = 0) => {
    const rack = new THREE.Group();
    rack.position.set(x, 0, z);
    const rackBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 2.2, 1.2)), darkPlasticMat);
    rackBody.position.y = 1.1;
    rackBody.castShadow = castShadows;
    rack.add(rackBody);
    for (let i = 0; i < 6; i++) {
      const blade = new THREE.Mesh(rackBladeGeo, darkTrimMat);
      blade.position.set(0, 0.4 + i * 0.28, 0.6);
      rack.add(blade);
      const isAmber = (i + seedOffset) % 3 === 0;
      const led = new THREE.Mesh(rackLedGeo, isAmber ? amberLedMat : greenLedMat);
      led.position.set(0.32, 0.4 + i * 0.28, 0.63);
      rack.add(led);
    }
    root.add(rack);
  };

  // SOC NW Telemetry Rack Bank (dual racks) + West Wing Server & Evidence Vault Racks
  buildServerRack(-8.15, -5.95, 0);
  buildServerRack(-6.8, -5.95, 1);
  buildServerRack(-14.2, -5.85, 1);
  buildServerRack(-12.0, -5.85, 2);

  // Server Vault Diagnostics Console at (-14.45, 0, -2.7) facing +X
  const srvConsole = new THREE.Group();
  srvConsole.position.set(-14.45, 0, -2.7);
  const scPedestal = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.92, 1.15)), darkTrimMat);
  scPedestal.position.y = 0.46;
  scPedestal.castShadow = castShadows;
  const scArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.24, 0.04)), brushedSteelMat);
  scArm.position.set(-0.14, 1.04, 0);
  const scBezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.42, 0.76)), darkTrimMat);
  scBezel.position.set(-0.1, 1.24, 0);
  const scScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.72, 0.36)), monitorScreenMat);
  scScreen.rotation.y = Math.PI / 2;
  scScreen.position.set(-0.079, 1.24, 0);
  const scKb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.018, 0.42)), darkTrimMat);
  scKb.position.set(0.24, 0.93, 0);
  srvConsole.add(scPedestal, scArm, scBezel, scScreen, scKb);
  root.add(srvConsole);

  // Briefing Room Conference Table & Wall Display + Lobby Security Desk & Entrance Door
  const meetingTable = new THREE.Group();
  meetingTable.position.set(-11.95, 0, 2.4);
  const mtTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 0.07, 1.7)), woodDeskMat);
  mtTop.position.y = 0.74;
  mtTop.castShadow = castShadows;
  mtTop.receiveShadow = true;
  const mtBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.7, 0.75)), darkTrimMat);
  mtBase.position.y = 0.35;
  meetingTable.add(mtTop, mtBase);
  root.add(meetingTable);
  buildOfficeChair(-12.5, 1.22, 0);
  buildOfficeChair(-11.4, 1.22, 0);
  buildOfficeChair(-12.5, 3.58, Math.PI);
  buildOfficeChair(-11.4, 3.58, Math.PI);

  // Freestanding Briefing Status Display Stand beside the cutaway divider facing +Z
  const briefStand = new THREE.Group();
  briefStand.position.set(-10.15, 0, -0.14);
  const bsBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 0.06, 0.36)), darkTrimMat);
  bsBase.position.y = 0.03;
  [-0.48, 0.48].forEach((px) => {
    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.55, 0.06)), brushedSteelMat);
    post.position.set(px, 0.8, 0);
    briefStand.add(post);
  });
  const briefFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.96, 0.08)), darkTrimMat);
  briefFrame.position.set(0, 1.58, 0.02);
  const briefScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.56, 0.84)), monitorScreenMat);
  briefScreen.position.set(0, 1.58, 0.065);
  briefStand.add(bsBase, briefFrame, briefScreen);
  root.add(briefStand);

  // Lobby Security Desk at (-14.5, 0, 4.55)
  const recDesk = new THREE.Group();
  recDesk.position.set(-14.5, 0, 4.55);
  const rdBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.96, 1.3)), darkTrimMat);
  rdBody.position.y = 0.48;
  rdBody.castShadow = castShadows;
  const rdTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.06, 1.38)), woodDeskMat);
  rdTop.position.y = 0.99;
  const rdStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.2, 0.036)), brushedSteelMat);
  rdStand.position.set(-0.18, 1.12, -0.15);
  const rdMon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.36, 0.64)), darkTrimMat);
  rdMon.position.set(-0.14, 1.28, -0.15);
  const rdScr = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.6, 0.31)), monitorScreenMat);
  rdScr.rotation.y = Math.PI / 2;
  rdScr.position.set(-0.121, 1.28, -0.15);
  const rdKb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.016, 0.38)), darkTrimMat);
  rdKb.position.set(0.18, 1.028, -0.15);
  recDesk.add(rdBody, rdTop, rdStand, rdMon, rdScr, rdKb);
  root.add(recDesk);

  // Main Lobby Entrance / Exit Door on West Perimeter (-15.42, 0, 2.2)
  const lobbyDoor = new THREE.Group();
  lobbyDoor.position.set(-15.4, 0, 2.2);
  const ldFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 2.38, 1.45)), darkTrimMat);
  ldFrame.position.y = 1.19;
  const ldSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 2.26, 1.26)), woodDeskMat);
  ldSlab.position.set(0.02, 1.13, 0);
  const ldReader = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 0.14, 0.09)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x064e3b,
        emissive: 0x10b981,
        emissiveIntensity: 1.3,
      }),
    ),
  );
  ldReader.position.set(0.12, 1.18, -0.78);
  const ldSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 0.2, 0.65)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x38bdf8, emissiveIntensity: 0.7 })),
  );
  ldSign.position.set(0.11, 2.52, 0);
  lobbyDoor.add(ldFrame, ldSlab, ldReader, ldSign);
  root.add(lobbyDoor);

  // Break Sofa & Lounge Table (SW SOC Floor)
  const sofa = new THREE.Group();
  sofa.position.set(-7.25, 0, 4.3);
  const sofaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 }));
  const sofaBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.34, 1.1)), sofaMat);
  sofaBase.position.y = 0.22;
  sofaBase.castShadow = castShadows;
  const sofaBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.56, 1.1)), sofaMat);
  sofaBack.position.set(-0.78, 0.52, 0);
  const armL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.44, 0.2)), sofaMat);
  armL.position.set(0, 0.44, -0.45);
  const armR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.44, 0.2)), sofaMat);
  armR.position.set(0, 0.44, 0.45);
  const pillowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.9 }));
  const pillow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.24, 0.34)), pillowMat);
  pillow.position.set(-0.52, 0.5, -0.2);
  pillow.rotation.z = 0.25;
  sofa.add(sofaBase, sofaBack, armL, armR, pillow);
  root.add(sofa);

  // Cozy warm reading floor lamp beside SW Break Sofa
  const socLamp = new THREE.Group();
  socLamp.position.set(-8.35, 0, 3.35);
  const slBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 12)), darkTrimMat);
  slBase.position.y = 0.02;
  const slPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 1.55, 8)), brushedSteelMat);
  slPole.position.y = 0.78;
  const slShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.62,
      roughness: 0.42,
    }),
  );
  lampShadeMats.push(slShadeMat);
  const slShade = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 0.26, 12)), slShadeMat);
  slShade.position.y = 1.58;
  socLamp.add(slBase, slPole, slShade);
  root.add(socLamp);

  const loungeTable = new THREE.Group();
  loungeTable.position.set(-5.15, 0, 4.35);
  const ltTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.05, 0.85)), woodDeskMat);
  ltTop.position.y = 0.44;
  ltTop.castShadow = castShadows;
  const ltBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.42, 0.24)), darkTrimMat);
  ltBase.position.y = 0.21;
  const ltFolder = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.26, 0.022, 0.34)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.68 })),
  );
  ltFolder.position.set(-0.14, 0.476, 0.05);
  ltFolder.rotation.y = 0.22;
  const ltMug = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.04, 0.036, 0.085, 10)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25 })),
  );
  ltMug.position.set(0.2, 0.505, -0.14);
  loungeTable.add(ltTop, ltBase, ltFolder, ltMug);
  root.add(loungeTable);

  // SE SOC Operations Credenza & Multifunction Printer / Binder Station (-1.85, 0, 5.18)
  const socCred = new THREE.Group();
  socCred.position.set(-1.85, 0, 5.18);
  const crBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.84, 0.78)), darkTrimMat);
  crBody.position.y = 0.42;
  crBody.castShadow = castShadows;
  crBody.receiveShadow = true;
  const crTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.96, 0.05, 0.84)), woodDeskMat);
  crTop.position.y = 0.86;
  const printerBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.34, 0.5)), plasticBeigeMat);
  printerBody.position.set(-0.45, 1.05, 0);
  const printerTray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.04, 0.16)), darkTrimMat);
  printerTray.position.set(-0.45, 0.94, -0.28);
  const printerLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.05, 0.025, 0.02)),
    greenLedMat,
  );
  printerLed.position.set(-0.24, 1.12, -0.26);
  const binder1 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.1, 0.3, 0.28)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.7 })),
  );
  binder1.position.set(0.42, 1.03, 0.06);
  const binder2 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.1, 0.3, 0.28)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 })),
  );
  binder2.position.set(0.54, 1.03, 0.06);
  const binder3 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.1, 0.28, 0.28)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })),
  );
  binder3.position.set(0.66, 1.02, 0.06);
  socCred.add(crBody, crTop, printerBody, printerTray, printerLed, binder1, binder2, binder3);
  root.add(socCred);

  // Shift Briefing Whiteboard on West SOC Partition Wall (-8.88, 1.45, -0.9)
  const wbGroup = new THREE.Group();
  wbGroup.position.set(-8.86, 1.45, -0.9);
  const wbFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.15, 1.8)), brushedSteelMat);
  const wbBoard = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.7, 1.05)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.whiteboardTexture, roughness: 0.35 })),
  );
  wbBoard.rotation.y = Math.PI / 2;
  wbBoard.position.x = 0.036;
  const wbTray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.04, 1.7)), brushedSteelMat);
  wbTray.position.set(0.06, -0.58, 0);
  wbGroup.add(wbFrame, wbBoard, wbTray);
  root.add(wbGroup);

  // SOC East Wall Dual-Screen Threat Telemetry Display on wall_soc_east_mid (x=0.86, y=1.68, z=-0.1) facing -X
  const threatWall = new THREE.Group();
  threatWall.position.set(0.86, 1.68, -0.1);
  const twBacking = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.15, 2.38)), darkTrimMat);
  const twLeft = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.06, 0.94)), monitorScreenMat);
  twLeft.rotation.y = -Math.PI / 2;
  twLeft.position.set(-0.034, 0, -0.58);
  const twRight = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.06, 0.94)), monitorScreenMat);
  twRight.rotation.y = -Math.PI / 2;
  twRight.position.set(-0.034, 0, 0.58);
  const twBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.04, 2.2)), socTrimMat);
  twBar.position.set(-0.035, -0.54, 0);
  threatWall.add(twBacking, twLeft, twRight, twBar);
  root.add(threatWall);

  // Asterion Technologies Wall Signage Plaque relocated cleanly to upper-east SOC wall (x=0.86, y=1.82, z=-5.55)
  const plaqueGroup = new THREE.Group();
  plaqueGroup.position.set(0.86, 1.82, -5.55);
  const plqBacking = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.56, 1.48)), darkTrimMat);
  const plqFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.4, 0.5)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.lobbyPlaqueTexture,
        emissive: 0x0f172a,
        emissiveMap: textures.lobbyPlaqueTexture,
        emissiveIntensity: 0.3,
        roughness: 0.38,
        metalness: 0.25,
      }),
    ),
  );
  plqFace.rotation.y = -Math.PI / 2;
  plqFace.position.x = -0.028;
  plaqueGroup.add(plqBacking, plqFace);
  root.add(plaqueGroup);

  // 5. PANTRY COUNTER, COFFEE MACHINE, HERBAL TEA KETTLE, WATER DISPENSER, FRIDGE & DINING TABLE
  const counter = new THREE.Group();
  counter.position.set(8.25, 0, 2.25);
  const counterBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.88, 3.8)), darkTrimMat);
  counterBody.position.y = 0.44;
  counterBody.castShadow = castShadows;
  counterBody.receiveShadow = true;
  const counterTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.02, 0.06, 3.88)), woodDeskMat);
  counterTop.position.y = 0.91;
  counter.add(counterBody, counterTop);
  root.add(counter);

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
  pTable.add(ptTop, ptPed);
  root.add(pTable);
  buildOfficeChair(3.35, 2.75, Math.PI / 2);
  buildOfficeChair(5.65, 2.75, -Math.PI / 2);

  // 6. NORTH CORRIDOR SKYLINE OBSERVATION GALLERY (restroom relocated to far-SE utility core!)
  const galleryBench = new THREE.Group();
  galleryBench.position.set(4.8, 0, -6.32);
  const gbSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.1, 0.56)), sofaMat);
  gbSeat.position.y = 0.44;
  gbSeat.castShadow = castShadows;
  [-0.72, 0.72].forEach((lx) => {
    const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.42, 0.46)), brushedSteelMat);
    leg.position.set(lx, 0.21, 0);
    galleryBench.add(leg);
  });
  galleryBench.add(gbSeat);
  root.add(galleryBench);

  // Subtle corporate art panel on east wall of North Corridor gallery (leading to Executive Suite)
  const galleryArtFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.9, 1.45)), darkTrimMat);
  galleryArtFrame.position.set(8.86, 1.65, -4.65);
  const galleryArtInner = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.32, 0.78)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.lobbyPlaqueTexture, roughness: 0.4, metalness: 0.2 })),
  );
  galleryArtInner.rotation.y = -Math.PI / 2;
  galleryArtInner.position.set(8.83, 1.65, -4.65);
  root.add(galleryArtFrame, galleryArtInner);

  // Doorway 1 Exit Sign (SOC-facing header)
  const exitSignBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.22, 0.56)), darkTrimMat);
  exitSignBack.position.set(0.84, 2.55, -2.9);
  const exitSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.03, 0.14, 0.44)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xef4444, emissiveIntensity: 1.0 })),
  );
  exitSign.position.set(0.815, 2.55, -2.9);
  root.add(exitSignBack, exitSign);

  // 6B. EAST WING — EXECUTIVE SECURITY SUITE & OPERATIONS ARCHIVE LOUNGE
  // Executive Suite Strategy Workstation at (12.45, 0, -4.65) facing +Z
  buildWorkstation(12.45, -4.65, true, true, 'executive_terminal');
  buildOfficeChair(12.45, -3.5, Math.PI);

  // Executive Bookcase at (14.8, 0, -5.7)
  const execCase = new THREE.Group();
  execCase.position.set(14.8, 0, -5.7);
  const ecFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 2.05, 1.35)), woodDeskMat);
  ecFrame.position.y = 1.025;
  ecFrame.castShadow = castShadows;
  execCase.add(ecFrame);
  for (let s = 0; s < 3; s++) {
    const binder = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.42, 0.28, 0.95)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: s === 1 ? 0x92400e : 0x334155,
          roughness: 0.72,
        }),
      ),
    );
    binder.position.set(-0.22, 0.55 + s * 0.52, 0);
    execCase.add(binder);
  }
  root.add(execCase);

  // Executive West-Wall Credenza & Framed Art (clean corner office — far from the restroom!)
  const execCred = new THREE.Group();
  execCred.position.set(9.58, 0, -4.65);
  const ecCredBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.82, 1.78)), woodDeskMat);
  ecCredBody.position.y = 0.41;
  ecCredBody.castShadow = castShadows;
  ecCredBody.receiveShadow = true;
  const ecCredTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.05, 1.84)), darkTrimMat);
  ecCredTop.position.y = 0.845;
  const ecCarafe = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.19, 10)),
    brushedSteelMat,
  );
  ecCarafe.position.set(0.05, 0.96, -0.35);
  const ecBook = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.05, 0.36)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.65 })),
  );
  ecBook.position.set(0.02, 0.895, 0.35);
  execCred.add(ecCredBody, ecCredTop, ecCarafe, ecBook);
  root.add(execCred);

  const execArtFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.92, 1.38)), darkTrimMat);
  execArtFrame.position.set(9.14, 1.72, -4.65);
  const execArtCanvas = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.24, 0.78)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a4c, roughness: 0.55 })),
  );
  execArtCanvas.rotation.y = Math.PI / 2;
  execArtCanvas.position.set(9.17, 1.72, -4.65);
  const execArtAccent = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.45, 0.48)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x14b8a6, emissive: 0x0f766e, emissiveIntensity: 0.25 })),
  );
  execArtAccent.rotation.y = Math.PI / 2;
  execArtAccent.position.set(9.174, 1.72, -4.85);
  root.add(execArtFrame, execArtCanvas, execArtAccent);

  // Executive Standing Floor Lamp at (10.0, 0, -5.8)
  const floorLamp = new THREE.Group();
  floorLamp.position.set(10.0, 0, -5.8);
  const flBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 0.04, 12)), darkTrimMat);
  flBase.position.y = 0.02;
  const flPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 1.65, 8)), brushedSteelMat);
  flPole.position.y = 0.84;
  const flShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.45,
    }),
  );
  lampShadeMats.push(flShadeMat);
  const flShade = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.24, 0.28, 12)), flShadeMat);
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
    archiveCab.add(drawerTrim);
  }
  const ledgerBinder = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.08, 0.42)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 })),
  );
  ledgerBinder.position.set(-0.08, 1.59, -0.25);
  archiveCab.add(ledgerBinder);
  const acProxy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.1, 1.6, 2.0)),
    trackMat(new THREE.MeshBasicMaterial({ visible: false })),
  );
  acProxy.position.set(0, 0.8, 0);
  acProxy.userData.interactId = 'archive_cabinet';
  archiveCab.add(acProxy);
  interactablesRayGroup.add(acProxy);
  root.add(archiveCab);

  // Archive Reading Sofa & Side Table at (10.55, 0, 4.35)
  const archiveSofa = new THREE.Group();
  archiveSofa.position.set(10.55, 0, 4.35);
  const asBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.34, 1.05)), sofaMat);
  asBase.position.y = 0.22;
  asBase.castShadow = castShadows;
  const asBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.56, 0.28)), sofaMat);
  asBack.position.set(0, 0.52, 0.38);
  archiveSofa.add(asBase, asBack);
  root.add(archiveSofa);

  const archiveTable = new THREE.Group();
  archiveTable.position.set(10.55, 0, 3.05);
  const atTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.05, 0.58)), woodDeskMat);
  atTop.position.y = 0.44;
  const atBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.42, 0.22)), darkTrimMat);
  atBase.position.y = 0.21;
  archiveTable.add(atTop, atBase);
  root.add(archiveTable);

  // Far-SE Dedicated Restroom Core Alcove (x: 13.3..15.45, z: 3.7..5.95) — far from workers, food prep & Executive Suite
  const rrTileWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.08 }),
  );
  const rrCore = new THREE.Group();
  const rrWestWallTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.45, 0.52)), rrTileWallMat);
  rrWestWallTop.position.set(13.38, 1.225, 3.96);
  const rrWestWallBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.45, 0.52)), rrTileWallMat);
  rrWestWallBot.position.set(13.38, 1.225, 5.68);
  const rrNorthWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.14, 2.45, 0.2)), rrTileWallMat);
  rrNorthWall.position.set(14.36, 1.225, 3.76);
  rrNorthWall.castShadow = castShadows;
  rrNorthWall.receiveShadow = true;
  const rrRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.14, 2.34)), darkTrimMat);
  rrRoof.position.set(14.38, 2.48, 4.86);
  const rrHeader = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.34, 1.24)), rrTileWallMat);
  rrHeader.position.set(13.38, 2.28, 4.82);
  const rrDoorFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 2.15, 1.18)), darkTrimMat);
  rrDoorFrame.position.set(13.38, 1.075, 4.82);
  const rrDoorSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 2.08, 1.02)), woodDeskMat);
  rrDoorSlab.position.set(13.34, 1.04, 4.82);
  const rrDoorHandle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.04, 0.16)), brushedSteelMat);
  rrDoorHandle.position.set(13.24, 1.02, 5.18);
  const rrPlaqueBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.28, 0.72)), darkTrimMat);
  rrPlaqueBack.position.set(13.28, 2.32, 4.82);
  let rrPlaqueMat: THREE.MeshStandardMaterial;
  if (typeof document !== 'undefined') {
    const wcCanvas = document.createElement('canvas');
    wcCanvas.width = 256;
    wcCanvas.height = 96;
    const wcCtx = wcCanvas.getContext('2d');
    if (wcCtx) {
      wcCtx.fillStyle = '#071b1c';
      wcCtx.fillRect(0, 0, 256, 96);
      wcCtx.strokeStyle = '#14b8a6';
      wcCtx.lineWidth = 6;
      wcCtx.strokeRect(4, 4, 248, 88);
      wcCtx.fillStyle = '#5eead4';
      wcCtx.font = 'bold 26px sans-serif';
      wcCtx.textAlign = 'center';
      wcCtx.textBaseline = 'middle';
      wcCtx.fillText('WC · RESTROOM', 128, 49);
    }
    const wcTex = new THREE.CanvasTexture(wcCanvas);
    wcTex.colorSpace = THREE.SRGBColorSpace;
    localTextures.push(wcTex);
    rrPlaqueMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: wcTex,
        emissiveMap: wcTex,
        emissive: 0x2dd4bf,
        emissiveIntensity: 0.9,
        roughness: 0.35,
      }),
    );
  } else {
    rrPlaqueMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0f766e, emissive: 0x14b8a6, emissiveIntensity: 0.78 }),
    );
  }
  const rrPlaqueGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.22, 0.64)), rrPlaqueMat);
  rrPlaqueGlow.position.set(13.255, 2.32, 4.82);
  const rrProxy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.9, 2.3, 1.3)),
    trackMat(new THREE.MeshBasicMaterial({ visible: false })),
  );
  rrProxy.position.set(13.25, 1.15, 4.82);
  rrProxy.userData.interactId = 'restroom_door';
  interactablesRayGroup.add(rrProxy);
  rrCore.add(
    rrWestWallTop,
    rrWestWallBot,
    rrNorthWall,
    rrRoof,
    rrHeader,
    rrDoorFrame,
    rrDoorSlab,
    rrDoorHandle,
    rrPlaqueBack,
    rrPlaqueGlow,
    rrProxy,
  );
  root.add(rrCore);

  // 7. POTTED PLANTS (shared geometries/materials for lighter memory)
  const plantPotGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.16, 0.36, 10));
  const plantBladeGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.55, 5));
  const plantPotMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.8 }));
  const plantLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2d5a3c, roughness: 0.72 }));

  const buildPlant = (x: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, 0, z);
    const pot = new THREE.Mesh(plantPotGeo, plantPotMat);
    pot.position.y = 0.18;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const blade = new THREE.Mesh(plantBladeGeo, plantLeafMat);
      blade.position.set(Math.cos(a) * 0.1, 0.52, Math.sin(a) * 0.1);
      blade.rotation.z = -Math.cos(a) * 0.45;
      blade.rotation.x = Math.sin(a) * 0.45;
      p.add(blade);
    }
    p.add(pot);
    root.add(p);
  };
  buildPlant(-8.3, 5.2);
  buildPlant(-9.65, 5.2);
  buildPlant(-0.08, -5.85);
  buildPlant(-0.08, 5.15);
  buildPlant(1.65, -6.2);
  buildPlant(1.65, 5.2);
  buildPlant(9.6, 5.2);
  buildPlant(9.6, 0.35);
  buildPlant(13.75, 0.35);

  // 8. WALL-MOUNTED FLUORESCENT SCONCES (zero camera occlusion from elevated 3/4 view)
  const ceilingPanels: THREE.MeshStandardMaterial[] = [];
  const sconceHousingGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.1, 0.12));
  const sconceDiffGeo = trackGeo(new THREE.PlaneGeometry(1.05, 0.08));
  const sconceConfigs: { x: number; z: number; rotY: number }[] = [
    { x: -15.35, z: -3.6, rotY: Math.PI / 2 },
    { x: -15.35, z: 0.65, rotY: Math.PI / 2 },
    { x: -8.84, z: -3.6, rotY: Math.PI / 2 },
    { x: -8.84, z: 1.4, rotY: Math.PI / 2 },
    { x: 0.84, z: -5.5, rotY: -Math.PI / 2 },
    { x: 8.92, z: -5.85, rotY: -Math.PI / 2 },
    { x: 8.92, z: 2.2, rotY: -Math.PI / 2 },
    { x: 9.16, z: -4.65, rotY: Math.PI / 2 },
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

  // 9. INTERACTIVE OBJECT GROUND RING INDICATOR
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
    serverLedMats: { amber: amberLedMat, teal: greenLedMat },
    lampShadeMats,
    rainPoints,
    rainMat,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      localTextures.forEach((t) => t.dispose());
    },
  };
}
