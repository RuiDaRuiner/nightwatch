import { DEFAULT_RETENTION_LIMITS, NpcState, WeatherCondition } from '../types';
import {
  AtmosphereState,
  MysteryClue,
  NightAtmosphereEvent,
  NpcStoryBeat,
} from './types';

export const NIGHT_ATMOSPHERE_EVENTS: readonly NightAtmosphereEvent[] = [
  {
    id: 'atm_hvac_purge',
    triggerMinuteOfDay: 22 * 60 + 20, // 22:20
    title: 'HVAC Night Purge Cycle',
    category: 'Facility',
    description:
      'Fourth-floor rooftop chillers step down to overnight eco-pressure; vents whisper across the SOC floor.',
    audioCaption: '[Audio: Low HVAC fan pitch drops into night mode]',
  },
  {
    id: 'atm_harbor_fog',
    triggerMinuteOfDay: 23 * 60 + 15, // 23:15
    title: 'Harbor Fog Rolling Past North Glass',
    category: 'Weather',
    description:
      'Dense bay mist rises past the 4th-floor curtain wall, softening sodium streetlights across the financial district.',
    audioCaption: '[Audio: Muffled bay foghorn in the distance]',
  },
  {
    id: 'atm_vault_tape',
    triggerMinuteOfDay: 0 * 60 + 35, // 00:35
    title: 'Vault Cold-Storage Tape Index',
    category: 'Facility',
    description:
      'Automated LTO verification clicks softly behind the Server Vault partition as daily immutable snapshots seal.',
    audioCaption: '[Audio: Rhythmic backup drive seek clicks]',
  },
  {
    id: 'atm_cleaning_elevator',
    triggerMinuteOfDay: 2 * 60 + 10, // 02:10
    title: 'Freight Elevator Hum & Hallway Check',
    category: 'Shift',
    description:
      'Building security completes the 02:00 ground-lobby patrol sweep; badge reader chime echoes faintly down the corridor.',
    audioCaption: '[Audio: Distant elevator chime and security footsteps]',
  },
  {
    id: 'atm_dawn_dim',
    triggerMinuteOfDay: 5 * 60 + 15, // 05:15
    title: 'Pre-Dawn Streetlight Step-Down',
    category: 'Weather',
    description:
      'Blue twilight creeps along the skyline as morning buses begin crossing the river bridge below Asterion HQ.',
    audioCaption: '[Audio: Faint early traffic hum beneath rain]',
  },
];

export const NPC_STORY_BEATS: readonly NpcStoryBeat[] = [
  {
    id: 'story_marcus_1',
    npcId: 'npc_marcus',
    stage: 1,
    minTrust: 60,
    title: 'The Quiet Night Philosophy',
    promptLabel: 'Ask Marcus why he prefers night watch',
    storyText:
      'Day shift chases tickets by the stopwatch. At 02:00 you actually get to trace why a service behaved oddly instead of slapping a firewall block on everything.',
    trustDelta: 4,
    moodDelta: 5,
  },
  {
    id: 'story_marcus_2',
    npcId: 'npc_marcus',
    stage: 2,
    minTrust: 68,
    title: 'Legacy Tape Labels',
    promptLabel: 'Ask Marcus about the 1994 archive rack',
    storyText:
      'Before Asterion bought this floor, a clearinghouse called Meridian-04 operated here. Someone kept their audit binder in the East Archive Lounge instead of shredding it.',
    trustDelta: 5,
    moodDelta: 4,
  },
  {
    id: 'story_elena_1',
    npcId: 'npc_elena',
    stage: 1,
    minTrust: 58,
    title: 'Leading Through Calm',
    promptLabel: 'Ask Elena how she handles 01:00 escalations',
    storyText:
      'Earlier in my career I burned out trying to fix every pager call myself. Teaching analysts to preserve clean evidence first made every incident twice as calm.',
    trustDelta: 4,
    moodDelta: 5,
  },
  {
    id: 'story_elena_2',
    npcId: 'npc_elena',
    stage: 2,
    minTrust: 66,
    title: 'Executive Floor Handover',
    promptLabel: 'Ask Elena about the East Executive Suite',
    storyText:
      'Leadership set up the East Suite console so night leads can draft morning board readiness notes without walking off-floor. Keep it tidy if you earn senior clearance.',
    trustDelta: 5,
    moodDelta: 5,
  },
  {
    id: 'story_devon_1',
    npcId: 'npc_devon',
    stage: 1,
    minTrust: 54,
    title: 'Clean Cabling Pride',
    promptLabel: 'Ask Devon about the Server Vault layout',
    storyText:
      'Color-coded every trunk line myself last winter. When an analyst says "isolate host," knowing exactly which blade holds shared payroll saves us from blackouts.',
    trustDelta: 4,
    moodDelta: 4,
  },
  {
    id: 'story_priya_1',
    npcId: 'npc_priya',
    stage: 1,
    minTrust: 60,
    title: 'Morning Transition Notes',
    promptLabel: 'Ask Priya what helps day shift most',
    storyText:
      'Nothing beats opening the console at 06:05 and seeing an annotated timeline rather than ten mysterious closed alerts. Good night notes make our whole team look sharp.',
    trustDelta: 4,
    moodDelta: 5,
  },
];

