import { appendConsequence, applyDimensionDelta, applyReputationDelta, clamp100 } from '../career/careerSimulation';
import { CareerState } from '../career/types';
import { clampNeed } from '../needs/needs';
import { applyNpcTrustDelta } from '../npc/npcSimulation';
import { OperationsState } from '../operations/types';
import { mulberry32 } from '../soc/socSimulation';
import { SocState } from '../soc/types';
import { formatClockTime, getShiftType } from '../time/clock';
import { NpcState, PlayerNeeds, RoomId, ShiftType, WeatherCondition } from '../types';
import { DYNAMIC_EVENT_CATALOG, RARITY_WEIGHT_MULTIPLIER } from './eventCatalog';
import {
  ActiveDynamicEvent,
  ActiveEnvironmentEffects,
  AudioCueKind,
  DynamicEventDefinition,
  EventConsequenceDelta,
  EventDirectorState,
  EventJournalEntry,
} from './types';

export const MAX_SIMULTANEOUS_EVENTS = 2;
export const MAX_EVENT_JOURNAL_ENTRIES = 80;
const DIRECTOR_CHECK_INTERVAL_MINUTES = 12;
const ANTI_REPETITION_WINDOW = 8;

export interface EventDirectorContext {
  day: number;
  minuteOfDay: number;
  totalMinutes: number;
  shiftType: ShiftType;
  weatherCondition: WeatherCondition;
  onDutyNpcCount: number;
  averageTeamWorkload: number;
  averageTeamMorale: number;
  playerStress: number;
  playerEnergy: number;
  playerRoom: RoomId;
  openAlertsCount: number;
  activeIncidentsCount: number;
  avgCompanyReputation: number;
  paranormalEventsEnabled: boolean;
  seed: number;
}

export function createDefaultEnvironmentEffects(): ActiveEnvironmentEffects {
  return {
    powerOutageUntilMin: 0,
    emergencyLightingUntilMin: 0,
    hvacMalfunctionUntilMin: 0,
    fireAlarmUntilMin: 0,
    coffeeOutageUntilMin: 0,
    networkInstabilityUntilMin: 0,
    paranormalAnomalyUntilMin: 0,
  };
}

export function createInitialEventDirectorState(): EventDirectorState {
  return {
    activeEvents: [],
    journal: [],
    cooldowns: {},
    recentEventIds: [],
    activeEffects: createDefaultEnvironmentEffects(),
    lastDirectorCheckMinute: 0,
    reliefUntilSimMinute: 0,
    nextInstanceSeq: 1,
    totalEventsTriggered: 0,
    paranormalEventsTriggered: 0,
  };
}

export function normalizeEventDirectorState(
  raw: Partial<EventDirectorState> | undefined,
): EventDirectorState {
  const base = createInitialEventDirectorState();
  if (!raw) return base;
  return {
    activeEvents: Array.isArray(raw.activeEvents) ? raw.activeEvents : [],
    journal: Array.isArray(raw.journal) ? raw.journal : [],
    cooldowns: raw.cooldowns && typeof raw.cooldowns === 'object' ? { ...raw.cooldowns } : {},
    recentEventIds: Array.isArray(raw.recentEventIds) ? [...raw.recentEventIds] : [],
    activeEffects: {
      ...createDefaultEnvironmentEffects(),
      ...(raw.activeEffects ?? {}),
    },
    lastDirectorCheckMinute: raw.lastDirectorCheckMinute ?? 0,
    reliefUntilSimMinute: raw.reliefUntilSimMinute ?? 0,
    nextInstanceSeq: raw.nextInstanceSeq ?? 1,
    totalEventsTriggered: raw.totalEventsTriggered ?? 0,
    paranormalEventsTriggered: raw.paranormalEventsTriggered ?? 0,
  };
}

