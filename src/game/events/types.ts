import { ShiftType } from '../types';

export type DynamicEventCategory =
  | 'DailyOffice'
  | 'Environmental'
  | 'NPC'
  | 'SOC'
  | 'MysteryParanormal';

export type EventRarity =
  | 'Common'
  | 'Uncommon'
  | 'Rare'
  | 'Very Rare'
  | 'Legendary';

export type EventDiscoveryStatus =
  | 'Undiscovered'
  | 'Rumored'
  | 'Active'
  | 'Investigating'
  | 'Resolved'
  | 'Unexplained';

export type EnvironmentalEffectKind =
  | 'none'
  | 'power_outage'
  | 'emergency_lights'
  | 'hvac_malfunction'
  | 'fire_alarm'
  | 'network_instability'
  | 'coffee_outage'
  | 'paranormal_anomaly';

export type AudioCueKind =
  | 'none'
  | 'chime'
  | 'alarm'
  | 'power_dip'
  | 'hvac_rattle'
  | 'thunder'
  | 'eerie_static'
  | 'distant_footsteps'
  | 'relief';

export interface EventConsequenceDelta {
  reputation?: {
    socColleagues?: number;
    itOperations?: number;
    engineering?: number;
    businessUnits?: number;
    leadership?: number;
  };
  dimensions?: {
    triageJudgment?: number;
    evidenceHandling?: number;
    responseAppropriateness?: number;
    documentation?: number;
    collaboration?: number;
    businessAwareness?: number;
  };
  company?: {
    securityPosture?: number;
    stakeholderConfidence?: number;
    operationalDisruption?: number;
  };
  needs?: {
    stress?: number;
    mood?: number;
    focus?: number;
    energy?: number;
    hunger?: number;
  };
  npcTrust?: {
    npcId: string;
    delta: number;
  };
  opsMoraleDelta?: number;
  opsWorkloadDelta?: number;
  consequenceSummary: string;
  markUnexplained?: boolean;
}

export interface EventResolutionChoice {
  id: string;
  label: string;
  outcomeNote: string;
  consequences: EventConsequenceDelta;
}

export interface EventChainStage {
  stageIndex: number;
  title: string;
  clueSummary: string;
  /** Optional trigger token e.g. 'room:server_room', 'interact:server_terminal', 'talk:npc_marcus', 'soc_work' */
  requiredAction?: string;
  /** Minimum simulated minutes before auto-progressing (if no player action required) */
  minDelayMinutes: number;
  npcReaction?: {
    npcId: string;
    npcName: string;
    reaction: string;
  };
  choices?: EventResolutionChoice[];
}

export interface EventPrerequisites {
  minDay?: number;
  allowedShifts?: ShiftType[];
  minOnDutyNpcs?: number;
  maxOnDutyNpcs?: number;
  requiresWeather?: string[];
  minOpenAlerts?: number;
  minActiveIncidents?: number;
  minAverageWorkload?: number;
  minPlayerStress?: number;
  minReputation?: number;
  requiresEventResolved?: string;
}

export interface DynamicEventDefinition {
  id: string;
  title: string;
  category: DynamicEventCategory;
  rarity: EventRarity;
  isParanormal: boolean;
  cooldownMinutes: number;
  baseWeight: number;
  environmentalEffect: EnvironmentalEffectKind;
  effectDurationMinutes: number;
  audioCue: AudioCueKind;
  prerequisites?: EventPrerequisites;
  initialBannerText: string;
  /** Kept hidden from journal until event resolves */
  hiddenExplanation: string;
  stages: EventChainStage[];
}

export interface ActiveDynamicEvent {
  instanceId: string;
  eventId: string;
  title: string;
  category: DynamicEventCategory;
  rarity: EventRarity;
  isParanormal: boolean;
  startedDay: number;
  startedTime: string;
  startedTotalMinutes: number;
  lastStageAdvanceMinute: number;
  currentStageIndex: number;
  totalStages: number;
  discoveryStatus: EventDiscoveryStatus;
  investigationProgress: number;
  revealedNotes: string[];
  npcReactions: Array<{ npcName: string; reaction: string }>;
  consequencesApplied: string[];
  environmentalEffect: EnvironmentalEffectKind;
  awaitingPlayerChoice: boolean;
  pendingChoices: EventResolutionChoice[];
  requiredActionHint?: string;
}

export interface EventJournalEntry {
  instanceId: string;
  eventId: string;
  title: string;
  category: DynamicEventCategory;
  rarity: EventRarity;
  isParanormal: boolean;
  day: number;
  timestamp: string;
  discoveryStatus: EventDiscoveryStatus;
  investigationProgress: number;
  revealedNotes: string[];
  npcReactions: Array<{ npcName: string; reaction: string }>;
  consequences: string[];
  resolvedDay?: number;
  resolvedTime?: string;
  discoveredExplanation?: string;
}

export interface ActiveEnvironmentEffects {
  powerOutageUntilMin: number;
  emergencyLightingUntilMin: number;
  hvacMalfunctionUntilMin: number;
  fireAlarmUntilMin: number;
  coffeeOutageUntilMin: number;
  networkInstabilityUntilMin: number;
  paranormalAnomalyUntilMin: number;
}

export interface EventDirectorState {
  activeEvents: ActiveDynamicEvent[];
  journal: EventJournalEntry[];
  cooldowns: Record<string, number>;
  recentEventIds: string[];
  activeEffects: ActiveEnvironmentEffects;
  lastDirectorCheckMinute: number;
  reliefUntilSimMinute: number;
  nextInstanceSeq: number;
  totalEventsTriggered: number;
  paranormalEventsTriggered: number;
}
