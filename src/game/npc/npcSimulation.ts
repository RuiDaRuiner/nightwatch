import { OFFICE_COLLIDERS, OFFICE_NAV_WAYPOINTS } from '../content/officeLayout';
import { buildNavGraph, findPath, NavGraph } from '../navigation/pathfinding';
import {
  ActiveDialogue,
  DialogueChoice,
  NpcState,
  Vec2,
  WeatherCondition,
} from '../types';

const officeNavGraph: NavGraph = buildNavGraph(OFFICE_NAV_WAYPOINTS, OFFICE_COLLIDERS, 0.3);

export const ENTRANCE_SPOT: Vec2 = { x: -14.5, z: 2.2 };
const COFFEE_SPOT: Vec2 = { x: 6.85, z: 1.05 };
const WATER_SPOT: Vec2 = { x: 6.85, z: 2.75 };
const SNACK_SPOT: Vec2 = { x: 6.85, z: 4.4 };
const RESTROOM_SPOT: Vec2 = { x: 7.75, z: -4.2 };
const WINDOW_SPOT: Vec2 = { x: 4.8, z: -5.3 };
const MEETING_SPOT: Vec2 = { x: -10.1, z: 2.1 };
const SERVER_SPOT: Vec2 = { x: -12.4, z: -3.6 };

export function isMinuteWithinShift(
  minuteOfDay: number,
  startMinute: number,
  endMinute: number,
): boolean {
  if (startMinute === endMinute) return true;
  if (startMinute < endMinute) {
    return minuteOfDay >= startMinute && minuteOfDay < endMinute;
  }
  return minuteOfDay >= startMinute || minuteOfDay < endMinute;
}

export function inferRelationshipTier(
  trust: number,
): NonNullable<NpcState['relationshipTier']> {
  if (trust >= 82) return 'close';
  if (trust >= 70) return 'confidant';
  if (trust >= 60) return 'teammate';
  return 'acquaintance';
}

const VALID_RELATIONSHIP_TIERS = new Set<NonNullable<NpcState['relationshipTier']>>([
  'acquaintance',
  'teammate',
  'confidant',
  'close',
]);

export const MAX_NPC_MEMORIES = 10;

export function applyNpcTrustDelta(
  npcs: NpcState[],
  npcId: string,
  delta: number,
  memoryNote?: string,
  timestamp?: string,
): NpcState[] {
  return npcs.map((n) => {
    if (n.id !== npcId) return n;
    const nextTrust = Math.max(0, Math.min(100, Math.round(n.trust + delta)));
    const nextTier = inferRelationshipTier(nextTrust);
    let memories = Array.isArray(n.interactionMemories) ? [...n.interactionMemories] : [];
    if (memoryNote && memoryNote.trim().length > 0) {
      const formatted = timestamp ? `[${timestamp}] ${memoryNote.trim()}` : memoryNote.trim();
      if (!memories.includes(formatted)) {
        memories = [formatted, ...memories].slice(0, MAX_NPC_MEMORIES);
      }
    }
    return {
      ...n,
      trust: nextTrust,
      relationshipTier: nextTier,
      interactionMemories: memories,
    };
  });
}

export function normalizeNpcState(npc: NpcState): NpcState {
  const tier = inferRelationshipTier(npc.trust);
  return {
    ...npc,
    relationshipTier: tier,
    romanceOptIn: npc.romanceOptIn ?? 'none',
    romanceStage: npc.romanceStage ?? 'none',
    interactionMemories: Array.isArray(npc.interactionMemories)
      ? npc.interactionMemories.slice(0, MAX_NPC_MEMORIES)
      : [],
    lastSocialCheckinMinute: npc.lastSocialCheckinMinute ?? -999,
  };
}