export function buildEventDirectorContext(input: {
  day: number;
  minuteOfDay: number;
  totalMinutes: number;
  weatherCondition: WeatherCondition;
  npcs: NpcState[];
  operations: OperationsState;
  playerNeeds: PlayerNeeds;
  playerRoom: RoomId;
  soc: SocState;
  career: CareerState;
  paranormalEventsEnabled: boolean;
  seed: number;
}): EventDirectorContext {
  const onDutyNpcCount = input.npcs.filter((n) => n.onDuty && n.activity !== 'off_duty').length;
  const teamCount = Math.max(1, input.operations.teamProfiles.length);
  const averageTeamWorkload =
    input.operations.teamProfiles.reduce((sum, p) => sum + p.workload, 0) / teamCount;
  const averageTeamMorale =
    input.operations.teamProfiles.reduce((sum, p) => sum + p.morale, 0) / teamCount;

  const rep = input.career.reputation;
  const avgCompanyReputation =
    (rep.socColleagues + rep.itOperations + rep.engineering + rep.businessUnits + rep.leadership) / 5;

  return {
    day: input.day,
    minuteOfDay: input.minuteOfDay,
    totalMinutes: input.totalMinutes,
    shiftType: getShiftType(input.minuteOfDay),
    weatherCondition: input.weatherCondition,
    onDutyNpcCount,
    averageTeamWorkload,
    averageTeamMorale,
    playerStress: input.playerNeeds.stress,
    playerEnergy: input.playerNeeds.energy,
    playerRoom: input.playerRoom,
    openAlertsCount: input.soc.alerts.filter((a) => a.status !== 'Closed').length,
    activeIncidentsCount: input.soc.incidents.filter((i) => i.status !== 'Closed').length,
    avgCompanyReputation,
    paranormalEventsEnabled: input.paranormalEventsEnabled,
    seed: input.seed,
  };
}

export function isDefinitionEligible(
  def: DynamicEventDefinition,
  director: EventDirectorState,
  ctx: EventDirectorContext,
): boolean {
  if (def.isParanormal && !ctx.paranormalEventsEnabled) return false;
  if (director.activeEvents.some((a) => a.eventId === def.id)) return false;

  const earliestNext = director.cooldowns[def.id] ?? 0;
  if (ctx.totalMinutes < earliestNext) return false;

  // Anti-repetition check unless catalog pool is small
  if (director.recentEventIds.includes(def.id)) return false;

  const p = def.prerequisites;
  if (!p) return true;
  if (p.minDay !== undefined && ctx.day < p.minDay) return false;
  if (p.allowedShifts && !p.allowedShifts.includes(ctx.shiftType)) return false;
  if (p.minOnDutyNpcs !== undefined && ctx.onDutyNpcCount < p.minOnDutyNpcs) return false;
  if (p.maxOnDutyNpcs !== undefined && ctx.onDutyNpcCount > p.maxOnDutyNpcs) return false;
  if (p.requiresWeather && !p.requiresWeather.includes(ctx.weatherCondition)) return false;
  if (p.minOpenAlerts !== undefined && ctx.openAlertsCount < p.minOpenAlerts) return false;
  if (p.minActiveIncidents !== undefined && ctx.activeIncidentsCount < p.minActiveIncidents) return false;
  if (p.minAverageWorkload !== undefined && ctx.averageTeamWorkload < p.minAverageWorkload) return false;
  if (p.minPlayerStress !== undefined && ctx.playerStress < p.minPlayerStress) return false;
  if (p.minReputation !== undefined && ctx.avgCompanyReputation < p.minReputation) return false;
  if (
    p.requiresEventResolved &&
    !director.journal.some(
      (j) => j.eventId === p.requiresEventResolved && (j.discoveryStatus === 'Resolved' || j.discoveryStatus === 'Unexplained'),
    )
  ) {
    return false;
  }

  return true;
}

