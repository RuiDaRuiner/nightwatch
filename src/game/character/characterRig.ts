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
  lipTint?: number;
  shoeColor?: number;
  accentCloth?: number;
  hasGlasses?: boolean;
  stubble?: boolean;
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
  isFemale: boolean;
  shadowDisc: THREE.Mesh;
  gaitPhase: number;
  lastStepHalf: number;
  dispose: () => void;
  getTrackedResourceCounts: () => { geometries: number; materials: number };
}

export const PLAYER_PALETTE: CharacterPalette = {
  shirt: 0x45607a,
  pants: 0x1e242e,
  skin: 0xd6a886,
  hair: 0x261d17,
  vestOrTie: 0x1b2838,
  lanyard: 0xd97706,
  archetype: 'player',
  gender: 'male',
  hairStyle: 'short_parted',
  lipTint: 0xb57c68,
  shoeColor: 0x14171d,
  accentCloth: 0xdbeafe,
};

export const MARCUS_PALETTE: CharacterPalette = {
  shirt: 0x4b5d50,
  pants: 0x22252a,
  skin: 0xa47252,
  hair: 0x171518,
  vestOrTie: 0x2b362f,
  lanyard: 0x10b981,
  archetype: 'marcus',
  gender: 'male',
  hairStyle: 'cropped_fade',
  lipTint: 0x875642,
  shoeColor: 0x1b1917,
  accentCloth: 0x26292e,
  stubble: true,
};

export const ELENA_PALETTE: CharacterPalette = {
  shirt: 0xe2e8f0,
  pants: 0x1b212c,
  skin: 0xdab497,
  hair: 0x181316,
  vestOrTie: 0x5c3042,
  lanyard: 0x38bdf8,
  archetype: 'elena',
  gender: 'female',
  hairStyle: 'long_layered',
  lipTint: 0xa85560,
  shoeColor: 0x151820,
  accentCloth: 0x3d2230,
};

export const DEVON_PALETTE: CharacterPalette = {
  shirt: 0x705840,
  pants: 0x252b33,
  skin: 0x8b5f44,
  hair: 0x131317,
  vestOrTie: 0x343b44,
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
  shirt: 0x2b323d,
  pants: 0x1d222b,
  skin: 0xb17d57,
  hair: 0x141217,
  vestOrTie: 0x2b5c66,
  lanyard: 0xa855f7,
  archetype: 'priya',
  gender: 'female',
  hairStyle: 'low_ponytail',
  lipTint: 0x91534c,
  shoeColor: 0x181920,
  accentCloth: 0x457f8a,
};

export const NPC_PALETTES: Record<'marcus' | 'elena' | 'devon' | 'priya', CharacterPalette> = {
  marcus: MARCUS_PALETTE,
  elena: ELENA_PALETTE,
  devon: DEVON_PALETTE,
  priya: PRIYA_PALETTE,
};