export function createInitialNpcs(): NpcState[] {
  return [
    {
      id: 'npc_marcus',
      name: 'Marcus Vance',
      role: 'Senior SOC Analyst',
      department: 'Security Operations',
      shiftStartMinute: 21 * 60 + 30, // 21:30
      shiftEndMinute: 6 * 60,        // 06:00
      onDuty: true,
      position: { x: -1.8, z: -2.85 },
      facing: Math.PI,
      animState: 'typing',
      activity: 'working',
      stateTimerSeconds: 18,
      path: [],
      pathIndex: 0,
      deskPosition: { x: -1.8, z: -2.85 },
      deskFacing: Math.PI,
      deskLabel: 'Desk #02',
      coffeeCount: 1,
      trust: 62,
      lastRemark:
        'Handover queue is mostly quiet tonight. Keep an eye on ALRT-4018 on the VPN gateway.',
      paletteKey: 'marcus',
      relationshipTier: 'teammate',
      romanceOptIn: 'none',
    },
    {
      id: 'npc_elena',
      name: 'Elena Park',
      role: 'Incident Response Lead',
      department: 'Security Operations',
      shiftStartMinute: 15 * 60 + 30, // 15:30
      shiftEndMinute: 1 * 60 + 30,    // 01:30
      onDuty: true,
      position: { x: -5.6, z: 2.28 },
      facing: Math.PI,
      animState: 'typing',
      activity: 'working',
      stateTimerSeconds: 24,
      path: [],
      pathIndex: 0,
      deskPosition: { x: -5.6, z: 2.28 },
      deskFacing: Math.PI,
      deskLabel: 'Lead Desk #03',
      coffeeCount: 0,
      trust: 58,
      lastRemark:
        'I am finishing up the evening incident wrap-up until 01:30. Escalate confirmed threats to me anytime.',
      paletteKey: 'elena',
      relationshipTier: 'acquaintance',
      romanceOptIn: 'none',
    },
    {
      id: 'npc_devon',
      name: 'Devon Reyes',
      role: 'IT Systems Engineer',
      department: 'IT Operations',
      shiftStartMinute: 22 * 60 + 5,  // 22:05 (Scheduled maintenance window)
      shiftEndMinute: 23 * 60 + 50,   // 23:50
      onDuty: false,
      position: { ...ENTRANCE_SPOT },
      facing: Math.PI / 2,
      animState: 'idle',
      activity: 'off_duty',
      stateTimerSeconds: 0,
      path: [],
      pathIndex: 0,
      deskPosition: { ...SERVER_SPOT },
      deskFacing: -Math.PI / 2,
      deskLabel: 'Server Vault',
      coffeeCount: 0,
      trust: 54,
      lastRemark:
        'Heading into the Server Vault for #CHG-219 failover checks. Ping me if VPN logs spike.',
      paletteKey: 'devon',
      relationshipTier: 'acquaintance',
      romanceOptIn: 'none',
    },
    {
      id: 'npc_priya',
      name: 'Priya Nair',
      role: 'Day Shift SOC Analyst',
      department: 'Security Operations',
      shiftStartMinute: 6 * 60 + 5,   // 06:05
      shiftEndMinute: 15 * 60 + 15,   // 15:15
      onDuty: false,
      position: { ...ENTRANCE_SPOT },
      facing: Math.PI / 2,
      animState: 'idle',
      activity: 'off_duty',
      stateTimerSeconds: 0,
      path: [],
      pathIndex: 0,
      deskPosition: { x: -1.8, z: -2.85 },
      deskFacing: Math.PI,
      deskLabel: 'Desk #02',
      coffeeCount: 0,
      trust: 60,
      lastRemark:
        'Morning crew coming on duty — appreciate clean shift notes in Incidents.',
      paletteKey: 'priya',
      relationshipTier: 'teammate',
      romanceOptIn: 'none',
    },
  ];
}

// Backward-compatible single-NPC helper for existing tests/callers
export function createInitialNpc(): NpcState {
  return createInitialNpcs()[0];
}

function moveAlongPath(
  npc: NpcState,
  dt: number,
  speed = 1.65,
): { position: Vec2; facing: number; arrived: boolean; pathIndex: number } {
  if (npc.path.length === 0 || npc.pathIndex >= npc.path.length) {
    return {
      position: npc.position,
      facing: npc.facing,
      arrived: true,
      pathIndex: npc.pathIndex,
    };
  }

  let currentPos = { ...npc.position };
  let idx = npc.pathIndex;
  let remainingMove = speed * dt;
  let facing = npc.facing;

  while (remainingMove > 0 && idx < npc.path.length) {
    const target = npc.path[idx];
    const dx = target.x - currentPos.x;
    const dz = target.z - currentPos.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.05) {
      currentPos = { x: target.x, z: target.z };
      idx++;
      continue;
    }

    facing = Math.atan2(dx, dz);
    if (dist <= remainingMove) {
      currentPos = { x: target.x, z: target.z };
      remainingMove -= dist;
      idx++;
    } else {
      currentPos = {
        x: currentPos.x + (dx / dist) * remainingMove,
        z: currentPos.z + (dz / dist) * remainingMove,
      };
      remainingMove = 0;
    }
  }

  return {
    position: currentPos,
    facing,
    arrived: idx >= npc.path.length,
    pathIndex: idx,
  };
}

