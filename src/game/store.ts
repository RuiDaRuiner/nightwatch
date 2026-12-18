import { create } from 'zustand';
import { AudioDirectorSnapshot, evaluateAudioDirector } from './audio/audioDirector';
import { SoundEffectType } from './audio/audioEngine';
import {
  INITIAL_PLAYER_SPAWN,
  getRoomForPosition,
} from './content/officeLayout';
import { ActivePrompt, findNearestInteraction } from './interactions/interactionSystem';
import {
  advanceNeeds,
  applyCoffeeEffect,
  applyRestroomEffect,
  applyShortRestEffect,
  applySnackEffect,
  applySocialTalkEffect,
  applyTeaEffect,
  applyWaterEffect,
  createInitialNeeds,
} from './needs/needs';
import {
  appendConsequence,
  applyDimensionDelta,
  applyMessageReply,
  applyReputationDelta,
  applyShiftHandover,
  clamp100,
  createInitialCareerState,
  ensureCalendarSchedule,
  evaluatePlayerPerformance,
  getRankDef,
  normalizeCareerState,
  stepCareerSimulation,
} from './career/careerSimulation';
import {
  AwosAppId,
  ChatChannelId,
  DesktopState,
  DesktopWindowBounds,
  SeniorAuthDecisionStatus,
  ServiceDeskStatus,
} from './desktop/types';
import {
  evaluateEmergencySeniorAuthorization,
  evaluateSeniorRollbackRequest,
  resolveActionAuthority,
  resolveToolAuthority,
} from './desktop/authority';
import {
  acceptShift5SupervisedAssist,
  appendAuthorizationRecord,
  appendChatMessage,
  appendDesktopNotification,
  createInitialDesktopState,
  inferChatChannelForMessage,
  normalizeDesktopState,
  pruneDesktopState,
  recordHandoverFileInDesktop,
  recordPirFileInDesktop,
  selectNextShiftArchetype,
  stepDesktopSimulation,
  syncTicketsWithAlertOutcome,
} from './desktop/desktopSimulation';
import { CareerSpecialization, CareerState } from './career/types';
import {
  ENTRANCE_SPOT,
  applyNpcTrustDelta,
  buildNpcDialogue,
  createInitialNpcs,
  normalizeNpcState,
  stepAllNpcs,
} from './npc/npcSimulation';
import {
  createInitialOperationsState,
  delegateAlertToNpc,
  mentorTeamMember,
  normalizeOperationsState,
  startSecurityProject,
  stepOperationsSimulation,
  toggleProjectPause,
  updateBudgetReserve,
} from './operations/operationsSimulation';
import { OperationsState } from './operations/types';
import {
  analyzeForensicArtifact,
  attestGrcComplianceControl,
  blockThreatIntelIndicator,
  createInitialSpecializationsState,
  normalizeSpecializationsState,
  registerCapturedSnapshot,
  remediateCloudPostureFinding,
  remediateVulnerability,
  runThreatHuntQuery,
  tuneDetectionRulePrecision,
  updateDetectionRuleStatus,
} from './specializations/specializationsSimulation';
import { DetectionRuleStatus, SpecializationsState } from './specializations/types';
import {
  adoptEnterpriseStrategyCharter,
  createInitialEndgameState,
  createNewGamePlusCarryover,
  generateEndlessOperationsWave,
  issueMajorGovernanceBriefing,
  normalizeEndgameState,
  stepEndgameSimulation,
  updateSocManagementPolicy,
} from './endgame/endgameSimulation';
import {
  EndgameState,
  GovernancePostureChoice,
  SocManagementPolicy,
} from './endgame/types';
import {
  completeNpcStoryBeat,
  createInitialAtmosphereState,
  discoverMysteryClue,
  getAvailableNpcStoryBeat,
  normalizeAtmosphereState,
  stepAtmosphereSimulation,
} from './atmosphere/atmosphereSimulation';
import { AtmosphereState } from './atmosphere/types';
import {
  advanceEventChainForAction,
  buildEventDirectorContext,
  createInitialEventDirectorState,
  normalizeEventDirectorState,
  resolveDynamicEventChoice,
  stepEventDirector,
} from './events/eventDirector';
import { EventDirectorState } from './events/types';
import { SCENARIO_TRUTHS } from './soc/scenarios';
import {
  addHypothesisToAlert,
  createInitialSocState,
  createIncidentFromAlert,
  executeDefensiveResponse,
  generateIncidentReport,
  linkAlertToIncident,
  normalizeSocState,
  pinEventToIncident,
  rollbackDefensiveResponse,
  setAlertClassification,
  stepSocSimulation,
  toggleAlertGuidedStep,
  toggleIncidentValidationStep,
  togglePinEvidenceOnAlert,
  transitionAlertStatus,
  updateAlertNoteText,
  updateHypothesisStatus,
  updateIncidentNotes,
  updateIncidentStatus,
} from './soc/socSimulation';
import {
  AlertClassification,
  AlertStatus,
  DefensiveResponseId,
  HypothesisStatus,
  IncidentStatus,
  SocState,
  ValidationStepId,
} from './soc/types';
import {
  BASE_REAL_SECONDS_PER_SIM_MINUTE,
  REAL_SECONDS_PER_SIM_MINUTE,
  advanceClock,
  createInitialClock,
  formatCalendarDate,
  formatClockTime,
  getMinutesUntilNextNightShift,
  getRealSecondsPerSimMinute,
  hasReachedShiftEnd,
} from './time/clock';
import {
  ActiveDialogue,
  FeedbackBanner,
  GamePhase,
  GameSettings,
  NpcState,
  PlayMode,
  PlayerState,
  SaveGame,
  SimulationClock,
  WeatherState,
} from './types';
import {
  createInitialWeatherState,
  formatWeatherLabel,
  stepWeatherSimulation,
} from './weather/weatherSimulation';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  DEFAULT_SETTINGS,
  loadGameFromSlot,
  loadPersistedSettings,
  normalizeSettings,
  persistSettings,
  saveGameToSlot,
  saveVeteranLegacyMeta,
} from '../persistence/saveSystem';

export type ModalKind =
  | 'none'
  | 'settings'
  | 'saves'
  | 'whiteboard'
  | 'roster'
  | 'archive'
  | 'journal'
  | 'manual';

export interface NightwatchStore {
  phase: GamePhase;
  playMode: PlayMode;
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
  events: EventDirectorState;
  audioSnapshot: AudioDirectorSnapshot;
  desktop: DesktopState;
  simTimeAccumulator: number;
  settings: GameSettings;
  activePrompt: ActivePrompt | null;
  activeDialogue: ActiveDialogue | null;
  transitionOverlayText: string | null;
  feedbackBanner: FeedbackBanner | null;
  activeModal: ModalKind;
  hasStartedOnce: boolean;

  // Actions
  startNewCareer: (playerName?: string) => void;
  setPhase: (phase: GamePhase) => void;
  setPlayMode: (mode: PlayMode) => void;
  setActiveModal: (modal: ModalKind) => void;
  dismissDialogue: () => void;
  selectDialogueChoice: (choiceId: string) => void;
  showFeedback: (text: string, tone?: 'info' | 'warning' | 'positive') => void;
  setSpeedMultiplier: (speed: 1 | 2 | 5) => void;
  toggleClockPause: () => void;
  syncLiveTransforms: (
    playerUpdate: Pick<PlayerState, 'position' | 'facing' | 'animState'>,
  ) => void;
  stepSimulationTick: (realDtSeconds: number) => void;
  triggerActiveInteraction: () => { sound?: SoundEffectType };
  standUpFromWorkstation: () => void;

  // Phase 2 & Phase 4 SOC Actions
  transitionAlert: (alertId: string, status: AlertStatus) => void;
  classifyAlert: (alertId: string, classification: AlertClassification) => void;
  toggleGuidedStep: (alertId: string, stepId: string) => void;
  togglePinEvidence: (alertId: string, eventId: string) => void;
  updateAlertNote: (alertId: string, note: string) => void;
  addAlertHypothesis: (
    alertId: string,
    statement: string,
    confidenceNote: string,
    supportingEventIds: string[],
  ) => void;
  setHypothesisStatus: (alertId: string, hypothesisId: string, status: HypothesisStatus) => void;
  openIncidentFromAlert: (alertId: string) => string | null;
  correlateAlertToIncident: (alertId: string, incidentId: string) => void;
  toggleIncidentEvidence: (incidentId: string, eventId: string) => void;
  executeIncidentResponse: (
    incidentId: string,
    actionId: DefensiveResponseId,
    targetRef: string,
  ) => void;
  rollbackIncidentResponse: (incidentId: string, executedActionId: string) => void;
  toggleIncidentValidation: (incidentId: string, stepId: ValidationStepId) => void;
  setIncidentStatus: (incidentId: string, status: IncidentStatus) => void;
  setIncidentNotes: (incidentId: string, notes: string) => void;
  generateReportForIncident: (
    incidentId: string,
    overrides?: { rootCause?: string; lessonsLearned?: string },
  ) => void;

  // Phase 5 Career, Messages, Shift Handover & Evaluation Actions
  markMessageRead: (messageId: string) => void;
  replyToMessage: (messageId: string, choiceId: string) => void;
  selectSpecialization: (spec: CareerSpecialization) => void;
  runPerformanceEvaluation: () => void;
  completeShiftHandover: (summaryNote: string) => void;

  // Phase 6 Team Delegation, Projects & Budget Actions
  delegateAlert: (alertId: string, npcId: string) => void;
  mentorNpc: (npcId: string) => void;
  activateProject: (projectId: string, leadNpcId: string) => void;
  toggleProjectStatus: (projectId: string) => void;
  rebalanceBudget: (
    field: 'toolingReserveK' | 'trainingReserveK' | 'incidentReadinessK',
    deltaK: number,
  ) => void;

  // Phase 7 Specializations Actions
  runThreatHunt: (huntId: string, customKeyword?: string) => void;
  analyzeForensics: (artifactId: string) => void;
  setDetectionRuleStatus: (ruleId: string, nextStatus: DetectionRuleStatus) => void;
  tuneDetectionRule: (ruleId: string) => void;
  blockIntelIoc: (iocId: string) => void;
  remediateCloudFinding: (findingId: string) => void;
  handleVulnerability: (vulnId: string, mode: 'patch' | 'mitigate') => void;
  attestGrcControl: (controlId: string) => void;

  // Phase 8 Management & Endgame Actions
  setSocManagementPolicy: (patch: Partial<SocManagementPolicy>) => void;
  adoptEnterpriseStrategy: (strategyId: string) => void;
  issueGovernanceBriefing: (
    incidentRef: string,
    postureChoice: GovernancePostureChoice,
    executiveSummary: string,
  ) => void;
  toggleEndlessOperations: (enabled: boolean) => void;
  triggerEndlessWaveNow: () => void;
  launchNewGamePlus: (playerNameOverride?: string) => void;

  // Phase 9 Atmosphere & Mystery Actions
  toggleOptionalMystery: (enabled: boolean) => void;
  resolveEventChoice: (instanceId: string, choiceId: string) => void;

  // Phase 10.1 Authority Engine & Cross-App Actions
  requestActionWithAuthority: (
    incidentId: string,
    actionId: DefensiveResponseId,
    targetRef: string,
    alertId?: string,
  ) => { executed: boolean; decision: SeniorAuthDecisionStatus; reason: string };
  requestRollbackWithAuthority: (
    incidentId: string,
    executedActionId: string,
    rationaleNote: string,
  ) => { executed: boolean; decision: SeniorAuthDecisionStatus; reason: string };
  acceptMarcusShift5Assist: (alertId: string) => { ok: boolean; error?: string };
  updateAwosState: (patch: Partial<DesktopState['awos']>) => void;
  markDesktopChatRead: (chatId: string) => void;

  // Phase 10.2–10.5 AWOS Desktop & Cross-App Actions
  openAwosApp: (
    appId: AwosAppId,
    opts?: {
      alertId?: string;
      incidentId?: string;
      socTab?: DesktopState['awos']['activeSocTab'];
    },
  ) => void;
  closeAwosApp: (appId: AwosAppId) => void;
  minimizeAwosApp: (appId: AwosAppId) => void;
  focusAwosApp: (appId: AwosAppId) => void;
  toggleMaximizeAwosApp: (appId: AwosAppId) => void;
  updateAwosWindowBounds: (appId: AwosAppId, bounds: DesktopWindowBounds) => void;
  cycleAwosWindowFocus: () => void;
  sendDesktopChatMessage: (
    channelId: ChatChannelId,
    body: string,
    relatedAlertId?: string,
  ) => void;
  sendDesktopEmail: (
    to: string,
    subject: string,
    body: string,
    draftId?: string,
    relatedAlertId?: string,
  ) => void;
  saveDesktopMailDraft: (to: string, subject: string, body: string, draftId?: string) => void;
  deleteDesktopMailDraft: (draftId: string) => void;
  toggleArchiveMail: (messageId: string) => void;
  addServiceDeskComment: (ticketId: string, body: string) => void;
  updateServiceDeskTicketStatus: (
    ticketId: string,
    status: ServiceDeskStatus,
    note?: string,
  ) => void;
  createArchiveNoteFile: (title: string, content: string) => void;
  toggleCalendarEntryComplete: (entryId: string) => void;
  markPortalAnnouncementRead: (annId: string) => void;
  dismissDesktopNotification: (notifId: string) => void;
  markAllDesktopNotificationsRead: () => void;
  dismissOnboardingForShift: (shiftIndex: number) => void;

  updateSettings: (updater: (prev: GameSettings) => GameSettings) => void;
  buildSaveSnapshot: (slotId: string, label: string) => SaveGame;
  applyLoadedSave: (save: SaveGame) => void;
  autosaveNow: () => Promise<void>;
  loadAutosave: () => Promise<boolean>;
}

function createInitialPlayer(name = 'Alex Mercer'): PlayerState {
  return {
    name,
    roleTitle: getRankDef('soc_intern').title,
    position: { ...INITIAL_PLAYER_SPAWN.position },
    facing: INITIAL_PLAYER_SPAWN.facing,
    animState: 'idle',
    currentRoom: getRoomForPosition(INITIAL_PLAYER_SPAWN.position),
    seatedAtId: null,
    needs: createInitialNeeds(),
    caffeineCoffeesToday: 0,
    shiftsCompleted: 0,
  };
}

