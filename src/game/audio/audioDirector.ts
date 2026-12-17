import { EventDirectorState } from '../events/types';
import { SocState } from '../soc/types';
import { AudioSettings, GamePhase, NpcState, PlayMode, RoomId, WeatherState } from '../types';

export type AudioMoodState =
  | 'Calm'
  | 'Normal'
  | 'Busy'
  | 'Tension'
  | 'Critical'
  | 'Mystery'
  | 'Horror'
  | 'Relief';

export interface AudioLayerTargets {
  pad: number;
  music: number;
  tensionDrone: number;
  tensionPulse: number;
  horrorDrone: number;
  officeRoomTone: number;
  rain: number;
  wind: number;
  serverHum: number;
  hvac: number;
  alarm: number;
}

export interface AudioEnvironmentModifiers {
  nearWindowFactor: number;
  nearServerFactor: number;
  occupancyFactor: number;
  hvacFault: boolean;
  fireAlarm: boolean;
  powerOutage: boolean;
}

export interface AudioDirectorSnapshot {
  mood: AudioMoodState;
  previousMood: AudioMoodState;
  duckingActive: boolean;
  duckingFactor: number;
  layerTargets: AudioLayerTargets;
  environmentModifiers: AudioEnvironmentModifiers;
}

export interface AudioDirectorInput {
  phase: GamePhase;
  playMode: PlayMode;
  totalMinutes: number;
  playerRoom: RoomId;
  weather: WeatherState;
  npcs: NpcState[];
  soc: SocState;
  events: EventDirectorState;
  settings: AudioSettings;
  dialogueOpen: boolean;
  hasWarningBanner: boolean;
  previousMood?: AudioMoodState;
}