function chooseNextRoutine(npc: NpcState, minuteOfDay: number): NpcState {
  const seedKey = Math.floor(minuteOfDay) + npc.coffeeCount * 7 + npc.id.length * 13;
  const mod = seedKey % 6;

  if (npc.id === 'npc_devon' && mod % 2 === 0) {
    const path = findPath(npc.position, MEETING_SPOT, officeNavGraph, OFFICE_COLLIDERS);
    return {
      ...npc,
      activity: 'walking_to_meeting',
      animState: 'walk',
      path,
      pathIndex: 0,
      stateTimerSeconds: 0,
    };
  }

  if (npc.id === 'npc_elena' && mod <= 1) {
    const path = findPath(npc.position, MEETING_SPOT, officeNavGraph, OFFICE_COLLIDERS);
    return {
      ...npc,
      activity: 'walking_to_meeting',
      animState: 'walk',
      path,
      pathIndex: 0,
      stateTimerSeconds: 0,
    };
  }

  if (mod === 0) {
    const path = findPath(npc.position, COFFEE_SPOT, officeNavGraph, OFFICE_COLLIDERS);
    return {
      ...npc,
      activity: 'walking_to_coffee',
      animState: 'walk',
      path,
      pathIndex: 0,
      stateTimerSeconds: 0,
    };
  }
  if (mod === 1) {
    const path = findPath(npc.position, WATER_SPOT, officeNavGraph, OFFICE_COLLIDERS);
    return {
      ...npc,
      activity: 'walking_to_water',
      animState: 'walk',
      path,
      pathIndex: 0,
      stateTimerSeconds: 0,
    };
  }
  if (mod === 2) {
    const path = findPath(npc.position, SNACK_SPOT, officeNavGraph, OFFICE_COLLIDERS);
    return {
      ...npc,
      activity: 'walking_to_snack',
      animState: 'walk',
      path,
      pathIndex: 0,
      stateTimerSeconds: 0,
    };
  }
  if (mod === 3) {
    const path = findPath(npc.position, RESTROOM_SPOT, officeNavGraph, OFFICE_COLLIDERS);
    return {
      ...npc,
      activity: 'walking_to_restroom',
      animState: 'walk',
      path,
      pathIndex: 0,
      stateTimerSeconds: 0,
    };
  }
  if (mod === 4) {
    const path = findPath(npc.position, SERVER_SPOT, officeNavGraph, OFFICE_COLLIDERS);
    return {
      ...npc,
      activity: 'walking_to_server',
      animState: 'walk',
      path,
      pathIndex: 0,
      stateTimerSeconds: 0,
    };
  }

  const path = findPath(npc.position, WINDOW_SPOT, officeNavGraph, OFFICE_COLLIDERS);
  return {
    ...npc,
    activity: 'walking_to_window',
    animState: 'walk',
    path,
    pathIndex: 0,
    stateTimerSeconds: 0,
  };
}

/**
 * Deterministic finite-state update for an autonomous coworker NPC,
 * supporting shift arrival, departure, and office routines.
 */
