export type GamePhase = 'title' | 'playing' | 'paused';
export type PlayMode = 'office' | 'soc';

export type RoomId =
  | 'soc_floor'
  | 'corridor'
  | 'pantry'
  | 'meeting_room'
  | 'server_room'
  | 'executive_suite'
  | 'archive_lounge';

export type ShiftType = 'Day' | 'Evening' | 'Night';

export type WeatherCondition =
  | 'Clear'
  | 'Overcast'
  | 'Harbor Fog'
  | 'Light Rain'
  | 'Heavy Rain'
  | 'Thunderstorm';

export interface WeatherState {
  condition: WeatherCondition;
  intensity: number; // 0..1 precipitation/cloud intensity
  nextChangeTotalMinutes: number;
  windStrength: number; // 0..1
  temperatureC: number;
}

export interface SimulationClock {
  day: number;
  /** Minutes elapsed within the current day [0, 1440) */
  minuteOfDay: number;
  /** Total elapsed simulation minutes since career start */
  totalMinutes: number;
  paused: boolean;
  /** 1 = normal (1 sim minute per 2 real seconds), 2 = 2x, 5 = 5x */
  speedMultiplier: 1 | 2 | 5;
}

export interface PlayerNeeds {
  /** 100 = well rested, 0 = exhausted */
  energy: number;
  /** 0 = full, 100 = starving */
  hunger: number;
  /** 0 = hydrated, 100 = dehydrated */
  thirst: number;
  /** 0 = comfortable, 100 = urgent restroom need */
  bladder: number;
  /** 100 = sharp, 0 = unfocused */
  focus: number;
  /** 0 = calm, 100 = overwhelmed */
  stress: number;
  /** 100 = positive, 0 = miserable */
  mood: number;
  /** 0 = none, 100 = over-caffeinated */
  caffeine: number;
}

export type CharacterAnimState =
  | 'idle'
  | 'walk'
  | 'brisk_walk'
  | 'sitting'
  | 'typing'
  | 'drink'
  | 'eat'
  | 'brew'
  | 'inspect'
  | 'talk'
  | 'rest';

export interface Vec2 {
  x: number;
  z: number;
}

export interface PlayerState {
  name: string;
  roleTitle: string;
  position: Vec2;
  /** Facing angle in radians (0 = +Z, Math.PI = -Z) */
  facing: number;
  animState: CharacterAnimState;
  currentRoom: RoomId;
  seatedAtId: string | null;
  needs: PlayerNeeds;
  caffeineCoffeesToday: number;
  shiftsCompleted: number;
}

export type NpcActivityState =
  | 'off_duty'
  | 'arriving'
  | 'departing'
  | 'working'
  | 'walking_to_coffee'
  | 'making_coffee'
  | 'walking_to_water'
  | 'drinking_water'
  | 'walking_to_snack'
  | 'eating_snack'
  | 'walking_to_restroom'
  | 'using_restroom'
  | 'walking_to_meeting'
  | 'in_meeting'
  | 'walking_to_server'
  | 'checking_servers'
  | 'walking_to_window'
  | 'observing_window'
  | 'walking_to_desk';

export interface NpcState {
  id: string;
  name: string;
  role: string;
  department: string;
  /** Shift window in minutes [0..1440), supports overnight wrap when end < start */
  shiftStartMinute: number;
  shiftEndMinute: number;
  onDuty: boolean;
  position: Vec2;
  facing: number;
  animState: CharacterAnimState;
  activity: NpcActivityState;
  stateTimerSeconds: number;
  path: Vec2[];
  pathIndex: number;
  deskPosition: Vec2;
  deskFacing: number;
  deskLabel: string;
  coffeeCount: number;
  trust: number;
  lastRemark: string;
  paletteKey: 'marcus' | 'elena' | 'devon' | 'priya';
  relationshipTier?: 'acquaintance' | 'teammate' | 'confidant' | 'close';
  romanceOptIn?: 'none' | 'open' | 'declined';
  romanceStage?: 'none' | 'interested' | 'dating';
  interactionMemories?: string[];
  lastSocialCheckinMinute?: number;
}

export interface AABBCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  blocksMovement: boolean;
}