let bannerSeq = 1;
let sessionEpoch = 0;
let activeTransitionToken = 0;
let pendingTransitionTimer: ReturnType<typeof setTimeout> | null = null;

function cancelPendingAsyncTransitions(): void {
  activeTransitionToken++;
  if (pendingTransitionTimer !== null) {
    globalThis.clearTimeout(pendingTransitionTimer);
    pendingTransitionTimer = null;
  }
}

function advanceSessionEpoch(): void {
  sessionEpoch++;
  cancelPendingAsyncTransitions();
}

function applyDailyResets(
  nextDay: number,
  player: PlayerState,
  npcs: NpcState[],
  operations: OperationsState,
  career: CareerState,
): {
  player: PlayerState;
  npcs: NpcState[];
  operations: OperationsState;
  career: CareerState;
} {
  if (nextDay <= career.lastDailyResetDay) {
    return { player, npcs, operations, career };
  }
  return {
    player: {
      ...player,
      caffeineCoffeesToday: 0,
    },
    npcs: npcs.map((n) => ({
      ...n,
      coffeeCount: 0,
    })),
    operations: {
      ...operations,
      teamProfiles: operations.teamProfiles.map((tp) => ({
        ...tp,
        mentoredToday: false,
      })),
    },
    career: {
      ...career,
      lastDailyResetDay: nextDay,
    },
  };
}

interface CatchUpSlice {
  clock: SimulationClock;
  weather: WeatherState;
  player: PlayerState;
  npcs: NpcState[];
  soc: SocState;
  career: CareerState;
  operations: OperationsState;
  endgame: EndgameState;
  atmosphere: AtmosphereState;
  desktop: DesktopState;
}

function runCatchUpSimulation(
  initial: CatchUpSlice,
  seed: number,
  totalMinutesToAdvance: number,
  options: {
    updatePlayerNeeds: boolean;
    isWorkingAtSoc?: boolean;
    isResting?: boolean;
    isOffShiftCatchUp?: boolean;
  },
): CatchUpSlice {
  let cur = { ...initial };
  let remaining = Math.max(0, totalMinutesToAdvance);
  const CHUNK_MINUTES = 10;

  while (remaining > 0) {
    const stepMinutes = Math.min(CHUNK_MINUTES, remaining);
    remaining -= stepMinutes;

    const nextClock = advanceClock(cur.clock, stepMinutes);
    const reset = applyDailyResets(
      nextClock.day,
      cur.player,
      cur.npcs,
      cur.operations,
      cur.career,
    );
    cur.player = reset.player;
    cur.npcs = reset.npcs;
    cur.operations = reset.operations;
    cur.career = reset.career;

    cur.weather = stepWeatherSimulation(
      cur.weather,
      nextClock.totalMinutes,
      nextClock.minuteOfDay,
      seed,
    );

    if (options.updatePlayerNeeds) {
      cur.player = {
        ...cur.player,
        needs: advanceNeeds(cur.player.needs, stepMinutes, {
          isWorkingAtSoc: Boolean(options.isWorkingAtSoc),
          isResting: Boolean(options.isResting),
          isBriskWalking: false,
        }),
      };
    }

    const simSec = stepMinutes * REAL_SECONDS_PER_SIM_MINUTE;
    const npcStep = stepAllNpcs(cur.npcs, simSec, nextClock.minuteOfDay);
    cur.npcs = npcStep.npcs;

    const shiftIndex = Math.max(1, cur.career.currentShiftIndex || 1);
    const shiftStartMinutes = cur.career.currentShiftStartTotalMinutes ?? 0;
    const activeArchetype = cur.career.shiftArchetypeHistory?.[0];

    const socStep = stepSocSimulation(
      cur.soc,
      nextClock.totalMinutes,
      nextClock.minuteOfDay,
      seed,
      shiftIndex,
      shiftStartMinutes,
      activeArchetype,
    );
    const careerStep = stepCareerSimulation(
      cur.career,
      socStep.soc,
      nextClock.totalMinutes,
      nextClock.day,
      nextClock.minuteOfDay,
      shiftIndex,
    );
    const ts = formatClockTime(nextClock.minuteOfDay);
    const opsStep = stepOperationsSimulation(
      cur.operations,
      socStep.soc,
      cur.npcs,
      careerStep.career,
      nextClock.totalMinutes,
      nextClock.day,
      ts,
      false,
      shiftIndex,
      Boolean(options.isOffShiftCatchUp),
    );
    const endStep = stepEndgameSimulation(
      cur.endgame,
      opsStep.soc,
      nextClock.totalMinutes,
      ts,
      seed,
      shiftIndex,
    );
    const atmStep = stepAtmosphereSimulation(
      cur.atmosphere,
      cur.npcs,
      cur.weather.condition,
      nextClock.day,
      nextClock.minuteOfDay,
      ts,
    );
    const nextDesktop = stepDesktopSimulation(
      cur.desktop,
      endStep.soc,
      opsStep.career,
      cur.npcs,
      nextClock.totalMinutes,
      nextClock.day,
      nextClock.minuteOfDay,
      shiftIndex,
    );

    cur = {
      clock: nextClock,
      weather: cur.weather,
      player: cur.player,
      npcs: cur.npcs,
      soc: endStep.soc,
      career: opsStep.career,
      operations: opsStep.ops,
      endgame: endStep.endgame,
      atmosphere: atmStep.atmosphere,
      desktop: nextDesktop,
    };
  }

  return cur;
}

function advanceTimeConsumingSystems(
  state: NightwatchStore,
  minutes: number,
  isResting = false,
): CatchUpSlice {
  return runCatchUpSimulation(
    {
      clock: state.clock,
      weather: state.weather,
      player: state.player,
      npcs: state.npcs,
      soc: state.soc,
      career: state.career,
      operations: state.operations,
      endgame: state.endgame,
      atmosphere: state.atmosphere,
      desktop: state.desktop,
    },
    state.seed,
    minutes,
    {
      updatePlayerNeeds: true,
      isWorkingAtSoc: false,
      isResting,
      isOffShiftCatchUp: false,
    },
  );
}