export function evaluateAudioDirector(input: AudioDirectorInput): AudioDirectorSnapshot {
  const previousMood = input.previousMood ?? 'Calm';
  const totalMinutes = input.totalMinutes;
  const eff = input.events.activeEffects;

  const fireAlarm = eff.fireAlarmUntilMin > totalMinutes;
  const powerOutage = eff.powerOutageUntilMin > totalMinutes;
  const hvacFault = eff.hvacMalfunctionUntilMin > totalMinutes;
  const paranormalSurge = eff.paranormalAnomalyUntilMin > totalMinutes;

  const onDutyCount = input.npcs.filter((n) => n.onDuty && n.activity !== 'off_duty').length;
  const occupancyFactor = Math.max(0.18, Math.min(1, onDutyCount / 4));

  const envEnabled = input.settings.environmentalAudioEnabled;
  const nearWindowFactor = envEnabled
    ? input.playerRoom === 'corridor'
      ? 1.0
      : input.playerRoom === 'soc_floor' || input.playerRoom === 'executive_suite'
        ? 0.55
        : 0.25
    : 0.45;

  const nearServerFactor = envEnabled
    ? input.playerRoom === 'server_room'
      ? 1.0
      : input.playerRoom === 'soc_floor'
        ? 0.45
        : 0.15
    : 0.35;

  // Evaluate active SOC & Event Director pressure
  const openAlerts = input.soc.alerts.filter((a) => a.status !== 'Closed');
  const criticalAlerts = openAlerts.filter(
    (a) => a.severity === 'Critical' || a.severity === 'High',
  ).length;
  const activeIncidents = input.soc.incidents.filter((i) => i.status !== 'Closed');
  const criticalIncidents = activeIncidents.filter((i) => i.severity === 'Critical').length;

  const activeParanormal = input.events.activeEvents.filter(
    (e) => e.isParanormal && e.discoveryStatus !== 'Resolved',
  );
  const activeMysteryNonPara = input.events.activeEvents.filter(
    (e) => !e.isParanormal && (e.category === 'Environmental' || e.category === 'SOC') && e.discoveryStatus === 'Investigating',
  );

  // Determine Audio Mood State strictly from actual game conditions (never just nighttime!)
  let mood: AudioMoodState = 'Calm';

  if (!input.settings.adaptiveAudioEnabled) {
    mood = input.playMode === 'soc' ? 'Normal' : 'Calm';
  } else if (input.phase === 'title') {
    mood = 'Calm';
  } else if (
    input.settings.paranormalEventsEnabled &&
    input.settings.horrorIntensity > 0.05 &&
    (activeParanormal.length > 0 || paranormalSurge)
  ) {
    // Only enter Horror when an actual paranormal event/anomaly is active
    const stageMax = activeParanormal.reduce((m, e) => Math.max(m, e.currentStageIndex), 1);
    mood = stageMax >= 2 || paranormalSurge ? 'Horror' : 'Mystery';
  } else if (fireAlarm || criticalIncidents > 0 || criticalAlerts >= 3) {
    mood = 'Critical';
  } else if (
    powerOutage ||
    activeIncidents.length > 0 ||
    criticalAlerts >= 2 ||
    eff.networkInstabilityUntilMin > totalMinutes
  ) {
    mood = 'Tension';
  } else if (activeMysteryNonPara.length > 0) {
    mood = 'Mystery';
  } else if (input.events.reliefUntilSimMinute > totalMinutes) {
    mood = 'Relief';
  } else if (openAlerts.length >= 3 || (input.playMode === 'soc' && openAlerts.length >= 2)) {
    mood = 'Busy';
  } else if (input.playMode === 'soc' || onDutyCount >= 2) {
    mood = 'Normal';
  } else {
    mood = 'Calm';
  }

  // Smooth layer targets per mood
  const horrorScale = input.settings.paranormalEventsEnabled ? input.settings.horrorIntensity : 0;
  let layerTargets: AudioLayerTargets = {
    pad: 0.45,
    music: 0.25,
    tensionDrone: 0,
    tensionPulse: 0,
    horrorDrone: 0,
    officeRoomTone: 0.45 * occupancyFactor,
    rain: envEnabled ? Math.max(0.02, input.weather.intensity * 0.6 * nearWindowFactor) : 0.12,
    wind: envEnabled ? Math.max(0.015, input.weather.windStrength * 0.32 * nearWindowFactor) : 0.05,
    serverHum: envEnabled ? 0.25 + nearServerFactor * 0.65 : 0.35,
    hvac: powerOutage ? 0.14 : hvacFault ? 0.85 : 0.58,
    alarm: fireAlarm ? 0.72 : 0,
  };

  switch (mood) {
    case 'Calm':
      layerTargets = {
        ...layerTargets,
        pad: 0.52,
        music: 0.2,
        tensionDrone: 0,
        tensionPulse: 0,
        horrorDrone: 0,
      };
      break;
    case 'Normal':
      layerTargets = {
        ...layerTargets,
        pad: 0.34,
        music: 0.48,
        tensionDrone: 0,
        tensionPulse: 0,
        horrorDrone: 0,
      };
      break;
    case 'Busy':
      layerTargets = {
        ...layerTargets,
        pad: 0.24,
        music: 0.62,
        tensionDrone: 0.14,
        tensionPulse: 0.1,
        horrorDrone: 0,
      };
      break;
    case 'Tension':
      layerTargets = {
        ...layerTargets,
        pad: 0.12,
        music: 0.24,
        tensionDrone: 0.58,
        tensionPulse: 0.38,
        horrorDrone: 0,
      };
      break;
    case 'Critical':
      layerTargets = {
        ...layerTargets,
        pad: 0.06,
        music: fireAlarm ? 0.05 : 0.18, // Emergency alarm overrides ordinary ambient music
        tensionDrone: 0.76,
        tensionPulse: 0.64,
        horrorDrone: 0,
      };
      break;
    case 'Mystery':
      layerTargets = {
        ...layerTargets,
        pad: 0.16,
        music: 0.12,
        tensionDrone: 0.32,
        tensionPulse: 0.08,
        horrorDrone: 0.28 * Math.max(0.35, horrorScale),
        officeRoomTone: layerTargets.officeRoomTone * 0.6,
      };
      break;
    case 'Horror':
      // Nearly silent room tone + subtle eerie drone, prioritizing anticipation over loudness
      layerTargets = {
        ...layerTargets,
        pad: 0.03,
        music: 0,
        tensionDrone: 0.18 * horrorScale,
        tensionPulse: 0,
        horrorDrone: 0.68 * horrorScale,
        officeRoomTone: layerTargets.officeRoomTone * 0.22,
        hvac: layerTargets.hvac * 0.45,
      };
      break;
    case 'Relief':
      layerTargets = {
        ...layerTargets,
        pad: 0.64,
        music: 0.32,
        tensionDrone: 0,
        tensionPulse: 0,
        horrorDrone: 0,
      };
      break;
  }

  const duckingActive = input.dialogueOpen || input.hasWarningBanner || input.phase === 'paused';
  const duckingFactor = input.phase === 'paused' ? 0.32 : duckingActive ? 0.52 : 1.0;

  return {
    mood,
    previousMood,
    duckingActive,
    duckingFactor,
    layerTargets,
    environmentModifiers: {
      nearWindowFactor,
      nearServerFactor,
      occupancyFactor,
      hvacFault,
      fireAlarm,
      powerOutage,
    },
  };
}