export function computeContextWeight(
  def: DynamicEventDefinition,
  ctx: EventDirectorContext,
): number {
  let weight = def.baseWeight * RARITY_WEIGHT_MULTIPLIER[def.rarity];

  if (def.category === 'DailyOffice') {
    weight *= 1.35; // Keep ordinary office life dominant
  }
  if (def.category === 'Environmental' && (ctx.weatherCondition === 'Heavy Rain' || ctx.weatherCondition === 'Thunderstorm')) {
    weight *= 1.65;
  }
  if (def.category === 'NPC' && (ctx.averageTeamWorkload >= 55 || ctx.playerStress >= 50)) {
    weight *= 1.45;
  }
  if (def.category === 'SOC' && (ctx.openAlertsCount >= 3 || ctx.activeIncidentsCount > 0)) {
    weight *= 1.5;
  }
  if (def.isParanormal) {
    // Keep paranormal genuinely rare & surprising, slightly more likely in deep night with low occupancy
    const deepNight = ctx.minuteOfDay >= 23 * 60 || ctx.minuteOfDay < 4 * 60;
    weight *= deepNight ? 0.55 : 0.18;
    if (ctx.onDutyNpcCount <= 1) weight *= 1.4;
  }

  return Math.max(0, weight);
}

function applyEnvironmentalEffectStart(
  effects: ActiveEnvironmentEffects,
  def: DynamicEventDefinition,
  totalMinutes: number,
): ActiveEnvironmentEffects {
  if (def.environmentalEffect === 'none' || def.effectDurationMinutes <= 0) return effects;
  const until = totalMinutes + def.effectDurationMinutes;
  switch (def.environmentalEffect) {
    case 'power_outage':
      return {
        ...effects,
        powerOutageUntilMin: Math.max(effects.powerOutageUntilMin, until),
        emergencyLightingUntilMin: Math.max(effects.emergencyLightingUntilMin, until),
      };
    case 'emergency_lights':
      return {
        ...effects,
        emergencyLightingUntilMin: Math.max(effects.emergencyLightingUntilMin, until),
      };
    case 'hvac_malfunction':
      return { ...effects, hvacMalfunctionUntilMin: Math.max(effects.hvacMalfunctionUntilMin, until) };
    case 'fire_alarm':
      return { ...effects, fireAlarmUntilMin: Math.max(effects.fireAlarmUntilMin, until) };
    case 'coffee_outage':
      return { ...effects, coffeeOutageUntilMin: Math.max(effects.coffeeOutageUntilMin, until) };
    case 'network_instability':
      return { ...effects, networkInstabilityUntilMin: Math.max(effects.networkInstabilityUntilMin, until) };
    case 'paranormal_anomaly':
      return { ...effects, paranormalAnomalyUntilMin: Math.max(effects.paranormalAnomalyUntilMin, until) };
    default:
      return effects;
  }
}

function clearEnvironmentalEffectForEvent(
  effects: ActiveEnvironmentEffects,
  effectKind: ActiveDynamicEvent['environmentalEffect'],
): ActiveEnvironmentEffects {
  switch (effectKind) {
    case 'power_outage':
      return { ...effects, powerOutageUntilMin: 0, emergencyLightingUntilMin: 0 };
    case 'emergency_lights':
      return { ...effects, emergencyLightingUntilMin: 0 };
    case 'hvac_malfunction':
      return { ...effects, hvacMalfunctionUntilMin: 0 };
    case 'fire_alarm':
      return { ...effects, fireAlarmUntilMin: 0 };
    case 'coffee_outage':
      return { ...effects, coffeeOutageUntilMin: 0 };
    case 'network_instability':
      return { ...effects, networkInstabilityUntilMin: 0 };
    case 'paranormal_anomaly':
      return { ...effects, paranormalAnomalyUntilMin: 0 };
    default:
      return effects;
  }
}