export function createCharacterRig(
  palette: CharacterPalette,
  contactShadowTex: THREE.Texture,
  castShadows: boolean,
  sharedFabricBump?: THREE.Texture,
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

  const group = new THREE.Group();

  // Grounded contact shadow disc (shared contactShadowTex must NEVER be disposed by CharacterRig)
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    }),
  );
  const shadowDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.43, 18)), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.015;
  group.add(shadowDisc);

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  // Differentiated PBR material response across cotton, blazer wool, skin, hair, metal & leather
  const fabricMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.shirt,
      roughness: 0.84,
      metalness: 0.03,
      bumpMap: sharedFabricBump ?? null,
      bumpScale: sharedFabricBump ? 0.008 : 0,
    }),
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.vestOrTie,
      roughness: 0.68,
      metalness: 0.08,
      bumpMap: sharedFabricBump ?? null,
      bumpScale: sharedFabricBump ? 0.006 : 0,
    }),
  );
  const accentClothMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.accentCloth ?? palette.shirt,
      roughness: 0.72,
      metalness: 0.04,
    }),
  );
  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.pants,
      roughness: 0.88,
      metalness: 0.03,
      bumpMap: sharedFabricBump ?? null,
      bumpScale: sharedFabricBump ? 0.007 : 0,
    }),
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.skin,
      roughness: 0.68,
      metalness: 0.02,
    }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.hair,
      roughness: 0.74,
      metalness: 0.08,
    }),
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.shoeColor ?? 0x16181d,
      roughness: 0.38,
      metalness: 0.16,
    }),
  );
  const metalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.25,
      metalness: 0.86,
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
    new THREE.MeshStandardMaterial({ color: 0xeff3f8, roughness: 0.3 }),
  );
  const eyeIrisMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x151820, roughness: 0.22, metalness: 0.1 }),
  );
  const browMat = trackMat(
    new THREE.MeshStandardMaterial({ color: palette.hair, roughness: 0.85 }),
  );
  const lipMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.lipTint ?? 0x9d6b5e,
      roughness: 0.58,
      metalness: 0.02,
    }),
  );

  // =========================================================================
  // 1. ARTICULATED LEGS WITH THIGH, KNEE JOINT, TAPERED SHIN & STITCHED SHOE
  // =========================================================================
  const hipSpacing = isFemale ? 0.095 : 0.108;
  const thighRadiusTop = isFemale ? 0.068 : 0.075;
  const thighRadiusBot = isFemale ? 0.056 : 0.062;
  const shinRadiusTop = isFemale ? 0.054 : 0.06;
  const shinRadiusBot = isFemale ? 0.041 : 0.046;

  const makeLeg = (xOffset: number): { legPivot: THREE.Group; kneePivot: THREE.Group } => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.78, 0);

    const thighMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(thighRadiusTop, thighRadiusBot, 0.36, 8)),
      pantsMat,
    );
    thighMesh.position.y = -0.18;
    thighMesh.castShadow = castShadows;
    legPivot.add(thighMesh);

    const kneeCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(thighRadiusBot * 0.96, 8, 6)),
      pantsMat,
    );
    kneeCap.position.y = -0.36;
    legPivot.add(kneeCap);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.36, 0);
    legPivot.add(kneePivot);

    const shinMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(shinRadiusTop, shinRadiusBot, 0.33, 8)),
      pantsMat,
    );
    shinMesh.position.y = -0.165;
    shinMesh.castShadow = castShadows;
    kneePivot.add(shinMesh);

    // Structured shoe: heel cup, toe box & subtle sole rim
    const shoeUpper = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(isFemale ? 0.105 : 0.12, 0.07, 0.21)),
      shoeMat,
    );
    shoeUpper.position.set(0, -0.365, 0.032);
    shoeUpper.castShadow = castShadows;
    kneePivot.add(shoeUpper);

    const shoeToe = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(isFemale ? 0.048 : 0.056, isFemale ? 0.052 : 0.058, 0.055, 8)),
      shoeMat,
    );
    shoeToe.position.set(0, -0.372, 0.115);
    kneePivot.add(shoeToe);

    const shoeSole = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(isFemale ? 0.112 : 0.128, 0.02, 0.235)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x0b0d11, roughness: 0.75 })),
    );
    shoeSole.position.set(0, -0.405, 0.038);
    kneePivot.add(shoeSole);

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
  // 2. SCULPTED PELVIS, TORSO & MULTI-LAYERED CORPORATE CLOTHING
  // =========================================================================
  const torso = new THREE.Group();
  torso.position.set(0, 0.78, 0);
  bodyPivot.add(torso);

  const hipWidth = isFemale ? 0.36 : 0.38;
  const waistWidth = isFemale ? 0.31 : 0.36;
  const shoulderWidth = isFemale ? 0.38 : 0.44;
  const chestDepth = isFemale ? 0.22 : 0.24;

  // Pelvis base & belt + metal buckle
  const pelvisMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(hipWidth, 0.13, chestDepth)),
    pantsMat,
  );
  pelvisMesh.position.y = 0.045;
  pelvisMesh.castShadow = castShadows;
  torso.add(pelvisMesh);

  const beltMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(waistWidth + 0.025, 0.045, chestDepth + 0.015)),
    shoeMat,
  );
  beltMesh.position.y = 0.115;
  torso.add(beltMesh);

  const buckleMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.055, 0.048, 0.02)),
    metalMat,
  );
  buckleMesh.position.set(0, 0.115, chestDepth / 2 + 0.008);
  torso.add(buckleMesh);

  // Mid-waist tapered lower torso
  const midTorso = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(shoulderWidth * 0.46, waistWidth * 0.5, 0.23, 8)),
    isFemale ? fabricMat : fabricMat,
  );
  midTorso.scale.set(1.06, 1, 0.62);
  midTorso.position.y = 0.22;
  midTorso.castShadow = castShadows;
  torso.add(midTorso);

  // Upper chest / jacket shell
  const upperChest = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(shoulderWidth, 0.27, chestDepth)),
    isFemale ? fabricMat : fabricMat,
  );
  upperChest.position.y = 0.42;
  upperChest.castShadow = castShadows;
  torso.add(upperChest);

  // Rounded shoulder cap bevels for natural clavicle line
  const leftShoulderCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(isFemale ? 0.082 : 0.095, 8, 6)),
    palette.archetype === 'marcus' ? fabricMat : trimMat,
  );
  leftShoulderCap.position.set(-shoulderWidth / 2 + 0.01, 0.51, 0);
  const rightShoulderCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(isFemale ? 0.082 : 0.095, 8, 6)),
    palette.archetype === 'marcus' ? fabricMat : trimMat,
  );
  rightShoulderCap.position.set(shoulderWidth / 2 - 0.01, 0.51, 0);
  torso.add(leftShoulderCap, rightShoulderCap);

  // Outer blazer / tactical vest / cardigan panels (adds multi-layer silhouette!)
  if (isFemale) {
    // Open tailored blazer / cardigan sides over blouse + subtle waist dart
    const jacketLeft = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(shoulderWidth * 0.37, 0.42, chestDepth + 0.025)),
      trimMat,
    );
    jacketLeft.position.set(-shoulderWidth * 0.33, 0.34, 0.004);
    jacketLeft.castShadow = castShadows;

    const jacketRight = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(shoulderWidth * 0.37, 0.42, chestDepth + 0.025)),
      trimMat,
    );
    jacketRight.position.set(shoulderWidth * 0.33, 0.34, 0.004);
    jacketRight.castShadow = castShadows;

    const jacketBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(shoulderWidth * 0.96, 0.42, 0.07)),
      trimMat,
    );
    jacketBack.position.set(0, 0.34, -chestDepth * 0.36);

    // Subtle tailored lapel V-folds
    const lapelL = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.055, 0.24, 0.02)),
      accentClothMat,
    );
    lapelL.position.set(-0.075, 0.43, chestDepth / 2 + 0.015);
    lapelL.rotation.z = -0.22;

    const lapelR = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.055, 0.24, 0.02)),
      accentClothMat,
    );
    lapelR.position.set(0.075, 0.43, chestDepth / 2 + 0.015);
    lapelR.rotation.z = 0.22;

    torso.add(jacketLeft, jacketRight, jacketBack, lapelL, lapelR);
  } else if (palette.archetype === 'marcus') {
    // Marcus: Oxford button-up with crisp front placket, chest pocket & rolled-collar undershirt
    const placket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.045, 0.38, 0.015)),
      trimMat,
    );
    placket.position.set(0, 0.34, chestDepth / 2 + 0.008);

    const pocket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.085, 0.09, 0.014)),
      trimMat,
    );
    pocket.position.set(-0.11, 0.41, chestDepth / 2 + 0.008);

    const undershirtV = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, 0.09, 0.04)),
      accentClothMat,
    );
    undershirtV.position.set(0, 0.54, chestDepth / 2 - 0.01);

    torso.add(placket, pocket, undershirtV);
  } else {
    // Player & Devon: Layered corporate vest / overshirt with open collar & pocket trim
    const vestL = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(shoulderWidth * 0.39, 0.39, chestDepth + 0.022)),
      trimMat,
    );
    vestL.position.set(-shoulderWidth * 0.31, 0.34, 0.003);
    vestL.castShadow = castShadows;

    const vestR = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(shoulderWidth * 0.39, 0.39, chestDepth + 0.022)),
      trimMat,
    );
    vestR.position.set(shoulderWidth * 0.31, 0.34, 0.003);
    vestR.castShadow = castShadows;

    const vestBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(shoulderWidth * 0.96, 0.39, 0.075)),
      trimMat,
    );
    vestBack.position.set(0, 0.34, -chestDepth * 0.36);

    torso.add(vestL, vestR, vestBack);
  }

  // Shirt Collar wings around neck
  const collarRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.065, 10)),
    isFemale ? accentClothMat : fabricMat,
  );
  collarRing.position.set(0, 0.565, 0.005);
  torso.add(collarRing);

  // Lanyard neck ribbon + Security ID Card
  const lanyardStrap = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.095, 0.011, 6, 14, Math.PI * 1.1)),
    badgeMat,
  );
  lanyardStrap.position.set(0, 0.52, 0.045);
  lanyardStrap.rotation.x = Math.PI * 0.65;
  torso.add(lanyardStrap);

  const badgeHolder = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.072, 0.095, 0.014)),
    badgeMat,
  );
  badgeHolder.position.set(0.095, 0.35, chestDepth / 2 + 0.022);
  torso.add(badgeHolder);

  const badgeCardFace = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.054, 0.068, 0.006)),
    eyeWhiteMat,
  );
  badgeCardFace.position.set(0.095, 0.345, chestDepth / 2 + 0.03);
  torso.add(badgeCardFace);

  // =========================================================================
  // 3. ARTICULATED ARMS WITH SLEEVE CUFFS, ELBOW JOINTS, WATCH & HANDS
  // =========================================================================
  const armX = shoulderWidth / 2 + (isFemale ? 0.045 : 0.055);
  const armRadius = isFemale ? 0.048 : 0.056;
  const forearmMat = palette.archetype === 'marcus' ? skinMat : trimMat;

  const makeArm = (
    xOffset: number,
    withWatch: boolean,
  ): { armPivot: THREE.Group; elbowPivot: THREE.Group } => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 0.51, 0);

    const upperArm = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(armRadius * 1.05, armRadius * 0.92, 0.26, 8)),
      palette.archetype === 'marcus' ? fabricMat : trimMat,
    );
    upperArm.position.y = -0.13;
    upperArm.castShadow = castShadows;
    armPivot.add(upperArm);

    // Rolled sleeve cuff for Marcus or tailored jacket cuff
    const cuff = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(armRadius * 1.04, armRadius * 1.02, 0.045, 8)),
      fabricMat,
    );
    cuff.position.y = -0.24;
    armPivot.add(cuff);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.26, 0);
    armPivot.add(elbowPivot);

    const forearm = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(armRadius * 0.88, armRadius * 0.72, 0.23, 8)),
      forearmMat,
    );
    forearm.position.y = -0.115;
    forearm.castShadow = castShadows;
    elbowPivot.add(forearm);

    if (withWatch) {
      const watchBand = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(armRadius * 0.8, armRadius * 0.8, 0.025, 8)),
        metalMat,
      );
      watchBand.position.y = -0.2;
      elbowPivot.add(watchBand);
    }

    // Defined stylized hand & thumb silhouette
    const handPalm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(armRadius * 1.35, 0.085, armRadius * 1.15)),
      skinMat,
    );
    handPalm.position.set(0, -0.255, 0.008);
    handPalm.castShadow = castShadows;
    elbowPivot.add(handPalm);

    const thumb = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.024, 0.042, 0.028)),
      skinMat,
    );
    thumb.position.set(xOffset < 0 ? 0.032 : -0.032, -0.24, 0.034);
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
  // 4. HEAD, READABLE FACIAL FEATURES, GLASSES & DISTINCT HAIRSTYLES
  // =========================================================================
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.59, 0);
  torso.add(headPivot);

  const neckMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(isFemale ? 0.052 : 0.062, isFemale ? 0.058 : 0.072, 0.1, 8)),
    skinMat,
  );
  neckMesh.position.y = 0.04;
  headPivot.add(neckMesh);

  // Tapered stylized head: smooth rounded cranium + sculpted jaw/chin
  const headW = isFemale ? 0.23 : 0.25;
  const headD = isFemale ? 0.24 : 0.25;
  const cranium = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(headW * 0.52, headW * 0.49, 0.2, 10)),
    skinMat,
  );
  cranium.scale.set(1, 1, headD / headW);
  cranium.position.y = 0.21;
  cranium.castShadow = castShadows;
  headPivot.add(cranium);

  const crownCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(headW * 0.52, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    skinMat,
  );
  crownCap.scale.set(1, 0.65, headD / headW);
  crownCap.position.y = 0.3;
  headPivot.add(crownCap);

  const jawMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(headW * 0.47, headW * 0.34, 0.075, 10)),
    skinMat,
  );
  jawMesh.scale.set(1, 1, (headD * 0.92) / headW);
  jawMesh.position.set(0, 0.095, 0.006);
  headPivot.add(jawMesh);

  // Ears (with small stud accent for Elena/Priya)
  const earGeo = trackGeo(new THREE.SphereGeometry(0.028, 6, 6));
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.scale.set(0.55, 1.25, 0.8);
  earL.position.set(-headW * 0.52, 0.19, -0.01);
  const earR = new THREE.Mesh(earGeo, skinMat);
  earR.scale.set(0.55, 1.25, 0.8);
  earR.position.set(headW * 0.52, 0.19, -0.01);
  headPivot.add(earL, earR);

  if (isFemale) {
    const studGeo = trackGeo(new THREE.SphereGeometry(0.01, 6, 6));
    const studL = new THREE.Mesh(studGeo, metalMat);
    studL.position.set(-headW * 0.54, 0.165, -0.006);
    const studR = new THREE.Mesh(studGeo, metalMat);
    studR.position.set(headW * 0.54, 0.165, -0.006);
    headPivot.add(studL, studR);
  }

  // Facial features: eyebrows, sclera + iris eyes, nose bridge, subtle mouth
  const faceZ = headD * 0.49;

  const browL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.012, 0.014)), browMat);
  browL.position.set(-0.048, 0.242, faceZ + 0.004);
  browL.rotation.z = isFemale ? 0.1 : 0.04;
  const browR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.012, 0.014)), browMat);
  browR.position.set(0.048, 0.242, faceZ + 0.004);
  browR.rotation.z = isFemale ? -0.1 : -0.04;
  headPivot.add(browL, browR);

  const scleraGeo = trackGeo(new THREE.BoxGeometry(0.042, 0.024, 0.012));
  const irisGeo = trackGeo(new THREE.BoxGeometry(0.024, 0.024, 0.015));
  const eyeL = new THREE.Mesh(scleraGeo, eyeWhiteMat);
  eyeL.position.set(-0.048, 0.212, faceZ + 0.001);
  const eyeR = new THREE.Mesh(scleraGeo, eyeWhiteMat);
  eyeR.position.set(0.048, 0.212, faceZ + 0.001);
  const irisL = new THREE.Mesh(irisGeo, eyeIrisMat);
  irisL.position.set(-0.046, 0.212, faceZ + 0.003);
  const irisR = new THREE.Mesh(irisGeo, eyeIrisMat);
  irisR.position.set(0.046, 0.212, faceZ + 0.003);
  headPivot.add(eyeL, eyeR, irisL, irisR);

  const noseMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.022, 0.044, 0.026)),
    skinMat,
  );
  noseMesh.position.set(0, 0.175, faceZ + 0.01);
  noseMesh.rotation.x = -0.18;
  headPivot.add(noseMesh);

  const mouthMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(isFemale ? 0.046 : 0.052, 0.012, 0.012)),
    lipMat,
  );
  mouthMesh.position.set(0, 0.125, faceZ + 0.003);
  headPivot.add(mouthMesh);

  if (palette.stubble) {
    const stubbleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c4234,
        roughness: 0.92,
      }),
    );
    const chinShade = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, 0.032, 0.04)),
      stubbleMat,
    );
    chinShade.position.set(0, 0.088, faceZ - 0.012);
    headPivot.add(chinShade);
  }

  // Rectangular dark-frame glasses for Devon
  if (palette.hasGlasses) {
    const glassFrameMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.35, metalness: 0.45 }),
    );
    const rimL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.038, 0.012)), glassFrameMat);
    rimL.position.set(-0.048, 0.212, faceZ + 0.018);
    const rimR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.038, 0.012)), glassFrameMat);
    rimR.position.set(0.048, 0.212, faceZ + 0.018);
    const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.038, 0.01, 0.012)), glassFrameMat);
    bridge.position.set(0, 0.218, faceZ + 0.018);
    const templeL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.01, 0.01, 0.14)), glassFrameMat);
    templeL.position.set(-headW * 0.52, 0.218, 0.045);
    const templeR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.01, 0.01, 0.14)), glassFrameMat);
    templeR.position.set(headW * 0.52, 0.218, 0.045);
    headPivot.add(rimL, rimR, bridge, templeL, templeR);
  }

  // =========================================================================
  // 5. DISTINCT LAYERED HAIRSTYLES PER CHARACTER
  // =========================================================================
  let hairBackPivot: THREE.Group | null = null;

  if (hairStyle === 'long_layered') {
    // ELENA: Full layered crown dome, swept bangs, cheek framing locks, & long shoulder-fall drape
    const crownDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(headW * 0.57, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62)),
      hairMat,
    );
    crownDome.scale.set(1.03, 0.82, 1.08);
    crownDome.position.set(0, 0.295, -0.01);
    crownDome.castShadow = castShadows;
    headPivot.add(crownDome);

    // Swept side-parted bangs
    const bangLeft = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.145, 0.075, 0.095)),
      hairMat,
    );
    bangLeft.position.set(-0.045, 0.31, 0.088);
    bangLeft.rotation.z = 0.22;
    bangLeft.rotation.y = 0.16;

    const bangRight = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, 0.07, 0.088)),
      hairMat,
    );
    bangRight.position.set(0.068, 0.305, 0.084);
    bangRight.rotation.z = -0.28;
    bangRight.rotation.y = -0.18;

    // Face-framing temple & shoulder side locks
    const sideLockL = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.062, 0.34, 0.095)),
      hairMat,
    );
    sideLockL.position.set(-headW * 0.51, 0.14, 0.025);
    sideLockL.rotation.z = 0.06;

    const sideLockR = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.062, 0.34, 0.095)),
      hairMat,
    );
    sideLockR.position.set(headW * 0.51, 0.14, 0.025);
    sideLockR.rotation.z = -0.06;

    headPivot.add(bangLeft, bangRight, sideLockL, sideLockR);

    // Articulated back hair drape (contoured tiered layers + shoulder-forward locks)
    hairBackPivot = new THREE.Group();
    hairBackPivot.position.set(0, 0.25, -headD * 0.44);
    headPivot.add(hairBackPivot);

    const upperBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(headW * 1.06, 0.22, 0.085)),
      hairMat,
    );
    upperBack.position.set(0, -0.09, -0.025);
    upperBack.rotation.x = 0.14;
    upperBack.castShadow = castShadows;

    const midCascade = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(headW * 0.92, 0.22, 0.068)),
      hairMat,
    );
    midCascade.position.set(0, -0.26, -0.055);
    midCascade.rotation.x = 0.2;
    midCascade.castShadow = castShadows;

    const taperTip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(headW * 0.66, 0.12, 0.048)),
      hairMat,
    );
    taperTip.position.set(0, -0.39, -0.075);
    taperTip.rotation.x = 0.24;

    // Subtle shoulder-drape locks left/right framing collar
    const drapeL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.18, 0.06)), hairMat);
    drapeL.position.set(-0.095, -0.24, 0.035);
    drapeL.rotation.z = 0.1;
    const drapeR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.18, 0.06)), hairMat);
    drapeR.position.set(0.095, -0.24, 0.035);
    drapeR.rotation.z = -0.1;

    hairBackPivot.add(upperBack, midCascade, taperTip, drapeL, drapeR);
  } else if (hairStyle === 'low_ponytail') {
    // PRIYA: Smooth parted crown, soft temple bangs, metallic hair tie & articulated swinging ponytail
    const crownCapHair = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(headW * 0.56, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62)),
      hairMat,
    );
    crownCapHair.scale.set(1.02, 0.8, 1.07);
    crownCapHair.position.set(0, 0.292, -0.01);
    crownCapHair.castShadow = castShadows;
    headPivot.add(crownCapHair);

    const backWrap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(headW * 0.53, headW * 0.46, 0.18, 10, 1, false, Math.PI * 0.55, Math.PI * 0.9)),
      hairMat,
    );
    backWrap.position.set(0, 0.18, -0.015);
    headPivot.add(backWrap);

    // Parted curved curtain bangs + soft temple strands
    const curtainL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.07, 0.08)), hairMat);
    curtainL.position.set(-0.058, 0.3, 0.084);
    curtainL.rotation.z = 0.28;
    const curtainR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.07, 0.08)), hairMat);
    curtainR.position.set(0.058, 0.3, 0.084);
    curtainR.rotation.z = -0.28;

    const strandL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.17, 0.045)), hairMat);
    strandL.position.set(-headW * 0.5, 0.175, 0.035);
    const strandR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.17, 0.045)), hairMat);
    strandR.position.set(headW * 0.5, 0.175, 0.035);
    headPivot.add(curtainL, curtainR, strandL, strandR);

    // Bun knot + hair band + articulated flowing ponytail tail
    const hairBand = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.036, 0.011, 6, 10)),
      badgeMat,
    );
    hairBand.position.set(0, 0.16, -headD * 0.5 - 0.01);
    headPivot.add(hairBand);

    hairBackPivot = new THREE.Group();
    hairBackPivot.position.set(0, 0.16, -headD * 0.52);
    headPivot.add(hairBackPivot);

    const tailUpper = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.036, 0.054, 0.2, 8)),
      hairMat,
    );
    tailUpper.position.set(0, -0.09, -0.042);
    tailUpper.rotation.x = 0.28;
    tailUpper.castShadow = castShadows;

    const tailLower = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.054, 0.22, 8)),
      hairMat,
    );
    tailLower.position.set(0, -0.25, -0.068);
    tailLower.rotation.x = Math.PI - 0.16;
    tailLower.castShadow = castShadows;

    hairBackPivot.add(tailUpper, tailLower);
  } else if (hairStyle === 'cropped_fade') {
    // MARCUS: Clean architectural short cropped top + tapered fade temple/nape volume
    const topCrop = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(headW * 0.52, headW * 0.54, 0.092, 10)),
      hairMat,
    );
    topCrop.scale.set(1, 1, 1.06);
    topCrop.position.set(0, 0.352, -0.005);
    topCrop.castShadow = castShadows;

    const sideFade = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(headW * 1.04, 0.09, headD * 0.74)),
      hairMat,
    );
    sideFade.position.set(0, 0.28, -0.042);

    const nape = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(headW * 0.86, 0.13, 0.06)),
      hairMat,
    );
    nape.position.set(0, 0.2, -headD * 0.46);
    headPivot.add(topCrop, sideFade, nape);
  } else if (hairStyle === 'tousled_undercut') {
    // DEVON: Voluminous swept-forward tousled top layers + undercut sides
    const sweptBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(headW * 1.02, 0.11, headD * 1.1)),
      hairMat,
    );
    sweptBase.position.set(0.01, 0.346, 0.008);
    sweptBase.rotation.z = -0.06;
    sweptBase.castShadow = castShadows;

    const tuftA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.08, 0.13)), hairMat);
    tuftA.position.set(-0.045, 0.372, 0.065);
    tuftA.rotation.set(0.18, 0.15, 0.12);

    const tuftB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.07, 0.12)), hairMat);
    tuftB.position.set(0.052, 0.362, 0.05);
    tuftB.rotation.set(0.12, -0.2, -0.15);

    const backHair = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(headW * 0.94, 0.16, 0.075)),
      hairMat,
    );
    backHair.position.set(0, 0.21, -headD * 0.46);
    headPivot.add(sweptBase, tuftA, tuftB, backHair);
  } else {
    // PLAYER (Alex Mercer): Clean layered side-parted corporate hair + tapered temple locks
    const crownVol = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(headW * 0.55, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.54)),
      hairMat,
    );
    crownVol.scale.set(1.02, 0.72, 1.06);
    crownVol.position.set(0, 0.305, -0.008);
    crownVol.castShadow = castShadows;

    const sweepFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.068, 0.11)), hairMat);
    sweepFront.position.set(0.025, 0.325, 0.07);
    sweepFront.rotation.z = -0.12;
    sweepFront.rotation.y = -0.12;

    const sideL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.12, 0.12)), hairMat);
    sideL.position.set(-headW * 0.51, 0.255, -0.02);
    const sideR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.12, 0.12)), hairMat);
    sideR.position.set(headW * 0.51, 0.255, -0.02);

    const backLock = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(headW * 0.94, 0.17, 0.075)),
      hairMat,
    );
    backLock.position.set(0, 0.205, -headD * 0.45);
    headPivot.add(crownVol, sweepFront, sideL, sideR, backLock);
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
 * Updates character limb, elbow, knee, head & articulated hair poses smoothly.
 * Returns true on footstep beat so audio engine can fire synced footsteps.
 */