export function stepNpcSimulation(
  npc: NpcState,
  dtSeconds: number,
  minuteOfDay: number,
): NpcState {
  if (dtSeconds <= 0) return npc;

  const shouldBeOnShift = isMinuteWithinShift(
    minuteOfDay,
    npc.shiftStartMinute,
    npc.shiftEndMinute,
  );

  // Arrival transition
  if (shouldBeOnShift && (npc.activity === 'off_duty' || npc.activity === 'departing')) {
    const startPos = npc.activity === 'off_duty' ? ENTRANCE_SPOT : npc.position;
    const path = findPath(startPos, npc.deskPosition, officeNavGraph, OFFICE_COLLIDERS);
    return {
      ...npc,
      onDuty: true,
      position: { ...startPos },
      activity: 'arriving',
      animState: 'walk',
      path,
      pathIndex: 0,
      stateTimerSeconds: 0,
      lastRemark: `Just badged in for the shift at ${npc.deskLabel}.`,
    };
  }

  // Departure transition when shift ends
  if (
    !shouldBeOnShift &&
    npc.activity !== 'off_duty' &&
    npc.activity !== 'departing'
  ) {
    const path = findPath(npc.position, ENTRANCE_SPOT, officeNavGraph, OFFICE_COLLIDERS);
    return {
      ...npc,
      activity: 'departing',
      animState: 'walk',
      path,
      pathIndex: 0,
      stateTimerSeconds: 0,
      lastRemark: 'Wrapping up my shift now — leaving notes for the incoming crew.',
    };
  }

  if (npc.activity === 'off_duty') {
    return npc;
  }

  const timer = npc.stateTimerSeconds - dtSeconds;

  switch (npc.activity) {
    case 'arriving':
    case 'walking_to_desk': {
      const moved = moveAlongPath(npc, dtSeconds);
      if (!moved.arrived) {
        return {
          ...npc,
          position: moved.position,
          facing: moved.facing,
          pathIndex: moved.pathIndex,
          animState: 'walk',
        };
      }
      return {
        ...npc,
        position: { ...npc.deskPosition },
        facing: npc.deskFacing,
        activity: 'working',
        animState: npc.id === 'npc_devon' ? 'inspect' : 'typing',
        stateTimerSeconds: 20 + (npc.id.length % 5) * 3,
        path: [],
        pathIndex: 0,
      };
    }

    case 'departing': {
      const moved = moveAlongPath(npc, dtSeconds);
      if (!moved.arrived) {
        return {
          ...npc,
          position: moved.position,
          facing: moved.facing,
          pathIndex: moved.pathIndex,
          animState: 'walk',
        };
      }
      return {
        ...npc,
        onDuty: false,
        position: { ...ENTRANCE_SPOT },
        activity: 'off_duty',
        animState: 'idle',
        path: [],
        pathIndex: 0,
        stateTimerSeconds: 0,
      };
    }

    case 'working': {
      if (timer > 0) {
        return {
          ...npc,
          stateTimerSeconds: timer,
          animState: npc.id === 'npc_devon' ? 'inspect' : 'typing',
          facing: npc.deskFacing,
        };
      }
      return chooseNextRoutine(npc, minuteOfDay);
    }

    case 'walking_to_coffee': {
      const moved = moveAlongPath(npc, dtSeconds);
      if (!moved.arrived) {
        return { ...npc, ...moved, animState: 'walk' };
      }
      return {
        ...npc,
        position: moved.position,
        facing: Math.PI / 2,
        activity: 'making_coffee',
        animState: 'brew',
        stateTimerSeconds: 5.5,
        path: [],
        pathIndex: 0,
        coffeeCount: npc.coffeeCount + 1,
        lastRemark: `Grabbing coffee #${npc.coffeeCount + 1} to stay sharp on the queue.`,
      };
    }

    case 'making_coffee': {
      if (timer > 0) return { ...npc, stateTimerSeconds: timer, animState: 'brew' };
      const path = findPath(npc.position, npc.deskPosition, officeNavGraph, OFFICE_COLLIDERS);
      return { ...npc, activity: 'walking_to_desk', animState: 'walk', path, pathIndex: 0, stateTimerSeconds: 0 };
    }

    case 'walking_to_water': {
      const moved = moveAlongPath(npc, dtSeconds);
      if (!moved.arrived) return { ...npc, ...moved, animState: 'walk' };
      return {
        ...npc,
        position: moved.position,
        facing: Math.PI / 2,
        activity: 'drinking_water',
        animState: 'drink',
        stateTimerSeconds: 4.5,
        path: [],
        pathIndex: 0,
        lastRemark: 'Staying hydrated — pacing caffeine tonight.',
      };
    }

    case 'drinking_water': {
      if (timer > 0) return { ...npc, stateTimerSeconds: timer, animState: 'drink' };
      const path = findPath(npc.position, npc.deskPosition, officeNavGraph, OFFICE_COLLIDERS);
      return { ...npc, activity: 'walking_to_desk', animState: 'walk', path, pathIndex: 0, stateTimerSeconds: 0 };
    }

    case 'walking_to_snack': {
      const moved = moveAlongPath(npc, dtSeconds);
      if (!moved.arrived) return { ...npc, ...moved, animState: 'walk' };
      return {
        ...npc,
        position: moved.position,
        facing: Math.PI / 2,
        activity: 'eating_snack',
        animState: 'eat',
        stateTimerSeconds: 5.0,
        path: [],
        pathIndex: 0,
        lastRemark: 'Quick pantry snack break before digging back into telemetry.',
      };
    }

    case 'eating_snack': {
      if (timer > 0) return { ...npc, stateTimerSeconds: timer, animState: 'eat' };
      const path = findPath(npc.position, npc.deskPosition, officeNavGraph, OFFICE_COLLIDERS);
      return { ...npc, activity: 'walking_to_desk', animState: 'walk', path, pathIndex: 0, stateTimerSeconds: 0 };
    }

    case 'walking_to_restroom': {
      const moved = moveAlongPath(npc, dtSeconds);
      if (!moved.arrived) return { ...npc, ...moved, animState: 'walk' };
      return {
        ...npc,
        position: moved.position,
        facing: Math.PI / 2,
        activity: 'using_restroom',
        animState: 'idle',
        stateTimerSeconds: 4.0,
        path: [],
        pathIndex: 0,
      };
    }

    case 'using_restroom': {
      if (timer > 0) return { ...npc, stateTimerSeconds: timer, animState: 'idle' };
      const path = findPath(npc.position, npc.deskPosition, officeNavGraph, OFFICE_COLLIDERS);
      return { ...npc, activity: 'walking_to_desk', animState: 'walk', path, pathIndex: 0, stateTimerSeconds: 0 };
    }

    case 'walking_to_meeting': {
      const moved = moveAlongPath(npc, dtSeconds);
      if (!moved.arrived) return { ...npc, ...moved, animState: 'walk' };
      return {
        ...npc,
        position: moved.position,
        facing: -Math.PI / 2,
        activity: 'in_meeting',
        animState: 'inspect',
        stateTimerSeconds: 7.0,
        path: [],
        pathIndex: 0,
        lastRemark: 'Reviewing open incident timelines on the briefing display.',
      };
    }

    case 'in_meeting': {
      if (timer > 0) return { ...npc, stateTimerSeconds: timer, animState: 'inspect' };
      const path = findPath(npc.position, npc.deskPosition, officeNavGraph, OFFICE_COLLIDERS);
      return { ...npc, activity: 'walking_to_desk', animState: 'walk', path, pathIndex: 0, stateTimerSeconds: 0 };
    }

    case 'walking_to_server': {
      const moved = moveAlongPath(npc, dtSeconds);
      if (!moved.arrived) return { ...npc, ...moved, animState: 'walk' };
      return {
        ...npc,
        position: moved.position,
        facing: -Math.PI / 2,
        activity: 'checking_servers',
        animState: 'inspect',
        stateTimerSeconds: 6.0,
        path: [],
        pathIndex: 0,
        lastRemark: 'Checking rack airflow and backup array health LEDs in the vault.',
      };
    }

    case 'checking_servers': {
      if (timer > 0) return { ...npc, stateTimerSeconds: timer, animState: 'inspect' };
      const path = findPath(npc.position, npc.deskPosition, officeNavGraph, OFFICE_COLLIDERS);
      return { ...npc, activity: 'walking_to_desk', animState: 'walk', path, pathIndex: 0, stateTimerSeconds: 0 };
    }

    case 'walking_to_window': {
      const moved = moveAlongPath(npc, dtSeconds);
      if (!moved.arrived) return { ...npc, ...moved, animState: 'walk' };
      return {
        ...npc,
        position: moved.position,
        facing: Math.PI,
        activity: 'observing_window',
        animState: 'idle',
        stateTimerSeconds: 5.5,
        path: [],
        pathIndex: 0,
        lastRemark: 'Taking a breather by the north glass. Quiet floor tonight.',
      };
    }

    case 'observing_window': {
      if (timer > 0) return { ...npc, stateTimerSeconds: timer, animState: 'idle' };
      const path = findPath(npc.position, npc.deskPosition, officeNavGraph, OFFICE_COLLIDERS);
      return { ...npc, activity: 'walking_to_desk', animState: 'walk', path, pathIndex: 0, stateTimerSeconds: 0 };
    }
  }
}

