import { create } from 'zustand';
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
  evaluatePlayerPerformance,
  getRankDef,
  normalizeCareerState,
  stepCareerSimulation,
} from './career/careerSimulation';
import { CareerSpecialization, CareerState } from './career/types';
import {
  buildNpcDialogue,
  createInitialNpcs,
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
  REAL_SECONDS_PER_SIM_MINUTE,
  advanceClock,
  createInitialClock,
  formatClockTime,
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

  updateSettings: (updater: (prev: GameSettings) => GameSettings) => void;
  buildSaveSnapshot: (slotId: string, label: string) => SaveGame;
  applyLoadedSave: (save: SaveGame) => void;
  autosaveNow: () => Promise<void>;
  loadAutosave: () => Promise<boolean>;
}

function createInitialPlayer(name = 'Alex Mercer'): PlayerState {
  return {
    name,
    roleTitle: 'Junior SOC Analyst',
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

function advanceTimeConsumingSystems(
  state: NightwatchStore,
  minutes: number,
): {
  clock: SimulationClock;
  weather: WeatherState;
  npcs: NpcState[];
  soc: SocState;
  career: CareerState;
  operations: OperationsState;
  endgame: EndgameState;
  atmosphere: AtmosphereState;
} {
  const clock = advanceClock(state.clock, minutes);
  const weather = stepWeatherSimulation(
    state.weather,
    clock.totalMinutes,
    clock.minuteOfDay,
    state.seed,
  );
  const simSec = minutes * REAL_SECONDS_PER_SIM_MINUTE;
  const npcStep = stepAllNpcs(state.npcs, simSec, clock.minuteOfDay);
  const socStep = stepSocSimulation(state.soc, clock.totalMinutes, clock.minuteOfDay, state.seed);
  const careerStep = stepCareerSimulation(
    state.career,
    socStep.soc,
    clock.totalMinutes,
    clock.day,
    clock.minuteOfDay,
  );
  const ts = formatClockTime(clock.minuteOfDay);
  const opsStep = stepOperationsSimulation(
    state.operations,
    socStep.soc,
    npcStep.npcs,
    careerStep.career,
    clock.totalMinutes,
    clock.day,
    ts,
  );
  const endStep = stepEndgameSimulation(
    state.endgame,
    opsStep.soc,
    clock.totalMinutes,
    ts,
    state.seed,
  );
  const atmStep = stepAtmosphereSimulation(
    state.atmosphere,
    npcStep.npcs,
    weather.condition,
    clock.day,
    clock.minuteOfDay,
    ts,
  );
  return {
    clock,
    weather,
    npcs: npcStep.npcs,
    soc: endStep.soc,
    career: opsStep.career,
    operations: opsStep.ops,
    endgame: endStep.endgame,
    atmosphere: atmStep.atmosphere,
  };
}

export const useNightwatchStore = create<NightwatchStore>((set, get) => ({
  phase: 'title',
  playMode: 'office',
  seed: 1998,
  clock: createInitialClock(),
  weather: createInitialWeatherState(1998),
  player: createInitialPlayer(),
  npcs: createInitialNpcs(),
  soc: createInitialSocState(),
  career: createInitialCareerState(),
  operations: createInitialOperationsState(),
  specializations: createInitialSpecializationsState(),
  endgame: createInitialEndgameState(),
  atmosphere: createInitialAtmosphereState(),
  settings: loadPersistedSettings(),
  activePrompt: null,
  activeDialogue: null,
  transitionOverlayText: null,
  feedbackBanner: null,
  activeModal: 'none',
  hasStartedOnce: false,

  startNewCareer: (playerName) => {
    const cleanName = playerName?.trim() || 'Alex Mercer';
    const seed = Math.floor(Date.now() % 100000);
    const player = createInitialPlayer(cleanName);
    const npcs = createInitialNpcs();
    set({
      phase: 'playing',
      playMode: 'office',
      seed,
      clock: createInitialClock(),
      weather: createInitialWeatherState(seed),
      player,
      npcs,
      soc: createInitialSocState(),
      career: createInitialCareerState(cleanName),
      operations: createInitialOperationsState(),
      specializations: createInitialSpecializationsState(),
      endgame: createInitialEndgameState(),
      atmosphere: createInitialAtmosphereState(),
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
    set((state) => ({
      phase,
      activeModal: phase === 'playing' ? 'none' : state.activeModal,
    }));
  },

  setPlayMode: (playMode) => set({ playMode }),

  setActiveModal: (activeModal) => set({ activeModal }),

  dismissDialogue: () => set({ activeDialogue: null }),

  selectDialogueChoice: (choiceId) => {
    const state = get();
    const dlg = state.activeDialogue;
    if (!dlg) return;
    const choice = dlg.choices.find((c) => c.id === choiceId);
    if (!choice) return;

    const updatedNpcs = state.npcs.map((n) => {
      if (n.id !== dlg.npcId) return n;
      const nextTrust = Math.max(0, Math.min(100, n.trust + choice.trustDelta));
      return {
        ...n,
        trust: nextTrust,
        lastRemark: choice.replyText,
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

    const repDelta =
      targetNpc?.department === 'IT Operations'
        ? { itOperations: Math.max(1, Math.round(choice.trustDelta / 2)) }
        : { socColleagues: Math.max(1, Math.round(choice.trustDelta / 2)) };

    const nextCareer: CareerState = {
      ...state.career,
      dimensions: applyDimensionDelta(
        state.career.dimensions,
        { collaboration: 1 },
        state.career.specialization,
      ),
      reputation: applyReputationDelta(state.career.reputation, repDelta),
    };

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
      clock: { ...state.clock, speedMultiplier },
    })),

  toggleClockPause: () =>
    set((state) => ({
      clock: { ...state.clock, paused: !state.clock.paused },
    })),

  syncLiveTransforms: (playerUpdate) => {
    set((state) => {
      const nextPlayer: PlayerState = {
        ...state.player,
        position: playerUpdate.position,
        facing: playerUpdate.facing,
        animState: playerUpdate.animState,
        currentRoom: getRoomForPosition(playerUpdate.position),
      };
      const activePrompt = findNearestInteraction(
        nextPlayer.position,
        state.npcs,
        nextPlayer.seatedAtId,
      );
      return {
        player: nextPlayer,
        activePrompt,
      };
    });
  },

  stepSimulationTick: (realDtSeconds) => {
    const state = get();
    if (state.phase !== 'playing' || state.clock.paused || state.transitionOverlayText) {
      return;
    }

    const simDtSeconds = realDtSeconds * state.clock.speedMultiplier;
    const deltaSimMinutes = simDtSeconds / REAL_SECONDS_PER_SIM_MINUTE;

    const nextClock = advanceClock(state.clock, deltaSimMinutes);
    const nextWeather = stepWeatherSimulation(
      state.weather,
      nextClock.totalMinutes,
      nextClock.minuteOfDay,
      state.seed,
    );
    const nextNeeds = advanceNeeds(state.player.needs, deltaSimMinutes, {
      isWorkingAtSoc: state.playMode === 'soc',
      isResting: state.player.animState === 'rest',
      isBriskWalking: state.player.animState === 'brisk_walk',
    });

    const npcStep = stepAllNpcs(state.npcs, simDtSeconds, nextClock.minuteOfDay);

    const socStep = stepSocSimulation(
      state.soc,
      nextClock.totalMinutes,
      nextClock.minuteOfDay,
      state.seed,
    );

    const careerStep = stepCareerSimulation(
      state.career,
      socStep.soc,
      nextClock.totalMinutes,
      nextClock.day,
      nextClock.minuteOfDay,
    );

    const ts = formatClockTime(nextClock.minuteOfDay);
    const opsStep = stepOperationsSimulation(
      state.operations,
      socStep.soc,
      npcStep.npcs,
      careerStep.career,
      nextClock.totalMinutes,
      nextClock.day,
      ts,
    );

    const endStep = stepEndgameSimulation(
      state.endgame,
      opsStep.soc,
      nextClock.totalMinutes,
      ts,
      state.seed,
    );

    const atmStep = stepAtmosphereSimulation(
      state.atmosphere,
      npcStep.npcs,
      nextWeather.condition,
      nextClock.day,
      nextClock.minuteOfDay,
      ts,
    );

    const activePrompt = findNearestInteraction(
      state.player.position,
      npcStep.npcs,
      state.player.seatedAtId,
    );

    let nextBanner =
      state.feedbackBanner && Date.now() > state.feedbackBanner.expiresAtMs
        ? null
        : state.feedbackBanner;

    if (socStep.newlyGeneratedAlerts.length > 0) {
      const firstNew = socStep.newlyGeneratedAlerts[0];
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
    } else if (opsStep.notifications.length > 0) {
      nextBanner = {
        id: bannerSeq++,
        text: opsStep.notifications[0],
        tone: 'positive',
        expiresAtMs: Date.now() + 5500,
      };
    } else if (careerStep.newMessages.length > 0) {
      const msg = careerStep.newMessages[0];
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

    set({
      clock: nextClock,
      weather: nextWeather,
      player: {
        ...state.player,
        needs: nextNeeds,
      },
      npcs: npcStep.npcs,
      soc: endStep.soc,
      career: opsStep.career,
      operations: opsStep.ops,
      endgame: endStep.endgame,
      atmosphere: atmStep.atmosphere,
      activePrompt,
      feedbackBanner: nextBanner,
    });
  },

  triggerActiveInteraction: () => {
    const state = get();
    if (state.phase !== 'playing' || state.transitionOverlayText) return {};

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
      set({
        activeDialogue: buildNpcDialogue(
          prompt.npcTarget,
          openAlerts,
          openIncidents,
          state.weather.condition,
          storyBeat,
        ),
      });
      return { sound: 'dialogue' };
    }

    const obj = prompt.objectDef;
    if (!obj) return {};

    switch (obj.type) {
      case 'workstation': {
        const usePos = obj.usePosition ?? state.player.position;
        const useFacing = obj.useFacing ?? Math.PI;
        set({
          playMode: 'soc',
          activeDialogue: null,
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
          state.player.needs,
          state.player.caffeineCoffeesToday,
        );
        const overCaffeinated =
          state.player.needs.caffeine >= 70 || state.player.caffeineCoffeesToday >= 4;
        set({
          ...adv,
          player: {
            ...state.player,
            needs: nextNeeds,
            caffeineCoffeesToday: state.player.caffeineCoffeesToday + 1,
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
        const nextNeeds = applyTeaEffect(state.player.needs);
        set({
          ...adv,
          player: {
            ...state.player,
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
        const nextNeeds = applyWaterEffect(state.player.needs);
        set({
          ...adv,
          player: {
            ...state.player,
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
        const nextNeeds = applySnackEffect(state.player.needs);
        set({
          ...adv,
          player: {
            ...state.player,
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
        set({ transitionOverlayText: 'Using restroom...' });
        window.setTimeout(() => {
          const cur = get();
          const adv = advanceTimeConsumingSystems(cur, obj.timeCostMinutes);
          const nextNeeds = applyRestroomEffect(cur.player.needs);
          set({
            ...adv,
            player: {
              ...cur.player,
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
        set({ transitionOverlayText: 'Resting on lounge sofa (15 min)...' });
        window.setTimeout(() => {
          const cur = get();
          const adv = advanceTimeConsumingSystems(cur, obj.timeCostMinutes);
          const nextNeeds = applyShortRestEffect(
            cur.player.needs,
            cur.player.caffeineCoffeesToday,
          );
          set({
            ...adv,
            player: {
              ...cur.player,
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
        set({ activeModal: 'roster' });
        return { sound: obj.type === 'entrance_desk' ? 'door' : 'click' };
      }

      case 'meeting_table': {
        const adv = advanceTimeConsumingSystems(state, obj.timeCostMinutes);
        const nextNeeds = applySocialTalkEffect(state.player.needs, -4, 4);
        const openCount = adv.soc.alerts.filter((a) => a.status !== 'Closed').length;
        set({
          ...adv,
          player: { ...state.player, needs: nextNeeds },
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
        set({
          ...adv,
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
        const posture = adv.career.company.securityPosture;
        const confidence = adv.career.company.stakeholderConfidence;
        set({
          ...adv,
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
        set({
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
        const nextNeeds = applySocialTalkEffect(state.player.needs, -4, 4);
        const label = formatWeatherLabel(adv.weather.condition, adv.clock.minuteOfDay);
        set({
          ...adv,
          player: { ...state.player, needs: nextNeeds },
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
      return {
        soc: transitionAlertStatus(state.soc, alertId, status, state.player.name, ts),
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

      return {
        soc: nextSoc,
        career: nextCareer,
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
      const generated = nextSoc.incidents.find((i) => i.id === incidentId)?.report;
      let nextCareer = state.career;
      if (generated) {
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
      }

      return {
        soc: nextSoc,
        career: nextCareer,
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
    const res = evaluatePlayerPerformance(
      state.career,
      state.soc,
      state.npcs,
      state.player.shiftsCompleted,
      state.clock.day,
      ts,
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
    const ts = formatClockTime(state.clock.minuteOfDay);
    const res = applyShiftHandover(
      state.career,
      state.soc,
      state.npcs,
      state.player.name,
      state.clock.day,
      ts,
      summaryNote,
    );

    // Advance cleanly to next night shift start (Day + 1 at 22:00)
    const minutesUntilNextNight =
      state.clock.minuteOfDay >= 22 * 60
        ? 24 * 60 - state.clock.minuteOfDay + 22 * 60
        : 22 * 60 - state.clock.minuteOfDay;
    const nextClock = advanceClock(state.clock, minutesUntilNextNight);
    const nextWeather = stepWeatherSimulation(
      state.weather,
      nextClock.totalMinutes,
      nextClock.minuteOfDay,
      state.seed,
    );
    const nextSocStep = stepSocSimulation(
      state.soc,
      nextClock.totalMinutes,
      nextClock.minuteOfDay,
      state.seed,
    );
    const nextCareerStep = stepCareerSimulation(
      res.career,
      nextSocStep.soc,
      nextClock.totalMinutes,
      nextClock.day,
      nextClock.minuteOfDay,
    );

    // Reset NPCs cleanly to start of night shift (Marcus & Elena on duty, Devon & Priya ready)
    const nextNpcs = res.npcs.map((n) => {
      if (n.id === 'npc_marcus' || n.id === 'npc_elena') {
        return {
          ...n,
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
        ...n,
        onDuty: false,
        activity: 'off_duty' as const,
        animState: 'idle' as const,
        path: [],
        pathIndex: 0,
      };
    });

    const nextOpsStep = stepOperationsSimulation(
      state.operations,
      nextSocStep.soc,
      nextNpcs,
      nextCareerStep.career,
      nextClock.totalMinutes,
      nextClock.day,
      formatClockTime(nextClock.minuteOfDay),
      true,
    );

    set({
      clock: nextClock,
      weather: nextWeather,
      soc: nextOpsStep.soc,
      career: nextOpsStep.career,
      operations: nextOpsStep.ops,
      npcs: nextNpcs,
      player: {
        ...state.player,
        shiftsCompleted: state.player.shiftsCompleted + 1,
        caffeineCoffeesToday: 0,
        needs: {
          ...state.player.needs,
          energy: 92,
          focus: 86,
          stress: Math.max(8, Math.round(state.player.needs.stress * 0.4)),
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
            ? `Shift #${state.clock.day} complete · ${nextOpsStep.notifications[0]}`
            : `Shift #${state.clock.day} handover complete (${res.handover.qualityVerdict}). Welcome to Shift #${nextClock.day}.`,
        tone: 'positive',
        expiresAtMs: Date.now() + 5500,
      },
    });
  },

  delegateAlert: (alertId, npcId) => {
    const state = get();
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
    const player = createInitialPlayer(cleanName);
    const npcs = createInitialNpcs();
    set({
      phase: 'playing',
      playMode: 'office',
      seed,
      clock: createInitialClock(),
      weather: createInitialWeatherState(seed),
      player,
      npcs,
      soc: createInitialSocState(),
      career: carry.career,
      operations: carry.operations,
      specializations: carry.specializations,
      endgame: carry.endgame,
      atmosphere: createInitialAtmosphereState(state.atmosphere.optionalMysteryEnabled),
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
      settings: state.settings,
    };
  },

  applyLoadedSave: (save) => {
    const normalizedSettings = normalizeSettings(save.settings);
    persistSettings(normalizedSettings);
    const npcs = save.npcs.map((n) => ({
      ...n,
      position: { ...n.position },
      deskPosition: { ...n.deskPosition },
      path: n.path.map((p) => ({ ...p })),
    }));
    const career = normalizeCareerState(save.career, save.player.name);
    const operations = normalizeOperationsState(save.operations);
    const specializations = normalizeSpecializationsState(save.specializations);
    const endgame = normalizeEndgameState(save.endgame);
    const atmosphere = normalizeAtmosphereState(save.atmosphere);
    set({
      phase: 'playing',
      playMode: save.player.seatedAtId ? 'soc' : 'office',
      seed: save.seed,
      clock: { ...save.clock, paused: false },
      weather: { ...save.weather },
      player: {
        ...save.player,
        roleTitle: getRankDef(career.rankId).title,
        position: { ...save.player.position },
        needs: { ...save.player.needs },
      },
      npcs,
      soc: normalizeSocState(save.soc),
      career,
      operations,
      specializations,
      endgame,
      atmosphere,
      settings: normalizedSettings,
      activePrompt: findNearestInteraction(
        save.player.position,
        npcs,
        save.player.seatedAtId,
      ),
      activeDialogue: null,
      activeModal: 'none',
      hasStartedOnce: true,
      feedbackBanner: {
        id: bannerSeq++,
        text: `Loaded "${save.label}" (Day ${save.clock.day}).`,
        tone: 'positive',
        expiresAtMs: Date.now() + 4500,
      },
    });
  },

  autosaveNow: async () => {
    const state = get();
    if (!state.hasStartedOnce) return;
    const snap = state.buildSaveSnapshot('autosave', 'Autosave');
    await saveGameToSlot(snap);
  },

  loadAutosave: async () => {
    const loaded = await loadGameFromSlot('autosave');
    if (!loaded) return false;
    get().applyLoadedSave(loaded);
    return true;
  },
}));