export interface CameraZone {
  id: RoomId;
  label: string;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  cameraPosition: { x: number; y: number; z: number };
  lookAt: { x: number; y: number; z: number };
  followFactor: number;
}

export type InteractionType =
  | 'workstation'
  | 'coffee_machine'
  | 'tea_station'
  | 'water_dispenser'
  | 'pantry_snack'
  | 'restroom_door'
  | 'break_sofa'
  | 'whiteboard'
  | 'supervisor_desk'
  | 'meeting_table'
  | 'server_terminal'
  | 'window_view'
  | 'entrance_desk'
  | 'executive_terminal'
  | 'archive_cabinet'
  | 'npc_talk';

export interface InteractiveObjectDef {
  id: string;
  type: InteractionType;
  displayName: string;
  promptLabel: string;
  position: Vec2;
  range: number;
  /** Optional standing/approach position */
  usePosition?: Vec2;
  useFacing?: number;
  timeCostMinutes: number;
}

export type AlertSeverity = 'Low' | 'Medium' | 'High' | 'Critical';
export type AlertStatus = 'New' | 'In Progress' | 'Escalated' | 'Closed';

export interface Phase1Alert {
  id: string;
  timestamp: string;
  title: string;
  source: string;
  assetName: string;
  severity: AlertSeverity;
  status: AlertStatus;
  summary: string;
  recommendedAction: string;
  analystNote: string;
}

export interface GraphicsSettings {
  renderScale: 0.5 | 0.75 | 1;
  fpsCap: 30 | 60 | 0;
  shadowsEnabled: boolean;
  retroPixelation: boolean;
  crtScanlines: boolean;
  reducedMotion: boolean;
  cameraShake: boolean;
}

export interface AudioSettings {
  muted: boolean;
  masterVolume: number;
  musicVolume: number;
  ambienceVolume: number;
  sfxVolume: number;
  adaptiveAudioEnabled: boolean;
  environmentalAudioEnabled: boolean;
  paranormalEventsEnabled: boolean;
  horrorIntensity: number;
}

export interface GameSettings {
  graphics: GraphicsSettings;
  audio: AudioSettings;
  needReminders: boolean;
  highContrastHud: boolean;
  uiTextScale: 'normal' | 'large';
  ambientAudioCaptions: boolean;
}

export interface RetentionLimits {
  maxTelemetryEvents: number;
  maxClosedAlerts: number;
  maxClosedIncidents: number;
  maxPastCompletedCalendarEntries: number;
  maxHandovers: number;
  maxConsequenceLog: number;
  maxReviews: number;
  maxMessages: number;
  shiftScenarioKeyWindow: number;
  maxAtmosphereEventLog: number;
  maxAtmosphereTriggeredIds: number;
  maxAuthLog: number;
  maxChatMessages: number;
  maxVirtualFiles: number;
  maxTickets: number;
}

export const DEFAULT_RETENTION_LIMITS: RetentionLimits = {
  maxTelemetryEvents: 180,
  maxClosedAlerts: 60,
  maxClosedIncidents: 40,
  maxPastCompletedCalendarEntries: 24,
  maxHandovers: 30,
  maxConsequenceLog: 60,
  maxReviews: 30,
  maxMessages: 40,
  shiftScenarioKeyWindow: 3,
  maxAtmosphereEventLog: 30,
  maxAtmosphereTriggeredIds: 80,
  maxAuthLog: 50,
  maxChatMessages: 60,
  maxVirtualFiles: 45,
  maxTickets: 35,
};

export interface SaveSlotMetadata {
  slotId: string;
  label: string;
  savedAtIso: string;
  day: number;
  minuteOfDay: number;
  playerName: string;
  roleTitle: string;
  currentRoom: RoomId;
}

import type { AtmosphereState } from './atmosphere/types';
import type { CareerState } from './career/types';
import type { DesktopState } from './desktop/types';
import type { EndgameState } from './endgame/types';
import type { EventDirectorState } from './events/types';
import type { OperationsState } from './operations/types';
import type { SocState } from './soc/types';
import type { SpecializationsState } from './specializations/types';

export interface SaveGameV1 {
  schemaVersion: 1;
  slotId: string;
  label: string;
  savedAtIso: string;
  seed: number;
  clock: SimulationClock;
  player: PlayerState;
  npc: NpcState;
  alerts: Phase1Alert[];
  settings: GameSettings;
}

