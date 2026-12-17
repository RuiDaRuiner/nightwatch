import { AudioSettings } from '../types';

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
  | 'dialogue';

/**
 * 100% procedural Web Audio synthesizer for layered office ambience & interaction SFX.
 * Includes HVAC hum, weather-driven rain & wind wash, vault hum modulation, and office keyboard activity.
 */
export class OfficeAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private hvacGain: GainNode | null = null;
  private hvacFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private hvacRunning = false;
  private settings: AudioSettings;
  private footstepAlt = false;
  private chatterCooldown = 2.0;

  constructor(initialSettings: AudioSettings) {
    this.settings = initialSettings;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.ambienceGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applySettings(this.settings);
      this.startAmbienceLoop();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  public applySettings(settings: AudioSettings): void {
    this.settings = settings;
    if (!this.ctx || !this.masterGain || !this.ambienceGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const master = settings.muted ? 0 : settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.05);
    this.ambienceGain.gain.setTargetAtTime(settings.ambienceVolume * 0.28, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume * 0.55, now, 0.05);
  }

  private startAmbienceLoop(): void {
    if (!this.ctx || !this.ambienceGain || this.hvacRunning) return;
    this.hvacRunning = true;

    const bufferSize = this.ctx.sampleRate * 2;
    const brownBuf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const brownData = brownBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      brownData[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = brownData[i];
      brownData[i] *= 2.4;
    }

    // Layer 1: Constant low HVAC / Server Vault hum
    const hvacSource = this.ctx.createBufferSource();
    hvacSource.buffer = brownBuf;
    hvacSource.loop = true;

    this.hvacFilter = this.ctx.createBiquadFilter();
    this.hvacFilter.type = 'lowpass';
    this.hvacFilter.frequency.value = 320;

    this.hvacGain = this.ctx.createGain();
    this.hvacGain.gain.value = 0.72;

    hvacSource.connect(this.hvacFilter);
    this.hvacFilter.connect(this.hvacGain);
    this.hvacGain.connect(this.ambienceGain);
    hvacSource.start();

    // Layer 2: Exterior weather rain wash (modulated dynamically by rain intensity)
    const rainBuf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const rainData = rainBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      rainData[i] = (Math.random() * 2 - 1) * 0.45;
    }

    const rainSource = this.ctx.createBufferSource();
    rainSource.buffer = rainBuf;
    rainSource.loop = true;

    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1450;
    rainFilter.Q.value = 0.7;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.06;

    rainSource.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.ambienceGain);
    rainSource.start();

    // Layer 4: Exterior wind gust wash (modulated by weather wind strength)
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
  }

  public updateAmbience(
    dt: number,
    weatherIntensity: number,
    typingStaffCount: number,
    windStrength = 0.2,
    inServerVault = false,
  ): void {
    if (!this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    if (this.rainGain) {
      const targetRain = Math.max(0.02, weatherIntensity * 0.55);
      this.rainGain.gain.setTargetAtTime(targetRain, now, 0.4);
    }

    if (this.windGain) {
      const targetWind = Math.max(0.015, windStrength * 0.28);
      this.windGain.gain.setTargetAtTime(targetWind, now, 0.5);
    }

    if (this.hvacFilter && this.hvacGain) {
      this.hvacFilter.frequency.setTargetAtTime(inServerVault ? 520 : 320, now, 0.35);
      this.hvacGain.gain.setTargetAtTime(inServerVault ? 0.92 : 0.72, now, 0.35);
    }

    // Layer 3: Subtle ambient keyboard activity ticks scaled by active staff on the floor
    if (typingStaffCount > 0 && !this.settings.muted && this.settings.ambienceVolume > 0.05 && this.ambienceGain) {
      this.chatterCooldown -= dt * (0.8 + typingStaffCount * 0.45);
      if (this.chatterCooldown <= 0) {
        this.chatterCooldown = 1.6 + Math.random() * 2.8;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(920 + Math.random() * 480, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.022);
        gain.gain.setValueAtTime(0.035, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
        osc.connect(gain);
        gain.connect(this.ambienceGain);
        osc.start(now);
        osc.stop(now + 0.03);
      }
    }
  }

  public play(effect: SoundEffectType): void {
    if (this.settings.muted || !this.ctx || !this.sfxGain) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;

    switch (effect) {
      case 'footstep': {
        this.footstepAlt = !this.footstepAlt;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const baseFreq = this.footstepAlt ? 95 : 86;
        const pitchJitter = 1 + (Math.random() - 0.5) * 0.14;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(baseFreq * pitchJitter, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.065);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.075);
        break;
      }

      case 'click': {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(280, now + 0.045);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.055);
        break;
      }

      case 'dialogue': {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(380, now);
        osc.frequency.exponentialRampToValueAtTime(470, now + 0.065);
        gain.gain.setValueAtTime(0.13, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.085);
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
        osc.start(now);
        osc.stop(now + 0.17);
        break;
      }

      case 'archive': {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(310, now + 0.09);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.12);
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
          osc.start(t);
          osc.stop(t + 0.19);
        });
        break;
      }

      case 'stand': {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(160, now + 0.12);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.14);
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
        src.start(now);
        break;
      }

      case 'snack':
      case 'restroom': {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(effect === 'snack' ? 410 : 190, now);
        osc.frequency.exponentialRampToValueAtTime(effect === 'snack' ? 540 : 120, now + 0.14);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.17);
        break;
      }
    }
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
