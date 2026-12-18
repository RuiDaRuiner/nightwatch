import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getDaylightFactor } from '../time/clock';
import { WeatherState } from '../types';

export interface LightingEnvEffects {
  powerOutage: boolean;
  emergencyLighting: boolean;
}

export interface LightingRig {
  updateForTimeOfDay: (
    minuteOfDay: number,
    elapsedSec: number,
    reducedFlicker: boolean,
    weather?: WeatherState,
    skylineMat?: THREE.MeshBasicMaterial,
    envEffects?: LightingEnvEffects,
  ) => void;
  setShadowsEnabled: (enabled: boolean) => void;
  dispose: () => void;
}

const _nightBg = new THREE.Color(0x060b14);
const _dawnBg = new THREE.Color(0x1f2d42);
const _dayBg = new THREE.Color(0x2e4359);
const _stormBg = new THREE.Color(0x0b121d);
const _fogBg = new THREE.Color(0x1b2736);
const _currentBg = new THREE.Color();

const _nightHemiSky = new THREE.Color(0x3a547d);
const _dawnHemiSky = new THREE.Color(0x9fb8d9);
const _dayHemiSky = new THREE.Color(0xe2eefc);
const _nightHemiGround = new THREE.Color(0x101620);
const _dayHemiGround = new THREE.Color(0x34404d);

const _nightKeyColor = new THREE.Color(0x6d90c7);
const _dawnKeyColor = new THREE.Color(0xffcfa0);
const _dayKeyColor = new THREE.Color(0xfff1d6);
const _skyNightTint = new THREE.Color(0x88a4c9);
const _skyDawnTint = new THREE.Color(0xdfbfa8);
const _skyDayTint = new THREE.Color(0xffffff);
const _skyStormTint = new THREE.Color(0x73869c);
const _skyWorkTint = new THREE.Color();
const _corridorNormalColor = new THREE.Color(0x93c5fd);
const _emergencyAmberColor = new THREE.Color(0xf59e0b);
const _wingWarmColor = new THREE.Color(0xfde68a);