export function stepAllNpcs(
  npcs: NpcState[],
  dtSeconds: number,
  minuteOfDay: number,
): { npcs: NpcState[]; shiftEvents: string[] } {
  const shiftEvents: string[] = [];
  const next = npcs.map((n) => {
    const updated = stepNpcSimulation(n, dtSeconds, minuteOfDay);
    if (n.activity === 'off_duty' && updated.activity === 'arriving') {
      shiftEvents.push(`${updated.name} (${updated.role}) arrived for their shift.`);
    } else if (n.activity !== 'departing' && updated.activity === 'departing') {
      shiftEvents.push(`${updated.name} finished their shift and is heading to the lobby.`);
    }
    return updated;
  });
  return { npcs: next, shiftEvents };
}

export function formatNpcActivityLabel(npc: NpcState): string {
  switch (npc.activity) {
    case 'off_duty':
      return 'Off Duty';
    case 'arriving':
      return 'Arriving from Lobby';
    case 'departing':
      return 'Departing Shift';
    case 'working':
      return `At ${npc.deskLabel}`;
    case 'walking_to_coffee':
    case 'making_coffee':
      return 'Pantry Coffee';
    case 'walking_to_water':
    case 'drinking_water':
      return 'Water Dispenser';
    case 'walking_to_snack':
    case 'eating_snack':
      return 'Pantry Snack';
    case 'walking_to_restroom':
    case 'using_restroom':
      return 'Restroom';
    case 'walking_to_meeting':
    case 'in_meeting':
      return 'Briefing Room';
    case 'walking_to_server':
    case 'checking_servers':
      return 'Server Vault';
    case 'walking_to_window':
    case 'observing_window':
      return 'North Window';
    case 'walking_to_desk':
      return `Returning to ${npc.deskLabel}`;
  }
}

