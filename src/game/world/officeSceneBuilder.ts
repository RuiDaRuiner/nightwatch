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
      color: 0xffffff,
      map: textures.crtScreenTexture,
      emissive: 0x1b7a62,
      emissiveMap: textures.crtScreenTexture,
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.1,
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
      color: 0x7da4c4,
      roughness: 0.1,
      metalness: 0.2,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    }),
  );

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

  const archiveRug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.016, 3.4)), execRugMat);
  archiveRug.position.set(11.8, 0.008, 3.2);
  archiveRug.receiveShadow = true;
  root.add(archiveRug);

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
  // Keep south perimeter wall low-cutaway (0.85m) across all wings so elevated 3/4 cameras never occlude!
  addWall(0, 6.1, 31.2, 0.25, 0.85, 0.425);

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

  // Partition: Server Room (z < -0.5) <-> Briefing / Lobby Room (z > -0.5)
  // Doorway 6 at x [-13.2, -11.2]
  addWall(-14.35, -0.5, 2.3, 0.22);
  addWall(-10.1, -0.5, 2.2, 0.22);
  addDoorFrame(-12.2, -0.5, Math.PI / 2, 2.08);

  // Partition: SOC Floor <-> Corridor/Pantry (at x = 1.0)
  // Doorway 1 at z [-4.2, -1.6], Doorway 2 at z [1.4, 4.0]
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
  // Doorway 7 at z [-3.4, -1.7] (clear of restroom door at z=-4.2)
  addWall(9.0, -5.2, 0.22, 3.6);
  addWall(9.0, 2.15, 0.22, 7.7);
  addDoorFrame(9.0, -2.55, 0, 1.76);

  // Partition: Executive Suite (z < -0.5) <-> Archive Lounge (z > -0.5)
  // Doorway 8 at x [11.2, 13.2]
  addWall(10.1, -0.5, 2.2, 0.22);
  addWall(14.35, -0.5, 2.3, 0.22);
  addDoorFrame(12.2, -0.5, Math.PI / 2, 2.08);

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

    const monStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.05, 0.24)), plasticBeigeMat);
    monStand.position.set(0, 0.79, -0.18);
    desk.add(monStand);

    const monBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.44, 0.24)), plasticBeigeMat);
    monBody.position.set(0, 1.03, -0.16);
    monBody.castShadow = castShadows;
    desk.add(monBody);

    const monBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.3, 0.22)), plasticBeigeMat);
    monBack.position.set(0, 1.01, -0.33);
    desk.add(monBack);

    const screen = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.46, 0.34)),
      monitorOn ? monitorScreenMat : monitorOffMat,
    );
    screen.position.set(0, 1.03, -0.036);
    desk.add(screen);

    const kb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.025, 0.14)), plasticBeigeMat);
    kb.position.set(-0.06, 0.785, 0.18);
    desk.add(kb);

    const mouse = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.025, 0.1)), plasticBeigeMat);
    mouse.position.set(0.26, 0.785, 0.18);
    desk.add(mouse);

    const mug = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.04, 0.036, 0.09, 10)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.32 })),
    );
    mug.position.set(0.55, 0.815, 0.14);
    desk.add(mug);

    if (withLamp) {
      const lampBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.03, 10)), darkTrimMat);
      lampBase.position.set(-0.62, 0.785, -0.15);
      const lampArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.34, 0.03)), brushedSteelMat);
      lampArm.position.set(-0.62, 0.96, -0.15);
      const lampShade = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.12, 0.12, 10)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xd97706,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.55,
            roughness: 0.35,
          }),
        ),
      );
      lampShade.position.set(-0.56, 1.12, -0.12);
      desk.add(lampBase, lampArm, lampShade);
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
  buildWorkstation(-5.6, -4.0, true, true, 'player_workstation');
  buildOfficeChair(-5.6, -2.82, Math.PI);

  buildWorkstation(-1.8, -4.0, true, true);
  buildOfficeChair(-1.8, -2.82, Math.PI);

  buildWorkstation(-5.6, 1.15, true, false, 'supervisor_desk');
  buildOfficeChair(-5.6, 2.28, Math.PI);

  const rackBladeGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.16, 0.05));
  const rackLedGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.03, 0.02));
  const amberLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
    }),
  );
  const greenLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.4,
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

  // SOC Corner Telemetry Rack + West Wing Server & Evidence Vault Racks
  buildServerRack(-8.15, -5.95, 0);
  buildServerRack(-14.2, -5.85, 1);
  buildServerRack(-12.0, -5.85, 2);

  // Server Vault Diagnostics Console at (-14.45, 0, -2.7) facing +X
  const srvConsole = new THREE.Group();
  srvConsole.position.set(-14.45, 0, -2.7);
  const scPedestal = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.92, 1.15)), darkTrimMat);
  scPedestal.position.y = 0.46;
  scPedestal.castShadow = castShadows;
  const scBezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.46, 0.58)), plasticBeigeMat);
  scBezel.position.set(-0.08, 1.16, 0);
  const scScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 0.34)), monitorScreenMat);
  scScreen.rotation.y = Math.PI / 2;
  scScreen.position.set(0.07, 1.16, 0);
  const scKb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.03, 0.44)), plasticBeigeMat);
  scKb.position.set(0.24, 0.935, 0);
  srvConsole.add(scPedestal, scBezel, scScreen, scKb);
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

  // Wall-mounted Briefing Status Display on Server/Meeting divider facing +Z
  const briefFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 1.0, 0.08)), darkTrimMat);
  briefFrame.position.set(-10.15, 1.72, -0.35);
  const briefScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.56, 0.88)), monitorScreenMat);
  briefScreen.position.set(-10.15, 1.72, -0.305);
  root.add(briefFrame, briefScreen);

  // Lobby Security Desk at (-14.5, 0, 4.55)
  const recDesk = new THREE.Group();
  recDesk.position.set(-14.5, 0, 4.55);
  const rdBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.96, 1.3)), darkTrimMat);
  rdBody.position.y = 0.48;
  rdBody.castShadow = castShadows;
  const rdTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.06, 1.38)), woodDeskMat);
  rdTop.position.y = 0.99;
  const rdMon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.38, 0.46)), plasticBeigeMat);
  rdMon.position.set(-0.15, 1.21, -0.15);
  const rdScr = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.38, 0.28)), monitorScreenMat);
  rdScr.rotation.y = Math.PI / 2;
  rdScr.position.set(-0.055, 1.21, -0.15);
  recDesk.add(rdBody, rdTop, rdMon, rdScr);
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
  sofa.add(sofaBase, sofaBack, armL, armR);
  root.add(sofa);

  const loungeTable = new THREE.Group();
  loungeTable.position.set(-5.15, 0, 4.35);
  const ltTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.05, 0.85)), woodDeskMat);
  ltTop.position.y = 0.44;
  ltTop.castShadow = castShadows;
  const ltBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.42, 0.24)), darkTrimMat);
  ltBase.position.y = 0.21;
  loungeTable.add(ltTop, ltBase);
  root.add(loungeTable);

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

  // 6. RESTROOM DOOR IN CORRIDOR (East Wall at 8.92, -4.2)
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
        emissiveIntensity: 0.65,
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
  archiveTable.position.set(12.15, 0, 4.35);
  const atTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, 0.05, 0.7)), woodDeskMat);
  atTop.position.y = 0.44;
  const atBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.42, 0.22)), darkTrimMat);
  atBase.position.y = 0.21;
  archiveTable.add(atTop, atBase);
  root.add(archiveTable);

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
  buildPlant(1.65, -6.2);
  buildPlant(1.65, 5.2);
  buildPlant(9.6, 5.2);
  buildPlant(14.8, 5.2);

  // 8. WALL-MOUNTED FLUORESCENT SCONCES (zero camera occlusion from elevated 3/4 view)
  const ceilingPanels: THREE.MeshStandardMaterial[] = [];
  const sconceHousingGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.1, 0.12));
  const sconceDiffGeo = trackGeo(new THREE.PlaneGeometry(1.05, 0.08));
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
    rainPoints,
    rainMat,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
