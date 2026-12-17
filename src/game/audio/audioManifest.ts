export interface AudioAssetManifestEntry {
  id: string;
  filenameOrNode: string;
  category: 'Ambience' | 'Music' | 'Tension' | 'Horror' | 'SFX' | 'Environmental';
  usage: string;
  durationOrMode: string;
  sourceAndLicense: string;
}

/**
 * NIGHTWATCH Phase 10 Audio Asset & Procedural Synthesis Manifest.
 * All audio is generated 100% locally via Web Audio synthesis (zero copyrighted external files).
 */
export const NIGHTWATCH_AUDIO_MANIFEST: readonly AudioAssetManifestEntry[] = [
  {
    id: 'amb_hvac_bed',
    filenameOrNode: 'procedural://brown-noise-lowpass-hvac',
    category: 'Ambience',
    usage: 'Continuous 4th-floor HVAC ventilation & Server Vault hum with fault pitch modulation',
    durationOrMode: 'Continuous seamless 2.0s procedural buffer loop',
    sourceAndLicense: 'Original Web Audio Synthesis (Project Native)',
  },
  {
    id: 'amb_room_tone',
    filenameOrNode: 'procedural://pink-noise-room-tone',
    category: 'Ambience',
    usage: 'Subtle office room tone scaled by floor occupancy & suppressed during Horror states',
    durationOrMode: 'Continuous seamless 2.0s procedural buffer loop',
    sourceAndLicense: 'Original Web Audio Synthesis (Project Native)',
  },
  {
    id: 'env_rain_glass',
    filenameOrNode: 'procedural://bandpass-rain-wash',
    category: 'Environmental',
    usage: 'Exterior rain against windows, dynamically louder near North Corridor glass',
    durationOrMode: 'Continuous seamless 2.0s procedural buffer loop',
    sourceAndLicense: 'Original Web Audio Synthesis (Project Native)',
  },
  {
    id: 'env_wind_gust',
    filenameOrNode: 'procedural://modulated-wind-bandpass',
    category: 'Environmental',
    usage: 'Harbor wind gusts modulated by live weather windStrength',
    durationOrMode: 'Continuous seamless 2.0s procedural buffer loop',
    sourceAndLicense: 'Original Web Audio Synthesis (Project Native)',
  },
  {
    id: 'env_thunder_rumble',
    filenameOrNode: 'procedural://sub-thunder-envelope',
    category: 'Environmental',
    usage: 'Low-frequency distant thunder during Thunderstorm weather',
    durationOrMode: 'One-shot 1.8s envelope (throttled)',
    sourceAndLicense: 'Original Web Audio Synthesis (Project Native)',
  },
  {
    id: 'mus_calm_pad',
    filenameOrNode: 'procedural://warm-sine-triad-pad',
    category: 'Music',
    usage: 'Peaceful ambient electronic pad for Calm and Relief states',
    durationOrMode: 'Continuous crossfaded oscillator triad (A2/E3/B3)',
    sourceAndLicense: 'Original Web Audio Synthesis (Project Native)',
  },
  {
    id: 'mus_work_bed',
    filenameOrNode: 'procedural://subtle-work-pulse-synth',
    category: 'Music',
    usage: 'Unobtrusive electronic focus bed for Normal and Busy SOC operations',
    durationOrMode: 'Continuous crossfaded low-pass oscillator layer',
    sourceAndLicense: 'Original Web Audio Synthesis (Project Native)',
  },
  {
    id: 'ten_low_drone',
    filenameOrNode: 'procedural://sub-tension-drone-and-pulse',
    category: 'Tension',
    usage: 'Low-frequency drone and restrained pulse for Tension and Critical incidents',
    durationOrMode: 'Continuous crossfaded sub-bass + LFO pulse',
    sourceAndLicense: 'Original Web Audio Synthesis (Project Native)',
  },
  {
    id: 'hor_eerie_resonance',
    filenameOrNode: 'procedural://detuned-room-resonance-drone',
    category: 'Horror',
    usage: 'Sparse unsettling resonance for rare Mystery/Horror paranormal events only',
    durationOrMode: 'Continuous crossfaded detuned sine drone + throttled whispers/static',
    sourceAndLicense: 'Original Web Audio Synthesis (Project Native)',
  },
  {
    id: 'sfx_ui_and_office',
    filenameOrNode: 'procedural://interaction-sfx-bank',
    category: 'SFX',
    usage: 'Footsteps, clicks, beverage pours, chimes, fire alarm pulse, power dip, relief cue',
    durationOrMode: 'One-shot synthesized envelopes with node auto-disconnect',
    sourceAndLicense: 'Original Web Audio Synthesis (Project Native)',
  },
];
