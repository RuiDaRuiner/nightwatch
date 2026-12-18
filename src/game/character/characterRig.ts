import * as THREE from 'three';
import { CharacterAnimState } from '../types';

export type CharacterArchetype = 'player' | 'marcus' | 'elena' | 'devon' | 'priya';
export type CharacterHairStyle =
  | 'short_parted'
  | 'cropped_fade'
  | 'long_layered'
  | 'tousled_undercut'
  | 'low_ponytail';

export interface CharacterPalette {
  shirt: number;
  pants: number;
  skin: number;
  hair: number;
  vestOrTie: number;
  lanyard: number;
  archetype?: CharacterArchetype;
  gender?: 'male' | 'female';
  hairStyle?: CharacterHairStyle;
  hairHighlight?: number;
  irisColor?: number;
  lipTint?: number;
  shoeColor?: number;
  accentCloth?: number;
  hasGlasses?: boolean;
  stubble?: boolean;
  hasSkirt?: boolean;
}

export interface CharacterRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  hairBackPivot: THREE.Group | null;
  skirtPivot: THREE.Group | null;
  isFemale: boolean;
  shadowDisc: THREE.Mesh;
  gaitPhase: number;
  lastStepHalf: number;
  dispose: () => void;
  getTrackedResourceCounts: () => { geometries: number; materials: number };
}

export const PLAYER_PALETTE: CharacterPalette = {
  shirt: 0x4b6a88,
  pants: 0x1d232e,
  skin: 0xd6a886,
  hair: 0x261d17,
  hairHighlight: 0x3b2d24,
  irisColor: 0x2c4257,
  vestOrTie: 0x192636,
  lanyard: 0xd97706,
  archetype: 'player',
  gender: 'male',
  hairStyle: 'short_parted',
  lipTint: 0xb57c68,
  shoeColor: 0x14171d,
  accentCloth: 0xdbeafe,
};

export const MARCUS_PALETTE: CharacterPalette = {
  shirt: 0x4e6153,
  pants: 0x21252b,
  skin: 0xa47252,
  hair: 0x161417,
  hairHighlight: 0x29252b,
  irisColor: 0x2e231c,
  vestOrTie: 0x2a362f,
  lanyard: 0x10b981,
  archetype: 'marcus',
  gender: 'male',
  hairStyle: 'cropped_fade',
  lipTint: 0x875642,
  shoeColor: 0x1b1917,
  accentCloth: 0x24282e,
  stubble: true,
};

export const ELENA_PALETTE: CharacterPalette = {
  shirt: 0xe8edf3,
  pants: 0x1e222b,
  skin: 0xdcb69a,
  hair: 0x191215,
  hairHighlight: 0x362428,
  irisColor: 0x3a2824,
  vestOrTie: 0x622f43,
  lanyard: 0x38bdf8,
  archetype: 'elena',
  gender: 'female',
  hairStyle: 'long_layered',
  lipTint: 0xb45562,
  shoeColor: 0x161820,
  accentCloth: 0x43202e,
  hasSkirt: true,
};

export const DEVON_PALETTE: CharacterPalette = {
  shirt: 0x765c43,
  pants: 0x232a33,
  skin: 0x8b5f44,
  hair: 0x131317,
  hairHighlight: 0x272830,
  irisColor: 0x463222,
  vestOrTie: 0x303741,
  lanyard: 0xf59e0b,
  archetype: 'devon',
  gender: 'male',
  hairStyle: 'tousled_undercut',
  lipTint: 0x73493a,
  shoeColor: 0x1f242c,
  accentCloth: 0xcbd5e1,
  hasGlasses: true,
};

export const PRIYA_PALETTE: CharacterPalette = {
  shirt: 0x28303b,
  pants: 0x1c2330,
  skin: 0xb17d57,
  hair: 0x121116,
  hairHighlight: 0x252432,
  irisColor: 0x221917,
  vestOrTie: 0x28626d,
  lanyard: 0xa855f7,
  archetype: 'priya',
  gender: 'female',
  hairStyle: 'low_ponytail',
  lipTint: 0x99524c,
  shoeColor: 0x1a1820,
  accentCloth: 0x478691,
};

export const NPC_PALETTES: Record<'marcus' | 'elena' | 'devon' | 'priya', CharacterPalette> = {
  marcus: MARCUS_PALETTE,
  elena: ELENA_PALETTE,
  devon: DEVON_PALETTE,
  priya: PRIYA_PALETTE,
};

/**
 * Helper: builds a smoothly tapered curved lock of hair along a 3D spline.
 * Radii vary smoothly from root -> belly -> fine pointed tip so strands never look like rigid pipes.
 */
