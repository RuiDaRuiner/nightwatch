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

const _nightBg = new THREE.Color(0x050810);
const _dayBg = new THREE.Color(0x28384c);
const _stormBg = new THREE.Color(0x0a111d);
const _fogBg = new THREE.Color(0x182332);
const _currentBg = new THREE.Color();

const _nightHemiSky = new THREE.Color(0x415c86);
const _dayHemiSky = new THREE.Color(0xdbeafe);
const _nightHemiGround = new THREE.Color(0x11161f);
const _dayHemiGround = new THREE.Color(0x333c48);

const _nightKeyColor = new THREE.Color(0x7596cc);
const _dayKeyColor = new THREE.Color(0xfff1d6);
const _nightRimColor = new THREE.Color(0x38618c);
const _dayRimColor = new THREE.Color(0xbfdbfe);
const _skyNightTint = new THREE.Color(0x94adc9);
const _skyDayTint = new THREE.Color(0xffffff);
const _skyStormTint = new THREE.Color(0x6e8299);
const _skyWorkTint = new THREE.Color();
const _corridorNormalColor = new THREE.Color(0x93c5fd);
const _vaultCyanColor = new THREE.Color(0x22d3ee);
const _emergencyAmberColor = new THREE.Color(0xf59e0b);
const _wingWarmColor = new THREE.Color(0xfcd39a);

