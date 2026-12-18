import * as THREE from 'three';
import { CharacterAnimState } from '../types';

export interface CharacterPalette {
  shirt: number;
  pants: number;
  skin: number;
  hair: number;
  vestOrTie: number;
  lanyard: number;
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
  shadowDisc: THREE.Mesh;
  gaitPhase: number;
  lastStepHalf: number;
  dispose: () => void;
  getTrackedResourceCounts: () => { geometries: number; materials: number };
}

export const PLAYER_PALETTE: CharacterPalette = {
  shirt: 0x3b536b,
  pants: 0x1f242c,
  skin: 0xd4a684,
  hair: 0x261d18,
  vestOrTie: 0x1e2c3b,
  lanyard: 0xd97706,
};

export const MARCUS_PALETTE: CharacterPalette = {
  shirt: 0x48584d,
  pants: 0x232528,
  skin: 0xa67454,
  hair: 0x171618,
  vestOrTie: 0x2b352f,
  lanyard: 0x10b981,
};

export const ELENA_PALETTE: CharacterPalette = {
  shirt: 0x5c3c4c,
  pants: 0x1c2028,
  skin: 0xd9b396,
  hair: 0x1a1414,
  vestOrTie: 0x2d2430,
  lanyard: 0x38bdf8,
};

export const DEVON_PALETTE: CharacterPalette = {
  shirt: 0x6b533b,
  pants: 0x252a30,
  skin: 0x8a5e42,
  hair: 0x121215,
  vestOrTie: 0x363b40,
  lanyard: 0xf59e0b,
};