export function updateCharacterRigAnimation(
  rig: CharacterRig,
  animState: CharacterAnimState,
  dt: number,
  distanceMoved: number,
  elapsedTime: number,
  energyLevel: number,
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
    // Knee bends naturally on trailing / lifting leg
    targetLKneeX = Math.max(0.05, swing * 0.65);
    targetRKneeX = Math.max(0.05, -swing * 0.65);
    targetLArmX = -swing * 0.7;
    targetRArmX = swing * 0.7;
    targetLElbowX = -0.25 - Math.max(0, -swing) * 0.35;
    targetRElbowX = -0.25 - Math.max(0, swing) * 0.35;
    targetBodyY = Math.abs(Math.sin(rig.gaitPhase)) * 0.042;
    targetTorsoRotX = (animState === 'brisk_walk' ? 0.09 : 0.04) + (energyLevel < 30 ? 0.06 : 0);
    targetTorsoRotY = Math.sin(rig.gaitPhase) * (rig.isFemale ? 0.045 : 0.065);
    targetHairBackX = 0.14 + Math.abs(Math.sin(rig.gaitPhase)) * 0.11;
    targetHairBackZ = Math.cos(rig.gaitPhase) * 0.06;
  } else if (animState === 'sitting' || animState === 'typing') {
    targetBodyY = -0.34;
    // Thighs extend forward onto chair; knees bend downward so shins rest cleanly on floor
    targetLLegX = -1.48;
    targetRLegX = -1.48;
    targetLKneeX = 1.44;
    targetRKneeX = 1.44;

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
      targetHeadRotX = 0.11 + Math.sin(elapsedTime * 0.9) * 0.025;
      targetHeadRotY = Math.sin(elapsedTime * 0.65) * 0.09;
    } else {
      targetLArmX = -0.42;
      targetRArmX = -0.42;
      targetLElbowX = -0.65;
      targetRElbowX = -0.65;
      targetHeadRotY = Math.sin(elapsedTime * 0.55) * 0.08;
    }
  } else if (animState === 'drink') {
    targetRArmX = -0.95 + Math.sin(elapsedTime * 2.4) * 0.12;
    targetRElbowX = -1.15;
    targetLArmX = -0.14;
    targetLElbowX = -0.25;
    targetHeadRotX = -0.09;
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
    targetHeadRotY = Math.sin(elapsedTime * 0.9) * 0.14;
    targetLArmX = -0.46;
    targetLElbowX = -0.52;
    targetRArmX = -0.72 + Math.sin(elapsedTime * 2.1) * 0.12;
    targetRElbowX = -0.68;
  } else if (animState === 'talk') {
    const breath = Math.sin(elapsedTime * 2.1);
    targetBodyY = breath * 0.01;
    targetTorsoRotY = Math.sin(elapsedTime * 1.3) * 0.05;
    targetRArmX = -0.56 + Math.sin(elapsedTime * 4.0) * 0.18;
    targetRElbowX = -0.78 + Math.cos(elapsedTime * 3.6) * 0.16;
    targetLArmX = -0.36 + Math.cos(elapsedTime * 2.9) * 0.12;
    targetLElbowX = -0.58 + Math.sin(elapsedTime * 2.9) * 0.12;
    targetHeadRotX = Math.sin(elapsedTime * 2.5) * 0.065;
    targetHeadRotY = Math.sin(elapsedTime * 1.6) * 0.11;
    targetHeadRotZ = Math.cos(elapsedTime * 1.4) * 0.04;
  } else if (animState === 'rest') {
    targetBodyY = -0.32;
    targetLLegX = -1.3;
    targetRLegX = -1.3;
    targetLKneeX = 1.15;
    targetRKneeX = 1.15;
    targetTorsoRotX = -0.14;
    targetLArmX = -0.25;
    targetRArmX = -0.25;
    targetLElbowX = -0.45;
    targetRElbowX = -0.45;
  } else {
    // Natural idle breathing, subtle weight shift, glance & distinct male/female posture poise
    const breath = Math.sin(elapsedTime * 1.85);
    const weightShift = Math.sin(elapsedTime * 0.7);
    targetBodyY = breath * 0.011;
    targetTorsoRotX = (energyLevel < 30 ? 0.09 : 0) + breath * 0.012;
    targetTorsoRotZ = weightShift * (rig.isFemale ? 0.018 : 0.014);
    targetHeadRotX = (energyLevel < 30 ? 0.19 : 0.025) + breath * 0.022;
    targetHeadRotY = Math.sin(elapsedTime * 0.52) * 0.08;
    targetHeadRotZ = -weightShift * 0.02;
    targetLArmX = (rig.isFemale ? -0.05 : -0.02) + 0.03 * breath;
    targetRArmX = (rig.isFemale ? -0.05 : -0.02) - 0.03 * breath;
    targetLElbowX = rig.isFemale ? -0.24 : -0.16;
    targetRElbowX = rig.isFemale ? -0.24 : -0.16;
    targetHairBackZ = -weightShift * 0.035;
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
      dampAlpha * 0.75,
    );
    rig.hairBackPivot.rotation.z = THREE.MathUtils.lerp(
      rig.hairBackPivot.rotation.z,
      targetHairBackZ,
      dampAlpha * 0.75,
    );
  }

  return stepTriggered;
}