export function buildNpcDialogue(
  npc: NpcState,
  openAlertsCount: number,
  openIncidentsCount: number,
  weather: WeatherCondition,
  storyBeat?: {
    id: string;
    promptLabel: string;
    storyText: string;
    trustDelta: number;
    moodDelta: number;
  },
  options?: {
    rankTitle?: string;
    currentTotalMinutes?: number;
  },
): ActiveDialogue {
  const curMinutes = options?.currentTotalMinutes;
  const recentCheckin =
    curMinutes !== undefined &&
    npc.lastSocialCheckinMinute !== undefined &&
    curMinutes - npc.lastSocialCheckinMinute < 30;
  const tier = inferRelationshipTier(npc.trust);

  const greetingMemory =
    npc.interactionMemories && npc.interactionMemories.length > 0
      ? ` (${npc.interactionMemories[0]})`
      : '';

  const choices: DialogueChoice[] = [
    {
      id: 'status',
      label: 'Ask about current shift & queue',
      trustDelta: recentCheckin ? 1 : 2,
      stressDelta: -2,
      moodDelta: 3,
      memoryNote: `Discussed overnight queue (${openAlertsCount} alerts, ${openIncidentsCount} incidents)`,
      replyText:
        openIncidentsCount > 0
          ? `We currently have ${openIncidentsCount} active incident${openIncidentsCount > 1 ? 's' : ''} and ${openAlertsCount} open alerts. Keep your pinned evidence tidy before handover.`
          : `${openAlertsCount} open alerts in the queue right now${options?.rankTitle ? ` — steady pace for a ${options.rankTitle}` : ''}. Remember to check asset maintenance notes before escalating.`,
    },
    {
      id: 'checkin',
      label: recentCheckin
        ? 'Say a quick hello in passing'
        : 'Share a quick breather / check in',
      trustDelta: recentCheckin ? 0 : 4,
      stressDelta: recentCheckin ? -2 : -5,
      moodDelta: recentCheckin ? 2 : 6,
      memoryNote: recentCheckin ? undefined : `Checked in together during ${weather} weather`,
      replyText: recentCheckin
        ? 'Still hanging in there — let me know if anything noisy hits the queue.'
        : weather === 'Heavy Rain' || weather === 'Thunderstorm'
          ? 'Rough weather against the glass tonight. Glad to have reliable backup on the floor with you.'
          : weather === 'Harbor Fog'
            ? 'Thick harbor fog out north tonight. Quiet watch so far — appreciate the check-in.'
            : 'Appreciate the check-in. Grab tea or water whenever your focus dips — no heroics needed.',
    },
  ];

  if (npc.id === 'npc_devon') {
    choices.push({
      id: 'maint',
      label: 'Confirm #CHG-219 maintenance window',
      trustDelta: 3,
      stressDelta: -3,
      moodDelta: 4,
      memoryNote: 'Confirmed #CHG-219 AST-VPN-GW02 maintenance window',
      replyText:
        'Ticket #CHG-219 covers the AST-VPN-GW02 failover ASN test until 01:30 UTC. Anything outside that ASN or finance endpoint scripts is still fair game.',
    });
  } else if (npc.id === 'npc_elena') {
    choices.push({
      id: 'handover',
      label: 'Coordinate evening-to-night handover',
      trustDelta: 3,
      stressDelta: -4,
      moodDelta: 4,
      memoryNote: 'Coordinated clean evening-to-night handover notes',
      replyText:
        'Document any Closed false positives clearly and keep Incidents updated — morning shift reads those executive summaries first thing.',
    });
  } else if (npc.id === 'npc_marcus' && tier !== 'acquaintance') {
    choices.push({
      id: 'marcus_tip',
      label: 'Ask Marcus how he verifies false positives calmly',
      trustDelta: 2,
      stressDelta: -3,
      moodDelta: 3,
      memoryNote: 'Shared quiet triage tips with Marcus',
      replyText:
        'Always check user role, Service Desk tickets, and asset criticality before touching an isolation switch. Slow is smooth, smooth is fast.',
    });
  }

  if (storyBeat) {
    choices.push({
      id: `story:${storyBeat.id}`,
      label: storyBeat.promptLabel,
      trustDelta: storyBeat.trustDelta,
      stressDelta: -4,
      moodDelta: storyBeat.moodDelta,
      memoryNote: storyBeat.promptLabel,
      replyText: storyBeat.storyText,
    });
  }

  // Strictly optional, explicit opt-in adult-peer romance choices (no career bonus or penalty)
  if (npc.trust >= 70 && npc.romanceOptIn === 'none') {
    choices.push({
      id: 'romance_opt_in',
      label: 'Ask if they want to grab off-shift coffee/breakfast sometime (Optional)',
      trustDelta: 2,
      stressDelta: -4,
      moodDelta: 6,
      romanceAction: 'opt_in',
      memoryNote: 'Shared mutual interest in grabbing breakfast after shift',
      replyText:
        'I would genuinely like that — once we hand off cleanly at 06:00, let us catch up away from the alert monitors.',
    });
    choices.push({
      id: 'romance_decline',
      label: 'Keep things strictly as close night-shift friends',
      trustDelta: 1,
      stressDelta: -2,
      moodDelta: 3,
      romanceAction: 'decline',
      memoryNote: 'Agreed warmly to keep things strictly friendly',
      replyText:
        'Always glad to have a good friend on the overnight desk. Zero awkwardness — let us keep holding the watch down.',
    });
  } else if (npc.romanceOptIn === 'open' && npc.trust >= 78) {
    const nextStage = npc.romanceStage === 'interested' ? 'dating' : 'interested';
    choices.push({
      id: 'romance_moment',
      label:
        nextStage === 'dating'
          ? 'Plan a quiet diner breakfast together after 06:00 handover'
          : 'Share a quiet moment by the pantry before heading back',
      trustDelta: 2,
      stressDelta: -5,
      moodDelta: 7,
      romanceAction: 'date_progress',
      memoryNote:
        nextStage === 'dating'
          ? 'Made post-shift breakfast plans together'
          : 'Took a warm quiet break between queues',
      replyText:
        nextStage === 'dating'
          ? 'Deal. Pancakes at the pier diner right after Priya relieves us — no shop talk until noon.'
          : 'Honestly, having you on the same shift makes the quiet 03:00 hours feel a lot lighter.',
    });
  }

  return {
    npcId: npc.id,
    speaker: npc.name,
    role: `${npc.role} · ${tier.charAt(0).toUpperCase() + tier.slice(1)}`,
    activitySummary: formatNpcActivityLabel(npc),
    trust: npc.trust,
    text: `${npc.lastRemark}${greetingMemory}`,
    choices,
  };
}
