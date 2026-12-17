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
  buildNpcDialogue,
  createInitialNpcs,
  stepAllNpcs,
} from './npc/npcSimulation';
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
  persistSettings,
  saveGameToSlot,
} from '../persistence/saveSystem';

export type ModalKind = 'none' | 'settings' | 'saves' | 'whiteboard' | 'roster';

export interface NightwatchStore {
  phase: GamePhase;
  playMode: PlayMode;
  seed: number;
  clock: SimulationClock;
  weather: WeatherState;
  player: PlayerState;
  npcs: NpcState[];
  soc: SocState;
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
  return { clock, weather, npcs: npcStep.npcs, soc: socStep.soc };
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

    set({
      npcs: updatedNpcs,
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
    } else if (npcStep.shiftEvents.length > 0) {
      nextBanner = {
        id: bannerSeq++,
        text: npcStep.shiftEvents[0],
        tone: 'info',
        expiresAtMs: Date.now() + 5000,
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
      soc: socStep.soc,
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
      set({
        activeDialogue: buildNpcDialogue(
          prompt.npcTarget,
          openAlerts,
          openIncidents,
          state.weather.condition,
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
        set({
          ...adv,
          feedbackBanner: {
            id: bannerSeq++,
            text: 'Server Vault Terminal: Backup array & evidence ledger healthy (19.4°C, zero rack faults).',
            tone: 'positive',
            expiresAtMs: Date.now() + 4800,
          },
        });
        return { sound: 'workstation' };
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
      return {
        soc: setAlertClassification(state.soc, alertId, classification, state.player.name, ts),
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
      return {
        soc: togglePinEvidenceOnAlert(state.soc, alertId, eventId, state.player.name, ts),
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
    set({
      soc: res.soc,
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
      return {
        soc: generateIncidentReport(state.soc, incidentId, state.player.name, ts, overrides),
        feedbackBanner: {
          id: bannerSeq++,
          text: `Post-Incident Review generated for ${incidentId}.`,
          tone: 'positive',
          expiresAtMs: Date.now() + 4000,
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
      settings: state.settings,
    };
  },

  applyLoadedSave: (save) => {
    persistSettings(save.settings ?? DEFAULT_SETTINGS);
    const npcs = save.npcs.map((n) => ({
      ...n,
      position: { ...n.position },
      deskPosition: { ...n.deskPosition },
      path: n.path.map((p) => ({ ...p })),
    }));
    set({
      phase: 'playing',
      playMode: save.player.seatedAtId ? 'soc' : 'office',
      seed: save.seed,
      clock: { ...save.clock, paused: false },
      weather: { ...save.weather },
      player: {
        ...save.player,
        position: { ...save.player.position },
        needs: { ...save.player.needs },
      },
      npcs,
      soc: normalizeSocState(save.soc),
      settings: save.settings ?? DEFAULT_SETTINGS,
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