function buildActiveFromDefinition(
  def: DynamicEventDefinition,
  instanceId: string,
  ctx: EventDirectorContext,
): ActiveDynamicEvent {
  const stage1 = def.stages[0];
  const ts = formatClockTime(ctx.minuteOfDay);
  const progress = Math.max(15, Math.round((1 / def.stages.length) * 100));
  const choices = stage1?.choices ?? [];

  return {
    instanceId,
    eventId: def.id,
    title: def.title,
    category: def.category,
    rarity: def.rarity,
    isParanormal: def.isParanormal,
    startedDay: ctx.day,
    startedTime: ts,
    startedTotalMinutes: ctx.totalMinutes,
    lastStageAdvanceMinute: ctx.totalMinutes,
    currentStageIndex: 1,
    totalStages: def.stages.length,
    discoveryStatus: def.isParanormal ? 'Rumored' : 'Active',
    investigationProgress: choices.length > 0 ? Math.min(90, progress) : progress,
    revealedNotes: stage1 ? [`[${ts}] ${stage1.title}: ${stage1.clueSummary}`] : [],
    npcReactions: stage1?.npcReaction
      ? [{ npcName: stage1.npcReaction.npcName, reaction: stage1.npcReaction.reaction }]
      : [],
    consequencesApplied: [],
    environmentalEffect: def.environmentalEffect,
    awaitingPlayerChoice: choices.length > 0,
    pendingChoices: choices,
    requiredActionHint: stage1?.requiredAction,
  };
}

function syncJournalWithActive(
  journal: EventJournalEntry[],
  active: ActiveDynamicEvent,
): EventJournalEntry[] {
  const existingIdx = journal.findIndex((j) => j.instanceId === active.instanceId);
  const nextEntry: EventJournalEntry = {
    instanceId: active.instanceId,
    eventId: active.eventId,
    title: active.title,
    category: active.category,
    rarity: active.rarity,
    isParanormal: active.isParanormal,
    day: active.startedDay,
    timestamp: active.startedTime,
    discoveryStatus: active.discoveryStatus,
    investigationProgress: active.investigationProgress,
    revealedNotes: [...active.revealedNotes],
    npcReactions: [...active.npcReactions],
    consequences: [...active.consequencesApplied],
  };

  if (existingIdx >= 0) {
    return journal.map((j, i) => (i === existingIdx ? nextEntry : j));
  }
  return [nextEntry, ...journal].slice(0, MAX_EVENT_JOURNAL_ENTRIES);
}

export function triggerSpecificDynamicEvent(
  director: EventDirectorState,
  eventId: string,
  ctx: EventDirectorContext,
): {
  director: EventDirectorState;
  triggeredEvent?: ActiveDynamicEvent;
  bannerText?: string;
  audioCue: AudioCueKind;
} {
  const def = DYNAMIC_EVENT_CATALOG.find((d) => d.id === eventId);
  if (!def) return { director, audioCue: 'none' };
  if (def.isParanormal && !ctx.paranormalEventsEnabled) {
    return { director, audioCue: 'none' };
  }
  if (director.activeEvents.some((a) => a.eventId === eventId)) {
    return { director, audioCue: 'none' };
  }

  const instanceId = `DE-${director.nextInstanceSeq}`;
  const active = buildActiveFromDefinition(def, instanceId, ctx);
  const journal = syncJournalWithActive(director.journal, active);
  const recentEventIds = [def.id, ...director.recentEventIds].slice(0, ANTI_REPETITION_WINDOW);

  return {
    director: {
      ...director,
      activeEvents: [active, ...director.activeEvents],
      journal,
      cooldowns: {
        ...director.cooldowns,
        [def.id]: ctx.totalMinutes + def.cooldownMinutes,
      },
      recentEventIds,
      activeEffects: applyEnvironmentalEffectStart(director.activeEffects, def, ctx.totalMinutes),
      nextInstanceSeq: director.nextInstanceSeq + 1,
      totalEventsTriggered: director.totalEventsTriggered + 1,
      paranormalEventsTriggered:
        director.paranormalEventsTriggered + (def.isParanormal ? 1 : 0),
    },
    triggeredEvent: active,
    bannerText: def.initialBannerText,
    audioCue: def.audioCue,
  };
}

