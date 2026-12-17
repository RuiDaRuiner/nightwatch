import { AudioCueKind } from '../events/types';
import { AudioSettings } from '../types';
import { AudioDirectorSnapshot, AudioMoodState } from './audioDirector';

export type SoundEffectType =
  | 'click'
  | 'footstep'
  | 'coffee'
  | 'tea'
  | 'water'
  | 'snack'
  | 'restroom'
  | 'workstation'
  | 'stand'
  | 'door'
  | 'archive'
  | 'chime'
  | 'dialogue'
  | 'alarm'
  | 'power_dip'
  | 'hvac_rattle'
  | 'thunder'
  | 'eerie_static'
  | 'distant_footsteps'
  | 'relief';

/**
 * 100% procedural Web Audio adaptive synthesizer for NIGHTWATCH.
 * Features independent Ambience / Music / SFX buses, compressor anti-clipping,
 * smooth crossfading across audio moods, volume ducking, environmental reactivity,
 * and strict node/source cleanup on dispose().
 */
export class OfficeAudioEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  // Continuous ambience nodes
  private hvacGain: GainNode | null = null;
  private hvacFilter: BiquadFilterNode | null = null;
  private roomToneGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;

  // Continuous adaptive music/atmosphere layer gains (started once, crossfaded smoothly)
  private padGain: GainNode | null = null;
  private workMusicGain: GainNode | null = null;
  private tensionDroneGain: GainNode | null = null;
  private tensionPulseGain: GainNode | null = null;
  private horrorDroneGain: GainNode | null = null;

  // Tracked persistent sources/oscillators for clean stop & zero leaks
  private persistentSources: AudioScheduledSourceNode[] = [];
  private loopsStarted = false;
  private disposed = false;

  private settings: AudioSettings;
  private currentMood: AudioMoodState = 'Calm';
  private footstepAlt = false;
  private chatterCooldown = 2.0;
  private thunderCooldown = 8.0;
  private alarmCooldown = 0;
  private horrorCueCooldown = 6.0;
  private tensionPulsePhase = 0;

  constructor(initialSettings: AudioSettings) {
    this.settings = initialSettings;
  }

  public getCurrentMood(): AudioMoodState {
    return this.currentMood;
  }

  public restoreMood(mood: AudioMoodState): void {
    this.currentMood = mood;
  }

  public unlock(): void {
    if (typeof window === 'undefined' || this.disposed) return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.008;
      this.compressor.release.value = 0.22;

      this.masterGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.ambienceGain.connect(this.compressor);
      this.musicGain.connect(this.compressor);
      this.sfxGain.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applySettings(this.settings);
      this.startPersistentLayers();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  public applySettings(settings: AudioSettings): void {
    this.settings = settings;
    if (!this.ctx || !this.masterGain || !this.ambienceGain || !this.musicGain || !this.sfxGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const master = settings.muted ? 0 : settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.06);
    this.ambienceGain.gain.setTargetAtTime(settings.ambienceVolume * 0.34, now, 0.12);
    this.musicGain.gain.setTargetAtTime(settings.musicVolume * 0.26, now, 0.16);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume * 0.55, now, 0.06);
  }

  private createNoiseBuffer(seconds: number, mode: 'brown' | 'white' | 'pink'): AudioBuffer {
    const ctx = this.ctx!;
    const bufferSize = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buf.getChannelData(0);

    if (mode === 'white') {
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.45;
      }
      return buf;
    }

    if (mode === 'pink') {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
      }
      return buf;
    }

    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.03 * white) / 1.03;
      data[i] = lastOut * 2.4;
    }
    return buf;
  }

  private startPersistentLayers(): void {
    if (!this.ctx || !this.ambienceGain || !this.musicGain || this.loopsStarted) return;
    this.loopsStarted = true;

    const brownBuf = this.createNoiseBuffer(2, 'brown');
    const whiteBuf = this.createNoiseBuffer(2, 'white');
    const pinkBuf = this.createNoiseBuffer(2, 'pink');

    // 1. HVAC / Server Vault Hum
    const hvacSource = this.ctx.createBufferSource();
    hvacSource.buffer = brownBuf;
    hvacSource.loop = true;
    this.hvacFilter = this.ctx.createBiquadFilter();
    this.hvacFilter.type = 'lowpass';
    this.hvacFilter.frequency.value = 320;
    this.hvacGain = this.ctx.createGain();
    this.hvacGain.gain.value = 0.55;
    hvacSource.connect(this.hvacFilter);
    this.hvacFilter.connect(this.hvacGain);
    this.hvacGain.connect(this.ambienceGain);
    hvacSource.start();
    this.persistentSources.push(hvacSource);

    // 2. Office Room Tone
    const roomSource = this.ctx.createBufferSource();
    roomSource.buffer = pinkBuf;
    roomSource.loop = true;
    const roomFilter = this.ctx.createBiquadFilter();
    roomFilter.type = 'lowpass';
    roomFilter.frequency.value = 640;
    this.roomToneGain = this.ctx.createGain();
    this.roomToneGain.gain.value = 0.25;
    roomSource.connect(roomFilter);
    roomFilter.connect(this.roomToneGain);
    this.roomToneGain.connect(this.ambienceGain);
    roomSource.start();
    this.persistentSources.push(roomSource);

    // 3. Exterior Rain Against Glass
    const rainSource = this.ctx.createBufferSource();
    rainSource.buffer = whiteBuf;
    rainSource.loop = true;
    this.rainFilter = this.ctx.createBiquadFilter();
    this.rainFilter.type = 'bandpass';
    this.rainFilter.frequency.value = 1450;
    this.rainFilter.Q.value = 0.7;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.05;
    rainSource.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.ambienceGain);
    rainSource.start();
    this.persistentSources.push(rainSource);

    // 4. Exterior Wind Gusts
    const windSource = this.ctx.createBufferSource();
    windSource.buffer = brownBuf;
    windSource.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 520;
    windFilter.Q.value = 1.4;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.03;
    windSource.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.ambienceGain);
    windSource.start();
    this.persistentSources.push(windSource);

    // 5. Calm / Relief Ambient Electronic Pad (A2 + E3 + B3)
    this.padGain = this.ctx.createGain();
    this.padGain.gain.value = 0.35;
    const padFilter = this.ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 460;
    this.padGain.connect(padFilter);
    padFilter.connect(this.musicGain);
    [110, 164.81, 246.94].forEach((freq) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const voiceGain = this.ctx!.createGain();
      voiceGain.gain.value = 0.14;
      osc.connect(voiceGain);
      voiceGain.connect(this.padGain!);
      osc.start();
      this.persistentSources.push(osc);
    });

    // 6. Normal / Busy Work Electronic Bed
    this.workMusicGain = this.ctx.createGain();
    this.workMusicGain.gain.value = 0.15;
    const workFilter = this.ctx.createBiquadFilter();
    workFilter.type = 'lowpass';
    workFilter.frequency.value = 540;
    this.workMusicGain.connect(workFilter);
    workFilter.connect(this.musicGain);
    [146.83, 220].forEach((freq) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const g = this.ctx!.createGain();
      g.gain.value = 0.1;
      osc.connect(g);
      g.connect(this.workMusicGain!);
      osc.start();
      this.persistentSources.push(osc);
    });

    // 7. Tension Low Drone + Rhythmic Pulse
    this.tensionDroneGain = this.ctx.createGain();
    this.tensionDroneGain.gain.value = 0;
    this.tensionDroneGain.connect(this.musicGain);
    const tensionOsc = this.ctx.createOscillator();
    tensionOsc.type = 'sawtooth';
    tensionOsc.frequency.value = 55;
    const tensionLp = this.ctx.createBiquadFilter();
    tensionLp.type = 'lowpass';
    tensionLp.frequency.value = 140;
    tensionOsc.connect(tensionLp);
    tensionLp.connect(this.tensionDroneGain);
    tensionOsc.start();
    this.persistentSources.push(tensionOsc);

    this.tensionPulseGain = this.ctx.createGain();
    this.tensionPulseGain.gain.value = 0;
    this.tensionPulseGain.connect(this.musicGain);
    const pulseOsc = this.ctx.createOscillator();
    pulseOsc.type = 'triangle';
    pulseOsc.frequency.value = 82.41;
    const pulseFilter = this.ctx.createBiquadFilter();
    pulseFilter.type = 'lowpass';
    pulseFilter.frequency.value = 210;
    pulseOsc.connect(pulseFilter);
    pulseFilter.connect(this.tensionPulseGain);
    pulseOsc.start();
    this.persistentSources.push(pulseOsc);

    // 8. Rare Mystery / Horror Resonance Drone (detuned room resonance)
    this.horrorDroneGain = this.ctx.createGain();
    this.horrorDroneGain.gain.value = 0;
    this.horrorDroneGain.connect(this.musicGain);
    [61.74, 63.1].forEach((freq) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = this.ctx!.createGain();
      g.gain.value = 0.22;
      osc.connect(g);
      g.connect(this.horrorDroneGain!);
      osc.start();
      this.persistentSources.push(osc);
    });
  }

  public updateAdaptiveState(
    dt: number,
    snapshot: AudioDirectorSnapshot,
    typingStaffCount: number,
    weatherCondition: string,
  ): void {
    const prevMood = this.currentMood;
    this.currentMood = snapshot.mood;

    if (!this.ctx || this.ctx.state !== 'running' || this.disposed) return;

    const now = this.ctx.currentTime;
    const duck = snapshot.duckingFactor;
    const t = snapshot.layerTargets;
    const env = snapshot.environmentModifiers;

    // Crossfade music + ambience buses cleanly with gradual time constants
    if (this.ambienceGain) {
      const ambTarget = this.settings.ambienceVolume * 0.34 * (0.65 + 0.35 * duck);
      this.ambienceGain.gain.setTargetAtTime(ambTarget, now, 0.45);
    }
    if (this.musicGain) {
      const musTarget = this.settings.musicVolume * 0.26 * duck;
      this.musicGain.gain.setTargetAtTime(musTarget, now, 0.65);
    }

    if (this.rainGain && this.rainFilter) {
      this.rainGain.gain.setTargetAtTime(t.rain, now, 0.55);
      this.rainFilter.frequency.setTargetAtTime(
        1100 + env.nearWindowFactor * 550,
        now,
        0.55,
      );
    }
    if (this.windGain) {
      this.windGain.gain.setTargetAtTime(t.wind, now, 0.65);
    }
    if (this.roomToneGain) {
      this.roomToneGain.gain.setTargetAtTime(t.officeRoomTone, now, 0.8);
    }
    if (this.hvacFilter && this.hvacGain) {
      const baseFreq = env.nearServerFactor > 0.7 ? 510 : 320;
      const faultJitter = env.hvacFault ? Math.sin(now * 9) * 55 : 0;
      this.hvacFilter.frequency.setTargetAtTime(baseFreq + faultJitter, now, 0.35);
      this.hvacGain.gain.setTargetAtTime(
        Math.max(0.12, Math.max(t.hvac, t.serverHum * 0.75)),
        now,
        0.4,
      );
    }

    // Smooth cinematic crossfades between music/atmosphere layers (no restarts)
    if (this.padGain) this.padGain.gain.setTargetAtTime(t.pad, now, 1.1);
    if (this.workMusicGain) this.workMusicGain.gain.setTargetAtTime(t.music, now, 1.1);
    if (this.tensionDroneGain) this.tensionDroneGain.gain.setTargetAtTime(t.tensionDrone, now, 0.9);
    if (this.horrorDroneGain) this.horrorDroneGain.gain.setTargetAtTime(t.horrorDrone, now, 1.25);

    if (this.tensionPulseGain) {
      this.tensionPulsePhase += dt * (snapshot.mood === 'Critical' ? 3.8 : 2.1);
      const pulseMod = 0.5 + 0.5 * Math.sin(this.tensionPulsePhase);
      this.tensionPulseGain.gain.setTargetAtTime(t.tensionPulse * pulseMod, now, 0.12);
    }

    // Transition cue into Relief
    if (prevMood !== 'Relief' && snapshot.mood === 'Relief') {
      this.play('relief');
    }

    // Ambient keyboard chatter scaled by active typing staff & occupancy
    if (
      typingStaffCount > 0 &&
      snapshot.mood !== 'Horror' &&
      !this.settings.muted &&
      this.settings.ambienceVolume > 0.05 &&
      this.ambienceGain
    ) {
      this.chatterCooldown -= dt * (0.8 + typingStaffCount * 0.45);
      if (this.chatterCooldown <= 0) {
        this.chatterCooldown = 1.6 + Math.random() * 2.8;
        this.spawnShortTone(920 + Math.random() * 480, 340, 0.025, 0.032, 'triangle', this.ambienceGain);
      }
    }

    // Environmental thunder rumble during Thunderstorm
    if (
      weatherCondition === 'Thunderstorm' &&
      this.settings.environmentalAudioEnabled &&
      !this.settings.muted
    ) {
      this.thunderCooldown -= dt;
      if (this.thunderCooldown <= 0) {
        this.thunderCooldown = 18 + Math.random() * 14;
        this.play('thunder');
      }
    }

    // Fire alarm pulse override during active fire alarm event
    if (env.fireAlarm && !this.settings.muted) {
      this.alarmCooldown -= dt;
      if (this.alarmCooldown <= 0) {
        this.alarmCooldown = 4.2;
        this.play('alarm');
      }
    } else {
      this.alarmCooldown = 0;
    }

    // Subtle sparse horror cues during Horror mood (never jumpscares)
    if (
      snapshot.mood === 'Horror' &&
      this.settings.paranormalEventsEnabled &&
      this.settings.horrorIntensity > 0.15 &&
      !this.settings.muted
    ) {
      this.horrorCueCooldown -= dt;
      if (this.horrorCueCooldown <= 0) {
        this.horrorCueCooldown = 12 + Math.random() * 10;
        this.play(Math.random() < 0.5 ? 'distant_footsteps' : 'eerie_static');
      }
    }
  }

  /** Backward-compatible helper delegating to basic ambience params */
  public updateAmbience(
    dt: number,
    weatherIntensity: number,
    typingStaffCount: number,
    windStrength = 0.2,
    inServerVault = false,
  ): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (this.rainGain) this.rainGain.gain.setTargetAtTime(Math.max(0.02, weatherIntensity * 0.55), now, 0.4);
    if (this.windGain) this.windGain.gain.setTargetAtTime(Math.max(0.015, windStrength * 0.28), now, 0.5);
    if (this.hvacFilter && this.hvacGain) {
      this.hvacFilter.frequency.setTargetAtTime(inServerVault ? 520 : 320, now, 0.35);
      this.hvacGain.gain.setTargetAtTime(inServerVault ? 0.92 : 0.72, now, 0.35);
    }
    if (typingStaffCount > 0 && !this.settings.muted && this.settings.ambienceVolume > 0.05 && this.ambienceGain) {
      this.chatterCooldown -= dt * (0.8 + typingStaffCount * 0.45);
      if (this.chatterCooldown <= 0) {
        this.chatterCooldown = 1.6 + Math.random() * 2.8;
        this.spawnShortTone(920 + Math.random() * 480, 340, 0.025, 0.035, 'triangle', this.ambienceGain);
      }
    }
  }

  public playEventCue(cue: AudioCueKind): void {
    if (cue === 'none') return;
    this.play(cue);
  }

  private spawnShortTone(
    startFreq: number,
    endFreq: number,
    durationSec: number,
    peakGain: number,
    wave: OscillatorType,
    destination: AudioNode,
  ): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + durationSec);
    }
    gain.gain.setValueAtTime(peakGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  }

  public play(effect: SoundEffectType): void {
    if (this.settings.muted || !this.ctx || !this.sfxGain || this.disposed) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;

    switch (effect) {
      case 'footstep': {
        this.footstepAlt = !this.footstepAlt;
        const baseFreq = this.footstepAlt ? 95 : 86;
        const pitchJitter = 1 + (Math.random() - 0.5) * 0.14;
        this.spawnShortTone(baseFreq * pitchJitter, 42, 0.065, 0.14, 'triangle', this.sfxGain);
        break;
      }

      case 'click': {
        this.spawnShortTone(520, 280, 0.045, 0.16, 'sine', this.sfxGain);
        break;
      }

      case 'dialogue': {
        this.spawnShortTone(380, 470, 0.065, 0.13, 'sine', this.sfxGain);
        break;
      }

      case 'door':
      case 'chime': {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(effect === 'chime' ? 740 : 880, now);
        osc.frequency.setValueAtTime(effect === 'chime' ? 990 : 1180, now + 0.07);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.onended = () => {
          osc.disconnect();
          gain.disconnect();
        };
        osc.start(now);
        osc.stop(now + 0.17);
        break;
      }

      case 'archive': {
        this.spawnShortTone(220, 310, 0.09, 0.14, 'triangle', this.sfxGain);
        break;
      }

      case 'workstation': {
        [330, 495].forEach((freq, idx) => {
          if (!this.ctx || !this.sfxGain) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          const t = now + idx * 0.08;
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.15, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
          osc.connect(gain);
          gain.connect(this.sfxGain);
          osc.onended = () => {
            osc.disconnect();
            gain.disconnect();
          };
          osc.start(t);
          osc.stop(t + 0.19);
        });
        break;
      }

      case 'stand': {
        this.spawnShortTone(260, 160, 0.12, 0.12, 'sine', this.sfxGain);
        break;
      }

      case 'coffee':
      case 'tea':
      case 'water': {
        const len = Math.floor(this.ctx.sampleRate * 0.35);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = effect === 'coffee' ? 1200 : effect === 'tea' ? 1500 : 1850;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        src.onended = () => {
          src.disconnect();
          filter.disconnect();
          gain.disconnect();
        };
        src.start(now);
        break;
      }

      case 'snack':
      case 'restroom': {
        this.spawnShortTone(
          effect === 'snack' ? 410 : 190,
          effect === 'snack' ? 540 : 120,
          0.14,
          0.15,
          'triangle',
          this.sfxGain,
        );
        break;
      }

      case 'alarm': {
        [660, 880].forEach((freq, idx) => {
          if (!this.ctx || !this.sfxGain) return;
          const t = now + idx * 0.14;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.11, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
          osc.connect(gain);
          gain.connect(this.sfxGain);
          osc.onended = () => {
            osc.disconnect();
            gain.disconnect();
          };
          osc.start(t);
          osc.stop(t + 0.13);
        });
        break;
      }

      case 'power_dip': {
        this.spawnShortTone(180, 48, 0.45, 0.18, 'sawtooth', this.sfxGain);
        break;
      }

      case 'hvac_rattle': {
        this.spawnShortTone(145, 92, 0.25, 0.11, 'triangle', this.sfxGain);
        break;
      }

      case 'thunder': {
        const len = Math.floor(this.ctx.sampleRate * 1.4);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) {
          const env = Math.sin((i / len) * Math.PI);
          last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04;
          ch[i] = last * 3.0 * env;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 180;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.002, now + 1.38);
        src.connect(lp);
        lp.connect(gain);
        gain.connect(this.sfxGain);
        src.onended = () => {
          src.disconnect();
          lp.disconnect();
          gain.disconnect();
        };
        src.start(now);
        break;
      }

      case 'eerie_static': {
        if (!this.settings.paranormalEventsEnabled) break;
        const scale = Math.max(0.1, this.settings.horrorIntensity);
        const len = Math.floor(this.ctx.sampleRate * 0.45);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = (Math.random() * 2 - 1) * 0.25 * Math.sin((i / len) * Math.PI);
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1950;
        bp.Q.value = 3.2;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.08 * scale, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
        src.connect(bp);
        bp.connect(gain);
        gain.connect(this.sfxGain);
        src.onended = () => {
          src.disconnect();
          bp.disconnect();
          gain.disconnect();
        };
        src.start(now);
        break;
      }

      case 'distant_footsteps': {
        if (!this.settings.paranormalEventsEnabled) break;
        const scale = Math.max(0.1, this.settings.horrorIntensity);
        [0, 0.48, 0.96].forEach((offset) => {
          if (!this.ctx || !this.sfxGain) return;
          const t = now + offset;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(72, t);
          osc.frequency.exponentialRampToValueAtTime(36, t + 0.08);
          gain.gain.setValueAtTime(0.065 * scale, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
          osc.connect(gain);
          gain.connect(this.sfxGain);
          osc.onended = () => {
            osc.disconnect();
            gain.disconnect();
          };
          osc.start(t);
          osc.stop(t + 0.1);
        });
        break;
      }

      case 'relief': {
        [220, 277.18, 329.63].forEach((freq, idx) => {
          if (!this.ctx || !this.sfxGain) return;
          const t = now + idx * 0.09;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.08, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
          osc.connect(gain);
          gain.connect(this.sfxGain);
          osc.onended = () => {
            osc.disconnect();
            gain.disconnect();
          };
          osc.start(t);
          osc.stop(t + 0.44);
        });
        break;
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    for (const src of this.persistentSources) {
      try {
        src.stop();
      } catch {
        // Ignore already-stopped source
      }
      try {
        src.disconnect();
      } catch {
        // Ignore
      }
    }
    this.persistentSources = [];
    this.loopsStarted = false;
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