export const PRIYA_PALETTE: CharacterPalette = {
  shirt: 0x386168,
  pants: 0x20232b,
  skin: 0xb07c56,
  hair: 0x141216,
  vestOrTie: 0x23383e,
  lanyard: 0xa855f7,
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

  const group = new THREE.Group();

  // Grounded contact shadow disc (y = 0.015 above floor); contactShadowTex is shared & owned by OfficeTextureSet
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  const shadowDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.42, 16)), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.015;
  group.add(shadowDisc);

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const fabricMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.shirt,
      roughness: 0.82,
      metalness: 0.04,
    }),
  );
  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.pants,
      roughness: 0.86,
      metalness: 0.03,
    }),
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.skin,
      roughness: 0.72,
      metalness: 0.02,
    }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.hair,
      roughness: 0.9,
      metalness: 0.05,
    }),
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.vestOrTie,
      roughness: 0.55,
      metalness: 0.12,
    }),
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x141518,
      roughness: 0.42,
      metalness: 0.15,
    }),
  );
  const badgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.lanyard,
      roughness: 0.3,
      metalness: 0.25,
      emissive: palette.lanyard,
      emissiveIntensity: 0.15,
    }),
  );

  // Legs (hip height = 0.78m)
  const makeLeg = (xOffset: number): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.78, 0);

    const legGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.68, 0.17));
    const legMesh = new THREE.Mesh(legGeo, pantsMat);
    legMesh.position.y = -0.34;
    legMesh.castShadow = castShadows;
    legPivot.add(legMesh);

    const shoeMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.17, 0.1, 0.25)), shoeMat);
    shoeMesh.position.set(0, -0.73, 0.03);
    shoeMesh.castShadow = castShadows;
    legPivot.add(shoeMesh);

    return legPivot;
  };

  const leftLegPivot = makeLeg(-0.11);
  const rightLegPivot = makeLeg(0.11);
  bodyPivot.add(leftLegPivot, rightLegPivot);

  // Pelvis & Torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.78, 0);
  bodyPivot.add(torso);

  const waistMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.12, 0.24)), trimMat);
  waistMesh.position.y = 0.06;
  waistMesh.castShadow = castShadows;
  torso.add(waistMesh);

  const chestMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.48, 0.26)), fabricMat);
  chestMesh.position.y = 0.34;
  chestMesh.castShadow = castShadows;
  torso.add(chestMesh);

  // Collar / Vest detail + ID Badge
  const collarMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.1, 0.28)), trimMat);
  collarMesh.position.y = 0.54;
  torso.add(collarMesh);

  const badgeMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.11, 0.02)), badgeMat);
  badgeMesh.position.set(0.11, 0.37, 0.14);
  torso.add(badgeMesh);

  // Head & Hair
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.62, 0);
  torso.add(headPivot);

  const neckMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 8)), skinMat);
  neckMesh.position.y = 0.03;
  headPivot.add(neckMesh);

  const headMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.28, 0.26)), skinMat);
  headMesh.position.y = 0.19;
  headMesh.castShadow = castShadows;
  headPivot.add(headMesh);

  const hairTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.1, 0.28)), hairMat);
  hairTop.position.set(0, 0.32, -0.01);
  headPivot.add(hairTop);

  const hairBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.2, 0.08)), hairMat);
  hairBack.position.set(0, 0.2, -0.11);
  headPivot.add(hairBack);

  // Subtle low-poly brow / eyes for orientation clarity
  const eyeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.4 }));
  const leftEye = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.03, 0.02)), eyeMat);
  leftEye.position.set(-0.06, 0.21, 0.132);
  const rightEye = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.03, 0.02)), eyeMat);
  rightEye.position.set(0.06, 0.21, 0.132);
  headPivot.add(leftEye, rightEye);

  // Arms
  const makeArm = (xOffset: number): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 0.54, 0);

    const sleeve = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.28, 0.14)), fabricMat);
    sleeve.position.y = -0.12;
    sleeve.castShadow = castShadows;
    armPivot.add(sleeve);

    const forearm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.24, 0.12)), skinMat);
    forearm.position.y = -0.36;
    forearm.castShadow = castShadows;
    armPivot.add(forearm);

    return armPivot;
  };

  const leftArmPivot = makeArm(-0.3);
  const rightArmPivot = makeArm(0.3);
  torso.add(leftArmPivot, rightArmPivot);

  return {
    group,
    bodyPivot,
    torso,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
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
 * Updates character limb poses smoothly based on animState, distance traveled, and fatigue.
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
  let targetHeadRotX = energyLevel < 30 ? 0.14 : 0;
  let targetLArmX = 0;
  let targetRArmX = 0;
  let targetLLegX = 0;
  let targetRLegX = 0;

  if (animState === 'walk' || animState === 'brisk_walk') {
    if (distanceMoved > 0.001) {
      rig.gaitPhase += distanceMoved * 4.4;
      const halfStep = Math.floor(rig.gaitPhase / Math.PI);
      if (halfStep !== rig.lastStepHalf) {
        rig.lastStepHalf = halfStep;
        stepTriggered = true;
      }
    }
    const swing = Math.sin(rig.gaitPhase) * (animState === 'brisk_walk' ? 0.72 : 0.56);
    targetLLegX = swing;
    targetRLegX = -swing;
    targetLArmX = -swing * 0.75;
    targetRArmX = swing * 0.75;
    targetBodyY = Math.abs(Math.sin(rig.gaitPhase)) * 0.045;
    targetTorsoRotX = (animState === 'brisk_walk' ? 0.09 : 0.04) + (energyLevel < 30 ? 0.06 : 0);
  } else if (animState === 'sitting' || animState === 'typing') {
    targetBodyY = -0.34;
    targetLLegX = -1.38;
    targetRLegX = -1.38;
    if (animState === 'typing') {
      const typeWave = Math.sin(elapsedTime * 11) * 0.08;
      targetLArmX = -0.82 + typeWave;
      targetRArmX = -0.82 - typeWave;
      targetTorsoRotX = 0.08;
      targetHeadRotX = 0.12;
    } else {
      targetLArmX = -0.45;
      targetRArmX = -0.45;
    }
  } else if (animState === 'drink') {
    targetRArmX = -1.15 + Math.sin(elapsedTime * 2.4) * 0.12;
    targetLArmX = -0.1;
    targetHeadRotX = -0.08;
  } else if (animState === 'eat') {
    targetRArmX = -1.05 + Math.sin(elapsedTime * 3.8) * 0.22;
    targetLArmX = -0.35;
    targetHeadRotX = 0.08 + Math.sin(elapsedTime * 3.8) * 0.04;
  } else if (animState === 'brew') {
    targetTorsoRotX = 0.06;
    targetRArmX = -0.92 + Math.sin(elapsedTime * 2.6) * 0.15;
    targetLArmX = -0.52;
    targetHeadRotX = 0.1;
  } else if (animState === 'inspect') {
    targetTorsoRotX = 0.05;
    targetHeadRotX = -0.04 + Math.sin(elapsedTime * 1.4) * 0.06;
    targetLArmX = -0.52;
    targetRArmX = -0.78 + Math.sin(elapsedTime * 2.1) * 0.12;
  } else if (animState === 'talk') {
    const breath = Math.sin(elapsedTime * 2.1);
    targetBodyY = breath * 0.01;
    targetRArmX = -0.64 + Math.sin(elapsedTime * 4.2) * 0.22;
    targetLArmX = -0.42 + Math.cos(elapsedTime * 3.1) * 0.14;
    targetHeadRotX = Math.sin(elapsedTime * 2.6) * 0.06;
  } else if (animState === 'rest') {
    targetBodyY = -0.32;
    targetLLegX = -1.25;
    targetRLegX = -1.25;
    targetTorsoRotX = -0.12;
  } else {
    // Idle breathing + fatigue posture cue when energy < 30
    const breath = Math.sin(elapsedTime * 1.9);
    targetBodyY = breath * 0.012;
    targetTorsoRotX = energyLevel < 30 ? 0.09 : 0;
    targetHeadRotX = (energyLevel < 30 ? 0.19 : 0.03) + breath * 0.025;
    targetLArmX = 0.04 * breath;
    targetRArmX = -0.04 * breath;
  }

  rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, targetBodyY, dampAlpha);
  rig.torso.rotation.x = THREE.MathUtils.lerp(rig.torso.rotation.x, targetTorsoRotX, dampAlpha);
  rig.headPivot.rotation.x = THREE.MathUtils.lerp(rig.headPivot.rotation.x, targetHeadRotX, dampAlpha);
  rig.leftArmPivot.rotation.x = THREE.MathUtils.lerp(rig.leftArmPivot.rotation.x, targetLArmX, dampAlpha);
  rig.rightArmPivot.rotation.x = THREE.MathUtils.lerp(rig.rightArmPivot.rotation.x, targetRArmX, dampAlpha);
  rig.leftLegPivot.rotation.x = THREE.MathUtils.lerp(rig.leftLegPivot.rotation.x, targetLLegX, dampAlpha);
  rig.rightLegPivot.rotation.x = THREE.MathUtils.lerp(rig.rightLegPivot.rotation.x, targetRLegX, dampAlpha);

  return stepTriggered;
}