export const INITIAL_MYSTERY_CLUES: readonly MysteryClue[] = [
  {
    id: 'clue_archive_binder',
    code: 'M04-01',
    title: 'Meridian-04 Decommission Binder',
    sourceLabel: 'Archive Lounge Cabinet',
    summary:
      'Handwritten 1994 inventory sheet noting a decommissioned telemetry relay left bridged to Test Port 44 on Floor 4.',
    discovered: false,
  },
  {
    id: 'clue_vault_checksum',
    code: 'M04-02',
    title: 'Vault Checksum Anomaly Note',
    sourceLabel: 'Server Vault Terminal',
    summary:
      'Cold-storage index confirms the phantom heartbeat originates from an unpatched loopback clock-sync test harness — harmless, never decommissioned.',
    discovered: false,
  },
  {
    id: 'clue_exec_seal',
    code: 'M04-03',
    title: 'Facility Facilities Sign-Off Ledger',
    sourceLabel: 'Executive Suite Console',
    summary:
      'Signed facility engineering memo authorizing permanent Museum-Archive status for Meridian-04 hardware, closing the 30-year mystery cleanly.',
    discovered: false,
  },
];

export function createInitialAtmosphereState(optionalMysteryEnabled = true): AtmosphereState {
  return {
    triggeredEventIds: [],
    eventLog: [],
    unlockedStoryIds: [],
    completedStoryIds: [],
    optionalMysteryEnabled,
    mysteryClues: INITIAL_MYSTERY_CLUES.map((c) => ({ ...c })),
    mysteryResolved: false,
    lastAudioCaption: null,
  };
}

export function normalizeAtmosphereState(raw: Partial<AtmosphereState> | undefined): AtmosphereState {
  const base = createInitialAtmosphereState();
  if (!raw) return base;
  return {
    triggeredEventIds: Array.isArray(raw.triggeredEventIds) ? raw.triggeredEventIds : [],
    eventLog: Array.isArray(raw.eventLog) ? raw.eventLog : [],
    unlockedStoryIds: Array.isArray(raw.unlockedStoryIds) ? raw.unlockedStoryIds : [],
    completedStoryIds: Array.isArray(raw.completedStoryIds) ? raw.completedStoryIds : [],
    optionalMysteryEnabled: raw.optionalMysteryEnabled ?? true,
    mysteryClues:
      Array.isArray(raw.mysteryClues) && raw.mysteryClues.length > 0
        ? raw.mysteryClues
        : base.mysteryClues,
    mysteryResolved: raw.mysteryResolved ?? false,
    lastAudioCaption: raw.lastAudioCaption ?? null,
  };
}

function isMinuteWithinWindow(minuteOfDay: number, targetMinute: number, windowMinutes = 12): boolean {
  const diff = (minuteOfDay - targetMinute + 1440) % 1440;
  return diff >= 0 && diff <= windowMinutes;
}