function advanceActiveEventOneStage(
  active: ActiveDynamicEvent,
  def: DynamicEventDefinition,
  ctx: EventDirectorContext,
): ActiveDynamicEvent {
  if (active.currentStageIndex >= def.stages.length) return active;
  const nextStageIdx = active.currentStageIndex + 1;
  const stage = def.stages[nextStageIdx - 1];
  if (!stage) return active;

  const ts = formatClockTime(ctx.minuteOfDay);
  const choices = stage.choices ?? [];
  const nextProg = Math.min(
    choices.length > 0 ? 92 : 95,
    Math.round((nextStageIdx / def.stages.length) * 100),
  );

  return {
    ...active,
    currentStageIndex: nextStageIdx,
    lastStageAdvanceMinute: ctx.totalMinutes,
    discoveryStatus: 'Investigating',
    investigationProgress: Math.max(active.investigationProgress, nextProg),
    revealedNotes: [...active.revealedNotes, `[${ts}] ${stage.title}: ${stage.clueSummary}`],
    npcReactions: stage.npcReaction
      ? [...active.npcReactions, { npcName: stage.npcReaction.npcName, reaction: stage.npcReaction.reaction }]
      : active.npcReactions,
    awaitingPlayerChoice: choices.length > 0,
    pendingChoices: choices,
    requiredActionHint: stage.requiredAction,
  };
}

export interface EventDirectorStepResult {
  director: EventDirectorState;
  newEventBanner?: string;
  newEventAudioCue: AudioCueKind;
  progressedEvents: ActiveDynamicEvent[];
}

export function stepEventDirector(
  director: EventDirectorState,
  ctx: EventDirectorContext,
): EventDirectorStepResult {
  let next = director;
  const progressedEvents: ActiveDynamicEvent[] = [];
  let newEventBanner: string | undefined;
  let newEventAudioCue: AudioCueKind = 'none';

  // 1. Advance time-based chain stages on active events (only stages without requiredAction, or when choices already unlocked)
  if (next.activeEvents.length > 0) {
    let journal = next.journal;
    const updatedActive: ActiveDynamicEvent[] = [];

    for (const ev of next.activeEvents) {
      const def = DYNAMIC_EVENT_CATALOG.find((d) => d.id === ev.eventId);
      if (!def) {
        updatedActive.push(ev);
        continue;
      }

      const currentStageDef = def.stages[ev.currentStageIndex - 1];
      const nextStageDef = def.stages[ev.currentStageIndex];

      // Auto-advance to next stage if current stage has no unresolved player action/choices and delay passed
      const canAutoAdvance =
        Boolean(nextStageDef) &&
        !ev.awaitingPlayerChoice &&
        !currentStageDef?.requiredAction &&
        ctx.totalMinutes - ev.lastStageAdvanceMinute >= (currentStageDef?.minDelayMinutes ?? 8);

      if (canAutoAdvance) {
        const progressed = advanceActiveEventOneStage(ev, def, ctx);
        journal = syncJournalWithActive(journal, progressed);
        progressedEvents.push(progressed);
        updatedActive.push(progressed);
      } else {
        updatedActive.push(ev);
      }
    }

    if (progressedEvents.length > 0) {
      next = { ...next, activeEvents: updatedActive, journal };
    }
  }

  // 2. Periodically evaluate whether to trigger a new dynamic event (do not interrupt active SOC incidents)
  if (ctx.totalMinutes - next.lastDirectorCheckMinute >= DIRECTOR_CHECK_INTERVAL_MINUTES) {
    next = { ...next, lastDirectorCheckMinute: ctx.totalMinutes };

    if (next.activeEvents.length < MAX_SIMULTANEOUS_EVENTS && ctx.activeIncidentsCount === 0) {
      const rand = mulberry32(ctx.seed + Math.floor(ctx.totalMinutes * 31) + next.totalEventsTriggered * 17);
      // Base trigger chance ~26% per 12-min window when quiet, higher if 0 active events
      const baseChance = next.activeEvents.length === 0 ? 0.34 : 0.16;

      if (rand() < baseChance) {
        const candidates = DYNAMIC_EVENT_CATALOG.filter((def) =>
          isDefinitionEligible(def, next, ctx),
        );

        if (candidates.length > 0) {
          const weighted = candidates.map((def) => ({
            def,
            weight: computeContextWeight(def, ctx),
          }));
          const totalWeight = weighted.reduce((sum, item) => sum + item.weight, 0);

          if (totalWeight > 0) {
            let roll = rand() * totalWeight;
            let chosen = weighted[0].def;
            for (const item of weighted) {
              roll -= item.weight;
              if (roll <= 0) {
                chosen = item.def;
                break;
              }
            }

            const triggered = triggerSpecificDynamicEvent(next, chosen.id, ctx);
            next = triggered.director;
            newEventBanner = triggered.bannerText;
            newEventAudioCue = triggered.audioCue;
          }
        }
      }
    }
  }

  return {
    director: next,
    newEventBanner,
    newEventAudioCue,
    progressedEvents,
  };
}