function buildTaperedHairStrand(
  points: THREE.Vector3[],
  radiusStart: number,
  radiusMid: number,
  radiusEnd: number,
  flattenX = 1.0,
  flattenZ = 0.65,
  tubularSegments = 10,
  radialSegments = 7,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    const p = curve.getPointAt(u);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r =
      u < 0.35
        ? THREE.MathUtils.lerp(radiusStart, radiusMid, u / 0.35)
        : THREE.MathUtils.lerp(radiusMid, radiusEnd, (u - 0.35) / 0.65);

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      vertex.x = p.x + r * (cos * N.x * flattenX + sin * B.x * flattenZ);
      vertex.y = p.y + r * (cos * N.y * flattenX + sin * B.y * flattenZ);
      vertex.z = p.z + r * (cos * N.z * flattenX + sin * B.z * flattenZ);
      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(u, j / radialSegments);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = (radialSegments + 1) * i + j;
      const b = (radialSegments + 1) * (i + 1) + j;
      const c = (radialSegments + 1) * (i + 1) + (j + 1);
      const d = (radialSegments + 1) * i + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createCharacterRig(
  palette: CharacterPalette,
  contactShadowTex: THREE.Texture,
  castShadows: boolean,
  sharedFabricMap?: THREE.Texture,
): CharacterRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  let isDisposed = false;

  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };
  const trackMat = <T extends THREE.Material>(mat: T): T => {
    materials.push(mat);
    return mat;
  };

  const isFemale = palette.gender === 'female';
  const hairStyle: CharacterHairStyle =
    palette.hairStyle ?? (isFemale ? 'long_layered' : 'short_parted');
  const archetype = palette.archetype ?? 'player';

  const group = new THREE.Group();

  // Grounded contact shadow disc (shared contactShadowTex must NEVER be disposed by CharacterRig)
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }),
  );
  const shadowDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.43, 18)), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.015;
  group.add(shadowDisc);

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  // Differentiated PBR materials across cotton shirt, tailored knit/wool, leather, hair & skin
  const fabricMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.shirt,
      roughness: isFemale && archetype === 'elena' ? 0.52 : 0.82,
      metalness: 0.04,
      normalMap: sharedFabricMap ?? null,
      normalScale: sharedFabricMap ? new THREE.Vector2(0.38, 0.38) : new THREE.Vector2(1, 1),
    }),
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.vestOrTie,
      roughness: archetype === 'priya' ? 0.88 : 0.66,
      metalness: 0.06,
      normalMap: sharedFabricMap ?? null,
      normalScale: sharedFabricMap ? new THREE.Vector2(0.55, 0.55) : new THREE.Vector2(1, 1),
    }),
  );
  const accentClothMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.accentCloth ?? palette.shirt,
      roughness: 0.7,
      metalness: 0.05,
    }),
  );
  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.pants,
      roughness: 0.86,
      metalness: 0.03,
      normalMap: sharedFabricMap ?? null,
      normalScale: sharedFabricMap ? new THREE.Vector2(0.42, 0.42) : new THREE.Vector2(1, 1),
    }),
  );
  const tightsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1c24,
      roughness: 0.74,
      metalness: 0.05,
    }),
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.skin,
      roughness: 0.64,
      metalness: 0.02,
    }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.hair,
      roughness: 0.68,
      metalness: 0.1,
    }),
  );
  const hairAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.hairHighlight ?? palette.hair,
      roughness: 0.56,
      metalness: 0.14,
    }),
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.shoeColor ?? 0x16181d,
      roughness: 0.34,
      metalness: 0.18,
    }),
  );
  const metalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb0bac9,
      roughness: 0.22,
      metalness: 0.88,
    }),
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4a853,
      roughness: 0.28,
      metalness: 0.82,
    }),
  );
  const badgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.lanyard,
      roughness: 0.3,
      metalness: 0.25,
      emissive: palette.lanyard,
      emissiveIntensity: 0.18,
    }),
  );
  const eyeWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.26 }),
  );
  const irisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.irisColor ?? 0x26201c,
      roughness: 0.18,
      metalness: 0.12,
    }),
  );
  const pupilMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.15 }),
  );
  const browMat = trackMat(
    new THREE.MeshStandardMaterial({ color: palette.hair, roughness: 0.86 }),
  );
  const lipMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.lipTint ?? 0x9d6b5e,
      roughness: 0.52,
      metalness: 0.03,
    }),
  );

  // =========================================================================
  // 1. ARTICULATED LEGS, TROUSERS/TIGHTS & TAILORED FOOTWEAR
  // =========================================================================
  const hipSpacing = isFemale ? 0.088 : archetype === 'marcus' ? 0.114 : 0.106;
  const thighRTop = isFemale ? 0.065 : archetype === 'marcus' ? 0.078 : 0.073;
  const thighRBot = isFemale ? 0.052 : archetype === 'marcus' ? 0.064 : 0.06;
  const shinRTop = isFemale ? 0.048 : 0.058;
  const shinRBot = isFemale ? 0.036 : 0.045;
  const legMaterial = palette.hasSkirt ? tightsMat : pantsMat;

  const makeLeg = (xOffset: number): { legPivot: THREE.Group; kneePivot: THREE.Group } => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.78, 0);

    const thighMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(thighRTop, thighRBot, 0.36, 10)),
      legMaterial,
    );
    thighMesh.position.y = -0.18;
    thighMesh.castShadow = castShadows;
    legPivot.add(thighMesh);

    const kneeCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(thighRBot * 0.96, 8, 6)),
      legMaterial,
    );
    kneeCap.position.y = -0.36;
    legPivot.add(kneeCap);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.36, 0);
    legPivot.add(kneePivot);

    const shinMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(shinRTop, shinRBot, 0.33, 10)),
      legMaterial,
    );
    shinMesh.position.y = -0.165;
    shinMesh.castShadow = castShadows;
    kneePivot.add(shinMesh);

    // Trouser hem cuff (for pants wearers)
    if (!palette.hasSkirt) {
      const cuffRim = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(shinRBot * 1.12, shinRBot * 1.12, 0.035, 10)),
        pantsMat,
      );
      cuffRim.position.y = -0.315;
      kneePivot.add(cuffRim);
    }

    // Footwear tailored per character (low block-heel pumps vs sneakers vs leather dress/boots)
    const shoeW = isFemale ? 0.095 : 0.118;
    const shoeUpper = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(shoeW, 0.064, 0.195)),
      shoeMat,
    );
    shoeUpper.position.set(0, -0.366, 0.028);
    shoeUpper.castShadow = castShadows;
    kneePivot.add(shoeUpper);

    const shoeToe = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(shoeW * 0.48, 8, 6)),
      shoeMat,
    );
    shoeToe.scale.set(1, 0.65, 1.35);
    shoeToe.position.set(0, -0.376, 0.125);
    kneePivot.add(shoeToe);

    if (palette.hasSkirt) {
      // Elena's neat low block-heel pump
      const heelBlock = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.048, 0.032, 0.048)),
        shoeMat,
      );
      heelBlock.position.set(0, -0.402, -0.045);
      kneePivot.add(heelBlock);
    } else {
      const soleColor = archetype === 'devon' ? 0xdbe2ea : 0x0b0d11;
      const shoeSole = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(shoeW + 0.012, 0.022, 0.225)),
        trackMat(new THREE.MeshStandardMaterial({ color: soleColor, roughness: 0.72 })),
      );
      shoeSole.position.set(0, -0.404, 0.035);
      kneePivot.add(shoeSole);
    }

    return { legPivot, kneePivot };
  };

  const leftLeg = makeLeg(-hipSpacing);
  const rightLeg = makeLeg(hipSpacing);
  const leftLegPivot = leftLeg.legPivot;
  const rightLegPivot = rightLeg.legPivot;
  const leftKneePivot = leftLeg.kneePivot;
  const rightKneePivot = rightLeg.kneePivot;
  bodyPivot.add(leftLegPivot, rightLegPivot);

  // =========================================================================
  // 2. CONTOURED TORSO, SKIRT / BELT / MULTI-LAYERED OFFICE WARDROBE
  // =========================================================================
  const torso = new THREE.Group();
  torso.position.set(0, 0.78, 0);
  bodyPivot.add(torso);

  const hipWidth = isFemale ? 0.34 : archetype === 'marcus' ? 0.4 : 0.375;
  const waistWidth = isFemale ? 0.275 : archetype === 'marcus' ? 0.37 : 0.345;
  const shoulderWidth = isFemale ? 0.36 : archetype === 'marcus' ? 0.465 : 0.43;
  const chestDepth = isFemale ? 0.2 : archetype === 'marcus' ? 0.25 : 0.23;

  // Pelvis base
  const pelvisMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(waistWidth * 0.52, hipWidth * 0.53, 0.14, 12)),
    pantsMat,
  );
  pelvisMesh.scale.set(1.06, 1, chestDepth / hipWidth);
  pelvisMesh.position.y = 0.05;
  pelvisMesh.castShadow = castShadows;
  torso.add(pelvisMesh);

  // Optional tailored knee-length A-line office skirt for Elena with smooth sit-tilt pivot
  let skirtPivot: THREE.Group | null = null;
  if (palette.hasSkirt) {
    skirtPivot = new THREE.Group();
    skirtPivot.position.set(0, 0.08, 0);
    torso.add(skirtPivot);

    const skirtBody = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(waistWidth * 0.55, hipWidth * 0.64, 0.37, 14)),
      pantsMat,
    );
    skirtBody.scale.set(1.06, 1, (chestDepth + 0.03) / hipWidth);
    skirtBody.position.y = -0.175;
    skirtBody.castShadow = castShadows;
    skirtPivot.add(skirtBody);

    // Subtle front pleat seam line & waistband trim
    const skirtPleat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.014, 0.34, 0.012)),
      accentClothMat,
    );
    skirtPleat.position.set(0.035, -0.175, (chestDepth + 0.03) * 0.45);
    skirtPivot.add(skirtPleat);
  }

  // Leather Belt & Metal Buckle
  const beltMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(waistWidth * 0.54, waistWidth * 0.55, 0.044, 12)),
    shoeMat,
  );
  beltMesh.scale.set(1.06, 1, (chestDepth + 0.015) / waistWidth);
  beltMesh.position.y = 0.118;
  torso.add(beltMesh);

  const buckleMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.052, 0.046, 0.02)),
    isFemale ? brassMat : metalMat,
  );
  buckleMesh.position.set(0, 0.118, chestDepth * 0.5 + 0.008);
  torso.add(buckleMesh);

  // Tapered organic waist + contoured upper chest
  const midTorso = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(shoulderWidth * 0.46, waistWidth * 0.49, 0.24, 12)),
    fabricMat,
  );
  midTorso.scale.set(1.05, 1, (chestDepth * 0.88) / shoulderWidth);
  midTorso.position.y = 0.23;
  midTorso.castShadow = castShadows;
  torso.add(midTorso);

  const upperChest = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(shoulderWidth * 0.5, shoulderWidth * 0.45, 0.26, 12)),
    fabricMat,
  );
  upperChest.scale.set(1.06, 1, (chestDepth * 0.94) / shoulderWidth);
  upperChest.position.y = 0.43;
  upperChest.castShadow = castShadows;
  torso.add(upperChest);

  // Soft shoulder cap rounding
  const shoulderCapMat = archetype === 'marcus' ? fabricMat : trimMat;
  const shoulderSphereGeo = trackGeo(new THREE.SphereGeometry(isFemale ? 0.076 : 0.092, 10, 8));
  const leftShoulderCap = new THREE.Mesh(shoulderSphereGeo, shoulderCapMat);
  leftShoulderCap.scale.set(0.92, 0.88, 0.95);
  leftShoulderCap.position.set(-shoulderWidth / 2 + 0.015, 0.515, 0);
  const rightShoulderCap = new THREE.Mesh(shoulderSphereGeo, shoulderCapMat);
  rightShoulderCap.scale.set(0.92, 0.88, 0.95);
  rightShoulderCap.position.set(shoulderWidth / 2 - 0.015, 0.515, 0);
  torso.add(leftShoulderCap, rightShoulderCap);

  // Character-specific layered outer garments
  if (archetype === 'elena') {
    // ELENA: Tailored open burgundy-plum blazer over ivory blouse + folded lapels + brass buttons + pockets
    const blazerProfile = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(
          shoulderWidth * 0.525,
          waistWidth * 0.56,
          0.42,
          12,
          1,
          false,
          Math.PI * 0.22,
          Math.PI * 1.56,
        ),
      ),
      trimMat,
    );
    blazerProfile.scale.set(1.07, 1, (chestDepth * 1.02) / shoulderWidth);
    blazerProfile.position.set(0, 0.34, -0.004);
    blazerProfile.castShadow = castShadows;
    torso.add(blazerProfile);

    // Blazer front edges framing ivory blouse
    [-1, 1].forEach((side) => {
      const frontPanel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.095, 0.39, 0.042)),
        trimMat,
      );
      frontPanel.position.set(side * 0.1, 0.33, chestDepth * 0.45);
      frontPanel.rotation.y = -side * 0.24;

      const lapel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.052, 0.24, 0.022)),
        accentClothMat,
      );
      lapel.position.set(side * 0.075, 0.44, chestDepth * 0.48 + 0.012);
      lapel.rotation.z = side * 0.24;

      const pocketFlap = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.072, 0.022, 0.016)),
        accentClothMat,
      );
      pocketFlap.position.set(side * 0.108, 0.21, chestDepth * 0.47);
      torso.add(frontPanel, lapel, pocketFlap);
    });

    // Brass blazer button accent
    const btn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 8)), brassMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(-0.06, 0.26, chestDepth * 0.49);
    torso.add(btn);
  } else if (archetype === 'priya') {
    // PRIYA: Cozy teal-jade ribbed knit cardigan over charcoal mock-neck knit top + wooden buttons & pockets
    const cardShell = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(
          shoulderWidth * 0.525,
          waistWidth * 0.57,
          0.44,
          12,
          1,
          false,
          Math.PI * 0.18,
          Math.PI * 1.64,
        ),
      ),
      trimMat,
    );
    cardShell.scale.set(1.07, 1, (chestDepth * 1.03) / shoulderWidth);
    cardShell.position.set(0, 0.33, -0.005);
    cardShell.castShadow = castShadows;
    torso.add(cardShell);

    [-1, 1].forEach((side) => {
      const placketRib = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.042, 0.42, 0.025)),
        accentClothMat,
      );
      placketRib.position.set(side * 0.056, 0.33, chestDepth * 0.47);

      const patchPocket = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.078, 0.088, 0.018)),
        accentClothMat,
      );
      patchPocket.position.set(side * 0.102, 0.21, chestDepth * 0.46);
      torso.add(placketRib, patchPocket);
    });

    // Subtle wooden/resin cardigan buttons down center
    for (let b = 0; b < 3; b++) {
      const btn = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.012, 8)),
        shoeMat,
      );
      btn.rotation.x = Math.PI / 2;
      btn.position.set(-0.045, 0.2 + b * 0.09, chestDepth * 0.49);
      torso.add(btn);
    }

    // Charcoal mock-neck turtleneck collar
    const mockNeck = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.076, 0.092, 0.075, 10)),
      fabricMat,
    );
    mockNeck.position.set(0, 0.568, 0.006);
    torso.add(mockNeck);
  } else if (archetype === 'marcus') {
    // MARCUS: Rolled-sleeve sage-olive Oxford shirt with button placket, chest pockets, pen & utility pouch
    const placket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.042, 0.39, 0.016)),
      trimMat,
    );
    placket.position.set(0, 0.35, chestDepth * 0.49);

    const pocketL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.086, 0.092, 0.014)), trimMat);
    pocketL.position.set(-0.115, 0.415, chestDepth * 0.48);
    const pocketR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.086, 0.092, 0.014)), trimMat);
    pocketR.position.set(0.115, 0.415, chestDepth * 0.48);

    // Metallic pen clipped inside chest pocket
    const penClip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.07, 6)), metalMat);
    penClip.position.set(-0.09, 0.455, chestDepth * 0.5);

    const undershirtV = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, 0.08, 0.04)),
      accentClothMat,
    );
    undershirtV.position.set(0, 0.535, chestDepth * 0.42);

    // Side belt utility pouch
    const beltPouch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.09, 0.085)), shoeMat);
    beltPouch.position.set(-waistWidth * 0.56, 0.11, 0.02);

    torso.add(placket, pocketL, pocketR, penClip, undershirtV, beltPouch);
  } else {
    // PLAYER (Alex) & DEVON: Tailored fleece zip-vest / quilted Asterion gilet over dress shirt/henley
    const vestShell = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(
          shoulderWidth * 0.52,
          waistWidth * 0.56,
          0.4,
          12,
          1,
          false,
          Math.PI * 0.16,
          Math.PI * 1.68,
        ),
      ),
      trimMat,
    );
    vestShell.scale.set(1.07, 1, (chestDepth * 1.02) / shoulderWidth);
    vestShell.position.set(0, 0.34, -0.004);
    vestShell.castShadow = castShadows;
    torso.add(vestShell);

    const zipSeam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.016, 0.37, 0.018)),
      metalMat,
    );
    zipSeam.position.set(0, 0.33, chestDepth * 0.49);

    const vestCollar = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(0.105, 0.118, 0.058, 12, 1, false, Math.PI * 0.2, Math.PI * 1.6),
      ),
      trimMat,
    );
    vestCollar.position.set(0, 0.555, -0.008);
    torso.add(zipSeam, vestCollar);
  }

  // Shirt Collar around neck (all except Priya who wears a mock-neck)
  if (archetype !== 'priya') {
    const collarRing = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.084, 0.104, 0.06, 10)),
      isFemale ? fabricMat : accentClothMat,
    );
    collarRing.position.set(0, 0.562, 0.005);
    torso.add(collarRing);
  }

  // Lanyard neck strap + Security ID Card
  const lanyardStrap = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.092, 0.01, 6, 14, Math.PI * 1.1)),
    badgeMat,
  );
  lanyardStrap.position.set(0, 0.515, 0.045);
  lanyardStrap.rotation.x = Math.PI * 0.65;
  torso.add(lanyardStrap);

  const badgeHolder = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.068, 0.092, 0.014)),
    badgeMat,
  );
  badgeHolder.position.set(0.092, 0.35, chestDepth / 2 + 0.022);
  torso.add(badgeHolder);

  const badgeCardFace = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.05, 0.066, 0.006)),
    eyeWhiteMat,
  );
  badgeCardFace.position.set(0.092, 0.345, chestDepth / 2 + 0.03);
  torso.add(badgeCardFace);

  // =========================================================================
  // 3. ARTICULATED ARMS, CUFFS, WATCHES & SCULPTED HANDS
  // =========================================================================
  const armX = shoulderWidth / 2 + (isFemale ? 0.038 : 0.05);
  const armRadius = isFemale ? 0.044 : archetype === 'marcus' ? 0.058 : 0.052;
  const upperArmMat = archetype === 'marcus' ? fabricMat : trimMat;
  const forearmMat = archetype === 'marcus' ? skinMat : trimMat;

  const makeArm = (
    xOffset: number,
    withWatch: boolean,
  ): { armPivot: THREE.Group; elbowPivot: THREE.Group } => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 0.515, 0);

    const upperArm = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(armRadius * 1.04, armRadius * 0.9, 0.255, 10)),
      upperArmMat,
    );
    upperArm.position.y = -0.128;
    upperArm.castShadow = castShadows;
    armPivot.add(upperArm);

    const cuff = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(armRadius * 1.04, armRadius * 1.02, 0.044, 10)),
      archetype === 'elena' ? fabricMat : accentClothMat,
    );
    cuff.position.y = -0.238;
    armPivot.add(cuff);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.255, 0);
    armPivot.add(elbowPivot);

    const forearm = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(armRadius * 0.88, armRadius * 0.7, 0.225, 10)),
      forearmMat,
    );
    forearm.position.y = -0.112;
    forearm.castShadow = castShadows;
    elbowPivot.add(forearm);

    if (!isFemale && archetype !== 'marcus') {
      // Neat inner shirt cuff peeking beneath sleeve
      const wristShirtCuff = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(armRadius * 0.76, armRadius * 0.74, 0.025, 8)),
        accentClothMat,
      );
      wristShirtCuff.position.y = -0.215;
      elbowPivot.add(wristShirtCuff);
    }

    if (withWatch) {
      const watchBand = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(armRadius * 0.78, armRadius * 0.78, 0.024, 10)),
        isFemale ? brassMat : metalMat,
      );
      watchBand.position.y = -0.195;
      elbowPivot.add(watchBand);
    }

    const handPalm = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(armRadius * 0.72, 8, 6)),
      skinMat,
    );
    handPalm.scale.set(0.95, 1.32, 0.78);
    handPalm.position.set(0, -0.255, 0.008);
    handPalm.castShadow = castShadows;
    elbowPivot.add(handPalm);

    const thumb = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.011, 0.013, 0.04, 6)),
      skinMat,
    );
    thumb.position.set(xOffset < 0 ? 0.028 : -0.028, -0.24, 0.03);
    thumb.rotation.z = xOffset < 0 ? -0.45 : 0.45;
    elbowPivot.add(thumb);

    return { armPivot, elbowPivot };
  };

  const leftArm = makeArm(-armX, true);
  const rightArm = makeArm(armX, false);
  const leftArmPivot = leftArm.armPivot;
  const rightArmPivot = rightArm.armPivot;
  const leftElbowPivot = leftArm.elbowPivot;
  const rightElbowPivot = rightArm.elbowPivot;
  torso.add(leftArmPivot, rightArmPivot);

  // =========================================================================
  // 4. SCULPTED HEAD (LatheGeometry Jawline/Cheek Contour), EXPRESSIVE FACE & GLASSES
  // =========================================================================
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.59, 0);
  torso.add(headPivot);

  const neckMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(isFemale ? 0.048 : 0.058, isFemale ? 0.055 : 0.068, 0.1, 10)),
    skinMat,
  );
  neckMesh.position.y = 0.04;
  headPivot.add(neckMesh);

  // Organic contoured skull + cheekbone + tapered chin via LatheGeometry
  const headW = isFemale ? 0.226 : 0.246;
  const headD = isFemale ? 0.238 : 0.248;
  const headR = headW * 0.52;
  const headProfile = [
    new THREE.Vector2(0.001, 0.056),
    new THREE.Vector2(headR * (isFemale ? 0.36 : 0.44), 0.064), // Tapered chin
    new THREE.Vector2(headR * (isFemale ? 0.68 : 0.78), 0.102), // Jawline contour
    new THREE.Vector2(headR * 0.94, 0.16),                      // Cheekbone curve
    new THREE.Vector2(headR * 1.0, 0.228),                      // Temple / mid skull
    new THREE.Vector2(headR * 0.92, 0.295),                     // Upper forehead
    new THREE.Vector2(headR * 0.64, 0.342),                     // Crown curve
    new THREE.Vector2(0.001, 0.362),                            // Crown apex
  ];
  const sculptedHeadGeo = trackGeo(new THREE.LatheGeometry(headProfile, 14));
  const headMesh = new THREE.Mesh(sculptedHeadGeo, skinMat);
  headMesh.scale.set(1, 1, headD / headW);
  headMesh.castShadow = castShadows;
  headPivot.add(headMesh);

  // Ears & subtle stud earrings for Elena/Priya
  const earGeo = trackGeo(new THREE.SphereGeometry(0.028, 8, 6));
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.scale.set(0.52, 1.25, 0.78);
  earL.position.set(-headR * 0.98, 0.192, -0.008);
  const earR = new THREE.Mesh(earGeo, skinMat);
  earR.scale.set(0.52, 1.25, 0.78);
  earR.position.set(headR * 0.98, 0.192, -0.008);
  headPivot.add(earL, earR);

  if (isFemale) {
    const studGeo = trackGeo(new THREE.SphereGeometry(0.011, 8, 6));
    const studL = new THREE.Mesh(studGeo, brassMat);
    studL.position.set(-headR * 1.04, 0.165, -0.005);
    const studR = new THREE.Mesh(studGeo, brassMat);
    studR.position.set(headR * 1.04, 0.165, -0.005);
    headPivot.add(studL, studR);
  }

  // Facial features: curved 2-part brows, oval eyes + iris + pupil + lash line, tapered nose, shaped lips
  const faceZ = headD * 0.485;

  [-1, 1].forEach((side) => {
    // 2-segment arched eyebrow for natural character expression
    const browInner = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.032, 0.011, 0.012)),
      browMat,
    );
    browInner.position.set(side * 0.038, 0.246, faceZ + 0.004);
    browInner.rotation.z = -side * (isFemale ? 0.14 : 0.04);

    const browOuter = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.024, 0.009, 0.012)),
      browMat,
    );
    browOuter.position.set(side * 0.062, 0.243, faceZ - 0.002);
    browOuter.rotation.z = side * (isFemale ? 0.18 : 0.12);
    headPivot.add(browInner, browOuter);

    // Sculpted almond sclera + colored iris + crisp pupil + upper eyelid lash line
    const sclera = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.02, 10, 8)), eyeWhiteMat);
    sclera.scale.set(1.18, 0.72, 0.45);
    sclera.position.set(side * 0.046, 0.214, faceZ + 0.001);

    const iris = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.013, 8, 6)), irisMat);
    iris.scale.set(1.0, 1.0, 0.45);
    iris.position.set(side * 0.045, 0.214, faceZ + 0.006);

    const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.007, 6, 6)), pupilMat);
    pupil.scale.set(1.0, 1.0, 0.45);
    pupil.position.set(side * 0.045, 0.214, faceZ + 0.009);

    const lashRim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.046, 0.006, 0.014)),
      hairMat,
    );
    lashRim.position.set(side * 0.047, 0.226, faceZ + 0.005);
    lashRim.rotation.z = -side * (isFemale ? 0.08 : 0.02);

    headPivot.add(sclera, iris, pupil, lashRim);
  });

  // Soft cheek warmth tint for female NPCs
  if (isFemale) {
    const blushMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd97d7d,
        roughness: 0.75,
        transparent: true,
        opacity: 0.22,
      }),
    );
    [-1, 1].forEach((side) => {
      const cheek = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 8, 6)), blushMat);
      cheek.scale.set(1.2, 0.7, 0.35);
      cheek.position.set(side * 0.068, 0.168, faceZ - 0.014);
      headPivot.add(cheek);
    });
  }

  // Tapered nose bridge + rounded tip
  const noseBridge = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.007, 0.014, 0.044, 6)),
    skinMat,
  );
  noseBridge.position.set(0, 0.18, faceZ + 0.009);
  noseBridge.rotation.x = -0.22;
  const noseTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.013, 8, 6)), skinMat);
  noseTip.position.set(0, 0.16, faceZ + 0.015);
  headPivot.add(noseBridge, noseTip);

  // Two-part sculpted lip silhouette
  const upperLip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(isFemale ? 0.042 : 0.048, 0.008, 0.012)),
    lipMat,
  );
  upperLip.position.set(0, 0.128, faceZ + 0.003);
  const lowerLip = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(isFemale ? 0.016 : 0.018, 8, 6)),
    lipMat,
  );
  lowerLip.scale.set(1.28, 0.45, 0.65);
  lowerLip.position.set(0, 0.12, faceZ + 0.001);
  headPivot.add(upperLip, lowerLip);

  // Trimmed beard & mustache for Marcus
  if (palette.stubble) {
    const beardMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x2a211c, roughness: 0.92 }),
    );
    const beardJaw = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(
          headR * 0.88,
          headR * 0.56,
          0.072,
          12,
          1,
          false,
          -Math.PI * 0.45,
          Math.PI * 0.9,
        ),
      ),
      beardMat,
    );
    beardJaw.scale.set(1.01, 1, (headD / headW) * 1.02);
    beardJaw.position.set(0, 0.092, 0.004);
    const mustache = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.062, 0.012, 0.014)), beardMat);
    mustache.position.set(0, 0.138, faceZ + 0.004);
    headPivot.add(beardJaw, mustache);
  }

  // Rectangular dark metallic frames + lightly tinted glass lenses for Devon
  if (palette.hasGlasses) {
    const glassFrameMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x161a22, roughness: 0.28, metalness: 0.62 }),
    );
    const lensMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xa5d8ff,
        roughness: 0.08,
        metalness: 0.25,
        transparent: true,
        opacity: 0.28,
      }),
    );
    [-1, 1].forEach((side) => {
      const rim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.056, 0.036, 0.009)), glassFrameMat);
      rim.position.set(side * 0.046, 0.214, faceZ + 0.019);
      const lens = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.046, 0.026)), lensMat);
      lens.position.set(side * 0.046, 0.214, faceZ + 0.024);
      const temple = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, 0.008, 0.13)), glassFrameMat);
      temple.position.set(side * headR * 1.0, 0.218, 0.05);
      headPivot.add(rim, lens, temple);
    });
    const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.008, 0.009)), glassFrameMat);
    bridge.position.set(0, 0.22, faceZ + 0.019);
    headPivot.add(bridge);
  }

  // =========================================================================
  // 5. MULTI-SECTION SCULPTED HAIRSTYLES (Elena & Priya Top Priority!)
  // =========================================================================
  let hairBackPivot: THREE.Group | null = null;

  if (hairStyle === 'long_layered') {
    // ELENA PARK: Sculpted dome + off-center hair part + curved swept bangs + collarbone front locks + 7-strand cascading mid-back hair
    const crownDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(headR * 1.08, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)),
      hairMat,
    );
    crownDome.scale.set(1.03, 0.84, 1.08);
    crownDome.position.set(0, 0.295, -0.01);
    crownDome.castShadow = castShadows;
    headPivot.add(crownDome);

    // Swept curved front bang left & right tuck-bang
    const bangLeft = new THREE.Mesh(
      trackGeo(
        buildTaperedHairStrand(
          [
            new THREE.Vector3(0.025, 0.355, 0.055),
            new THREE.Vector3(-0.045, 0.328, 0.115),
            new THREE.Vector3(-0.102, 0.255, 0.102),
            new THREE.Vector3(-0.118, 0.155, 0.068),
          ],
          0.034,
          0.038,
          0.014,
          1.25,
          0.55,
        ),
      ),
      hairAccentMat,
    );
    const bangRight = new THREE.Mesh(
      trackGeo(
        buildTaperedHairStrand(
          [
            new THREE.Vector3(0.03, 0.352, 0.052),
            new THREE.Vector3(0.088, 0.312, 0.102),
            new THREE.Vector3(0.116, 0.228, 0.072),
            new THREE.Vector3(0.118, 0.145, 0.042),
          ],
          0.03,
          0.034,
          0.012,
          1.15,
          0.55,
        ),
      ),
      hairMat,
    );

    // Cheek-to-collarbone front framing side locks
    const sideLockL = new THREE.Mesh(
      trackGeo(
        buildTaperedHairStrand(
          [
            new THREE.Vector3(-0.11, 0.285, 0.005),
            new THREE.Vector3(-0.128, 0.18, 0.028),
            new THREE.Vector3(-0.122, 0.06, 0.048),
            new THREE.Vector3(-0.104, -0.055, 0.068),
          ],
          0.034,
          0.036,
          0.012,
          1.0,
          0.72,
        ),
      ),
      hairMat,
    );
    const sideLockR = new THREE.Mesh(
      trackGeo(
        buildTaperedHairStrand(
          [
            new THREE.Vector3(0.11, 0.285, 0.005),
            new THREE.Vector3(0.128, 0.18, 0.028),
            new THREE.Vector3(0.122, 0.06, 0.048),
            new THREE.Vector3(0.104, -0.055, 0.068),
          ],
          0.034,
          0.036,
          0.012,
          1.0,
          0.72,
        ),
      ),
      hairAccentMat,
    );
    headPivot.add(bangLeft, bangRight, sideLockL, sideLockR);

    // Articulated multi-strand mid-back cascade (7 layered tapered curved ribbons)
    hairBackPivot = new THREE.Group();
    hairBackPivot.position.set(0, 0.27, -headD * 0.42);
    headPivot.add(hairBackPivot);

    const strandConfigs = [
      { x: 0.0, drop: -0.42, outZ: -0.065, rMid: 0.052, mat: hairMat },
      { x: -0.048, drop: -0.4, outZ: -0.058, rMid: 0.046, mat: hairAccentMat },
      { x: 0.048, drop: -0.4, outZ: -0.058, rMid: 0.046, mat: hairAccentMat },
      { x: -0.092, drop: -0.355, outZ: -0.038, rMid: 0.042, mat: hairMat },
      { x: 0.092, drop: -0.355, outZ: -0.038, rMid: 0.042, mat: hairMat },
      { x: -0.026, drop: -0.44, outZ: -0.078, rMid: 0.044, mat: hairAccentMat },
      { x: 0.026, drop: -0.435, outZ: -0.076, rMid: 0.044, mat: hairMat },
    ];
    strandConfigs.forEach((cfg) => {
      const geo = trackGeo(
        buildTaperedHairStrand(
          [
            new THREE.Vector3(cfg.x * 0.72, 0.02, 0.012),
            new THREE.Vector3(cfg.x * 1.02, cfg.drop * 0.36, cfg.outZ * 0.68),
            new THREE.Vector3(cfg.x * 1.08, cfg.drop * 0.74, cfg.outZ * 0.96),
            new THREE.Vector3(cfg.x * 0.9, cfg.drop, cfg.outZ),
          ],
          0.038,
          cfg.rMid,
          0.012,
          1.28,
          0.6,
          10,
          7,
        ),
      );
      const mesh = new THREE.Mesh(geo, cfg.mat);
      mesh.castShadow = castShadows;
      hairBackPivot!.add(mesh);
    });
  } else if (hairStyle === 'low_ponytail') {
    // PRIYA NAIR: Sleek parted crown + arched curtain bangs + loose curved cheek wisps + tied cuff + 4-strand low ponytail
    const crownCapHair = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(headR * 1.07, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.64)),
      hairMat,
    );
    crownCapHair.scale.set(1.02, 0.82, 1.08);
    crownCapHair.position.set(0, 0.292, -0.01);
    crownCapHair.castShadow = castShadows;
    headPivot.add(crownCapHair);

    const backWrap = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(
          headR * 1.02,
          headR * 0.86,
          0.18,
          12,
          1,
          false,
          Math.PI * 0.52,
          Math.PI * 0.96,
        ),
      ),
      hairMat,
    );
    backWrap.position.set(0, 0.185, -0.016);
    headPivot.add(backWrap);

    // Sculpted arched curtain bangs + loose face-framing temple curls
    [-1, 1].forEach((side) => {
      const curtain = new THREE.Mesh(
        trackGeo(
          buildTaperedHairStrand(
            [
              new THREE.Vector3(side * 0.008, 0.352, 0.065),
              new THREE.Vector3(side * 0.065, 0.32, 0.106),
              new THREE.Vector3(side * 0.108, 0.245, 0.075),
            ],
            0.03,
            0.032,
            0.014,
            1.15,
            0.55,
          ),
        ),
        hairAccentMat,
      );
      const looseStrand = new THREE.Mesh(
        trackGeo(
          buildTaperedHairStrand(
            [
              new THREE.Vector3(side * 0.104, 0.245, 0.036),
              new THREE.Vector3(side * 0.114, 0.17, 0.056),
              new THREE.Vector3(side * 0.098, 0.098, 0.066),
            ],
            0.018,
            0.017,
            0.007,
            0.95,
            0.75,
          ),
        ),
        hairMat,
      );
      headPivot.add(curtain, looseStrand);
    });

    // Metallic cuff hair band + 4-strand articulated flowing low ponytail
    const hairBand = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.034, 0.011, 8, 12)),
      badgeMat,
    );
    hairBand.position.set(0, 0.16, -headD * 0.5 - 0.01);
    headPivot.add(hairBand);

    hairBackPivot = new THREE.Group();
    hairBackPivot.position.set(0, 0.16, -headD * 0.52);
    headPivot.add(hairBackPivot);

    const ponyStrands = [
      { dx: 0, dz: -0.09, len: -0.34, r: 0.038, mat: hairMat },
      { dx: -0.032, dz: -0.075, len: -0.31, r: 0.032, mat: hairAccentMat },
      { dx: 0.032, dz: -0.075, len: -0.31, r: 0.032, mat: hairAccentMat },
      { dx: 0, dz: -0.062, len: -0.37, r: 0.034, mat: hairMat },
    ];
    ponyStrands.forEach((ps) => {
      const geo = trackGeo(
        buildTaperedHairStrand(
          [
            new THREE.Vector3(ps.dx * 0.3, 0.005, 0.005),
            new THREE.Vector3(ps.dx * 1.1, ps.len * 0.32, ps.dz * 0.72),
            new THREE.Vector3(ps.dx * 1.25, ps.len * 0.7, ps.dz * 1.05),
            new THREE.Vector3(ps.dx * 0.85, ps.len, ps.dz * 0.92),
          ],
          0.028,
          ps.r,
          0.008,
          1.05,
          0.85,
        ),
      );
      const mesh = new THREE.Mesh(geo, ps.mat);
      mesh.castShadow = castShadows;
      hairBackPivot!.add(mesh);
    });
  } else if (hairStyle === 'cropped_fade') {
    // MARCUS: Clean architectural high-and-tight cropped top + rounded side/nape taper
    const topCrop = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(headR * 1.01, headR * 1.04, 0.088, 14)),
      hairMat,
    );
    topCrop.scale.set(1.0, 1, (headD / headW) * 1.05);
    topCrop.position.set(0, 0.352, -0.006);
    topCrop.castShadow = castShadows;

    const hairlineCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(headR * 1.02, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45)),
      hairAccentMat,
    );
    hairlineCap.scale.set(1.0, 0.48, (headD / headW) * 1.04);
    hairlineCap.position.set(0, 0.348, -0.004);

    const backFade = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(
          headR * 1.03,
          headR * 0.88,
          0.145,
          12,
          1,
          false,
          Math.PI * 0.55,
          Math.PI * 0.9,
        ),
      ),
      hairMat,
    );
    backFade.position.set(0, 0.235, -0.014);
    headPivot.add(topCrop, hairlineCap, backFade);
  } else if (hairStyle === 'tousled_undercut') {
    // DEVON: Textured swept-forward asymmetric undercut built from tapered curved locks (zero boxy blocks)
    const crownBase = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(headR * 1.06, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      hairMat,
    );
    crownBase.scale.set(1.02, 0.72, 1.08);
    crownBase.position.set(0, 0.305, -0.008);
    crownBase.castShadow = castShadows;
    headPivot.add(crownBase);

    const sweptLocks = [
      [new THREE.Vector3(0.03, 0.355, -0.04), new THREE.Vector3(-0.015, 0.375, 0.045), new THREE.Vector3(-0.068, 0.33, 0.112)],
      [new THREE.Vector3(0.06, 0.345, -0.02), new THREE.Vector3(0.045, 0.368, 0.055), new THREE.Vector3(0.01, 0.335, 0.118)],
      [new THREE.Vector3(-0.03, 0.35, -0.04), new THREE.Vector3(-0.068, 0.358, 0.035), new THREE.Vector3(-0.105, 0.295, 0.088)],
    ];
    sweptLocks.forEach((pts, i) => {
      const mesh = new THREE.Mesh(
        trackGeo(buildTaperedHairStrand(pts, 0.036, 0.042, 0.012, 1.2, 0.65, 8, 6)),
        i % 2 === 0 ? hairAccentMat : hairMat,
      );
      headPivot.add(mesh);
    });

    const undercutNape = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(
          headR * 1.0,
          headR * 0.84,
          0.16,
          12,
          1,
          false,
          Math.PI * 0.55,
          Math.PI * 0.9,
        ),
      ),
      hairMat,
    );
    undercutNape.position.set(0, 0.215, -0.014);
    headPivot.add(undercutNape);
  } else {
    // PLAYER (Alex Mercer): Clean sculpted side-parted corporate hair + tapered temple sweeps
    const crownVol = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(headR * 1.07, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.54)),
      hairMat,
    );
    crownVol.scale.set(1.02, 0.72, 1.07);
    crownVol.position.set(0, 0.305, -0.008);
    crownVol.castShadow = castShadows;

    const frontWave = new THREE.Mesh(
      trackGeo(
        buildTaperedHairStrand(
          [
            new THREE.Vector3(-0.055, 0.345, 0.045),
            new THREE.Vector3(0.015, 0.352, 0.095),
            new THREE.Vector3(0.092, 0.312, 0.092),
          ],
          0.034,
          0.042,
          0.016,
          1.25,
          0.62,
        ),
      ),
      hairAccentMat,
    );

    const napeWrap = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(
          headR * 1.02,
          headR * 0.86,
          0.165,
          12,
          1,
          false,
          Math.PI * 0.52,
          Math.PI * 0.96,
        ),
      ),
      hairMat,
    );
    napeWrap.position.set(0, 0.215, -0.015);
    headPivot.add(crownVol, frontWave, napeWrap);
  }

  return {
    group,
    bodyPivot,
    torso,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftElbowPivot,
    rightElbowPivot,
    leftKneePivot,
    rightKneePivot,
    hairBackPivot,
    skirtPivot,
    isFemale,
    shadowDisc,
    gaitPhase: 0,
    lastStepHalf: 0,
    dispose: () => {
      if (isDisposed) return;
      isDisposed = true;
      group.removeFromParent();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      geometries.length = 0;
      materials.length = 0;
    },
    getTrackedResourceCounts: () => ({
      geometries: geometries.length,
      materials: materials.length,
    }),
  };
}