export function stepAtmosphereSimulation(
  atmosphere: AtmosphereState,
  npcs: NpcState[],
  weatherCondition: WeatherCondition,
  day: number,
  minuteOfDay: number,
  timestamp: string,
): {
  atmosphere: AtmosphereState;
  newAtmosphereEvent?: NightAtmosphereEvent;
} {
  let next = atmosphere;
  let newEvent: NightAtmosphereEvent | undefined;

  for (const ev of NIGHT_ATMOSPHERE_EVENTS) {
    const eventKey = `${ev.id}:d${day}`;
    if (
      next.triggeredEventIds.includes(eventKey) ||
      (day === 1 && next.triggeredEventIds.includes(ev.id))
    ) {
      continue;
    }
    if (isMinuteWithinWindow(minuteOfDay, ev.triggerMinuteOfDay, 12)) {
      next = {
        ...next,
        triggeredEventIds: [...next.triggeredEventIds, eventKey].slice(
          -DEFAULT_RETENTION_LIMITS.maxAtmosphereTriggeredIds,
        ),
        eventLog: [
          {
            id: ev.id,
            day,
            timestamp,
            title: ev.title,
            category: ev.category,
            description: ev.description,
          },
          ...next.eventLog,
        ].slice(0, DEFAULT_RETENTION_LIMITS.maxAtmosphereEventLog),
        lastAudioCaption: ev.audioCaption,
      };
      newEvent = ev;
      break;
    }
  }

  // Unlock eligible NPC story beats based on trust milestones
  const newlyUnlocked: string[] = [];
  for (const beat of NPC_STORY_BEATS) {
    if (next.unlockedStoryIds.includes(beat.id)) continue;
    const npc = npcs.find((n) => n.id === beat.npcId);
    if (npc && npc.trust >= beat.minTrust) {
      newlyUnlocked.push(beat.id);
    }
  }
  if (newlyUnlocked.length > 0) {
    next = {
      ...next,
      unlockedStoryIds: [...next.unlockedStoryIds, ...newlyUnlocked],
    };
  }

  // Weather caption update if severe
  if (!newEvent && (weatherCondition === 'Thunderstorm' || weatherCondition === 'Harbor Fog')) {
    const weatherCaption =
      weatherCondition === 'Thunderstorm'
        ? '[Audio: Distant thunder rumble beyond the north glass]'
        : '[Audio: Quiet bay foghorn drifting over the skyline]';
    if (next.lastAudioCaption !== weatherCaption) {
      next = { ...next, lastAudioCaption: weatherCaption };
    }
  }

  return { atmosphere: next, newAtmosphereEvent: newEvent };
}

export function getAvailableNpcStoryBeat(
  atmosphere: AtmosphereState,
  npc: NpcState,
): NpcStoryBeat | undefined {
  return NPC_STORY_BEATS.find(
    (b) =>
      b.npcId === npc.id &&
      npc.trust >= b.minTrust &&
      !atmosphere.completedStoryIds.includes(b.id),
  );
}

export function completeNpcStoryBeat(
  atmosphere: AtmosphereState,
  storyId: string,
): AtmosphereState {
  if (atmosphere.completedStoryIds.includes(storyId)) return atmosphere;
  return {
    ...atmosphere,
    unlockedStoryIds: atmosphere.unlockedStoryIds.includes(storyId)
      ? atmosphere.unlockedStoryIds
      : [...atmosphere.unlockedStoryIds, storyId],
    completedStoryIds: [...atmosphere.completedStoryIds, storyId],
  };
}

export function discoverMysteryClue(
  atmosphere: AtmosphereState,
  clueId: string,
  day: number,
  timestamp: string,
): {
  atmosphere: AtmosphereState;
  newlyDiscovered?: MysteryClue;
  resolvedNow: boolean;
} {
  if (!atmosphere.optionalMysteryEnabled) {
    return { atmosphere, resolvedNow: false };
  }
  const existing = atmosphere.mysteryClues.find((c) => c.id === clueId);
  if (!existing || existing.discovered) {
    return { atmosphere, resolvedNow: false };
  }

  const updatedClues = atmosphere.mysteryClues.map((c) =>
    c.id === clueId
      ? { ...c, discovered: true, discoveredDay: day, discoveredTime: timestamp }
      : c,
  );
  const allFound = updatedClues.every((c) => c.discovered);
  const resolvedNow = allFound && !atmosphere.mysteryResolved;

  const updated = updatedClues.find((c) => c.id === clueId)!;
  return {
    atmosphere: {
      ...atmosphere,
      mysteryClues: updatedClues,
      mysteryResolved: allFound ? true : atmosphere.mysteryResolved,
      eventLog: resolvedNow
        ? [
            {
              id: 'mystery_resolved',
              day,
              timestamp,
              title: 'Meridian-04 Archive Thread Closed',
              category: 'Archive' as const,
              description:
                'Confirmed legacy test harness origin across Archive Lounge, Server Vault, and Executive Suite records.',
            },
            ...atmosphere.eventLog,
          ].slice(0, DEFAULT_RETENTION_LIMITS.maxAtmosphereEventLog)
        : atmosphere.eventLog,
    },
    newlyDiscovered: updated,
    resolvedNow,
  };
}