export function advanceEventChainForAction(
  director: EventDirectorState,
  actionToken: string,
  ctx: EventDirectorContext,
): {
  director: EventDirectorState;
  advancedEvents: ActiveDynamicEvent[];
} {
  if (director.activeEvents.length === 0) {
    return { director, advancedEvents: [] };
  }

  let journal = director.journal;
  const advancedEvents: ActiveDynamicEvent[] = [];

  const activeEvents = director.activeEvents.map((ev) => {
    const def = DYNAMIC_EVENT_CATALOG.find((d) => d.id === ev.eventId);
    if (!def) return ev;

    const currentStage = def.stages[ev.currentStageIndex - 1];
    const matchesAction =
      currentStage?.requiredAction === actionToken ||
      (currentStage?.requiredAction === 'talk_any' && actionToken.startsWith('talk:'));

    if (!matchesAction) return ev;

    // If current stage already holds choices and has no further stage, keep awaiting choice
    if (ev.currentStageIndex >= def.stages.length) {
      if (ev.discoveryStatus !== 'Investigating') {
        const updated: ActiveDynamicEvent = {
          ...ev,
          discoveryStatus: 'Investigating',
          investigationProgress: Math.max(ev.investigationProgress, 90),
        };
        journal = syncJournalWithActive(journal, updated);
        advancedEvents.push(updated);
        return updated;
      }
      return ev;
    }

    const progressed = advanceActiveEventOneStage(ev, def, ctx);
    journal = syncJournalWithActive(journal, progressed);
    advancedEvents.push(progressed);
    return progressed;
  });

  if (advancedEvents.length === 0) {
    return { director, advancedEvents };
  }

  return {
    director: {
      ...director,
      activeEvents,
      journal,
    },
    advancedEvents,
  };
}