export const useNightwatchStore = create<NightwatchStore>((set, get) => {
  const initialSeed = 1998;
  const initialClock = createInitialClock();
  const initialWeather = createInitialWeatherState(initialSeed);
  const initialPlayer = createInitialPlayer();
  const initialNpcs = createInitialNpcs();
  const initialSoc = createInitialSocState();
  const initialEvents = createInitialEventDirectorState();
  const initialSettings = loadPersistedSettings();
  const initialAudioSnapshot = evaluateAudioDirector({
    phase: 'title',
    playMode: 'office',
    totalMinutes: initialClock.totalMinutes,
    playerRoom: initialPlayer.currentRoom,
    weather: initialWeather,
    npcs: initialNpcs,
    soc: initialSoc,
    events: initialEvents,
    settings: initialSettings.audio,
    dialogueOpen: false,
    hasWarningBanner: false,
  });

  return {
  phase: 'title',
  playMode: 'office',
  seed: initialSeed,
  clock: initialClock,
  weather: initialWeather,
  player: initialPlayer,
  npcs: initialNpcs,
  soc: initialSoc,
  career: createInitialCareerState(),
  operations: createInitialOperationsState(),
  specializations: createInitialSpecializationsState(),
  endgame: createInitialEndgameState(),
  atmosphere: createInitialAtmosphereState(),
  events: initialEvents,
  audioSnapshot: initialAudioSnapshot,
  desktop: createInitialDesktopState(),
  simTimeAccumulator: 0,
  settings: initialSettings,
  activePrompt: null,
  activeDialogue: null,
  transitionOverlayText: null,
  feedbackBanner: null,
  activeModal: 'none',
  hasStartedOnce: false,

  startNewCareer: (playerName) => {
    advanceSessionEpoch();
    const cleanName = playerName?.trim() || 'Alex Mercer';
    const seed = Math.floor(Date.now() % 100000);
    const clock = createInitialClock();
    const weather = createInitialWeatherState(seed);
    const player = createInitialPlayer(cleanName);
    const npcs = createInitialNpcs();
    const soc = createInitialSocState();
    const events = createInitialEventDirectorState();
    const curSettings = get().settings;
    set({
      phase: 'playing',
      playMode: 'office',
      seed,
      clock,
      weather,
      player,
      npcs,
      soc,
      career: createInitialCareerState(cleanName),
      operations: createInitialOperationsState(),
      specializations: createInitialSpecializationsState(),
      endgame: createInitialEndgameState(),
      atmosphere: createInitialAtmosphereState(),
      events,
      audioSnapshot: evaluateAudioDirector({
        phase: 'playing',
        playMode: 'office',
        totalMinutes: clock.totalMinutes,
        playerRoom: player.currentRoom,
        weather,
        npcs,
        soc,
        events,
        settings: curSettings.audio,
        dialogueOpen: false,
        hasWarningBanner: false,
      }),
      desktop: createInitialDesktopState(cleanName),
      simTimeAccumulator: 0,
      activePrompt: findNearestInteraction(player.position, npcs, null),
      activeDialogue: null,
      transitionOverlayText: null,
      activeModal: 'none',
      hasStartedOnce: true,
      feedbackBanner: {
        id: bannerSeq++,
        text: 'Night shift started at Asterion Technologies. Approach Workstation #01 and press E.',
        tone: 'info',
        expiresAtMs: Date.now() + 6000,
      },
    });
  },

  setPhase: (phase) => {
    if (phase === 'title') {
      advanceSessionEpoch();
      set({
        phase: 'title',
        playMode: 'office',
        simTimeAccumulator: 0,
        activeDialogue: null,
        transitionOverlayText: null,
        activeModal: 'none',
      });
      return;
    }
    set((state) => ({
      phase,
      activeModal: phase === 'playing' ? 'none' : state.activeModal,
    }));
  },

  setPlayMode: (playMode) => {
    if (playMode === 'soc') {
      cancelPendingAsyncTransitions();
      set({ playMode, transitionOverlayText: null });
      return;
    }
    set({ playMode });
  },

  setActiveModal: (activeModal) => set({ activeModal }),

  dismissDialogue: () => set({ activeDialogue: null }),

  selectDialogueChoice: (choiceId) => {
    const state = get();
    const dlg = state.activeDialogue;
    if (!dlg) return;
    const choice = dlg.choices.find((c) => c.id === choiceId);
    if (!choice) return;

    const ts = formatClockTime(state.clock.minuteOfDay);
    let updatedNpcs = applyNpcTrustDelta(
      state.npcs,
      dlg.npcId,
      choice.trustDelta,
      choice.memoryNote,
      ts,
    );

    updatedNpcs = updatedNpcs.map((n) => {
      if (n.id !== dlg.npcId) return n;
      let nextOptIn = n.romanceOptIn ?? 'none';
      let nextStage = n.romanceStage ?? 'none';
      if (choice.romanceAction === 'opt_in') {
        nextOptIn = 'open';
        nextStage = 'interested';
      } else if (choice.romanceAction === 'decline') {
        nextOptIn = 'declined';
        nextStage = 'none';
      } else if (choice.romanceAction === 'date_progress') {
        nextStage = nextStage === 'interested' ? 'dating' : 'interested';
      }
      return {
        ...n,
        lastRemark: choice.replyText,
        lastSocialCheckinMinute:
          choiceId === 'checkin' ? state.clock.totalMinutes : n.lastSocialCheckinMinute,
        romanceOptIn: nextOptIn,
        romanceStage: nextStage,
        animState: 'talk' as const,
        facing: Math.atan2(
          state.player.position.x - n.position.x,
          state.player.position.z - n.position.z,
        ),
      };
    });

    const targetNpc = updatedNpcs.find((n) => n.id === dlg.npcId);
    const nextNeeds = applySocialTalkEffect(
      state.player.needs,
      choice.stressDelta,
      choice.moodDelta,
    );

    // Optional romance choices strictly grant zero career rank/reputation bonuses or penalties
    let nextCareer = state.career;
    if (!choice.romanceAction) {
      const repDelta =
        targetNpc?.department === 'IT Operations'
          ? { itOperations: Math.max(0, Math.round(choice.trustDelta / 2)) }
          : { socColleagues: Math.max(0, Math.round(choice.trustDelta / 2)) };
      nextCareer = {
        ...state.career,
        dimensions: applyDimensionDelta(
          state.career.dimensions,
          { collaboration: 1 },
          state.career.specialization,
        ),
        reputation: applyReputationDelta(state.career.reputation, repDelta),
      };
    }

    const nextAtmosphere = choiceId.startsWith('story:')
      ? completeNpcStoryBeat(state.atmosphere, choiceId.slice(6))
      : state.atmosphere;

    set({
      npcs: updatedNpcs,
      career: nextCareer,
      atmosphere: nextAtmosphere,
      player: {
        ...state.player,
        needs: nextNeeds,
      },
      activeDialogue: {
        ...dlg,
        trust: targetNpc?.trust ?? dlg.trust,
        text: choice.replyText,
        choices: [],
      },
    });
  },

  showFeedback: (text, tone = 'info') =>
    set({
      feedbackBanner: {
        id: bannerSeq++,
        text,
        tone,
        expiresAtMs: Date.now() + 4500,
      },
    }),

  setSpeedMultiplier: (speedMultiplier) =>
    set((state) => ({
      clock: { ...state.clock, speedMultiplier, paused: false },
    })),

  toggleClockPause: () =>
    set((state) => ({
      clock: { ...state.clock, paused: !state.clock.paused },
    })),

  syncLiveTransforms: (playerUpdate) => {
    set((state) => {
      const nextRoom = getRoomForPosition(playerUpdate.position);
      const nextPlayer: PlayerState = {
        ...state.player,
        position: playerUpdate.position,
        facing: playerUpdate.facing,
        animState: playerUpdate.animState,
        currentRoom: nextRoom,
      };
      const activePrompt = findNearestInteraction(
        nextPlayer.position,
        state.npcs,
        nextPlayer.seatedAtId,
      );

      let nextEvents = state.events;
      let nextBanner = state.feedbackBanner;
      if (nextRoom !== state.player.currentRoom && state.events.activeEvents.length > 0) {
        const ctx = buildEventDirectorContext({
          day: state.clock.day,
          minuteOfDay: state.clock.minuteOfDay,
          totalMinutes: state.clock.totalMinutes,
          weatherCondition: state.weather.condition,
          npcs: state.npcs,
          operations: state.operations,
          playerNeeds: nextPlayer.needs,
          playerRoom: nextRoom,
          soc: state.soc,
          career: state.career,
          paranormalEventsEnabled: state.settings.audio.paranormalEventsEnabled,
          seed: state.seed,
        });
        const advEv = advanceEventChainForAction(state.events, `room:${nextRoom}`, ctx);
        if (advEv.advancedEvents.length > 0) {
          nextEvents = advEv.director;
          nextBanner = {
            id: bannerSeq++,
            text: `Event clue updated: ${advEv.advancedEvents[0].title}`,
            tone: 'info',
            expiresAtMs: Date.now() + 4500,
          };
        }
      }

      return {
        player: nextPlayer,
        activePrompt,
        events: nextEvents,
        feedbackBanner: nextBanner,
      };
    });
  },

  stepSimulationTick: (realDtSeconds) => {
    const state = get();
    if (state.phase !== 'playing' || state.clock.paused || state.transitionOverlayText) {
      return;
    }

    const safeDt = Number.isFinite(realDtSeconds) ? Math.max(0, realDtSeconds) : 0;
    const STEP_EPSILON = 1e-9;
    const realPerSimMin = getRealSecondsPerSimMinute(state.clock.speedMultiplier);
    const nextAccumulator = state.simTimeAccumulator + safeDt / realPerSimMin;
    const stepCount = Math.floor(nextAccumulator + STEP_EPSILON);
    const remainder = Math.max(0, nextAccumulator - stepCount);

    let nextBanner =
      state.feedbackBanner && Date.now() > state.feedbackBanner.expiresAtMs
        ? null
        : state.feedbackBanner;

    if (stepCount <= 0) {
      if (
        remainder !== state.simTimeAccumulator ||
        nextBanner !== state.feedbackBanner
      ) {
        set({
          simTimeAccumulator: remainder,
          feedbackBanner: nextBanner,
        });
      }
      return;
    }

    let curClock = state.clock;
    let curWeather = state.weather;
    let curPlayer = state.player;
    let curNpcs = state.npcs;
    let curSoc = state.soc;
    let curCareer = state.career;
    let curOps = state.operations;
    let curEndgame = state.endgame;
    let curAtm = state.atmosphere;
    let curEvents = state.events;
    let curDesktop = state.desktop;

    for (let step = 0; step < stepCount; step++) {
      const nextClock = advanceClock(curClock, 1);
      const reset = applyDailyResets(
        nextClock.day,
        curPlayer,
        curNpcs,
        curOps,
        curCareer,
      );

      curWeather = stepWeatherSimulation(
        curWeather,
        nextClock.totalMinutes,
        nextClock.minuteOfDay,
        state.seed,
      );
      const nextNeeds = advanceNeeds(reset.player.needs, 1, {
        isWorkingAtSoc: state.playMode === 'soc',
        isResting: reset.player.animState === 'rest',
        isBriskWalking: reset.player.animState === 'brisk_walk',
      });

      const npcStep = stepAllNpcs(
        reset.npcs,
        BASE_REAL_SECONDS_PER_SIM_MINUTE,
        nextClock.minuteOfDay,
      );

      const shiftIndex = Math.max(1, reset.career.currentShiftIndex || 1);
      const shiftStartMinutes = reset.career.currentShiftStartTotalMinutes ?? 0;
      const activeArchetype = reset.career.shiftArchetypeHistory?.[0];

      const socStep = stepSocSimulation(
        curSoc,
        nextClock.totalMinutes,
        nextClock.minuteOfDay,
        state.seed,
        shiftIndex,
        shiftStartMinutes,
        activeArchetype,
      );

      const careerStep = stepCareerSimulation(
        reset.career,
        socStep.soc,
        nextClock.totalMinutes,
        nextClock.day,
        nextClock.minuteOfDay,
        shiftIndex,
      );

      const ts = formatClockTime(nextClock.minuteOfDay);
      const opsStep = stepOperationsSimulation(
        reset.operations,
        socStep.soc,
        npcStep.npcs,
        careerStep.career,
        nextClock.totalMinutes,
        nextClock.day,
        ts,
        false,
        shiftIndex,
        false,
      );

      const endStep = stepEndgameSimulation(
        curEndgame,
        opsStep.soc,
        nextClock.totalMinutes,
        ts,
        state.seed,
        shiftIndex,
      );

      const atmStep = stepAtmosphereSimulation(
        curAtm,
        npcStep.npcs,
        curWeather.condition,
        nextClock.day,
        nextClock.minuteOfDay,
        ts,
      );

      let nextCareer = opsStep.career;
      let nextDesktop = stepDesktopSimulation(
        curDesktop,
        endStep.soc,
        nextCareer,
        npcStep.npcs,
        nextClock.totalMinutes,
        nextClock.day,
        nextClock.minuteOfDay,
        shiftIndex,
      );

      const shiftEndDue = hasReachedShiftEnd(
        nextClock,
        nextCareer.currentShiftStartDay,
        nextCareer.currentShiftStartTotalMinutes,
      );
      const shouldFireShiftEndReminder =
        shiftEndDue && nextCareer.shiftEndReminderShownForShift < shiftIndex;
      if (shouldFireShiftEndReminder) {
        nextCareer = {
          ...nextCareer,
          shiftEndReminderShownForShift: shiftIndex,
        };
        nextDesktop = appendDesktopNotification(nextDesktop, {
          title: '06:00 Shift Handover Ready',
          body: `Shift #${shiftIndex} watch complete. Submit your handover note in SOC Center → Desk & Team.`,
          appId: 'soc_center',
          day: nextClock.day,
          timestamp: ts,
          read: false,
          tone: 'warning',
        });
      }

      if (socStep.newlyGeneratedAlerts.length > 0) {
        const firstNew = socStep.newlyGeneratedAlerts[0];
        nextDesktop = appendDesktopNotification(nextDesktop, {
          title: `${firstNew.severity} Alert ${firstNew.id}`,
          body: `${firstNew.title} (${firstNew.assetId})`,
          appId: 'soc_center',
          day: nextClock.day,
          timestamp: ts,
          read: false,
          tone: firstNew.severity === 'High' || firstNew.severity === 'Critical' ? 'warning' : 'info',
          relatedAlertId: firstNew.id,
        });
        if (firstNew.severity === 'High' || firstNew.severity === 'Critical') {
          nextBanner = {
            id: bannerSeq++,
            text: `Workstation #01: ${firstNew.severity} alert ${firstNew.id} arrived (${firstNew.assetId}).`,
            tone: 'warning',
            expiresAtMs: Date.now() + 5500,
          };
        }
      } else if (endStep.generatedAlert) {
        nextBanner = {
          id: bannerSeq++,
          text: `Endless Ops Wave #${endStep.endgame.endlessWaveCount}: ${endStep.generatedAlert.id} (${endStep.generatedAlert.assetId}).`,
          tone: 'warning',
          expiresAtMs: Date.now() + 5500,
        };
      } else if (shouldFireShiftEndReminder) {
        nextBanner = {
          id: bannerSeq++,
          text: `06:00 Shift #${shiftIndex} complete — submit your Handover in SOC Center → Desk & Team.`,
          tone: 'warning',
          expiresAtMs: Date.now() + 7000,
        };
      } else if (opsStep.notifications.length > 0) {
        nextBanner = {
          id: bannerSeq++,
          text: opsStep.notifications[0],
          tone: 'positive',
          expiresAtMs: Date.now() + 5500,
        };
      } else if (careerStep.newMessages.length > 0) {
        const msg = careerStep.newMessages[0];
        nextDesktop = appendDesktopNotification(nextDesktop, {
          title: `Mail from ${msg.senderName}`,
          body: msg.subject,
          appId: 'mail',
          day: nextClock.day,
          timestamp: ts,
          read: false,
          tone: 'info',
          relatedAlertId: msg.relatedAlertId,
        });
        nextBanner = {
          id: bannerSeq++,
          text: `Internal Message from ${msg.senderName}: ${msg.subject}`,
          tone: 'info',
          expiresAtMs: Date.now() + 5500,
        };
      } else if (npcStep.shiftEvents.length > 0) {
        nextBanner = {
          id: bannerSeq++,
          text: npcStep.shiftEvents[0],
          tone: 'info',
          expiresAtMs: Date.now() + 5000,
        };
      } else if (atmStep.newAtmosphereEvent) {
        nextBanner = {
          id: bannerSeq++,
          text: `${atmStep.newAtmosphereEvent.title}: ${atmStep.newAtmosphereEvent.description}`,
          tone: 'info',
          expiresAtMs: Date.now() + 5200,
        };
      }

      const nextPlayer = { ...reset.player, needs: nextNeeds };
      const eventCtx = buildEventDirectorContext({
        day: nextClock.day,
        minuteOfDay: nextClock.minuteOfDay,
        totalMinutes: nextClock.totalMinutes,
        weatherCondition: curWeather.condition,
        npcs: npcStep.npcs,
        operations: opsStep.ops,
        playerNeeds: nextPlayer.needs,
        playerRoom: nextPlayer.currentRoom,
        soc: endStep.soc,
        career: nextCareer,
        paranormalEventsEnabled: state.settings.audio.paranormalEventsEnabled,
        seed: state.seed,
      });
      const eventStep = stepEventDirector(curEvents, eventCtx);
      if (eventStep.newEventBanner) {
        nextBanner = {
          id: bannerSeq++,
          text: eventStep.newEventBanner,
          tone: 'info',
          expiresAtMs: Date.now() + 6000,
        };
      }

      curClock = nextClock;
      curPlayer = nextPlayer;
      curNpcs = npcStep.npcs;
      curSoc = endStep.soc;
      curCareer = nextCareer;
      curOps = opsStep.ops;
      curEndgame = endStep.endgame;
      curAtm = atmStep.atmosphere;
      curEvents = eventStep.director;
      curDesktop = nextDesktop;
    }

    const activePrompt = findNearestInteraction(
      curPlayer.position,
      curNpcs,
      curPlayer.seatedAtId,
    );

    const nextAudioSnapshot = evaluateAudioDirector({
      phase: state.phase,
      playMode: state.playMode,
      totalMinutes: curClock.totalMinutes,
      playerRoom: curPlayer.currentRoom,
      weather: curWeather,
      npcs: curNpcs,
      soc: curSoc,
      events: curEvents,
      settings: state.settings.audio,
      dialogueOpen: Boolean(state.activeDialogue),
      hasWarningBanner: nextBanner?.tone === 'warning',
      previousMood: state.audioSnapshot.mood,
    });

    set({
      clock: curClock,
      weather: curWeather,
      player: curPlayer,
      npcs: curNpcs,
      soc: curSoc,
      career: curCareer,
      operations: curOps,
      endgame: curEndgame,
      atmosphere: curAtm,
      events: curEvents,
      audioSnapshot: nextAudioSnapshot,
      desktop: curDesktop,
      simTimeAccumulator: remainder,
      activePrompt,
      feedbackBanner: nextBanner,
    });
  },

  triggerActiveInteraction: () => {
    const state = get();
    if (
      state.phase !== 'playing' ||
      state.transitionOverlayText ||
      pendingTransitionTimer !== null
    ) {
      return {};
    }

    if (state.player.seatedAtId) {
      get().standUpFromWorkstation();
      return { sound: 'stand' };
    }

    const prompt = findNearestInteraction(
      state.player.position,
      state.npcs,
      state.player.seatedAtId,
    );
    if (!prompt) return {};

    if (prompt.isNpcTalk && prompt.npcTarget) {
      const openAlerts = state.soc.alerts.filter((a) => a.status !== 'Closed').length;
      const openIncidents = state.soc.incidents.filter((i) => i.status !== 'Closed').length;
      const storyBeat = getAvailableNpcStoryBeat(state.atmosphere, prompt.npcTarget);
      let nextEvents = state.events;
      if (state.events.activeEvents.length > 0) {
        const ctx = buildEventDirectorContext({
          day: state.clock.day,
          minuteOfDay: state.clock.minuteOfDay,
          totalMinutes: state.clock.totalMinutes,
          weatherCondition: state.weather.condition,
          npcs: state.npcs,
          operations: state.operations,
          playerNeeds: state.player.needs,
          playerRoom: state.player.currentRoom,
          soc: state.soc,
          career: state.career,
          paranormalEventsEnabled: state.settings.audio.paranormalEventsEnabled,
          seed: state.seed,
        });
        nextEvents = advanceEventChainForAction(state.events, `talk:${prompt.npcTarget.id}`, ctx).director;
      }
      set({
        events: nextEvents,
        activeDialogue: buildNpcDialogue(
          prompt.npcTarget,
          openAlerts,
          openIncidents,
          state.weather.condition,
          storyBeat,
          {
            rankTitle: getRankDef(state.career.rankId).title,
            currentTotalMinutes: state.clock.totalMinutes,
          },
        ),
      });
      return { sound: 'dialogue' };
    }

    const obj = prompt.objectDef;
    if (!obj) return {};

    const advanceChain = (
      currentEvents: EventDirectorState,
      actionToken: string,
      slice?: Partial<CatchUpSlice>,
    ) => {
      if (currentEvents.activeEvents.length === 0) return currentEvents;
      const ctx = buildEventDirectorContext({
        day: slice?.clock?.day ?? state.clock.day,
        minuteOfDay: slice?.clock?.minuteOfDay ?? state.clock.minuteOfDay,
        totalMinutes: slice?.clock?.totalMinutes ?? state.clock.totalMinutes,
        weatherCondition: slice?.weather?.condition ?? state.weather.condition,
        npcs: slice?.npcs ?? state.npcs,
        operations: slice?.operations ?? state.operations,
        playerNeeds: slice?.player?.needs ?? state.player.needs,
        playerRoom: slice?.player?.currentRoom ?? state.player.currentRoom,
        soc: slice?.soc ?? state.soc,
        career: slice?.career ?? state.career,
        paranormalEventsEnabled: state.settings.audio.paranormalEventsEnabled,
        seed: state.seed,
      });
      return advanceEventChainForAction(currentEvents, actionToken, ctx).director;
    };

    switch (obj.type) {
      case 'workstation': {
        const usePos = obj.usePosition ?? state.player.position;
        const useFacing = obj.useFacing ?? Math.PI;
        const nextEvents = advanceChain(state.events, 'soc_work');
        set({
          playMode: 'soc',
          activeDialogue: null,
          events: nextEvents,
          player: {
            ...state.player,
            position: { ...usePos },
            facing: useFacing,
            animState: 'typing',
            seatedAtId: obj.id,
            currentRoom: getRoomForPosition(usePos),
          },
          activePrompt: {
            id: 'stand_up',
            label: 'Stand Up from Workstation',
            sublabel: 'Return to 3D Office',
          },
        });
        return { sound: 'workstation' };
      }

      case 'coffee_machine': {
        const adv = advanceTimeConsumingSystems(state, obj.timeCostMinutes);
        const nextNeeds = applyCoffeeEffect(
          adv.player.needs,
          adv.player.caffeineCoffeesToday,
        );
        const nextEvents = advanceChain(state.events, 'interact:coffee_machine', adv);
        const overCaffeinated =
          adv.player.needs.caffeine >= 70 || adv.player.caffeineCoffeesToday >= 4;
        set({
          ...adv,
          events: nextEvents,
          player: {
            ...adv.player,
            needs: nextNeeds,
            caffeineCoffeesToday: adv.player.caffeineCoffeesToday + 1,
          },
          feedbackBanner: {
            id: bannerSeq++,
            text: overCaffeinated
              ? 'Espresso brewed. High caffeine tolerance — diminishing focus boost and added jitter stress.'
              : 'Fresh coffee brewed (+Energy, +Focus). 5 minutes elapsed.',
            tone: overCaffeinated ? 'warning' : 'positive',
            expiresAtMs: Date.now() + 4500,
          },
        });
        return { sound: 'coffee' };
      }

      case 'tea_station': {
        const adv = advanceTimeConsumingSystems(state, obj.timeCostMinutes);
        const nextNeeds = applyTeaEffect(adv.player.needs);
        set({
          ...adv,
          player: {
            ...adv.player,
            needs: nextNeeds,
          },
          feedbackBanner: {
            id: bannerSeq++,
            text: 'Steeped warm herbal tea (-Stress, +Hydration, +Focus). 4 minutes elapsed.',
            tone: 'positive',
            expiresAtMs: Date.now() + 4500,
          },
        });
        return { sound: 'tea' };
      }

      case 'water_dispenser': {
        const adv = advanceTimeConsumingSystems(state, obj.timeCostMinutes);
        const nextNeeds = applyWaterEffect(adv.player.needs);
        set({
          ...adv,
          player: {
            ...adv.player,
            needs: nextNeeds,
          },
          feedbackBanner: {
            id: bannerSeq++,
            text: 'Drank cold filtered water (Thirst relieved, +Focus).',
            tone: 'positive',
            expiresAtMs: Date.now() + 4000,
          },
        });
        return { sound: 'water' };
      }

      case 'pantry_snack': {
        const adv = advanceTimeConsumingSystems(state, obj.timeCostMinutes);
        const nextNeeds = applySnackEffect(adv.player.needs);
        set({
          ...adv,
          player: {
            ...adv.player,
            needs: nextNeeds,
          },
          feedbackBanner: {
            id: bannerSeq++,
            text: 'Ate a quick sandwich from the cooler (Hunger reduced, +Mood). 6 minutes elapsed.',
            tone: 'positive',
            expiresAtMs: Date.now() + 4200,
          },
        });
        return { sound: 'snack' };
      }

      case 'restroom_door': {
        const expectedEpoch = sessionEpoch;
        const transitionToken = ++activeTransitionToken;
        set({ transitionOverlayText: 'Using restroom...' });
        pendingTransitionTimer = globalThis.setTimeout(() => {
          pendingTransitionTimer = null;
          if (expectedEpoch !== sessionEpoch || transitionToken !== activeTransitionToken) {
            return;
          }
          const cur = get();
          if (
            cur.phase !== 'playing' ||
            cur.playMode !== 'office' ||
            !cur.transitionOverlayText
          ) {
            return;
          }
          const adv = advanceTimeConsumingSystems(cur, obj.timeCostMinutes);
          const nextNeeds = applyRestroomEffect(adv.player.needs);
          set({
            ...adv,
            player: {
              ...adv.player,
              needs: nextNeeds,
            },
            transitionOverlayText: null,
            feedbackBanner: {
              id: bannerSeq++,
              text: 'Restroom break complete (Comfort restored). 4 minutes elapsed.',
              tone: 'positive',
              expiresAtMs: Date.now() + 4000,
            },
          });
        }, 650);
        return { sound: 'restroom' };
      }

      case 'break_sofa': {
        const expectedEpoch = sessionEpoch;
        const transitionToken = ++activeTransitionToken;
        set({ transitionOverlayText: 'Resting on lounge sofa (15 min)...' });
        pendingTransitionTimer = globalThis.setTimeout(() => {
          pendingTransitionTimer = null;
          if (expectedEpoch !== sessionEpoch || transitionToken !== activeTransitionToken) {
            return;
          }
          const cur = get();
          if (
            cur.phase !== 'playing' ||
            cur.playMode !== 'office' ||
            !cur.transitionOverlayText
          ) {
            return;
          }
          const adv = advanceTimeConsumingSystems(cur, obj.timeCostMinutes, true);
          const nextNeeds = applyShortRestEffect(
            adv.player.needs,
            adv.player.caffeineCoffeesToday,
          );
          set({
            ...adv,
            player: {
              ...adv.player,
              needs: nextNeeds,
            },
            transitionOverlayText: null,
            feedbackBanner: {
              id: bannerSeq++,
              text: 'Short break complete (+Energy, -Stress, +Focus). 15 minutes elapsed.',
              tone: 'positive',
              expiresAtMs: Date.now() + 4500,
            },
          });
        }, 700);
        return { sound: 'click' };
      }

      case 'whiteboard': {
        set({ activeModal: 'whiteboard' });
        return { sound: 'click' };
      }

      case 'supervisor_desk':
      case 'entrance_desk': {
        const nextEvents = advanceChain(state.events, `interact:${obj.type}`);
        set({ activeModal: 'roster', events: nextEvents });
        return { sound: obj.type === 'entrance_desk' ? 'door' : 'click' };
      }

      case 'meeting_table': {
        const adv = advanceTimeConsumingSystems(state, obj.timeCostMinutes);
        const nextNeeds = applySocialTalkEffect(adv.player.needs, -4, 4);
        const nextEvents = advanceChain(state.events, 'interact:meeting_table', adv);
        const openCount = adv.soc.alerts.filter((a) => a.status !== 'Closed').length;
        set({
          ...adv,
          events: nextEvents,
          player: { ...adv.player, needs: nextNeeds },
          feedbackBanner: {
            id: bannerSeq++,
            text: `Briefing Room review: ${openCount} open alerts queued, #CHG-219 VPN maintenance verified (+Focus, -Stress).`,
            tone: 'info',
            expiresAtMs: Date.now() + 5000,
          },
        });
        return { sound: 'click' };
      }

      case 'server_terminal': {
        const adv = advanceTimeConsumingSystems(state, obj.timeCostMinutes);
        const clueRes = discoverMysteryClue(
          adv.atmosphere,
          'clue_vault_checksum',
          adv.clock.day,
          formatClockTime(adv.clock.minuteOfDay),
        );
        const nextEvents = advanceChain(state.events, 'interact:server_terminal', adv);
        set({
          ...adv,
          events: nextEvents,
          atmosphere: clueRes.atmosphere,
          feedbackBanner: {
            id: bannerSeq++,
            text: clueRes.newlyDiscovered
              ? `Server Vault Terminal: Backup healthy (19.4°C) · Found optional note ${clueRes.newlyDiscovered.code}.`
              : 'Server Vault Terminal: Backup array & evidence ledger healthy (19.4°C, zero rack faults).',
            tone: 'positive',
            expiresAtMs: Date.now() + 5000,
          },
        });
        return { sound: 'workstation' };
      }

      case 'executive_terminal': {
        const adv = advanceTimeConsumingSystems(state, obj.timeCostMinutes);
        const clueRes = discoverMysteryClue(
          adv.atmosphere,
          'clue_exec_seal',
          adv.clock.day,
          formatClockTime(adv.clock.minuteOfDay),
        );
        const nextEvents = advanceChain(state.events, 'interact:executive_terminal', adv);
        const posture = adv.career.company.securityPosture;
        const confidence = adv.career.company.stakeholderConfidence;
        set({
          ...adv,
          events: nextEvents,
          atmosphere: clueRes.atmosphere,
          feedbackBanner: {
            id: bannerSeq++,
            text: clueRes.newlyDiscovered
              ? `Executive Suite Console: Posture ${posture}/100 · Confidence ${confidence}/100 · Found ${clueRes.newlyDiscovered.code}.`
              : `Executive Suite Console: Posture ${posture}/100 · Confidence ${confidence}/100 · Strategies ratified: ${adv.endgame.strategies.filter((s) => s.status === 'Adopted').length}.`,
            tone: 'info',
            expiresAtMs: Date.now() + 5200,
          },
        });
        return { sound: 'chime' };
      }

      case 'archive_cabinet': {
        const ts = formatClockTime(state.clock.minuteOfDay);
        const clueRes = discoverMysteryClue(
          state.atmosphere,
          'clue_archive_binder',
          state.clock.day,
          ts,
        );
        const nextEvents = advanceChain(state.events, 'interact:archive_cabinet');
        set({
          events: nextEvents,
          atmosphere: clueRes.atmosphere,
          activeModal: 'archive',
          feedbackBanner: clueRes.newlyDiscovered
            ? {
                id: bannerSeq++,
                text: `Optional Archive Discovery (${clueRes.newlyDiscovered.code}): ${clueRes.newlyDiscovered.title}.`,
                tone: 'positive',
                expiresAtMs: Date.now() + 5000,
              }
            : state.feedbackBanner,
        });
        return { sound: 'archive' };
      }

      case 'window_view': {
        const adv = advanceTimeConsumingSystems(state, obj.timeCostMinutes);
        const nextNeeds = applySocialTalkEffect(adv.player.needs, -4, 4);
        const nextEvents = advanceChain(state.events, 'interact:window_view', adv);
        const label = formatWeatherLabel(adv.weather.condition, adv.clock.minuteOfDay);
        set({
          ...adv,
          events: nextEvents,
          player: { ...adv.player, needs: nextNeeds },
          feedbackBanner: {
            id: bannerSeq++,
            text: `North Observation Glass: ${label} (${adv.weather.temperatureC}°C) over the city skyline.`,
            tone: 'info',
            expiresAtMs: Date.now() + 4500,
          },
        });
        return { sound: 'click' };
      }
    }
    return {};
  },

  standUpFromWorkstation: () => {
    const state = get();
    const standPos = { x: -5.6, z: -2.45 };
    set({
      playMode: 'office',
      player: {
        ...state.player,
        position: standPos,
        facing: 0,
        animState: 'idle',
        seatedAtId: null,
        currentRoom: getRoomForPosition(standPos),
      },
      activePrompt: findNearestInteraction(standPos, state.npcs, null),
    });
  },

  transitionAlert: (alertId, status) => {
    set((state) => {
      const ts = formatClockTime(state.clock.minuteOfDay);
      const nextSoc = transitionAlertStatus(state.soc, alertId, status, state.player.name, ts);
      const updatedAlert = nextSoc.alerts.find((a) => a.id === alertId);
      const nextDesktop = updatedAlert
        ? syncTicketsWithAlertOutcome(
            state.desktop,
            updatedAlert,
            `Ticket correlated with ${alertId} (${status}).`,
          )
        : state.desktop;
      return {
        soc: nextSoc,
        desktop: nextDesktop,
        feedbackBanner: {
          id: bannerSeq++,
          text: `${alertId} moved to ${status}.`,
          tone: 'info',
          expiresAtMs: Date.now() + 3000,
        },
      };
    });
  },

  classifyAlert: (alertId, classification) => {
    set((state) => {
      const ts = formatClockTime(state.clock.minuteOfDay);
      const alert = state.soc.alerts.find((a) => a.id === alertId);
      const nextSoc = setAlertClassification(
        state.soc,
        alertId,
        classification,
        state.player.name,
        ts,
      );

      let nextCareer = state.career;
      if (alert && alert.classification === 'Unclassified' && classification !== 'Unclassified') {
        const truth = alert.scenarioKey ? SCENARIO_TRUTHS[alert.scenarioKey] : undefined;
        let triageDelta = 2;
        let repDelta: Partial<CareerState['reputation']> = { socColleagues: 1 };
        if (truth) {
          const matched =
            (truth.expectedVerdict === 'Benign / Change Ticket' &&
              (classification === 'Benign / Expected' || classification === 'False Positive')) ||
            (truth.expectedVerdict === 'Misconfiguration' &&
              classification === 'Misconfiguration') ||
            (truth.expectedVerdict === 'Malicious' && classification === 'True Positive');
          triageDelta = matched ? 4 : -1;
          repDelta = matched ? { socColleagues: 2, leadership: 1 } : { socColleagues: -1 };
        }
        nextCareer = {
          ...nextCareer,
          dimensions: applyDimensionDelta(
            nextCareer.dimensions,
            { triageJudgment: triageDelta },
            nextCareer.specialization,
          ),
          reputation: applyReputationDelta(nextCareer.reputation, repDelta),
        };
      }

      const updatedAlert = nextSoc.alerts.find((a) => a.id === alertId);
      const nextDesktop = updatedAlert
        ? syncTicketsWithAlertOutcome(
            state.desktop,
            updatedAlert,
            `Alert ${alertId} classified as ${classification}.`,
          )
        : state.desktop;

      return {
        soc: nextSoc,
        career: nextCareer,
        desktop: nextDesktop,
      };
    });
  },

  toggleGuidedStep: (alertId, stepId) => {
    set((state) => ({
      soc: toggleAlertGuidedStep(state.soc, alertId, stepId),
    }));
  },

  togglePinEvidence: (alertId, eventId) => {
    set((state) => {
      const ts = formatClockTime(state.clock.minuteOfDay);
      const alert = state.soc.alerts.find((a) => a.id === alertId);
      const wasPinned = alert?.pinnedEvidenceIds.includes(eventId) ?? false;
      return {
        soc: togglePinEvidenceOnAlert(state.soc, alertId, eventId, state.player.name, ts),
        career: !wasPinned
          ? {
              ...state.career,
              dimensions: applyDimensionDelta(
                state.career.dimensions,
                { evidenceHandling: 1 },
                state.career.specialization,
              ),
            }
          : state.career,
      };
    });
  },

  updateAlertNote: (alertId, note) => {
    set((state) => ({
      soc: updateAlertNoteText(state.soc, alertId, note),
    }));
  },

  addAlertHypothesis: (alertId, statement, confidenceNote, supportingEventIds) => {
    set((state) => {
      const ts = formatClockTime(state.clock.minuteOfDay);
      return {
        soc: addHypothesisToAlert(
          state.soc,
          alertId,
          statement,
          confidenceNote,
          supportingEventIds,
          state.player.name,
          ts,
        ),
        career: {
          ...state.career,
          dimensions: applyDimensionDelta(
            state.career.dimensions,
            { evidenceHandling: 2, documentation: 1 },
            state.career.specialization,
          ),
        },
        feedbackBanner: {
          id: bannerSeq++,
          text: `Hypothesis logged for ${alertId}.`,
          tone: 'info',
          expiresAtMs: Date.now() + 3000,
        },
      };
    });
  },

  setHypothesisStatus: (alertId, hypothesisId, status) => {
    set((state) => {
      const ts = formatClockTime(state.clock.minuteOfDay);
      return {
        soc: updateHypothesisStatus(
          state.soc,
          alertId,
          hypothesisId,
          status,
          state.player.name,
          ts,
        ),
      };
    });
  },

  openIncidentFromAlert: (alertId) => {
    const state = get();
    const res = createIncidentFromAlert(
      state.soc,
      alertId,
      state.player.name,
      state.clock.totalMinutes,
      state.clock.minuteOfDay,
    );
    if (!res.incident) return null;
    set({
      soc: res.soc,
      feedbackBanner: {
        id: bannerSeq++,
        text: `Incident ${res.incident.id} opened from ${alertId}.`,
        tone: 'warning',
        expiresAtMs: Date.now() + 4500,
      },
    });
    return res.incident.id;
  },

  correlateAlertToIncident: (alertId, incidentId) => {
    set((state) => {
      const ts = formatClockTime(state.clock.minuteOfDay);
      return {
        soc: linkAlertToIncident(state.soc, alertId, incidentId, state.player.name, ts),
        feedbackBanner: {
          id: bannerSeq++,
          text: `Correlated ${alertId} into ${incidentId}.`,
          tone: 'positive',
          expiresAtMs: Date.now() + 3500,
        },
      };
    });
  },

  toggleIncidentEvidence: (incidentId, eventId) => {
    set((state) => {
      const ts = formatClockTime(state.clock.minuteOfDay);
      return {
        soc: pinEventToIncident(state.soc, incidentId, eventId, state.player.name, ts),
      };
    });
  },

  executeIncidentResponse: (incidentId, actionId, targetRef) => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = executeDefensiveResponse(
      state.soc,
      incidentId,
      actionId,
      targetRef,
      state.player.name,
      state.clock.totalMinutes,
      ts,
    );
    if (!res.executed) return;

    const premature = Boolean(res.executed.prematureWarning);
    let nextCareer = state.career;
    if (premature) {
      nextCareer = {
        ...nextCareer,
        dimensions: applyDimensionDelta(
          nextCareer.dimensions,
          { responseAppropriateness: -3, businessAwareness: -3 },
          nextCareer.specialization,
        ),
        reputation: applyReputationDelta(nextCareer.reputation, {
          businessUnits: -3,
          itOperations: -2,
        }),
        company: {
          ...nextCareer.company,
          operationalDisruption: clamp100(nextCareer.company.operationalDisruption + 6),
          stakeholderConfidence: clamp100(nextCareer.company.stakeholderConfidence - 3),
        },
      };
      nextCareer = appendConsequence(nextCareer, {
        day: state.clock.day,
        timestamp: ts,
        category: 'Incident',
        summary: `Disruptive response on ${res.executed.targetRef} (${res.executed.label})`,
        impactNote: res.executed.prematureWarning ?? 'Impacted shared business service.',
      });
    } else {
      const awarenessGain = actionId === 'notify_owner' ? 3 : 1;
      const repGain =
        actionId === 'notify_owner'
          ? { businessUnits: 3, leadership: 1 }
          : actionId === 'request_it_support'
            ? { itOperations: 2 }
            : { socColleagues: 1 };
      nextCareer = {
        ...nextCareer,
        dimensions: applyDimensionDelta(
          nextCareer.dimensions,
          { responseAppropriateness: 2, businessAwareness: awarenessGain },
          nextCareer.specialization,
        ),
        reputation: applyReputationDelta(nextCareer.reputation, repGain),
        company: {
          ...nextCareer.company,
          securityPosture: clamp100(
            nextCareer.company.securityPosture + (actionId === 'initiate_recovery' ? 2 : 1),
          ),
        },
      };
    }

    const careerStep = stepCareerSimulation(
      nextCareer,
      res.soc,
      state.clock.totalMinutes,
      state.clock.day,
      state.clock.minuteOfDay,
      Math.max(1, nextCareer.currentShiftIndex || 1),
    );

    const nextSpecializations =
      actionId === 'preserve_snapshot'
        ? registerCapturedSnapshot(state.specializations, res.executed.targetRef, ts)
        : state.specializations;

    set({
      soc: res.soc,
      career: careerStep.career,
      specializations: nextSpecializations,
      feedbackBanner: {
        id: bannerSeq++,
        text: res.executed.prematureWarning
          ? `${res.executed.label} applied — Warning: ${res.executed.prematureWarning}`
          : `${res.executed.label} applied to ${res.executed.targetRef}.`,
        tone: res.executed.prematureWarning ? 'warning' : 'positive',
        expiresAtMs: Date.now() + 5500,
      },
    });
  },

  rollbackIncidentResponse: (incidentId, executedActionId) => {
    set((state) => {
      const ts = formatClockTime(state.clock.minuteOfDay);
      return {
        soc: rollbackDefensiveResponse(
          state.soc,
          incidentId,
          executedActionId,
          state.player.name,
          ts,
        ),
        feedbackBanner: {
          id: bannerSeq++,
          text: `Defensive action ${executedActionId} rolled back.`,
          tone: 'info',
          expiresAtMs: Date.now() + 3500,
        },
      };
    });
  },

  toggleIncidentValidation: (incidentId, stepId) => {
    set((state) => {
      const ts = formatClockTime(state.clock.minuteOfDay);
      return {
        soc: toggleIncidentValidationStep(state.soc, incidentId, stepId, state.player.name, ts),
      };
    });
  },

  setIncidentStatus: (incidentId, status) => {
    set((state) => {
      const ts = formatClockTime(state.clock.minuteOfDay);
      return {
        soc: updateIncidentStatus(state.soc, incidentId, status, state.player.name, ts),
      };
    });
  },

  setIncidentNotes: (incidentId, notes) => {
    set((state) => ({
      soc: updateIncidentNotes(state.soc, incidentId, notes),
    }));
  },

  generateReportForIncident: (incidentId, overrides) => {
    set((state) => {
      const ts = formatClockTime(state.clock.minuteOfDay);
      const nextSoc = generateIncidentReport(
        state.soc,
        incidentId,
        state.player.name,
        ts,
        overrides,
      );
      const generatedInc = nextSoc.incidents.find((i) => i.id === incidentId);
      const generated = generatedInc?.report;
      let nextCareer = state.career;
      let nextDesktop = state.desktop;
      if (generated && generatedInc) {
        const docGain =
          generated.evaluation.verdict === 'Strong'
            ? 5
            : generated.evaluation.verdict === 'Adequate'
              ? 3
              : 1;
        nextCareer = {
          ...nextCareer,
          dimensions: applyDimensionDelta(
            nextCareer.dimensions,
            { documentation: docGain, businessAwareness: 2 },
            nextCareer.specialization,
          ),
          reputation: applyReputationDelta(nextCareer.reputation, {
            leadership: generated.evaluation.verdict === 'Strong' ? 3 : 1,
            socColleagues: 2,
          }),
          company: {
            ...nextCareer.company,
            securityPosture: clamp100(nextCareer.company.securityPosture + 2),
            stakeholderConfidence: clamp100(nextCareer.company.stakeholderConfidence + 2),
          },
        };
        nextCareer = appendConsequence(nextCareer, {
          day: state.clock.day,
          timestamp: ts,
          category: 'Incident',
          summary: `Published PIR for ${incidentId} (${generated.evaluation.verdict} · ${generated.evaluation.score}/100)`,
          impactNote: 'Leadership and Security Posture updated from documented root cause.',
        });
        nextDesktop = recordPirFileInDesktop(
          nextDesktop,
          generatedInc,
          state.clock.day,
          Math.max(1, state.career.currentShiftIndex || 1),
        );
        nextDesktop = appendDesktopNotification(nextDesktop, {
          title: `PIR Saved: ${incidentId}`,
          body: `Saved to File Explorer (/Incident-Reports) — Score ${generated.evaluation.score}/100.`,
          appId: 'files',
          day: state.clock.day,
          timestamp: ts,
          read: false,
          tone: 'positive',
          relatedIncidentId: incidentId,
        });
      }

      return {
        soc: nextSoc,
        career: nextCareer,
        desktop: nextDesktop,
        feedbackBanner: {
          id: bannerSeq++,
          text: `Post-Incident Review generated for ${incidentId}.`,
          tone: 'positive',
          expiresAtMs: Date.now() + 4000,
        },
      };
    });
  },

  markMessageRead: (messageId) => {
    set((state) => ({
      career: {
        ...state.career,
        messages: state.career.messages.map((m) =>
          m.id === messageId ? { ...m, read: true } : m,
        ),
      },
    }));
  },

  replyToMessage: (messageId, choiceId) => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = applyMessageReply(
      state.career,
      state.npcs,
      messageId,
      choiceId,
      state.clock.day,
      ts,
    );
    if (!res.replyOption) return;
    const nextNeeds = applySocialTalkEffect(
      state.player.needs,
      res.replyOption.stressDelta ?? -1,
      res.replyOption.moodDelta ?? 2,
    );
    set({
      career: res.career,
      npcs: res.npcs,
      player: { ...state.player, needs: nextNeeds },
      feedbackBanner: {
        id: bannerSeq++,
        text: `Reply sent: ${res.replyOption.consequenceSummary}`,
        tone: 'positive',
        expiresAtMs: Date.now() + 4500,
      },
    });
  },

  selectSpecialization: (spec) => {
    const state = get();
    const rankOrder = getRankDef(state.career.rankId).order;
    if (rankOrder < 2) {
      set({
        feedbackBanner: {
          id: bannerSeq++,
          text: 'Specialization unlocks after promotion to SOC Analyst.',
          tone: 'warning',
          expiresAtMs: Date.now() + 4000,
        },
      });
      return;
    }
    const ts = formatClockTime(state.clock.minuteOfDay);
    const nextCareer = appendConsequence(
      { ...state.career, specialization: spec },
      {
        day: state.clock.day,
        timestamp: ts,
        category: 'Career',
        summary: `Selected operational specialty: ${spec}`,
        impactNote: 'Future competency growth reflects your chosen specialization track.',
      },
    );
    set({
      career: nextCareer,
      feedbackBanner: {
        id: bannerSeq++,
        text: `Operational specialty set to ${spec}.`,
        tone: 'positive',
        expiresAtMs: Date.now() + 4000,
      },
    });
  },

  runPerformanceEvaluation: () => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const shiftIndex = Math.max(1, state.career.currentShiftIndex || 1);
    const res = evaluatePlayerPerformance(
      state.career,
      state.soc,
      state.npcs,
      state.player.shiftsCompleted,
      state.clock.day,
      ts,
      shiftIndex,
    );
    const nextRoleTitle = res.promotedTo
      ? getRankDef(res.promotedTo).title
      : state.player.roleTitle;

    set({
      career: res.career,
      player: {
        ...state.player,
        roleTitle: nextRoleTitle,
      },
      feedbackBanner: {
        id: bannerSeq++,
        text: res.promotedTo
          ? `Promoted to ${nextRoleTitle}! Review score: ${res.review.overallScore}/100.`
          : `Performance evaluation logged (${res.review.verdict} · ${res.review.overallScore}/100).`,
        tone: res.promotedTo ? 'positive' : 'info',
        expiresAtMs: Date.now() + 5500,
      },
    });
  },

  completeShiftHandover: (summaryNote) => {
    const state = get();
    const completingShiftIndex = Math.max(1, state.career.currentShiftIndex || 1);
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = applyShiftHandover(
      state.career,
      state.soc,
      state.npcs,
      state.player.name,
      state.clock.day,
      ts,
      summaryNote,
      state.clock.minuteOfDay,
    );
    const desktopWithHandover = recordHandoverFileInDesktop(state.desktop, res.handover);

    // Advance via chunked simulation through the skipped off-shift daytime period to next 22:00 start
    const minutesUntilNextNight = getMinutesUntilNextNightShift(state.clock.minuteOfDay);
    const caughtUp = runCatchUpSimulation(
      {
        clock: state.clock,
        weather: state.weather,
        player: state.player,
        npcs: res.npcs,
        soc: state.soc,
        career: res.career,
        operations: state.operations,
        endgame: state.endgame,
        atmosphere: state.atmosphere,
        desktop: desktopWithHandover,
      },
      state.seed,
      minutesUntilNextNight,
      {
        updatePlayerNeeds: false,
        isOffShiftCatchUp: true,
      },
    );

    const nextShiftIndex = completingShiftIndex + 1;
    const nextClock = caughtUp.clock;
    const startTs = formatClockTime(nextClock.minuteOfDay);
    const prevArchetypes = caughtUp.career.shiftArchetypeHistory ?? [];
    const nextArchetype = selectNextShiftArchetype(
      nextShiftIndex,
      state.seed,
      prevArchetypes,
    );

    const careerForNextShift: CareerState = {
      ...caughtUp.career,
      currentShiftIndex: nextShiftIndex,
      currentShiftStartDay: nextClock.day,
      currentShiftStartTotalMinutes: nextClock.totalMinutes,
      shiftArchetypeHistory: [nextArchetype, ...prevArchetypes].slice(
        0,
        12,
      ),
      calendar: ensureCalendarSchedule(
        caughtUp.career.calendar,
        nextShiftIndex,
        nextClock.day,
      ),
    };

    const nextCareerStep = stepCareerSimulation(
      careerForNextShift,
      caughtUp.soc,
      nextClock.totalMinutes,
      nextClock.day,
      nextClock.minuteOfDay,
      nextShiftIndex,
    );

    // Reset NPCs cleanly to start of night shift (Marcus & Elena on duty at desks, Devon & Priya off-duty at entrance)
    const nextNpcs = caughtUp.npcs.map((n) => {
      const normalized = normalizeNpcState(n);
      if (n.id === 'npc_marcus' || n.id === 'npc_elena') {
        return {
          ...normalized,
          onDuty: true,
          position: { ...n.deskPosition },
          facing: n.deskFacing,
          activity: 'working' as const,
          animState: 'typing' as const,
          path: [],
          pathIndex: 0,
          stateTimerSeconds: 18,
        };
      }
      return {
        ...normalized,
        onDuty: false,
        position: { ...ENTRANCE_SPOT },
        facing: Math.PI / 2,
        activity: 'off_duty' as const,
        animState: 'idle' as const,
        path: [],
        pathIndex: 0,
        stateTimerSeconds: 0,
      };
    });

    const nextOpsStep = stepOperationsSimulation(
      caughtUp.operations,
      caughtUp.soc,
      nextNpcs,
      nextCareerStep.career,
      nextClock.totalMinutes,
      nextClock.day,
      startTs,
      true,
      nextShiftIndex,
      false,
    );

    set({
      clock: nextClock,
      weather: caughtUp.weather,
      soc: nextOpsStep.soc,
      career: nextOpsStep.career,
      operations: nextOpsStep.ops,
      endgame: caughtUp.endgame,
      atmosphere: caughtUp.atmosphere,
      desktop: caughtUp.desktop,
      npcs: nextNpcs,
      player: {
        ...caughtUp.player,
        roleTitle: getRankDef(nextOpsStep.career.rankId).title,
        shiftsCompleted: caughtUp.player.shiftsCompleted + 1,
        needs: {
          ...caughtUp.player.needs,
          energy: 92,
          focus: 86,
          stress: Math.max(8, Math.round(caughtUp.player.needs.stress * 0.4)),
          hunger: 20,
          thirst: 18,
          bladder: 15,
          caffeine: 0,
        },
      },
      feedbackBanner: {
        id: bannerSeq++,
        text:
          nextOpsStep.notifications.length > 0
            ? `Shift #${completingShiftIndex} complete · ${nextOpsStep.notifications[0]}`
            : `Shift #${completingShiftIndex} handover complete (${res.handover.qualityVerdict}). Welcome to Shift #${nextShiftIndex} (${formatCalendarDate(nextClock.day)}, 22:00 · ${nextArchetype}).`,
        tone: 'positive',
        expiresAtMs: Date.now() + 5500,
      },
    });
  },

  delegateAlert: (alertId, npcId) => {
    const state = get();
    if (resolveToolAuthority(state.career.rankId, 'delegation') === 'locked') {
      set({
        feedbackBanner: {
          id: bannerSeq++,
          text: 'General alert delegation unlocks at SOC Analyst rank.',
          tone: 'warning',
          expiresAtMs: Date.now() + 4000,
        },
      });
      return;
    }
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = delegateAlertToNpc(
      state.operations,
      state.soc,
      state.npcs,
      state.career,
      alertId,
      npcId,
      state.player.name,
      state.clock.day,
      ts,
    );
    if (res.error) {
      set({
        feedbackBanner: {
          id: bannerSeq++,
          text: res.error,
          tone: 'warning',
          expiresAtMs: Date.now() + 4000,
        },
      });
      return;
    }
    const npcName = state.npcs.find((n) => n.id === npcId)?.name ?? 'Analyst';
    set({
      operations: res.ops,
      soc: res.soc,
      career: res.career,
      feedbackBanner: {
        id: bannerSeq++,
        text: `Delegated ${alertId} to ${npcName}.`,
        tone: 'positive',
        expiresAtMs: Date.now() + 4000,
      },
    });
  },

  mentorNpc: (npcId) => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = mentorTeamMember(
      state.operations,
      state.npcs,
      state.career,
      npcId,
      state.clock.day,
      ts,
    );
    if (res.error) {
      set({
        feedbackBanner: {
          id: bannerSeq++,
          text: res.error,
          tone: 'warning',
          expiresAtMs: Date.now() + 4000,
        },
      });
      return;
    }
    const npcName = state.npcs.find((n) => n.id === npcId)?.name ?? 'Analyst';
    set({
      operations: res.ops,
      npcs: res.npcs,
      career: res.career,
      feedbackBanner: {
        id: bannerSeq++,
        text: `Coaching session completed with ${npcName} (+Skill, +Morale, -Workload).`,
        tone: 'positive',
        expiresAtMs: Date.now() + 4200,
      },
    });
  },

  activateProject: (projectId, leadNpcId) => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = startSecurityProject(
      state.operations,
      state.npcs,
      state.career,
      projectId,
      leadNpcId,
      state.clock.day,
      ts,
    );
    if (res.error) {
      set({
        feedbackBanner: {
          id: bannerSeq++,
          text: res.error,
          tone: 'warning',
          expiresAtMs: Date.now() + 4500,
        },
      });
      return;
    }
    set({
      operations: res.ops,
      career: res.career,
      feedbackBanner: {
        id: bannerSeq++,
        text: `Security project ${projectId} funded and activated.`,
        tone: 'positive',
        expiresAtMs: Date.now() + 4500,
      },
    });
  },

  toggleProjectStatus: (projectId) => {
    set((state) => ({
      operations: toggleProjectPause(state.operations, projectId),
    }));
  },

  rebalanceBudget: (field, deltaK) => {
    set((state) => ({
      operations: updateBudgetReserve(state.operations, field, deltaK),
    }));
  },

  runThreatHunt: (huntId, customKeyword) => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = runThreatHuntQuery(
      state.specializations,
      state.soc,
      state.career,
      huntId,
      customKeyword,
      state.clock.day,
      ts,
    );
    set({
      specializations: res.specs,
      career: res.career,
      feedbackBanner: {
        id: bannerSeq++,
        text: `Threat Hunt ${huntId} completed (${res.matchedCount} telemetry match(es)).`,
        tone: res.matchedCount > 0 ? 'positive' : 'info',
        expiresAtMs: Date.now() + 4500,
      },
    });
  },

  analyzeForensics: (artifactId) => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = analyzeForensicArtifact(
      state.specializations,
      state.soc,
      state.career,
      artifactId,
      state.clock.day,
      ts,
    );
    if (res.error) {
      set({
        feedbackBanner: {
          id: bannerSeq++,
          text: res.error,
          tone: 'warning',
          expiresAtMs: Date.now() + 3500,
        },
      });
      return;
    }
    set({
      specializations: res.specs,
      soc: res.soc,
      career: res.career,
      feedbackBanner: {
        id: bannerSeq++,
        text: `Forensic analysis complete on ${artifactId}; clues extracted.`,
        tone: 'positive',
        expiresAtMs: Date.now() + 4500,
      },
    });
  },

  setDetectionRuleStatus: (ruleId, nextStatus) => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = updateDetectionRuleStatus(
      state.specializations,
      state.career,
      ruleId,
      nextStatus,
      state.clock.day,
      ts,
    );
    set({
      specializations: res.specs,
      career: res.career,
      feedbackBanner: {
        id: bannerSeq++,
        text: `Detection rule ${ruleId} switched to ${nextStatus}.`,
        tone: 'info',
        expiresAtMs: Date.now() + 3500,
      },
    });
  },

  tuneDetectionRule: (ruleId) => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = tuneDetectionRulePrecision(
      state.specializations,
      state.career,
      ruleId,
      state.clock.day,
      ts,
    );
    set({
      specializations: res.specs,
      career: res.career,
      feedbackBanner: {
        id: bannerSeq++,
        text: `Rule ${ruleId} tuned for higher precision and lower alert noise.`,
        tone: 'positive',
        expiresAtMs: Date.now() + 4500,
      },
    });
  },

  blockIntelIoc: (iocId) => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = blockThreatIntelIndicator(
      state.specializations,
      state.soc,
      state.career,
      iocId,
      state.clock.day,
      ts,
    );
    set({
      specializations: res.specs,
      soc: res.soc,
      career: res.career,
      feedbackBanner: {
        id: bannerSeq++,
        text: `Threat Intelligence indicator ${iocId} added to SOC blocklist.`,
        tone: 'positive',
        expiresAtMs: Date.now() + 4500,
      },
    });
  },

  remediateCloudFinding: (findingId) => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = remediateCloudPostureFinding(
      state.specializations,
      state.career,
      findingId,
      state.clock.day,
      ts,
    );
    set({
      specializations: res.specs,
      career: res.career,
      feedbackBanner: {
        id: bannerSeq++,
        text: `Cloud security finding ${findingId} remediated.`,
        tone: 'positive',
        expiresAtMs: Date.now() + 4500,
      },
    });
  },

  handleVulnerability: (vulnId, mode) => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = remediateVulnerability(
      state.specializations,
      state.career,
      vulnId,
      mode,
      state.clock.day,
      ts,
    );
    set({
      specializations: res.specs,
      career: res.career,
      feedbackBanner: {
        id: bannerSeq++,
        text:
          mode === 'patch'
            ? `Patch window scheduled for ${vulnId}.`
            : `Zero-downtime virtual patch applied for ${vulnId}.`,
        tone: 'positive',
        expiresAtMs: Date.now() + 4500,
      },
    });
  },

  attestGrcControl: (controlId) => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = attestGrcComplianceControl(
      state.specializations,
      state.career,
      controlId,
      state.clock.day,
      ts,
    );
    set({
      specializations: res.specs,
      career: res.career,
      feedbackBanner: {
        id: bannerSeq++,
        text: `GRC compliance control ${controlId} attested.`,
        tone: 'positive',
        expiresAtMs: Date.now() + 4500,
      },
    });
  },

  setSocManagementPolicy: (patch) => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = updateSocManagementPolicy(
      state.endgame,
      state.operations,
      state.career,
      patch,
      state.clock.day,
      ts,
    );
    set({
      endgame: res.endgame,
      operations: res.ops,
      career: res.career,
      feedbackBanner: {
        id: bannerSeq++,
        text: 'SOC Management directive updated across shift roster.',
        tone: 'info',
        expiresAtMs: Date.now() + 4000,
      },
    });
  },

  adoptEnterpriseStrategy: (strategyId) => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = adoptEnterpriseStrategyCharter(
      state.endgame,
      state.career,
      strategyId,
      state.clock.day,
      ts,
    );
    if (res.error) {
      set({
        feedbackBanner: {
          id: bannerSeq++,
          text: res.error,
          tone: 'warning',
          expiresAtMs: Date.now() + 4500,
        },
      });
      return;
    }
    set({
      endgame: res.endgame,
      career: res.career,
      feedbackBanner: {
        id: bannerSeq++,
        text: `Enterprise strategy ${strategyId} ratified for Asterion Technologies.`,
        tone: 'positive',
        expiresAtMs: Date.now() + 5000,
      },
    });
  },

  issueGovernanceBriefing: (incidentRef, postureChoice, executiveSummary) => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = issueMajorGovernanceBriefing(
      state.endgame,
      state.soc,
      state.career,
      incidentRef,
      postureChoice,
      executiveSummary,
      state.clock.day,
      ts,
    );
    set({
      endgame: res.endgame,
      career: res.career,
      feedbackBanner: {
        id: bannerSeq++,
        text: `Executive governance directive issued: ${postureChoice}.`,
        tone: 'positive',
        expiresAtMs: Date.now() + 5000,
      },
    });
  },

  toggleEndlessOperations: (enabled) => {
    const state = get();
    if (enabled) {
      saveVeteranLegacyMeta({
        ngPlusCycle: state.endgame.ngPlusCycle,
        lastPlayerName: state.player.name,
        highestRankTitle: getRankDef(state.career.rankId).title,
      });
    }
    set({
      endgame: {
        ...state.endgame,
        endlessModeEnabled: enabled,
      },
      feedbackBanner: {
        id: bannerSeq++,
        text: enabled
          ? 'Endless Operations activated — continuous incident waves enabled.'
          : 'Endless Operations paused.',
        tone: enabled ? 'positive' : 'info',
        expiresAtMs: Date.now() + 4500,
      },
    });
  },

  triggerEndlessWaveNow: () => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = generateEndlessOperationsWave(
      state.endgame,
      state.soc,
      state.clock.totalMinutes,
      ts,
      state.seed,
      Math.max(1, state.career.currentShiftIndex || 1),
    );
    set({
      endgame: res.endgame,
      soc: res.soc,
      feedbackBanner: {
        id: bannerSeq++,
        text: `Endless Ops Wave #${res.endgame.endlessWaveCount}: ${res.generatedAlert.id} spawned.`,
        tone: 'warning',
        expiresAtMs: Date.now() + 4500,
      },
    });
  },

  launchNewGamePlus: (playerNameOverride) => {
    advanceSessionEpoch();
    const state = get();
    const cleanName = playerNameOverride?.trim() || state.player.name || 'Alex Mercer';
    const carry = createNewGamePlusCarryover(
      cleanName,
      state.career,
      state.specializations,
      state.endgame,
    );
    saveVeteranLegacyMeta({
      ngPlusCycle: carry.endgame.ngPlusCycle,
      lastPlayerName: cleanName,
      highestRankTitle: getRankDef(state.career.rankId).title,
    });
    const seed = Math.floor(Date.now() % 100000);
    const clock = createInitialClock();
    const weather = createInitialWeatherState(seed);
    const player = createInitialPlayer(cleanName);
    const npcs = createInitialNpcs();
    const soc = createInitialSocState();
    const events = createInitialEventDirectorState();
    set({
      phase: 'playing',
      playMode: 'office',
      seed,
      clock,
      weather,
      player,
      npcs,
      soc,
      career: carry.career,
      operations: carry.operations,
      specializations: carry.specializations,
      endgame: carry.endgame,
      atmosphere: createInitialAtmosphereState(state.atmosphere.optionalMysteryEnabled),
      events,
      audioSnapshot: evaluateAudioDirector({
        phase: 'playing',
        playMode: 'office',
        totalMinutes: clock.totalMinutes,
        playerRoom: player.currentRoom,
        weather,
        npcs,
        soc,
        events,
        settings: state.settings.audio,
        dialogueOpen: false,
        hasWarningBanner: false,
      }),
      desktop: createInitialDesktopState(cleanName),
      simTimeAccumulator: 0,
      activePrompt: findNearestInteraction(player.position, npcs, null),
      activeDialogue: null,
      transitionOverlayText: null,
      activeModal: 'none',
      hasStartedOnce: true,
      feedbackBanner: {
        id: bannerSeq++,
        text: `New Game+ Cycle #${carry.endgame.ngPlusCycle} initialized — Veteran bonus active.`,
        tone: 'positive',
        expiresAtMs: Date.now() + 6000,
      },
    });
  },

  toggleOptionalMystery: (enabled) => {
    set((state) => ({
      atmosphere: {
        ...state.atmosphere,
        optionalMysteryEnabled: enabled,
      },
    }));
  },

  resolveEventChoice: (instanceId, choiceId) => {
    const state = get();
    const ctx = buildEventDirectorContext({
      day: state.clock.day,
      minuteOfDay: state.clock.minuteOfDay,
      totalMinutes: state.clock.totalMinutes,
      weatherCondition: state.weather.condition,
      npcs: state.npcs,
      operations: state.operations,
      playerNeeds: state.player.needs,
      playerRoom: state.player.currentRoom,
      soc: state.soc,
      career: state.career,
      paranormalEventsEnabled: state.settings.audio.paranormalEventsEnabled,
      seed: state.seed,
    });
    const res = resolveDynamicEventChoice(
      state.events,
      instanceId,
      choiceId,
      ctx,
      state.career,
      state.npcs,
      state.operations,
      state.player.needs,
    );
    const nextPlayer = { ...state.player, needs: res.playerNeeds };
    set({
      events: res.director,
      career: res.career,
      npcs: res.npcs,
      operations: res.operations,
      player: nextPlayer,
      audioSnapshot: evaluateAudioDirector({
        phase: state.phase,
        playMode: state.playMode,
        totalMinutes: state.clock.totalMinutes,
        playerRoom: nextPlayer.currentRoom,
        weather: state.weather,
        npcs: res.npcs,
        soc: state.soc,
        events: res.director,
        settings: state.settings.audio,
        dialogueOpen: Boolean(state.activeDialogue),
        hasWarningBanner: false,
        previousMood: state.audioSnapshot.mood,
      }),
      feedbackBanner: res.outcomeNote
        ? {
            id: bannerSeq++,
            text: res.outcomeNote,
            tone: 'positive',
            expiresAtMs: Date.now() + 5000,
          }
        : state.feedbackBanner,
    });
  },

  requestActionWithAuthority: (incidentId, actionId, targetRef, alertId) => {
    const state = get();
    const authority = resolveActionAuthority(state.career.rankId, actionId);
    if (authority === 'locked') {
      const reason = `Action ${actionId} is locked at ${getRankDef(state.career.rankId).title} rank.`;
      set({
        feedbackBanner: {
          id: bannerSeq++,
          text: reason,
          tone: 'warning',
          expiresAtMs: Date.now() + 4500,
        },
      });
      return { executed: false, decision: 'Rejected - Hold' as const, reason };
    }

    if (authority === 'independent') {
      state.executeIncidentResponse(incidentId, actionId, targetRef);
      return {
        executed: true,
        decision: 'Approved' as const,
        reason: 'Executed independently under current analyst clearance.',
      };
    }

    const ts = formatClockTime(state.clock.minuteOfDay);
    const shiftIndex = Math.max(1, state.career.currentShiftIndex || 1);
    const authRes = evaluateEmergencySeniorAuthorization({
      soc: state.soc,
      rankId: state.career.rankId,
      actionId,
      targetRef,
      alertId,
      incidentId,
      tickets: state.desktop.tickets,
      npcs: state.npcs,
      shiftIndex,
      day: state.clock.day,
      timestamp: ts,
      minuteOfDay: state.clock.minuteOfDay,
      nextAuthSeq: state.desktop.nextAuthSeq,
    });

    let nextDesktop = appendAuthorizationRecord(state.desktop, authRes.record);
    if (authRes.reviewer) {
      nextDesktop = appendChatMessage(nextDesktop, {
        npcId: authRes.reviewer.npcId,
        senderName: authRes.reviewer.name,
        senderKind: 'npc',
        day: state.clock.day,
        simMinute: state.clock.totalMinutes,
        timestamp: ts,
        body: authRes.reason,
        read: false,
        relatedAlertId: alertId,
      });
    }

    if (!authRes.approved) {
      set({
        desktop: nextDesktop,
        feedbackBanner: {
          id: bannerSeq++,
          text: authRes.reason,
          tone: 'warning',
          expiresAtMs: Date.now() + 5500,
        },
      });
      return { executed: false, decision: authRes.decision, reason: authRes.reason };
    }

    set({ desktop: nextDesktop });
    get().executeIncidentResponse(incidentId, actionId, targetRef);
    set({
      feedbackBanner: {
        id: bannerSeq++,
        text: `Senior Sign-Off (${authRes.reviewer?.name ?? 'Lead'}): ${authRes.reason}`,
        tone: 'positive',
        expiresAtMs: Date.now() + 5500,
      },
    });
    return { executed: true, decision: 'Approved' as const, reason: authRes.reason };
  },

  requestRollbackWithAuthority: (incidentId, executedActionId, rationaleNote) => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const shiftIndex = Math.max(1, state.career.currentShiftIndex || 1);
    const rbRes = evaluateSeniorRollbackRequest({
      soc: state.soc,
      rankId: state.career.rankId,
      incidentId,
      executedActionId,
      rationaleNote,
      tickets: state.desktop.tickets,
      npcs: state.npcs,
      shiftIndex,
      day: state.clock.day,
      timestamp: ts,
      minuteOfDay: state.clock.minuteOfDay,
      nextAuthSeq: state.desktop.nextAuthSeq,
    });

    let nextDesktop = rbRes.record
      ? appendAuthorizationRecord(state.desktop, rbRes.record)
      : state.desktop;
    if (rbRes.reviewer && rbRes.record) {
      nextDesktop = appendChatMessage(nextDesktop, {
        npcId: rbRes.reviewer.npcId,
        senderName: rbRes.reviewer.name,
        senderKind: 'npc',
        day: state.clock.day,
        simMinute: state.clock.totalMinutes,
        timestamp: ts,
        body: rbRes.reason,
        read: false,
      });
    }

    if (!rbRes.approved) {
      set({
        desktop: nextDesktop,
        feedbackBanner: {
          id: bannerSeq++,
          text: rbRes.reason,
          tone: 'warning',
          expiresAtMs: Date.now() + 5500,
        },
      });
      return { executed: false, decision: rbRes.decision, reason: rbRes.reason };
    }

    const actorLabel = rbRes.reviewer
      ? `${state.player.name} (Auth: ${rbRes.reviewer.name})`
      : state.player.name;
    const nextSoc = rollbackDefensiveResponse(
      state.soc,
      incidentId,
      executedActionId,
      actorLabel,
      ts,
    );
    set({
      soc: nextSoc,
      desktop: nextDesktop,
      feedbackBanner: {
        id: bannerSeq++,
        text: rbRes.reason,
        tone: 'positive',
        expiresAtMs: Date.now() + 4500,
      },
    });
    return { executed: true, decision: 'Approved' as const, reason: rbRes.reason };
  },

  acceptMarcusShift5Assist: (alertId) => {
    const state = get();
    const ts = formatClockTime(state.clock.minuteOfDay);
    const shiftIndex = Math.max(1, state.career.currentShiftIndex || 1);
    const res = acceptShift5SupervisedAssist(
      state.desktop,
      state.soc,
      state.career.rankId,
      shiftIndex,
      alertId,
      state.clock.day,
      state.clock.totalMinutes,
      ts,
    );
    if (res.error) {
      set({
        feedbackBanner: {
          id: bannerSeq++,
          text: res.error,
          tone: 'warning',
          expiresAtMs: Date.now() + 4500,
        },
      });
      return { ok: false, error: res.error };
    }
    set({
      desktop: res.desktop,
      soc: res.soc,
      feedbackBanner: {
        id: bannerSeq++,
        text: `Marcus Vance took supervised verification check for ${alertId}.`,
        tone: 'positive',
        expiresAtMs: Date.now() + 4500,
      },
    });
    return { ok: true };
  },

  updateAwosState: (patch) => {
    set((state) => ({
      desktop: {
        ...state.desktop,
        awos: {
          ...state.desktop.awos,
          ...patch,
        },
      },
    }));
  },

  markDesktopChatRead: (chatId) => {
    set((state) => ({
      desktop: {
        ...state.desktop,
        chatMessages: state.desktop.chatMessages.map((m) =>
          m.id === chatId ? { ...m, read: true } : m,
        ),
      },
    }));
  },

  openAwosApp: (appId, opts) => {
    set((state) => {
      const awos = state.desktop.awos;
      const openWindowIds = awos.openWindowIds.includes(appId)
        ? [...awos.openWindowIds.filter((id) => id !== appId), appId]
        : [...awos.openWindowIds, appId];
      const minimizedWindowIds = awos.minimizedWindowIds.filter((id) => id !== appId);
      return {
        desktop: {
          ...state.desktop,
          awos: {
            ...awos,
            openWindowIds,
            minimizedWindowIds,
            focusedWindowId: appId,
            startMenuOpen: false,
            notificationCenterOpen: false,
            switcherOpen: false,
            activeSocTab: opts?.socTab ?? awos.activeSocTab,
            selectedAlertId: opts?.alertId ?? awos.selectedAlertId,
            selectedIncidentId: opts?.incidentId ?? awos.selectedIncidentId,
          },
        },
      };
    });
  },

  closeAwosApp: (appId) => {
    set((state) => {
      const awos = state.desktop.awos;
      const openWindowIds = awos.openWindowIds.filter((id) => id !== appId);
      const minimizedWindowIds = awos.minimizedWindowIds.filter((id) => id !== appId);
      const remainingVisible = openWindowIds.filter((id) => !minimizedWindowIds.includes(id));
      const focusedWindowId =
        awos.focusedWindowId === appId
          ? remainingVisible[remainingVisible.length - 1] ?? null
          : awos.focusedWindowId;
      return {
        desktop: {
          ...state.desktop,
          awos: {
            ...awos,
            openWindowIds,
            minimizedWindowIds,
            focusedWindowId,
          },
        },
      };
    });
  },

  minimizeAwosApp: (appId) => {
    set((state) => {
      const awos = state.desktop.awos;
      const minimizedWindowIds = awos.minimizedWindowIds.includes(appId)
        ? awos.minimizedWindowIds
        : [...awos.minimizedWindowIds, appId];
      const remainingVisible = awos.openWindowIds.filter(
        (id) => !minimizedWindowIds.includes(id),
      );
      return {
        desktop: {
          ...state.desktop,
          awos: {
            ...awos,
            minimizedWindowIds,
            focusedWindowId:
              awos.focusedWindowId === appId
                ? remainingVisible[remainingVisible.length - 1] ?? null
                : awos.focusedWindowId,
          },
        },
      };
    });
  },

  focusAwosApp: (appId) => {
    set((state) => {
      const awos = state.desktop.awos;
      if (!awos.openWindowIds.includes(appId)) {
        return state;
      }
      const openWindowIds = [...awos.openWindowIds.filter((id) => id !== appId), appId];
      const minimizedWindowIds = awos.minimizedWindowIds.filter((id) => id !== appId);
      return {
        desktop: {
          ...state.desktop,
          awos: {
            ...awos,
            openWindowIds,
            minimizedWindowIds,
            focusedWindowId: appId,
            startMenuOpen: false,
            notificationCenterOpen: false,
            switcherOpen: false,
          },
        },
      };
    });
  },

  toggleMaximizeAwosApp: (appId) => {
    set((state) => {
      const awos = state.desktop.awos;
      const existing = awos.windowBounds[appId] ?? {
        x: 48,
        y: 36,
        width: 860,
        height: 540,
        maximized: false,
      };
      return {
        desktop: {
          ...state.desktop,
          awos: {
            ...awos,
            focusedWindowId: appId,
            openWindowIds: [...awos.openWindowIds.filter((id) => id !== appId), appId],
            windowBounds: {
              ...awos.windowBounds,
              [appId]: {
                ...existing,
                maximized: !existing.maximized,
              },
            },
          },
        },
      };
    });
  },

  updateAwosWindowBounds: (appId, bounds) => {
    set((state) => ({
      desktop: {
        ...state.desktop,
        awos: {
          ...state.desktop.awos,
          windowBounds: {
            ...state.desktop.awos.windowBounds,
            [appId]: bounds,
          },
        },
      },
    }));
  },

  cycleAwosWindowFocus: () => {
    set((state) => {
      const awos = state.desktop.awos;
      if (awos.openWindowIds.length === 0) return state;
      const curIdx = awos.focusedWindowId
        ? awos.openWindowIds.indexOf(awos.focusedWindowId)
        : -1;
      const nextIdx = curIdx <= 0 ? awos.openWindowIds.length - 1 : curIdx - 1;
      const nextId = awos.openWindowIds[nextIdx];
      const openWindowIds = [...awos.openWindowIds.filter((id) => id !== nextId), nextId];
      const minimizedWindowIds = awos.minimizedWindowIds.filter((id) => id !== nextId);
      return {
        desktop: {
          ...state.desktop,
          awos: {
            ...awos,
            openWindowIds,
            minimizedWindowIds,
            focusedWindowId: nextId,
            startMenuOpen: false,
            notificationCenterOpen: false,
          },
        },
      };
    });
  },

  sendDesktopChatMessage: (channelId, body, relatedAlertId) => {
    const clean = body.trim();
    if (!clean) return;
    set((state) => {
      const ts = formatClockTime(state.clock.minuteOfDay);
      const dmNpcId =
        channelId === 'dm_marcus'
          ? 'npc_marcus'
          : channelId === 'dm_elena'
            ? 'npc_elena'
            : channelId === 'dm_devon'
              ? 'npc_devon'
              : channelId === 'dm_priya'
                ? 'npc_priya'
                : 'npc_marcus';

      let nextDesktop = appendChatMessage(state.desktop, {
        npcId: dmNpcId,
        channelId,
        senderName: state.player.name,
        senderKind: 'player',
        day: state.clock.day,
        simMinute: state.clock.totalMinutes,
        timestamp: ts,
        body: clean,
        read: true,
        relatedAlertId,
      });

      // Contextual grounded reply from on-duty teammate when appropriate
      const targetNpc = state.npcs.find((n) => n.id === dmNpcId);
      let nextNpcs = state.npcs;
      if (targetNpc && (targetNpc.onDuty || channelId.startsWith('chan_'))) {
        const responder =
          channelId === 'chan_itops'
            ? state.npcs.find((n) => n.id === 'npc_devon') ?? targetNpc
            : targetNpc;
        const lower = clean.toLowerCase();
        let reply =
          responder.onDuty
            ? `Copy that, ${state.player.name}. Keeping an eye on the overnight queue alongside you.`
            : `${responder.name} is currently off-shift and will see your note at next handover.`;
        if (lower.includes('chg-219') || lower.includes('vpn') || lower.includes('failover')) {
          reply =
            'Confirmed: #CHG-219 is Devon’s authorized ASN failover test on AST-VPN-GW02 until 01:30. Verify IP/user before taking any action.';
        } else if (lower.includes('it-8841') || lower.includes('cert') || lower.includes('finance')) {
          reply =
            '#IT-8841 is signed off by IT Operations for Finance ERP TLS renewal; watch for unsigned processes or non-IT users though.';
        } else if (lower.includes('help') || lower.includes('phish') || lower.includes('evidence')) {
          reply =
            'Pin the correlated Email, Process, or Authentication events in Case Workspace first — once pinned, Senior Sign-Off goes right through.';
        } else if (lower.includes('coffee') || lower.includes('tea') || lower.includes('break')) {
          reply =
            'Take 5 minutes in the Pantry whenever focus dips. Chamomile tea works wonders after 02:00.';
        }

        if (responder.onDuty) {
          nextDesktop = appendChatMessage(nextDesktop, {
            npcId: responder.id,
            channelId,
            senderName: responder.name,
            senderKind: 'npc',
            day: state.clock.day,
            simMinute: state.clock.totalMinutes,
            timestamp: ts,
            body: reply,
            read: true,
            relatedAlertId,
          });
          nextNpcs = applyNpcTrustDelta(state.npcs, responder.id, 1);
        }
      }

      // Mark channel messages read
      nextDesktop = {
        ...nextDesktop,
        chatMessages: nextDesktop.chatMessages.map((m) =>
          inferChatChannelForMessage(m) === channelId ? { ...m, read: true } : m,
        ),
      };

      return {
        desktop: nextDesktop,
        npcs: nextNpcs,
      };
    });
  },

  sendDesktopEmail: (to, subject, body, draftId, relatedAlertId) => {
    const cleanTo = to.trim();
    const cleanSubj = subject.trim();
    const cleanBody = body.trim();
    if (!cleanTo || !cleanSubj || !cleanBody) return;
    set((state) => {
      const ts = formatClockTime(state.clock.minuteOfDay);
      const seq = state.desktop.nextSentMailSeq ?? 1;
      const sentRecord = {
        id: `SENT-${seq}`,
        day: state.clock.day,
        timestamp: ts,
        to: cleanTo,
        subject: cleanSubj,
        body: cleanBody,
        category: 'Outbound',
        relatedAlertId,
      };
      const nextDesktop = pruneDesktopState({
        ...state.desktop,
        sentEmails: [sentRecord, ...(state.desktop.sentEmails ?? [])],
        mailDrafts: draftId
          ? (state.desktop.mailDrafts ?? []).filter((d) => d.id !== draftId)
          : state.desktop.mailDrafts,
        nextSentMailSeq: seq + 1,
      });
      const nextCareer = appendConsequence(state.career, {
        day: state.clock.day,
        timestamp: ts,
        category: 'Communication',
        summary: `Sent corporate email to ${cleanTo}: ${cleanSubj}`,
        impactNote: 'Logged outbound stakeholder/team correspondence in Asterion Mail.',
      });
      return {
        desktop: nextDesktop,
        career: {
          ...nextCareer,
          dimensions: applyDimensionDelta(
            nextCareer.dimensions,
            { collaboration: 1 },
            nextCareer.specialization,
          ),
        },
        feedbackBanner: {
          id: bannerSeq++,
          text: `Email sent to ${cleanTo}.`,
          tone: 'positive',
          expiresAtMs: Date.now() + 3500,
        },
      };
    });
  },

  saveDesktopMailDraft: (to, subject, body, draftId) => {
    set((state) => {
      const ts = formatClockTime(state.clock.minuteOfDay);
      const existing = state.desktop.mailDrafts ?? [];
      const id = draftId || `DRAFT-${Date.now()}`;
      const record = { id, to, subject, body, updatedAt: ts };
      const nextDrafts = existing.some((d) => d.id === id)
        ? existing.map((d) => (d.id === id ? record : d))
        : [record, ...existing];
      return {
        desktop: pruneDesktopState({
          ...state.desktop,
          mailDrafts: nextDrafts,
        }),
        feedbackBanner: {
          id: bannerSeq++,
          text: 'Draft saved in Asterion Mail.',
          tone: 'info',
          expiresAtMs: Date.now() + 3000,
        },
      };
    });
  },

  deleteDesktopMailDraft: (draftId) => {
    set((state) => ({
      desktop: {
        ...state.desktop,
        mailDrafts: (state.desktop.mailDrafts ?? []).filter((d) => d.id !== draftId),
      },
    }));
  },

  toggleArchiveMail: (messageId) => {
    set((state) => {
      const cur = state.desktop.archivedMailIds ?? [];
      const next = cur.includes(messageId)
        ? cur.filter((id) => id !== messageId)
        : [messageId, ...cur];
      return {
        desktop: pruneDesktopState({
          ...state.desktop,
          archivedMailIds: next,
        }),
      };
    });
  },

  addServiceDeskComment: (ticketId, body) => {
    const clean = body.trim();
    if (!clean) return;
    set((state) => {
      const ts = formatClockTime(state.clock.minuteOfDay);
      return {
        desktop: {
          ...state.desktop,
          tickets: state.desktop.tickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  comments: [
                    ...(t.comments ?? []),
                    {
                      id: `TC-${Date.now()}-${(t.comments?.length ?? 0) + 1}`,
                      author: state.player.name,
                      timestamp: ts,
                      body: clean,
                    },
                  ],
                }
              : t,
          ),
        },
      };
    });
  },

  updateServiceDeskTicketStatus: (ticketId, status, note) => {
    set((state) => {
      const ts = formatClockTime(state.clock.minuteOfDay);
      const nextDesktop = {
        ...state.desktop,
        tickets: state.desktop.tickets.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status,
                resolutionNote: note?.trim() ? note.trim() : t.resolutionNote,
                comments: note?.trim()
                  ? [
                      ...(t.comments ?? []),
                      {
                        id: `TC-${Date.now()}-${(t.comments?.length ?? 0) + 1}`,
                        author: state.player.name,
                        timestamp: ts,
                        body: `Status changed to ${status}: ${note.trim()}`,
                      },
                    ]
                  : t.comments,
              }
            : t,
        ),
      };
      return {
        desktop: nextDesktop,
        feedbackBanner: {
          id: bannerSeq++,
          text: `Ticket #${ticketId} updated to ${status}.`,
          tone: 'positive',
          expiresAtMs: Date.now() + 3500,
        },
      };
    });
  },

  createArchiveNoteFile: (title, content) => {
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (!cleanTitle || !cleanContent) return;
    set((state) => {
      const ts = formatClockTime(state.clock.minuteOfDay);
      const slug = cleanTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
        .slice(0, 32);
      const fileRecord = {
        id: `FILE-${state.desktop.nextFileSeq}`,
        folder: '/Archive-Notes' as const,
        filename: `${slug || 'desk-note'}-${state.clock.day}.md`,
        title: cleanTitle,
        createdDay: state.clock.day,
        createdTimestamp: ts,
        shiftIndex: Math.max(1, state.career.currentShiftIndex || 1),
        author: state.player.name,
        content: cleanContent,
      };
      return {
        desktop: pruneDesktopState({
          ...state.desktop,
          files: [fileRecord, ...state.desktop.files],
          nextFileSeq: state.desktop.nextFileSeq + 1,
        }),
        feedbackBanner: {
          id: bannerSeq++,
          text: `Saved note "${cleanTitle}" to /Archive-Notes.`,
          tone: 'positive',
          expiresAtMs: Date.now() + 3500,
        },
      };
    });
  },

  toggleCalendarEntryComplete: (entryId) => {
    set((state) => ({
      career: {
        ...state.career,
        calendar: state.career.calendar.map((c) =>
          c.id === entryId ? { ...c, completed: !c.completed } : c,
        ),
      },
    }));
  },

  markPortalAnnouncementRead: (annId) => {
    set((state) => ({
      desktop: {
        ...state.desktop,
        portalAnnouncements: (state.desktop.portalAnnouncements ?? []).map((a) =>
          a.id === annId ? { ...a, read: true } : a,
        ),
      },
    }));
  },

  dismissDesktopNotification: (notifId) => {
    set((state) => ({
      desktop: {
        ...state.desktop,
        notifications: (state.desktop.notifications ?? []).map((n) =>
          n.id === notifId ? { ...n, read: true } : n,
        ),
      },
    }));
  },

  markAllDesktopNotificationsRead: () => {
    set((state) => ({
      desktop: {
        ...state.desktop,
        notifications: (state.desktop.notifications ?? []).map((n) => ({ ...n, read: true })),
      },
    }));
  },

  dismissOnboardingForShift: (shiftIndex) => {
    set((state) => {
      const existing = state.desktop.dismissedOnboardingShifts ?? [];
      if (existing.includes(shiftIndex)) return state;
      return {
        desktop: {
          ...state.desktop,
          dismissedOnboardingShifts: [...existing, shiftIndex],
        },
      };
    });
  },

  updateSettings: (updater) => {
    set((state) => {
      const next = updater(state.settings);
      persistSettings(next);
      return { settings: next };
    });
  },

  buildSaveSnapshot: (slotId, label) => {
    const state = get();
    return {
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      slotId,
      label,
      savedAtIso: new Date().toISOString(),
      seed: state.seed,
      clock: { ...state.clock },
      weather: { ...state.weather },
      player: {
        ...state.player,
        position: { ...state.player.position },
        needs: { ...state.player.needs },
      },
      npcs: state.npcs.map((n) => ({
        ...n,
        position: { ...n.position },
        deskPosition: { ...n.deskPosition },
        path: n.path.map((p) => ({ ...p })),
      })),
      soc: state.soc,
      career: state.career,
      operations: state.operations,
      specializations: state.specializations,
      endgame: state.endgame,
      atmosphere: state.atmosphere,
      desktop: state.desktop,
      events: state.events,
      settings: state.settings,
    };
  },

  applyLoadedSave: (save) => {
    advanceSessionEpoch();
    const normalizedSettings = normalizeSettings(save.settings);
    persistSettings(normalizedSettings);
    const npcs = save.npcs.map((n) =>
      normalizeNpcState({
        ...n,
        position: { ...n.position },
        deskPosition: { ...n.deskPosition },
        path: n.path.map((p) => ({ ...p })),
      }),
    );
    const soc = normalizeSocState(save.soc);
    const career = normalizeCareerState(save.career, save.player.name);
    const operations = normalizeOperationsState(save.operations);
    const specializations = normalizeSpecializationsState(save.specializations);
    const endgame = normalizeEndgameState(save.endgame);
    const atmosphere = normalizeAtmosphereState(save.atmosphere);
    const desktop = normalizeDesktopState(save.desktop, soc, career, save.player.name);
    const events = normalizeEventDirectorState(save.events);
    const playMode = save.player.seatedAtId ? 'soc' : 'office';
    const player: PlayerState = {
      ...save.player,
      roleTitle: getRankDef(career.rankId).title,
      position: { ...save.player.position },
      needs: { ...save.player.needs },
    };
    const weather = { ...save.weather };
    const clock = { ...save.clock, paused: false };
    set({
      phase: 'playing',
      playMode,
      seed: save.seed,
      clock,
      weather,
      player,
      npcs,
      soc,
      career,
      operations,
      specializations,
      endgame,
      atmosphere,
      events,
      audioSnapshot: evaluateAudioDirector({
        phase: 'playing',
        playMode,
        totalMinutes: clock.totalMinutes,
        playerRoom: player.currentRoom,
        weather,
        npcs,
        soc,
        events,
        settings: normalizedSettings.audio,
        dialogueOpen: false,
        hasWarningBanner: false,
      }),
      desktop,
      simTimeAccumulator: 0,
      settings: normalizedSettings,
      activePrompt: findNearestInteraction(
        save.player.position,
        npcs,
        save.player.seatedAtId,
      ),
      activeDialogue: null,
      transitionOverlayText: null,
      activeModal: 'none',
      hasStartedOnce: true,
      feedbackBanner: {
        id: bannerSeq++,
        text: `Loaded "${save.label}" (Shift #${career.currentShiftIndex} · ${formatCalendarDate(save.clock.day)}).`,
        tone: 'positive',
        expiresAtMs: Date.now() + 4500,
      },
    });
  },

  autosaveNow: async () => {
    const state = get();
    if (!state.hasStartedOnce || state.phase === 'title') return;
    const snap = state.buildSaveSnapshot('autosave', 'Autosave');
    await saveGameToSlot(snap);
  },

  loadAutosave: async () => {
    const loaded = await loadGameFromSlot('autosave');
    if (!loaded) return false;
    get().applyLoadedSave(loaded);
    return true;
  },
  };
});