export interface SaveGameV2 {
  schemaVersion: 2;
  slotId: string;
  label: string;
  savedAtIso: string;
  seed: number;
  clock: SimulationClock;
  player: PlayerState;
  npc: NpcState;
  soc: SocState;
  settings: GameSettings;
}

export interface SaveGameV3 {
  schemaVersion: 3;
  slotId: string;
  label: string;
  savedAtIso: string;
  seed: number;
  clock: SimulationClock;
  weather: WeatherState;
  player: PlayerState;
  npcs: NpcState[];
  soc: SocState;
  settings: GameSettings;
}

export interface SaveGameV4 {
  schemaVersion: 4;
  slotId: string;
  label: string;
  savedAtIso: string;
  seed: number;
  clock: SimulationClock;
  weather: WeatherState;
  player: PlayerState;
  npcs: NpcState[];
  soc: SocState;
  settings: GameSettings;
}

export interface SaveGameV5 {
  schemaVersion: 5;
  slotId: string;
  label: string;
  savedAtIso: string;
  seed: number;
  clock: SimulationClock;
  weather: WeatherState;
  player: PlayerState;
  npcs: NpcState[];
  soc: SocState;
  career: CareerState;
  settings: GameSettings;
}

export interface SaveGameV6 {
  schemaVersion: 6;
  slotId: string;
  label: string;
  savedAtIso: string;
  seed: number;
  clock: SimulationClock;
  weather: WeatherState;
  player: PlayerState;
  npcs: NpcState[];
  soc: SocState;
  career: CareerState;
  operations: OperationsState;
  settings: GameSettings;
}

export interface SaveGameV7 {
  schemaVersion: 7;
  slotId: string;
  label: string;
  savedAtIso: string;
  seed: number;
  clock: SimulationClock;
  weather: WeatherState;
  player: PlayerState;
  npcs: NpcState[];
  soc: SocState;
  career: CareerState;
  operations: OperationsState;
  specializations: SpecializationsState;
  settings: GameSettings;
}

export interface SaveGameV8 {
  schemaVersion: 8;
  slotId: string;
  label: string;
  savedAtIso: string;
  seed: number;
  clock: SimulationClock;
  weather: WeatherState;
  player: PlayerState;
  npcs: NpcState[];
  soc: SocState;
  career: CareerState;
  operations: OperationsState;
  specializations: SpecializationsState;
  endgame: EndgameState;
  settings: GameSettings;
}

export interface SaveGameV9 {
  schemaVersion: 9;
  slotId: string;
  label: string;
  savedAtIso: string;
  seed: number;
  clock: SimulationClock;
  weather: WeatherState;
  player: PlayerState;
  npcs: NpcState[];
  soc: SocState;
  career: CareerState;
  operations: OperationsState;
  specializations: SpecializationsState;
  endgame: EndgameState;
  atmosphere: AtmosphereState;
  settings: GameSettings;
}

export interface SaveGameV10 {
  schemaVersion: 10;
  slotId: string;
  label: string;
  savedAtIso: string;
  seed: number;
  clock: SimulationClock;
  weather: WeatherState;
  player: PlayerState;
  npcs: NpcState[];
  soc: SocState;
  career: CareerState;
  desktop: DesktopState;
  operations: OperationsState;
  specializations: SpecializationsState;
  endgame: EndgameState;
  atmosphere: AtmosphereState;
  events?: EventDirectorState;
  settings: GameSettings;
}

export type SaveGame = SaveGameV10;

export interface DialogueChoice {
  id: string;
  label: string;
  trustDelta: number;
  stressDelta: number;
  moodDelta: number;
  replyText: string;
  romanceAction?: 'opt_in' | 'decline' | 'date_progress';
  memoryNote?: string;
}

export interface ActiveDialogue {
  npcId: string;
  speaker: string;
  role: string;
  activitySummary: string;
  trust: number;
  text: string;
  choices: DialogueChoice[];
}

export interface FeedbackBanner {
  id: number;
  text: string;
  tone: 'info' | 'warning' | 'positive';
  expiresAtMs: number;
}