export function createOfficeLightingRig(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  shadowsEnabled: boolean,
  ceilingPanels: THREE.MeshStandardMaterial[],
): LightingRig {
  // Mandatory procedural studio environment reflection map via RoomEnvironment
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.45;
  pmrem.dispose();

  scene.background = _nightBg.clone();
  scene.fog = new THREE.FogExp2(0x060910, 0.022);

  // Cool sky/ground Hemisphere fill
  const hemi = new THREE.HemisphereLight(0x3a5278, 0x10141c, 0.65);
  hemi.position.set(0, 12, 0);
  scene.add(hemi);

  // Warm key DirectionalLight (single shadow caster covering SOC + West Wing + Pantry)
  const keyLight = new THREE.DirectionalLight(0x6b8cc2, 0.75);
  keyLight.position.set(-4, 11, -10);
  keyLight.castShadow = shadowsEnabled;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 36;
  keyLight.shadow.camera.left = -18;
  keyLight.shadow.camera.right = 18;
  keyLight.shadow.camera.top = 14;
  keyLight.shadow.camera.bottom = -14;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  // Localized pools of office lighting
  const playerDeskLamp = new THREE.PointLight(0xfbbf24, 2.2, 6.5, 1.8);
  playerDeskLamp.position.set(-6.1, 1.35, -4.05);
  scene.add(playerDeskLamp);

  const marcusDeskLamp = new THREE.PointLight(0xf59e0b, 1.9, 6.0, 1.8);
  marcusDeskLamp.position.set(-2.3, 1.35, -4.05);
  scene.add(marcusDeskLamp);

  const corridorLight = new THREE.PointLight(0x93c5fd, 1.4, 7.5, 1.7);
  corridorLight.position.set(4.8, 2.8, -4.2);
  scene.add(corridorLight);

  const pantryLight = new THREE.PointLight(0xfde68a, 1.9, 8.0, 1.7);
  pantryLight.position.set(5.4, 2.8, 2.4);
  scene.add(pantryLight);

  const westWingLight = new THREE.PointLight(0x93c5fd, 1.45, 9.5, 1.65);
  westWingLight.position.set(-12.2, 2.75, -0.5);
  scene.add(westWingLight);

  const eastWingLight = new THREE.PointLight(0xfde68a, 1.5, 10.0, 1.65);
  eastWingLight.position.set(12.2, 2.75, -0.5);
  scene.add(eastWingLight);

  const updateForTimeOfDay = (
    minuteOfDay: number,
    elapsedSec: number,
    reducedFlicker: boolean,
    weather?: WeatherState,
    skylineMat?: THREE.MeshBasicMaterial,
    envEffects?: LightingEnvEffects,
  ) => {
    const rawDaylight = getDaylightFactor(minuteOfDay);
    const stormDim = weather ? weather.intensity * 0.35 : 0;
    const daylight = Math.max(0, rawDaylight * (1 - stormDim));
    // Smooth dawn/dusk warmth peak centered around daylight ~0.42
    const dawnGlow = Math.max(0, Math.sin(Math.min(1, daylight) * Math.PI)) * (1 - stormDim * 0.5);
    const powerOutage = Boolean(envEffects?.powerOutage);
    const emergencyLighting = Boolean(envEffects?.emergencyLighting) || powerOutage;

    _currentBg.copy(_nightBg).lerp(_dayBg, daylight);
    if (dawnGlow > 0.05) {
      _currentBg.lerp(_dawnBg, dawnGlow * 0.38);
    }
    if (weather?.condition === 'Harbor Fog') {
      _currentBg.lerp(_fogBg, 0.48);
    } else if (weather && weather.intensity > 0.4) {
      _currentBg.lerp(_stormBg, weather.intensity * 0.35);
    }

    if (scene.background instanceof THREE.Color) {
      scene.background.copy(_currentBg);
    }
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(_currentBg);
      const baseFog = THREE.MathUtils.lerp(0.022, 0.011, daylight);
      const harborExtra = weather?.condition === 'Harbor Fog' ? 0.012 : 0;
      scene.fog.density = baseFog + (weather ? weather.intensity * 0.006 : 0) + harborExtra;
    }

    if (skylineMat) {
      _skyWorkTint.copy(_skyNightTint).lerp(_skyDayTint, daylight);
      if (dawnGlow > 0.05) {
        _skyWorkTint.lerp(_skyDawnTint, dawnGlow * 0.42);
      }
      if (weather?.condition === 'Harbor Fog') {
        _skyWorkTint.lerp(_fogBg, 0.45);
      } else if (weather && weather.intensity > 0.3) {
        _skyWorkTint.lerp(_skyStormTint, weather.intensity * 0.45);
      }
      skylineMat.color.copy(_skyWorkTint);
    }

    // Gentle exterior thunderstorm flash if enabled
    let lightningBoost = 0;
    if (!reducedFlicker && weather?.condition === 'Thunderstorm') {
      const stormCycle = elapsedSec % 23;
      if (stormCycle > 22.15 && stormCycle < 22.42) {
        lightningBoost = 0.85;
      }
    }

    hemi.color.copy(_nightHemiSky).lerp(_dayHemiSky, daylight);
    if (dawnGlow > 0.05) {
      hemi.color.lerp(_dawnHemiSky, dawnGlow * 0.32);
    }
    hemi.groundColor.copy(_nightHemiGround).lerp(_dayHemiGround, daylight);
    hemi.intensity =
      (THREE.MathUtils.lerp(0.58, 1.18, daylight) + lightningBoost * 0.45) *
      (powerOutage ? 0.55 : 1);

    keyLight.color.copy(_nightKeyColor).lerp(_dayKeyColor, daylight);
    if (dawnGlow > 0.05) {
      keyLight.color.lerp(_dawnKeyColor, dawnGlow * 0.52);
    }
    keyLight.intensity =
      (THREE.MathUtils.lerp(0.58, 1.6, daylight) + lightningBoost * 1.4) *
      (powerOutage ? 0.45 : 1);

    scene.environmentIntensity = THREE.MathUtils.lerp(0.32, 0.72, daylight) * (powerOutage ? 0.4 : 1);

    let corridorMod = 1;
    if (!reducedFlicker && rawDaylight < 0.25) {
      const cycle = elapsedSec % 17;
      if (cycle > 16.4 && cycle < 16.75) {
        corridorMod = Math.sin(elapsedSec * 65) > 0 ? 0.35 : 1.05;
      }
    }

    const emergencyPulse =
      emergencyLighting && !reducedFlicker ? 0.82 + Math.sin(elapsedSec * 3.1) * 0.18 : 1;

    if (emergencyLighting) {
      corridorLight.color.copy(_emergencyAmberColor);
      westWingLight.color.copy(_emergencyAmberColor);
      eastWingLight.color.copy(_emergencyAmberColor);
    } else {
      corridorLight.color.copy(_corridorNormalColor);
      westWingLight.color.copy(_corridorNormalColor);
      eastWingLight.color.copy(_wingWarmColor);
    }

    if (powerOutage) {
      corridorLight.intensity = 0.9 * emergencyPulse;
      pantryLight.intensity = 0.42;
      westWingLight.intensity = 0.8 * emergencyPulse;
      eastWingLight.intensity = 0.8 * emergencyPulse;
      playerDeskLamp.intensity = 1.4; // UPS battery backup on SOC desk #01
      marcusDeskLamp.intensity = 0.65;
    } else {
      corridorLight.intensity =
        THREE.MathUtils.lerp(1.1, 1.8, rawDaylight) * corridorMod * emergencyPulse;
      pantryLight.intensity = THREE.MathUtils.lerp(1.6, 2.1, rawDaylight);
      westWingLight.intensity = THREE.MathUtils.lerp(1.25, 1.85, rawDaylight);
      eastWingLight.intensity = THREE.MathUtils.lerp(1.35, 1.9, rawDaylight);
      playerDeskLamp.intensity = THREE.MathUtils.lerp(2.4, 0.9, rawDaylight);
      marcusDeskLamp.intensity = THREE.MathUtils.lerp(2.1, 0.8, rawDaylight);
    }

    ceilingPanels.forEach((mat, idx) => {
      if (powerOutage) {
        mat.emissiveIntensity = idx === 0 ? 0.16 : 0.04;
      } else {
        const base = THREE.MathUtils.lerp(0.32, 0.95, rawDaylight);
        mat.emissiveIntensity = idx === 5 ? base * corridorMod : base;
      }
    });
  };

  return {
    updateForTimeOfDay,
    setShadowsEnabled: (enabled: boolean) => {
      keyLight.castShadow = enabled;
    },
    dispose: () => {
      scene.environment = null;
      envTex.dispose();
    },
  };
}