/**
 * Updates character limb, elbow, knee, skirt, head gaze & articulated hair poses smoothly.
 * Returns true on footstep beat so audio engine can fire synced footsteps.
 */
export function updateCharacterRigAnimation(
  rig: CharacterRig,
  animState: CharacterAnimState,
  dt: number,
  distanceMoved: number,
  elapsedTime: number,
  energyLevel: number,
  lookYawOffset = 0,
): boolean {
  let stepTriggered = false;
  const dampAlpha = 1 - Math.exp(-14 * dt);

  let targetBodyY = 0;
  let targetTorsoRotX = 0;
  let targetTorsoRotY = 0;
  let targetTorsoRotZ = 0;
  let targetHeadRotX = energyLevel < 30 ? 0.14 : 0;
  let targetHeadRotY = 0;
  let targetHeadRotZ = 0;
  let targetLArmX = 0;
  let targetRArmX = 0;
  let targetLArmZ = rig.isFemale ? 0.04 : 0.06;
  let targetRArmZ = rig.isFemale ? -0.04 : -0.06;
  let targetLElbowX = -0.14;
  let targetRElbowX = -0.14;
  let targetLLegX = 0;
  let targetRLegX = 0;
  let targetLKneeX = 0.04;
  let targetRKneeX = 0.04;
  let targetHairBackX = 0.06;
  let targetHairBackZ = 0;
  let targetSkirtX = 0;

  const clampedGazeYaw = THREE.MathUtils.clamp(lookYawOffset, -0.58, 0.58);

  if (animState === 'walk' || animState === 'brisk_walk') {
    const strideMult = animState === 'brisk_walk' ? 0.72 : 0.56;
    if (distanceMoved > 0.001) {
      rig.gaitPhase += distanceMoved * 4.4;
      const halfStep = Math.floor(rig.gaitPhase / Math.PI);
      if (halfStep !== rig.lastStepHalf) {
        rig.lastStepHalf = halfStep;
        stepTriggered = true;
      }
    }
    const swing = Math.sin(rig.gaitPhase) * strideMult;
    targetLLegX = swing;
    targetRLegX = -swing;
    targetLKneeX = Math.max(0.05, swing * 0.65);
    targetRKneeX = Math.max(0.05, -swing * 0.65);
    targetLArmX = -swing * 0.7;
    targetRArmX = swing * 0.7;
    targetLElbowX = -0.25 - Math.max(0, -swing) * 0.35;
    targetRElbowX = -0.25 - Math.max(0, swing) * 0.35;
    targetBodyY = Math.abs(Math.sin(rig.gaitPhase)) * 0.042;
    targetTorsoRotX = (animState === 'brisk_walk' ? 0.09 : 0.04) + (energyLevel < 30 ? 0.06 : 0);
    targetTorsoRotY = Math.sin(rig.gaitPhase) * (rig.isFemale ? 0.045 : 0.065);
    targetHeadRotY = clampedGazeYaw * 0.5;
    targetHairBackX = 0.14 + Math.abs(Math.sin(rig.gaitPhase)) * 0.11;
    targetHairBackZ = Math.cos(rig.gaitPhase) * 0.065;
    targetSkirtX = -Math.max(0.04, Math.abs(swing) * 0.18);
  } else if (animState === 'sitting' || animState === 'typing') {
    targetBodyY = -0.34;
    targetLLegX = -1.48;
    targetRLegX = -1.48;
    targetLKneeX = 1.44;
    targetRKneeX = 1.44;
    targetSkirtX = -0.92;

    if (animState === 'typing') {
      const typeWave = Math.sin(elapsedTime * 11.5) * 0.06;
      const mouseCycle = Math.sin(elapsedTime * 0.85) > 0.62 ? 1 : 0;
      targetLArmX = -0.78 + typeWave;
      targetRArmX = mouseCycle ? -0.68 : -0.78 - typeWave;
      targetLArmZ = -0.06;
      targetRArmZ = mouseCycle ? -0.14 : 0.06;
      targetLElbowX = -0.82 - Math.cos(elapsedTime * 11.5) * 0.07;
      targetRElbowX = mouseCycle
        ? -0.88 + Math.sin(elapsedTime * 4.5) * 0.05
        : -0.82 + Math.cos(elapsedTime * 11.5) * 0.07;
      targetTorsoRotX = 0.07 + Math.sin(elapsedTime * 1.4) * 0.015;
      targetHeadRotX = 0.1 + Math.sin(elapsedTime * 0.9) * 0.025;
      targetHeadRotY =
        Math.abs(clampedGazeYaw) > 0.05
          ? clampedGazeYaw
          : Math.sin(elapsedTime * 0.45) * 0.14; // Scan primary -> secondary display
      targetHairBackX = 0.18;
    } else {
      targetLArmX = -0.42;
      targetRArmX = -0.42;
      targetLElbowX = -0.65;
      targetRElbowX = -0.65;
      targetHeadRotY =
        Math.abs(clampedGazeYaw) > 0.05 ? clampedGazeYaw : Math.sin(elapsedTime * 0.55) * 0.08;
      targetHairBackX = 0.18;
    }
  } else if (animState === 'drink') {
    targetRArmX = -0.95 + Math.sin(elapsedTime * 2.4) * 0.12;
    targetRElbowX = -1.15;
    targetLArmX = -0.14;
    targetLElbowX = -0.25;
    targetHeadRotX = -0.09;
    targetHeadRotY = clampedGazeYaw * 0.7;
  } else if (animState === 'eat') {
    targetRArmX = -0.88 + Math.sin(elapsedTime * 3.8) * 0.16;
    targetRElbowX = -1.05 + Math.sin(elapsedTime * 3.8) * 0.14;
    targetLArmX = -0.35;
    targetLElbowX = -0.55;
    targetHeadRotX = 0.08 + Math.sin(elapsedTime * 3.8) * 0.04;
  } else if (animState === 'brew') {
    targetTorsoRotX = 0.06;
    targetRArmX = -0.78 + Math.sin(elapsedTime * 2.6) * 0.14;
    targetRElbowX = -0.75;
    targetLArmX = -0.48;
    targetLElbowX = -0.55;
    targetHeadRotX = 0.1;
  } else if (animState === 'inspect') {
    targetTorsoRotX = 0.05;
    targetHeadRotX = -0.03 + Math.sin(elapsedTime * 1.4) * 0.06;
    targetHeadRotY =
      Math.abs(clampedGazeYaw) > 0.05 ? clampedGazeYaw : Math.sin(elapsedTime * 0.9) * 0.14;
    targetLArmX = -0.46;
    targetLElbowX = -0.52;
    targetRArmX = -0.72 + Math.sin(elapsedTime * 2.1) * 0.12;
    targetRElbowX = -0.68;
  } else if (animState === 'talk') {
    const breath = Math.sin(elapsedTime * 2.1);
    targetBodyY = breath * 0.01;
    targetTorsoRotY = Math.sin(elapsedTime * 1.3) * 0.055;
    targetRArmX = -0.56 + Math.sin(elapsedTime * 4.0) * 0.18;
    targetRElbowX = -0.78 + Math.cos(elapsedTime * 3.6) * 0.16;
    targetLArmX = -0.36 + Math.cos(elapsedTime * 2.9) * 0.12;
    targetLElbowX = -0.58 + Math.sin(elapsedTime * 2.9) * 0.12;
    targetHeadRotX = Math.sin(elapsedTime * 2.5) * 0.065;
    targetHeadRotY = clampedGazeYaw + Math.sin(elapsedTime * 1.6) * 0.09;
    targetHeadRotZ = Math.cos(elapsedTime * 1.4) * 0.04;
    targetHairBackZ = -targetHeadRotZ * 1.4;
  } else if (animState === 'rest') {
    targetBodyY = -0.32;
    targetLLegX = -1.3;
    targetRLegX = -1.3;
    targetLKneeX = 1.15;
    targetRKneeX = 1.15;
    targetSkirtX = -0.82;
    targetTorsoRotX = -0.14;
    targetLArmX = -0.25;
    targetRArmX = -0.25;
    targetLElbowX = -0.45;
    targetRElbowX = -0.45;
    targetHairBackX = 0.2;
  } else {
    const breath = Math.sin(elapsedTime * 1.85);
    const weightShift = Math.sin(elapsedTime * 0.7);
    targetBodyY = breath * 0.012;
    targetTorsoRotX = (energyLevel < 30 ? 0.09 : 0) + breath * 0.014;
    targetTorsoRotZ = weightShift * (rig.isFemale ? 0.018 : 0.014);
    targetHeadRotX = (energyLevel < 30 ? 0.19 : 0.025) + breath * 0.022;
    targetHeadRotY =
      Math.abs(clampedGazeYaw) > 0.05 ? clampedGazeYaw : Math.sin(elapsedTime * 0.52) * 0.085;
    targetHeadRotZ = -weightShift * 0.02;
    targetLArmX = (rig.isFemale ? -0.05 : -0.02) + 0.03 * breath;
    targetRArmX = (rig.isFemale ? -0.05 : -0.02) - 0.03 * breath;
    targetLElbowX = rig.isFemale ? -0.24 : -0.16;
    targetRElbowX = rig.isFemale ? -0.24 : -0.16;
    targetHairBackZ = -weightShift * 0.04;
  }

  rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, targetBodyY, dampAlpha);
  rig.torso.rotation.x = THREE.MathUtils.lerp(rig.torso.rotation.x, targetTorsoRotX, dampAlpha);
  rig.torso.rotation.y = THREE.MathUtils.lerp(rig.torso.rotation.y, targetTorsoRotY, dampAlpha);
  rig.torso.rotation.z = THREE.MathUtils.lerp(rig.torso.rotation.z, targetTorsoRotZ, dampAlpha);

  rig.headPivot.rotation.x = THREE.MathUtils.lerp(rig.headPivot.rotation.x, targetHeadRotX, dampAlpha);
  rig.headPivot.rotation.y = THREE.MathUtils.lerp(rig.headPivot.rotation.y, targetHeadRotY, dampAlpha);
  rig.headPivot.rotation.z = THREE.MathUtils.lerp(rig.headPivot.rotation.z, targetHeadRotZ, dampAlpha);

  rig.leftArmPivot.rotation.x = THREE.MathUtils.lerp(rig.leftArmPivot.rotation.x, targetLArmX, dampAlpha);
  rig.rightArmPivot.rotation.x = THREE.MathUtils.lerp(rig.rightArmPivot.rotation.x, targetRArmX, dampAlpha);
  rig.leftArmPivot.rotation.z = THREE.MathUtils.lerp(rig.leftArmPivot.rotation.z, targetLArmZ, dampAlpha);
  rig.rightArmPivot.rotation.z = THREE.MathUtils.lerp(rig.rightArmPivot.rotation.z, targetRArmZ, dampAlpha);

  rig.leftElbowPivot.rotation.x = THREE.MathUtils.lerp(rig.leftElbowPivot.rotation.x, targetLElbowX, dampAlpha);
  rig.rightElbowPivot.rotation.x = THREE.MathUtils.lerp(rig.rightElbowPivot.rotation.x, targetRElbowX, dampAlpha);

  rig.leftLegPivot.rotation.x = THREE.MathUtils.lerp(rig.leftLegPivot.rotation.x, targetLLegX, dampAlpha);
  rig.rightLegPivot.rotation.x = THREE.MathUtils.lerp(rig.rightLegPivot.rotation.x, targetRLegX, dampAlpha);
  rig.leftKneePivot.rotation.x = THREE.MathUtils.lerp(rig.leftKneePivot.rotation.x, targetLKneeX, dampAlpha);
  rig.rightKneePivot.rotation.x = THREE.MathUtils.lerp(rig.rightKneePivot.rotation.x, targetRKneeX, dampAlpha);

  if (rig.hairBackPivot) {
    rig.hairBackPivot.rotation.x = THREE.MathUtils.lerp(
      rig.hairBackPivot.rotation.x,
      targetHairBackX,
      dampAlpha * 0.72,
    );
    rig.hairBackPivot.rotation.z = THREE.MathUtils.lerp(
      rig.hairBackPivot.rotation.z,
      targetHairBackZ,
      dampAlpha * 0.72,
    );
  }

  if (rig.skirtPivot) {
    rig.skirtPivot.rotation.x = THREE.MathUtils.lerp(rig.skirtPivot.rotation.x, targetSkirtX, dampAlpha);
  }

  return stepTriggered;
}