export function resolveDynamicEventChoice(
  director: EventDirectorState,
  instanceId: string,
  choiceId: string,
  ctx: EventDirectorContext,
  career: CareerState,
  npcs: NpcState[],
  operations: OperationsState,
  playerNeeds: PlayerNeeds,
): {
  director: EventDirectorState;
  career: CareerState;
  npcs: NpcState[];
  operations: OperationsState;
  playerNeeds: PlayerNeeds;
  outcomeNote?: string;
  wasCrisisOrHorror: boolean;
} {
  const active = director.activeEvents.find((e) => e.instanceId === instanceId);
  if (!active) {
    return { director, career, npcs, operations, playerNeeds, wasCrisisOrHorror: false };
  }

  const def = DYNAMIC_EVENT_CATALOG.find((d) => d.id === active.eventId);
  const choice = active.pendingChoices.find((c) => c.id === choiceId) ?? active.pendingChoices[0];
  if (!choice) {
    return { director, career, npcs, operations, playerNeeds, wasCrisisOrHorror: false };
  }

  const ts = formatClockTime(ctx.minuteOfDay);
  const conseq: EventConsequenceDelta = choice.consequences;

  let nextCareer = career;
  if (conseq.reputation) {
    nextCareer = {
      ...nextCareer,
      reputation: applyReputationDelta(nextCareer.reputation, conseq.reputation),
    };
  }
  if (conseq.dimensions) {
    nextCareer = {
      ...nextCareer,
      dimensions: applyDimensionDelta(
        nextCareer.dimensions,
        conseq.dimensions,
        nextCareer.specialization,
      ),
    };
  }
  if (conseq.company) {
    nextCareer = {
      ...nextCareer,
      company: {
        ...nextCareer.company,
        securityPosture: clamp100(
          nextCareer.company.securityPosture + (conseq.company.securityPosture ?? 0),
        ),
        stakeholderConfidence: clamp100(
          nextCareer.company.stakeholderConfidence + (conseq.company.stakeholderConfidence ?? 0),
        ),
        operationalDisruption: clamp100(
          nextCareer.company.operationalDisruption + (conseq.company.operationalDisruption ?? 0),
        ),
      },
    };
  }
  nextCareer = appendConsequence(nextCareer, {
    day: ctx.day,
    timestamp: ts,
    category: active.category === 'NPC' ? 'Communication' : 'Operations',
    summary: `${active.title}: ${choice.label}`,
    impactNote: conseq.consequenceSummary,
  });

  let nextNpcs = npcs;
  if (conseq.npcTrust) {
    nextNpcs = applyNpcTrustDelta(
      npcs,
      conseq.npcTrust.npcId,
      conseq.npcTrust.delta,
      `${active.title}: ${choice.label}`,
      ts,
    );
  }

  let nextOps = operations;
  if (conseq.opsMoraleDelta || conseq.opsWorkloadDelta) {
    nextOps = {
      ...operations,
      teamProfiles: operations.teamProfiles.map((tp) => ({
        ...tp,
        morale: clamp100(tp.morale + (conseq.opsMoraleDelta ?? 0)),
        workload: clamp100(tp.workload + (conseq.opsWorkloadDelta ?? 0)),
      })),
    };
  }

  const nextNeeds: PlayerNeeds = conseq.needs
    ? {
        ...playerNeeds,
        stress: clampNeed(playerNeeds.stress + (conseq.needs.stress ?? 0)),
        mood: clampNeed(playerNeeds.mood + (conseq.needs.mood ?? 0)),
        focus: clampNeed(playerNeeds.focus + (conseq.needs.focus ?? 0)),
        energy: clampNeed(playerNeeds.energy + (conseq.needs.energy ?? 0)),
        hunger: clampNeed(playerNeeds.hunger + (conseq.needs.hunger ?? 0)),
      }
    : playerNeeds;

  const finalStatus = conseq.markUnexplained ? 'Unexplained' : 'Resolved';
  const wasCrisisOrHorror =
    active.isParanormal ||
    active.environmentalEffect === 'power_outage' ||
    active.environmentalEffect === 'fire_alarm' ||
    active.category === 'SOC';

  const resolvedJournalEntry: EventJournalEntry = {
    instanceId: active.instanceId,
    eventId: active.eventId,
    title: active.title,
    category: active.category,
    rarity: active.rarity,
    isParanormal: active.isParanormal,
    day: active.startedDay,
    timestamp: active.startedTime,
    discoveryStatus: finalStatus,
    investigationProgress: 100,
    revealedNotes: [...active.revealedNotes, `[${ts}] Resolution: ${choice.outcomeNote}`],
    npcReactions: [...active.npcReactions],
    consequences: [...active.consequencesApplied, conseq.consequenceSummary],
    resolvedDay: ctx.day,
    resolvedTime: ts,
    discoveredExplanation: def?.hiddenExplanation,
  };

  const existingIdx = director.journal.findIndex((j) => j.instanceId === active.instanceId);
  const nextJournal =
    existingIdx >= 0
      ? director.journal.map((j, i) => (i === existingIdx ? resolvedJournalEntry : j))
      : [resolvedJournalEntry, ...director.journal].slice(0, MAX_EVENT_JOURNAL_ENTRIES);

  return {
    director: {
      ...director,
      activeEvents: director.activeEvents.filter((e) => e.instanceId !== instanceId),
      journal: nextJournal,
      activeEffects: clearEnvironmentalEffectForEvent(
        director.activeEffects,
        active.environmentalEffect,
      ),
      reliefUntilSimMinute: wasCrisisOrHorror
        ? Math.max(director.reliefUntilSimMinute, ctx.totalMinutes + 18)
        : director.reliefUntilSimMinute,
    },
    career: nextCareer,
    npcs: nextNpcs,
    operations: nextOps,
    playerNeeds: nextNeeds,
    outcomeNote: choice.outcomeNote,
    wasCrisisOrHorror,
  };
}
