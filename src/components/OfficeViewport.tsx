import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  CharacterRig,
  NPC_PALETTES,
  PLAYER_PALETTE,
  createCharacterRig,
  updateCharacterRigAnimation,
} from '../game/character/characterRig';
import {
  OFFICE_COLLIDERS,
  PLAYER_RADIUS,
  WORLD_BOUNDS,
  getCameraZone,
  getRoomForPosition,
} from '../game/content/officeLayout';
import { resolveCircleCollisions } from '../game/navigation/collision';
import { useNightwatchStore } from '../game/store';
import { CharacterAnimState, Vec2 } from '../game/types';
import { createOfficeLightingRig } from '../game/world/lightingRig';
import { buildOfficeScene } from '../game/world/officeSceneBuilder';
import { createProceduralOfficeTextures } from '../game/world/proceduralTextures';
import { OfficeAudioEngine } from '../game/audio/audioEngine';

interface OfficeViewportProps {
  audioEngine: OfficeAudioEngine;
}

const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(-4.2, 0.9, -1.6);

function isSoftwareWebGLContext(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

export function OfficeViewport({ audioEngine }: OfficeViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef(audioEngine);
  audioRef.current = audioEngine;
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    _currentLook.set(-4.2, 0.9, -1.6);

    const initialSettings = useNightwatchStore.getState().settings;
    const initState = useNightwatchStore.getState();

    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let camera: THREE.PerspectiveCamera | null = null;
    let textures: ReturnType<typeof createProceduralOfficeTextures> | null = null;
    let officeScene: ReturnType<typeof buildOfficeScene> | null = null;
    let lightingRig: ReturnType<typeof createOfficeLightingRig> | null = null;
    let playerRig: CharacterRig | null = null;
    const npcRigs = new Map<string, CharacterRig>();
    const npcLiveState = new Map<string, { pos: Vec2; facing: number }>();
    let isSoftwareGl = false;
    let contextLost = false;

    const disposeSceneResources = () => {
      playerRig?.dispose();
      playerRig = null;
      npcRigs.forEach((rig) => rig.dispose());
      npcRigs.clear();
      officeScene?.dispose();
      officeScene = null;
      lightingRig?.dispose();
      lightingRig = null;
      textures?.dispose();
      textures = null;
    };

    const applyRendererScale = () => {
      if (!renderer || !camera) return;
      const w = Math.max(320, container.clientWidth || window.innerWidth);
      const h = Math.max(240, container.clientHeight || window.innerHeight);
      const s = useNightwatchStore.getState().settings.graphics;
      const baseDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      const retroFactor =
        s.retroPixelation && !isSoftwareGl ? Math.min(s.renderScale, 0.75) : s.renderScale;
      renderer.setPixelRatio(isSoftwareGl ? 1 : baseDpr * retroFactor);
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.imageRendering = s.retroPixelation ? 'pixelated' : 'auto';
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !initialSettings.graphics.retroPixelation,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      });

      const gl = renderer.getContext();
      isSoftwareGl = isSoftwareWebGLContext(gl);

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.shadowMap.enabled = !isSoftwareGl && initialSettings.graphics.shadowsEnabled;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 80);
      camera.position.set(-3.2, 7.8, 7.8);
      camera.lookAt(_currentLook);

      applyRendererScale();
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      textures = createProceduralOfficeTextures(renderer);
      officeScene = buildOfficeScene(
        textures,
        !isSoftwareGl && initialSettings.graphics.shadowsEnabled,
      );
      scene.add(officeScene.root);

      lightingRig = createOfficeLightingRig(
        scene,
        renderer,
        !isSoftwareGl && initialSettings.graphics.shadowsEnabled,
        officeScene.ceilingPanels,
      );

      playerRig = createCharacterRig(
        PLAYER_PALETTE,
        textures.contactShadowTexture,
        !isSoftwareGl,
        textures.fabricBump,
      );
      scene.add(playerRig.group);

      for (const npc of initState.npcs) {
        const rig = createCharacterRig(
          NPC_PALETTES[npc.paletteKey],
          textures.contactShadowTexture,
          !isSoftwareGl,
          textures.fabricBump,
        );
        rig.group.position.set(npc.position.x, 0, npc.position.z);
        rig.group.rotation.y = npc.facing;
        rig.group.visible = npc.onDuty && npc.activity !== 'off_duty';
        scene.add(rig.group);
        npcRigs.set(npc.id, rig);
        npcLiveState.set(npc.id, { pos: { ...npc.position }, facing: npc.facing });
      }

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      setWebglUnavailable(false);
    } catch {
      // Fallback safely to 2D/SOC mode if WebGL context is unavailable or blocked
      disposeSceneResources();
      if (renderer) {
        try {
          renderer.dispose();
        } catch {
          // Ignore disposal errors on failed renderer
        }
      }
      renderer = null;
      scene = null;
      camera = null;
      container.innerHTML = '';
      setWebglUnavailable(true);
    }

    // Local mutable motion state for zero-latency 60Hz kinematics
    const livePlayerPos: Vec2 = { ...initState.player.position };
    let livePlayerFacing = initState.player.facing;
    let liveVelX = 0;
    let liveVelZ = 0;
    let lastSyncedRoom = initState.player.currentRoom;
    let lastSyncTimer = 0;
    let lastAutosaveTimer = 0;
    let lastScaleKey = '';

    if (playerRig) {
      playerRig.group.position.set(livePlayerPos.x, 0, livePlayerPos.z);
      playerRig.group.rotation.y = livePlayerFacing;
    }

    // Input tracking on window
    const keysDown = new Set<string>();

    const clearInputs = () => {
      keysDown.clear();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) clearInputs();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const store = useNightwatchStore.getState();

      if (store.phase === 'title') {
        if ((e.code === 'Enter' || e.code === 'Space') && store.activeModal === 'none') {
          e.preventDefault();
          audioRef.current.unlock();
          store.startNewCareer();
        }
        return;
      }

      if (store.playMode === 'soc' && e.altKey && e.code === 'Tab') {
        e.preventDefault();
        store.cycleAwosWindowFocus();
        return;
      }

      if (e.code === 'Escape') {
        e.preventDefault();
        if (store.activeModal !== 'none') {
          store.setActiveModal('none');
          return;
        }
        if (store.activeDialogue) {
          store.dismissDialogue();
          return;
        }
        if (store.playMode === 'soc') {
          const awos = store.desktop.awos;
          if (awos.startMenuOpen || awos.notificationCenterOpen || awos.switcherOpen) {
            store.updateAwosState({
              startMenuOpen: false,
              notificationCenterOpen: false,
              switcherOpen: false,
            });
            return;
          }
          store.standUpFromWorkstation();
          audioRef.current.play('stand');
          return;
        }
        store.setPhase(store.phase === 'playing' ? 'paused' : 'playing');
        return;
      }

      if (store.phase === 'playing' && store.activeModal === 'none') {
        // Number keys 1/2/3 select dialogue choices when dialogue is active
        if (store.activeDialogue && store.activeDialogue.choices.length > 0 && !e.repeat) {
          const idx = e.code === 'Digit1' ? 0 : e.code === 'Digit2' ? 1 : e.code === 'Digit3' ? 2 : -1;
          if (idx >= 0 && idx < store.activeDialogue.choices.length) {
            e.preventDefault();
            audioRef.current.play('dialogue');
            store.selectDialogueChoice(store.activeDialogue.choices[idx].id);
            return;
          }
        }

        if (e.code === 'KeyP' && store.playMode === 'office') {
          e.preventDefault();
          store.setPhase('paused');
          return;
        }

        if (e.code === 'KeyM') {
          store.updateSettings((prev) => ({
            ...prev,
            audio: { ...prev.audio, muted: !prev.audio.muted },
          }));
          return;
        }

        if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat && store.playMode === 'office') {
          e.preventDefault();
          audioRef.current.unlock();
          if (store.activeDialogue) {
            store.dismissDialogue();
            return;
          }
          const outcome = store.triggerActiveInteraction();
          if (outcome.sound) audioRef.current.play(outcome.sound);
          return;
        }
      }

      keysDown.add(e.code);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysDown.delete(e.code);
    };

    let frameId = 0;
    let pollTimerId = 0;
    let disposed = false;
    let lastFrameMs = performance.now();
    let elapsedTime = 0;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      clearTimeout(pollTimerId);
    };

    const handleContextRestored = () => {
      contextLost = false;
      lastScaleKey = '';
      if (renderer) {
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.1;
      }
      applyRendererScale();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (renderer) {
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);
    }

    const resizeObserver = new ResizeObserver(() => {
      applyRendererScale();
    });
    resizeObserver.observe(container);

    let lastObservedSeed = initState.seed;
    let lastObservedSeated = initState.player.seatedAtId;

    const afterDraw = (cb: () => void) => {
      clearTimeout(pollTimerId);
      if (disposed) return;
      if (!renderer || contextLost) {
        pollTimerId = window.setTimeout(cb, 80);
        return;
      }
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        if (contextLost) {
          if (sync) gl.deleteSync(sync);
          pollTimerId = window.setTimeout(cb, 80);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          pollTimerId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          pollTimerId = window.setTimeout(cb, 80);
        }
      };
      pollTimerId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const nowMs = performance.now();
      const rawDt = (nowMs - lastFrameMs) / 1000;

      const store = useNightwatchStore.getState();
      const fpsCap = store.settings.graphics.fpsCap;
      if (!isSoftwareGl && fpsCap > 0 && rawDt < 1 / (fpsCap + 2)) {
        frameId = requestAnimationFrame(tick);
        return;
      }

      lastFrameMs = nowMs;
      const dt = Math.min(rawDt, isSoftwareGl ? 0.16 : 0.05);
      elapsedTime += dt;

      if (renderer) {
        const scaleKey = `${store.settings.graphics.renderScale}-${store.settings.graphics.retroPixelation}-${store.settings.graphics.shadowsEnabled}`;
        if (scaleKey !== lastScaleKey) {
          lastScaleKey = scaleKey;
          const enableShadows = !isSoftwareGl && store.settings.graphics.shadowsEnabled;
          renderer.shadowMap.enabled = enableShadows;
          lightingRig?.setShadowsEnabled(enableShadows);
          applyRendererScale();
        }
      }

      if (
        store.seed !== lastObservedSeed ||
        store.player.seatedAtId !== lastObservedSeated
      ) {
        lastObservedSeed = store.seed;
        lastObservedSeated = store.player.seatedAtId;
        livePlayerPos.x = store.player.position.x;
        livePlayerPos.z = store.player.position.z;
        livePlayerFacing = store.player.facing;
        liveVelX = 0;
        liveVelZ = 0;
      }

      if (
        Math.hypot(livePlayerPos.x - store.player.position.x, livePlayerPos.z - store.player.position.z) > 1.8
      ) {
        livePlayerPos.x = store.player.position.x;
        livePlayerPos.z = store.player.position.z;
        livePlayerFacing = store.player.facing;
      }

      if (store.phase === 'playing' && store.activeModal === 'none') {
        store.stepSimulationTick(dt);
      }

      const freshStore = useNightwatchStore.getState();

      // Player movement in 3D office mode
      let playerAnim: CharacterAnimState = freshStore.player.seatedAtId ? 'typing' : 'idle';
      let distMoved = 0;

      if (
        freshStore.phase === 'playing' &&
        freshStore.playMode === 'office' &&
        freshStore.activeModal === 'none' &&
        !freshStore.transitionOverlayText &&
        !freshStore.player.seatedAtId
      ) {
        let moveX = 0;
        let moveZ = 0;
        if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) moveZ -= 1;
        if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) moveZ += 1;
        if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) moveX -= 1;
        if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) moveX += 1;

        const brisk = keysDown.has('ShiftLeft') || keysDown.has('ShiftRight');
        const speed = brisk ? 3.45 : 2.35;

        if (moveX !== 0 || moveZ !== 0) {
          const len = Math.hypot(moveX, moveZ);
          moveX /= len;
          moveZ /= len;
        }

        const subSteps = Math.max(1, Math.ceil(dt / 0.04));
        const subDt = dt / subSteps;
        const accel = 1 - Math.exp(-16 * subDt);
        for (let s = 0; s < subSteps; s++) {
          liveVelX = THREE.MathUtils.lerp(liveVelX, moveX * speed, accel);
          liveVelZ = THREE.MathUtils.lerp(liveVelZ, moveZ * speed, accel);

          const nextRaw = {
            x: livePlayerPos.x + liveVelX * subDt,
            z: livePlayerPos.z + liveVelZ * subDt,
          };

          const resolved = resolveCircleCollisions(
            nextRaw,
            PLAYER_RADIUS,
            OFFICE_COLLIDERS,
            WORLD_BOUNDS,
          );
          distMoved += Math.hypot(resolved.x - livePlayerPos.x, resolved.z - livePlayerPos.z);
          livePlayerPos.x = resolved.x;
          livePlayerPos.z = resolved.z;
        }

        const speedMag = Math.hypot(liveVelX, liveVelZ);
        if (speedMag > 0.25) {
          const targetFacing = Math.atan2(liveVelX, liveVelZ);
          livePlayerFacing = lerpAngle(livePlayerFacing, targetFacing, 1 - Math.exp(-14 * dt));
          playerAnim = brisk ? 'brisk_walk' : 'walk';
        }
      } else if (freshStore.player.seatedAtId) {
        livePlayerPos.x = freshStore.player.position.x;
        livePlayerPos.z = freshStore.player.position.z;
        livePlayerFacing = freshStore.player.facing;
        playerAnim = 'typing';
      }

      if (playerRig) {
        playerRig.group.position.set(livePlayerPos.x, 0, livePlayerPos.z);
        playerRig.group.rotation.y = livePlayerFacing;
        const stepped = updateCharacterRigAnimation(
          playerRig,
          playerAnim,
          dt,
          distMoved,
          elapsedTime,
          freshStore.player.needs.energy,
        );
        if (stepped && freshStore.phase === 'playing') {
          audioRef.current.play('footstep');
        }
      }

      // Smoothly update all NPC rigs
      let typingStaffCount = 0;
      const npcAlpha = 1 - Math.exp(-12 * dt);
      freshStore.npcs.forEach((npcTarget, idx) => {
        if (npcTarget.onDuty && npcTarget.activity !== 'off_duty' && npcTarget.animState === 'typing') {
          typingStaffCount++;
        }

        const rig = npcRigs.get(npcTarget.id);
        const live = npcLiveState.get(npcTarget.id);
        if (!rig || !live) return;

        const isVisible = npcTarget.onDuty && npcTarget.activity !== 'off_duty';
        if (!isVisible) {
          rig.group.visible = false;
          live.pos = { ...npcTarget.position };
          live.facing = npcTarget.facing;
          return;
        }

        if (!rig.group.visible) {
          // Teleport cleanly on arrival from off-duty rather than lerping across room
          live.pos = { ...npcTarget.position };
          live.facing = npcTarget.facing;
        }
        rig.group.visible = true;

        const prevX = live.pos.x;
        const prevZ = live.pos.z;
        live.pos.x = THREE.MathUtils.lerp(live.pos.x, npcTarget.position.x, npcAlpha);
        live.pos.z = THREE.MathUtils.lerp(live.pos.z, npcTarget.position.z, npcAlpha);
        live.facing = lerpAngle(live.facing, npcTarget.facing, npcAlpha);
        const movedDist = Math.hypot(live.pos.x - prevX, live.pos.z - prevZ);

        rig.group.position.set(live.pos.x, 0, live.pos.z);
        rig.group.rotation.y = live.facing;
        updateCharacterRigAnimation(
          rig,
          npcTarget.animState,
          dt,
          movedDist,
          elapsedTime + idx * 1.4,
          75,
        );
      });

      const rainStrength = freshStore.weather.intensity;
      const reducedMotion = freshStore.settings.graphics.reducedMotion;
      const cameraShake = freshStore.settings.graphics.cameraShake && !reducedMotion;

      if (officeScene && lightingRig && camera && renderer) {
        // Highlight ring on nearest interactable
        const prompt = freshStore.activePrompt;
        if (prompt?.objectDef && freshStore.playMode === 'office' && freshStore.phase === 'playing') {
          officeScene.highlightRing.visible = true;
          officeScene.highlightRing.position.set(
            prompt.objectDef.position.x,
            0.03,
            prompt.objectDef.position.z,
          );
          const s = reducedMotion ? 1 : 1 + Math.sin(elapsedTime * 3.5) * 0.05;
          officeScene.highlightRing.scale.set(s, s, 1);
        } else {
          officeScene.highlightRing.visible = false;
        }

        // Weather-driven exterior rain particles (static atmospheric mist if reducedMotion)
        if (officeScene.rainPoints) {
          officeScene.rainPoints.visible = rainStrength > 0.25;
          officeScene.rainMat.opacity = Math.min(0.85, rainStrength * (reducedMotion ? 0.45 : 0.72));
          if (rainStrength > 0.25 && !reducedMotion) {
            const posAttr = officeScene.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
            const arr = posAttr.array as Float32Array;
            const fallSpeed = 5.5 + rainStrength * 6.5;
            const windX = freshStore.weather.windStrength * 1.8;
            for (let i = 0; i < arr.length; i += 3) {
              arr[i] += dt * windX;
              arr[i + 1] -= dt * fallSpeed;
              if (arr[i] > 16) arr[i] = -16;
              if (arr[i + 1] < 0) arr[i + 1] = 5.0;
            }
            posAttr.needsUpdate = true;
          }
        }

        // Update dynamic Day/Night & weather lighting
        lightingRig.updateForTimeOfDay(
          freshStore.clock.minuteOfDay,
          elapsedTime,
          reducedMotion,
          freshStore.weather,
          officeScene.skylineMat,
        );

        // Camera Choreography (Title Flyover vs Elevated 3/4 Zones vs Workstation Close-Up)
        const camDamp = reducedMotion ? 1 : 1 - Math.exp(-5.5 * dt);

        if (freshStore.phase === 'title') {
          const orbitT = reducedMotion ? 0.35 : elapsedTime * 0.16;
          _camTargetPos.set(-3.2 + Math.sin(orbitT) * 1.4, 6.2, 5.8 + Math.cos(orbitT) * 0.9);
          _camTargetLook.set(-3.8, 1.0, -2.5);
        } else if (freshStore.playMode === 'soc') {
          _camTargetPos.set(-5.6, 1.95, -2.1);
          _camTargetLook.set(-5.6, 1.05, -4.15);
        } else {
          const currentRoom = getRoomForPosition(livePlayerPos);
          const zone = getCameraZone(currentRoom);
          const followX = (livePlayerPos.x - zone.lookAt.x) * zone.followFactor;
          const followZ = (livePlayerPos.z - zone.lookAt.z) * zone.followFactor;

          // Subtle walking gait sway & distant thunderstorm micro-impulse when cameraShake is enabled
          let shakeX = 0;
          let shakeY = 0;
          if (cameraShake && freshStore.phase === 'playing') {
            if ((playerAnim === 'walk' || playerAnim === 'brisk_walk') && playerRig) {
              const amp = playerAnim === 'brisk_walk' ? 0.028 : 0.016;
              shakeY = Math.abs(Math.sin(playerRig.gaitPhase)) * amp;
              shakeX = Math.cos(playerRig.gaitPhase) * (amp * 0.55);
            }
            if (freshStore.weather.condition === 'Thunderstorm') {
              const stormCycle = elapsedTime % 23;
              if (stormCycle > 22.15 && stormCycle < 22.55) {
                shakeX += Math.sin(elapsedTime * 54) * 0.024;
                shakeY += Math.cos(elapsedTime * 48) * 0.018;
              }
            }
          }

          _camTargetPos.set(
            zone.cameraPosition.x + followX + shakeX,
            zone.cameraPosition.y + shakeY,
            zone.cameraPosition.z + followZ * 0.65,
          );
          _camTargetLook.set(
            zone.lookAt.x + followX * 0.85,
            zone.lookAt.y + shakeY * 0.35,
            zone.lookAt.z + followZ * 0.85,
          );
        }

        camera.position.lerp(_camTargetPos, camDamp);
        _currentLook.lerp(_camTargetLook, camDamp);
        camera.lookAt(_currentLook);
      }

      // Update layered procedural audio ambience
      const currentRoomNow = getRoomForPosition(livePlayerPos);
      if (freshStore.phase === 'playing') {
        audioRef.current.updateAmbience(
          dt,
          rainStrength,
          typingStaffCount,
          freshStore.weather.windStrength,
          currentRoomNow === 'server_room',
        );
      }

      // Sync player coords to Zustand at ~8Hz or immediately on room change
      lastSyncTimer += dt;
      const roomNow = getRoomForPosition(livePlayerPos);
      if (lastSyncTimer >= 0.12 || roomNow !== lastSyncedRoom) {
        lastSyncTimer = 0;
        lastSyncedRoom = roomNow;
        if (freshStore.phase === 'playing' && freshStore.playMode === 'office') {
          freshStore.syncLiveTransforms({
            position: { x: livePlayerPos.x, z: livePlayerPos.z },
            facing: livePlayerFacing,
            animState: playerAnim,
          });
        }
      }

      lastAutosaveTimer += dt;
      if (lastAutosaveTimer >= 30 && freshStore.phase === 'playing') {
        lastAutosaveTimer = 0;
        void freshStore.autosaveNow();
      }

      if (renderer && scene && camera && !contextLost) {
        renderer.render(scene, camera);
      }

      if (renderer && isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (renderer && scene && camera && isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(pollTimerId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      }
      disposeSceneResources();
      if (renderer) {
        renderer.dispose();
        renderer = null;
      }
      container.innerHTML = '';
    };
  }, []);

  return (
    <div
      data-testid="office-viewport"
      className="fixed inset-0 w-full h-full bg-[#060910]"
    >
      <div ref={mountRef} className="w-full h-full" />
      {webglUnavailable && (
        <div className="pointer-events-none fixed inset-0 flex items-end justify-center p-4">
          <div className="rounded border border-amber-500/30 bg-[#0b1019]/90 px-3 py-1.5 font-mono text-[11px] text-amber-200/90">
            3D WebGL viewport unavailable in this browser context — SOC simulation &amp; Workstation remain active.
          </div>
        </div>
      )}
    </div>
  );
}