export function createOfficeLightingRig(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  shadowsEnabled: boolean,
  ceilingPanels: THREE.MeshStandardMaterial[],
): LightingRig {
  // Procedural studio environment reflection map via RoomEnvironment
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.56;
  pmrem.dispose();

  scene.background = _nightBg.clone();
  scene.fog = new THREE.FogExp2(0x050810, 0.02);

  // Cool sky/ground Hemisphere fill
  const hemi = new THREE.HemisphereLight(0x4a6794, 0x131822, 0.72);
  hemi.position.set(0, 12, 0);
  scene.add(hemi);

  // Key DirectionalLight (single shadow caster covering all interior wings cleanly)
  const keyLight = new THREE.DirectionalLight(0x7596cc, 0.82);
  keyLight.position.set(-4, 12, -9.5);
  keyLight.castShadow = shadowsEnabled;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 36;
  keyLight.shadow.camera.left = -17.5;
  keyLight.shadow.camera.right = 17.5;
  keyLight.shadow.camera.top = 12.5;
  keyLight.shadow.camera.bottom = -12.5;
  keyLight.shadow.radius = 2.5;
  keyLight.shadow.bias = -0.00035;
  keyLight.shadow.normalBias = 0.018;
  scene.add(keyLight);

  // Cool nocturnal skyline window rim bounce light (sculpts hair volume & character shoulders, zero shadow cost)
  const northRimLight = new THREE.DirectionalLight(0x4471a3, 0.62);
  northRimLight.position.set(2, 5.5, -14);
  scene.add(northRimLight);

  // Localized pools of room-specific lighting (same zero-shadow PointLight budget, refined warm/cool separation)
  const playerDeskLamp = new THREE.PointLight(0xfbbf24, 2.45, 6.4, 1.72);
  playerDeskLamp.position.set(-6.1, 1.36, -4.05);
  scene.add(playerDeskLamp);

  const marcusDeskLamp = new THREE.PointLight(0xf59e0b, 2.15, 6.0, 1.75);
  marcusDeskLamp.position.set(-2.3, 1.36, -4.05);
  scene.add(marcusDeskLamp);

  const leadDeskLight = new THREE.PointLight(0xfde68a, 1.75, 6.5, 1.7);
  leadDeskLight.position.set(-5.6, 1.65, 1.35);
  scene.add(leadDeskLight);

  const socAmbientFill = new THREE.PointLight(0x9cb8df, 1.3, 11.8, 1.65);
  socAmbientFill.position.set(-4.2, 2.9, -1.6);
  scene.add(socAmbientFill);

  const serverVaultLight = new THREE.PointLight(0x22d3ee, 2.05, 8.2, 1.6);
  serverVaultLight.position.set(-12.9, 2.35, -4.3);
  scene.add(serverVaultLight);

  const westWingLight = new THREE.PointLight(0x93c5fd, 1.62, 9.2, 1.62);
  westWingLight.position.set(-12.2, 2.75, 2.2);
  scene.add(westWingLight);

  const corridorLight = new THREE.PointLight(0x93c5fd, 1.55, 8.0, 1.65);
  corridorLight.position.set(4.8, 2.8, -4.2);
  scene.add(corridorLight);

  const pantryLight = new THREE.PointLight(0xfee2a8, 2.1, 8.4, 1.6);
  pantryLight.position.set(5.4, 2.8, 2.4);
  scene.add(pantryLight);

  const eastWingLight = new THREE.PointLight(0xfcd39a, 1.85, 10.8, 1.58);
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
    const powerOutage = Boolean(envEffects?.powerOutage);
    const emergencyLighting = Boolean(envEffects?.emergencyLighting) || powerOutage;

    _currentBg.copy(_nightBg).lerp(_dayBg, daylight);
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
      const baseFog = THREE.MathUtils.lerp(0.018, 0.0095, daylight);
      const harborExtra = weather?.condition === 'Harbor Fog' ? 0.011 : 0;
      scene.fog.density = baseFog + (weather ? weather.intensity * 0.0055 : 0) + harborExtra;
    }

    if (skylineMat) {
      _skyWorkTint.copy(_skyNightTint).lerp(_skyDayTint, daylight);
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
    hemi.groundColor.copy(_nightHemiGround).lerp(_dayHemiGround, daylight);
    hemi.intensity =
      (THREE.MathUtils.lerp(0.76, 1.24, daylight) + lightningBoost * 0.45) *
      (powerOutage ? 0.52 : 1);

    keyLight.color.copy(_nightKeyColor).lerp(_dayKeyColor, daylight);
    keyLight.intensity =
      (THREE.MathUtils.lerp(0.76, 1.58, daylight) + lightningBoost * 1.4) *
      (powerOutage ? 0.45 : 1);

    northRimLight.color.copy(_nightRimColor).lerp(_dayRimColor, daylight);
    northRimLight.intensity =
      (THREE.MathUtils.lerp(0.64, 0.86, daylight) + lightningBoost * 0.9) *
      (powerOutage ? 0.35 : 1);

    scene.environmentIntensity = THREE.MathUtils.lerp(0.58, 0.84, daylight) * (powerOutage ? 0.42 : 1);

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
      serverVaultLight.color.copy(_emergencyAmberColor);
      eastWingLight.color.copy(_emergencyAmberColor);
      socAmbientFill.color.copy(_emergencyAmberColor);
    } else {
      corridorLight.color.copy(_corridorNormalColor);
      westWingLight.color.copy(_corridorNormalColor);
      serverVaultLight.color.copy(_vaultCyanColor);
      eastWingLight.color.copy(_wingWarmColor);
      socAmbientFill.color.setHex(0x9cb8df);
    }

    if (powerOutage) {
      corridorLight.intensity = 0.9 * emergencyPulse;
      pantryLight.intensity = 0.45;
      westWingLight.intensity = 0.75 * emergencyPulse;
      serverVaultLight.intensity = 1.05 * emergencyPulse;
      eastWingLight.intensity = 0.8 * emergencyPulse;
      socAmbientFill.intensity = 0.35 * emergencyPulse;
      playerDeskLamp.intensity = 1.5; // UPS battery backup on SOC desk #01
      marcusDeskLamp.intensity = 0.65;
      leadDeskLight.intensity = 0.45;
    } else {
      corridorLight.intensity =
        THREE.MathUtils.lerp(1.38, 1.85, rawDaylight) * corridorMod * emergencyPulse;
      pantryLight.intensity = THREE.MathUtils.lerp(1.95, 2.25, rawDaylight);
      westWingLight.intensity = THREE.MathUtils.lerp(1.58, 1.9, rawDaylight);
      serverVaultLight.intensity = THREE.MathUtils.lerp(2.05, 1.48, rawDaylight);
      eastWingLight.intensity = THREE.MathUtils.lerp(1.78, 2.05, rawDaylight);
      socAmbientFill.intensity = THREE.MathUtils.lerp(1.28, 0.78, rawDaylight);
      playerDeskLamp.intensity = THREE.MathUtils.lerp(2.5, 0.95, rawDaylight);
      marcusDeskLamp.intensity = THREE.MathUtils.lerp(2.2, 0.85, rawDaylight);
      leadDeskLight.intensity = THREE.MathUtils.lerp(1.75, 0.9, rawDaylight);
    }

    ceilingPanels.forEach((mat, idx) => {
      if (powerOutage) {
        mat.emissiveIntensity = idx === 0 ? 0.16 : 0.04;
      } else {
        const base = THREE.MathUtils.lerp(0.38, 0.95, rawDaylight);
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
