import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceClock,
  createInitialClock,
  formatCalendarDate,
  formatClockTime,
  getDaylightFactor,
  getShiftType,
} from './time/clock';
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
import { resolveCircleCollisions } from './navigation/collision';
import { buildNavGraph, findPath, segmentHasLineOfSight } from './navigation/pathfinding';
import {
  INITIAL_PLAYER_SPAWN,
  OFFICE_COLLIDERS,
  OFFICE_NAV_WAYPOINTS,
  PLAYER_RADIUS,
  WORLD_BOUNDS,
  getRoomForPosition,
} from './content/officeLayout';
import {
  ENTRANCE_SPOT,
  buildNpcDialogue,
  createInitialNpc,
  createInitialNpcs,
  stepAllNpcs,
  stepNpcSimulation,
} from './npc/npcSimulation';
import { findNearestInteraction } from './interactions/interactionSystem';
import {
  addHypothesisToAlert,
  createInitialSocState,
  createIncidentFromAlert,
  executeDefensiveResponse,
  findCorrelatedAlerts,
  generateIncidentReport,
  linkAlertToIncident,
  rollbackDefensiveResponse,
  setAlertClassification,
  stepSocSimulation,
  toggleAlertGuidedStep,
  toggleIncidentValidationStep,
  togglePinEvidenceOnAlert,
  transitionAlertStatus,
  updateHypothesisStatus,
  updateIncidentStatus,
} from './soc/socSimulation';
import {
  buildUnifiedIncidentTimeline,
  computeBlastRadius,
} from './soc/responseCatalog';
import {
  createInitialWeatherState,
  formatWeatherLabel,
  stepWeatherSimulation,
} from './weather/weatherSimulation';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  DEFAULT_SETTINGS,
  migrateSaveData,
  parseImportedSave,
  serializeSaveForExport,
} from '../persistence/saveSystem';
import { SaveGame, SaveGameV1, SaveGameV2, SaveGameV3 } from './types';

test('simulation clock advances across midnight and calculates shift/daylight', () => {
  let clock = createInitialClock();
  assert.equal(clock.day, 1);
  assert.equal(formatClockTime(clock.minuteOfDay), '22:00');
  assert.equal(getShiftType(clock.minuteOfDay), 'Night');
  assert.equal(getDaylightFactor(clock.minuteOfDay), 0);

  clock = advanceClock(clock, 180);
  assert.equal(clock.day, 2);
  assert.equal(formatClockTime(clock.minuteOfDay), '01:00');
  assert.equal(formatCalendarDate(clock.day), 'Tue · Nov 3');

  clock = advanceClock(clock, 660);
  assert.equal(formatClockTime(clock.minuteOfDay), '12:00');
  assert.equal(getShiftType(clock.minuteOfDay), 'Day');
  assert.equal(getDaylightFactor(clock.minuteOfDay), 1);
});

test('needs progress gradually and respond to coffee, tea, water, snack, rest, restroom, and social check-ins', () => {
  let needs = createInitialNeeds();
  const initialEnergy = needs.energy;
  const initialThirst = needs.thirst;

  needs = advanceNeeds(needs, 60, {
    isWorkingAtSoc: true,
    isResting: false,
    isBriskWalking: false,
  });
  assert.ok(needs.energy < initialEnergy);
  assert.ok(needs.thirst > initialThirst);

  const beforeTeaStress = needs.stress;
  const beforeTeaThirst = needs.thirst;
  needs = applyTeaEffect(needs);
  assert.ok(needs.stress <= beforeTeaStress);
  assert.ok(needs.thirst < beforeTeaThirst);

  needs = advanceNeeds(needs, 180, {
    isWorkingAtSoc: true,
    isResting: false,
    isBriskWalking: false,
  });
  const beforeWater = needs.thirst;
  needs = applyWaterEffect(needs);
  assert.ok(needs.thirst < beforeWater);

  const beforeCoffeeEnergy = needs.energy;
  needs = applyCoffeeEffect(needs, 1);
  assert.ok(needs.energy > beforeCoffeeEnergy);

  const beforeSnack = needs.hunger;
  needs = applySnackEffect(needs);
  assert.ok(needs.hunger < beforeSnack);

  needs = applyRestroomEffect(needs);
  assert.equal(needs.bladder, 4);

  const beforeRestEnergy = needs.energy;
  needs = applyShortRestEffect(needs, 1);
  assert.ok(needs.energy > beforeRestEnergy);

  const beforeTalkMood = needs.mood;
  needs = applySocialTalkEffect(needs, -4, 5);
  assert.ok(needs.mood >= beforeTalkMood);
});

test('player spawn, collision, and West Wing room classification work cleanly', () => {
  const resolvedSpawn = resolveCircleCollisions(
    INITIAL_PLAYER_SPAWN.position,
    PLAYER_RADIUS,
    OFFICE_COLLIDERS,
    WORLD_BOUNDS,
  );
  assert.deepEqual(resolvedSpawn, INITIAL_PLAYER_SPAWN.position);
  assert.equal(getRoomForPosition(resolvedSpawn), 'soc_floor');
  assert.equal(getRoomForPosition({ x: -12.4, z: -3.6 }), 'server_room');
  assert.equal(getRoomForPosition({ x: -10.5, z: 2.3 }), 'meeting_room');

  const blocked = resolveCircleCollisions(
    { x: -5.6, z: -3.8 },
    PLAYER_RADIUS,
    OFFICE_COLLIDERS,
    WORLD_BOUNDS,
  );
  assert.ok(blocked.z >= -3.55 + PLAYER_RADIUS - 1e-4);
});

test('NPC pathfinding navigates cleanly across SOC, Pantry, and West Wing rooms without clipping', () => {
  const graph = buildNavGraph(OFFICE_NAV_WAYPOINTS, OFFICE_COLLIDERS, 0.3);
  const npc = createInitialNpc();
  const pantryPath = findPath(npc.position, { x: 6.85, z: 1.05 }, graph, OFFICE_COLLIDERS, 0.3);
  assert.ok(pantryPath.length >= 2);

  let prev = npc.position;
  for (const pt of pantryPath) {
    assert.equal(segmentHasLineOfSight(prev, pt, OFFICE_COLLIDERS, 0.25), true);
    prev = pt;
  }

  // West Wing navigation from Lobby Entrance to Server Vault
  const vaultPath = findPath(ENTRANCE_SPOT, { x: -12.4, z: -3.6 }, graph, OFFICE_COLLIDERS, 0.3);
  assert.ok(vaultPath.length >= 2);
  let prevVault = ENTRANCE_SPOT;
  for (const pt of vaultPath) {
    assert.equal(segmentHasLineOfSight(prevVault, pt, OFFICE_COLLIDERS, 0.25), true);
    prevVault = pt;
  }

  let simNpc = npc;
  for (let i = 0; i < 45; i++) {
    simNpc = stepNpcSimulation(simNpc, 0.5, 22 * 60 + i * 0.25);
  }
  assert.notEqual(simNpc.activity, 'working');
});

test('multi-NPC schedule triggers shift arrivals, departures, and contextual dialogue choices', () => {
  let npcs = createInitialNpcs();
  assert.equal(npcs.length, 4);

  const marcus = npcs.find((n) => n.id === 'npc_marcus')!;
  const elena = npcs.find((n) => n.id === 'npc_elena')!;
  const devon = npcs.find((n) => n.id === 'npc_devon')!;
  const priya = npcs.find((n) => n.id === 'npc_priya')!;

  assert.equal(marcus.onDuty, true);
  assert.equal(elena.onDuty, true);
  assert.equal(devon.onDuty, false);
  assert.equal(priya.onDuty, false);

  // At 22:05 (minute 1325), Devon arrives through the Lobby Entrance
  const stepArrival = stepAllNpcs(npcs, 1.0, 22 * 60 + 5);
  npcs = stepArrival.npcs;
  assert.ok(stepArrival.shiftEvents.some((e) => e.includes('Devon Reyes')));
  const devonAfter = npcs.find((n) => n.id === 'npc_devon')!;
  assert.equal(devonAfter.onDuty, true);
  assert.equal(devonAfter.activity, 'arriving');

  // At 01:30 (minute 90), Elena wraps up her shift and heads to the lobby
  const stepDepart = stepAllNpcs(npcs, 1.0, 1 * 60 + 30);
  const elenaAfter = stepDepart.npcs.find((n) => n.id === 'npc_elena')!;
  assert.equal(elenaAfter.activity, 'departing');

  // Dialogue builder produces rich choices
  const dlg = buildNpcDialogue(devonAfter, 4, 1, 'Heavy Rain');
  assert.ok(dlg.choices.length >= 2);
});

test('weather simulation cycles deterministically and formats time-aware labels', () => {
  const initial = createInitialWeatherState(1998);
  assert.ok(initial.temperatureC > 0);
  assert.equal(formatWeatherLabel('Clear', 22 * 60), 'Clear Night');
  assert.equal(formatWeatherLabel('Clear', 12 * 60), 'Clear Sky');

  const unchanged = stepWeatherSimulation(initial, 10, 22 * 60 + 10, 1998);
  assert.deepEqual(unchanged, initial);

  const next = stepWeatherSimulation(initial, initial.nextChangeTotalMinutes + 5, 2 * 60, 1998);
  assert.ok(next.nextChangeTotalMinutes > initial.nextChangeTotalMinutes);
});

test('proximity interaction system detects workstation, tea station, West Wing objects, and on-duty NPCs', () => {
  const npcs = createInitialNpcs();
  const nearDesk = findNearestInteraction({ x: -5.6, z: -2.9 }, npcs, null);
  assert.equal(nearDesk?.id, 'player_workstation');

  const nearTea = findNearestInteraction({ x: 7.0, z: 1.9 }, npcs, null);
  assert.equal(nearTea?.id, 'tea_station');

  const nearVault = findNearestInteraction({ x: -13.1, z: -2.7 }, npcs, null);
  assert.equal(nearVault?.id, 'server_terminal');

  // Off-duty Devon at entrance does not override Lobby Security Desk
  const nearLobby = findNearestInteraction({ x: -13.5, z: 4.5 }, npcs, null);
  assert.equal(nearLobby?.id, 'entrance_desk');

  const whileSeated = findNearestInteraction({ x: -5.6, z: -2.9 }, npcs, 'player_workstation');
  assert.equal(whileSeated?.id, 'stand_up');
});

test('SOC simulation generates deterministic telemetry, scenarios, guided investigations, and incidents', () => {
  let soc = createInitialSocState();
  assert.ok(soc.assets.length >= 10, 'asset registry should be populated');
  assert.equal(soc.alerts.length, 3);
  assert.equal(soc.incidents.length, 0);

  const step1 = stepSocSimulation(soc, 12, 22 * 60 + 12, 1998);
  soc = step1.soc;
  assert.ok(step1.newlyGeneratedAlerts.length >= 2, 'scenario alerts should trigger on schedule');
  assert.ok(soc.events.length > 4, 'telemetry events should be appended');

  const step2 = stepSocSimulation(soc, 13, 22 * 60 + 13, 1998);
  assert.equal(step2.newlyGeneratedAlerts.length, 0);

  const targetAlert = soc.alerts[0];
  soc = transitionAlertStatus(soc, targetAlert.id, 'In Progress', 'Alex Mercer', '22:12');
  soc = setAlertClassification(soc, targetAlert.id, 'True Positive', 'Alex Mercer', '22:13');
  soc = toggleAlertGuidedStep(soc, targetAlert.id, 'gs-1');
  soc = togglePinEvidenceOnAlert(soc, targetAlert.id, targetAlert.relatedEventIds[0], 'Alex Mercer', '22:13');

  const updated = soc.alerts.find((a) => a.id === targetAlert.id)!;
  assert.equal(updated.status, 'In Progress');
  assert.equal(updated.classification, 'True Positive');
  assert.equal(updated.guidedSteps[0].completed, true);
  assert.equal(updated.pinnedEvidenceIds.length, 1);

  const incRes = createIncidentFromAlert(soc, targetAlert.id, 'Alex Mercer', 14, 22 * 60 + 14);
  assert.ok(incRes.incident, 'incident should be created');
  soc = incRes.soc;
  assert.equal(soc.incidents.length, 1);
  assert.equal(soc.alerts.find((a) => a.id === targetAlert.id)?.status, 'Escalated');

  soc = updateIncidentStatus(soc, incRes.incident!.id, 'Contained', 'Alex Mercer', '22:15');
  assert.equal(soc.incidents[0].status, 'Contained');
});

test('Phase 4 correlation, hypotheses, defensive response, blast radius, and PIR evaluation work end-to-end', () => {
  let soc = createInitialSocState();

  // Advance to minute 25 so multi-stage CORR-HIJACK-HKIM alerts spawn
  soc = stepSocSimulation(soc, 5, 22 * 60 + 5, 1998).soc;
  soc = stepSocSimulation(soc, 11, 22 * 60 + 11, 1998).soc;
  soc = stepSocSimulation(soc, 22, 22 * 60 + 22, 1998).soc;
  soc = stepSocSimulation(soc, 24, 22 * 60 + 24, 1998).soc;

  const hijack1 = soc.alerts.find((a) => a.scenarioKey === 'vpn_session_hijack_1');
  const hijack2 = soc.alerts.find((a) => a.scenarioKey === 'vpn_session_hijack_2');
  assert.ok(hijack1 && hijack2, 'both correlated hijack alerts should spawn');

  const correlated = findCorrelatedAlerts(soc, hijack1);
  assert.ok(
    correlated.some((c) => c.id === hijack2.id),
    'findCorrelatedAlerts should surface sibling alert sharing CORR-HIJACK-HKIM / hannah.kim',
  );

  // Add and validate hypothesis + pin evidence
  soc = togglePinEvidenceOnAlert(
    soc,
    hijack1.id,
    hijack1.relatedEventIds[0],
    'Alex Mercer',
    '22:24',
  );
  soc = addHypothesisToAlert(
    soc,
    hijack1.id,
    'MFA push fatigue compromised hannah.kim from Frankfurt ASN',
    'Matches geo anomaly',
    hijack1.relatedEventIds,
    'Alex Mercer',
    '22:25',
  );
  const hypId = soc.alerts.find((a) => a.id === hijack1.id)!.hypotheses[0].id;
  soc = updateHypothesisStatus(soc, hijack1.id, hypId, 'Supported', 'Alex Mercer', '22:25');
  assert.equal(soc.alerts.find((a) => a.id === hijack1.id)!.hypotheses[0].status, 'Supported');

  // Escalate first alert and link second correlated alert into same incident
  const incRes = createIncidentFromAlert(soc, hijack1.id, 'Alex Mercer', 25, 22 * 60 + 25);
  assert.ok(incRes.incident);
  soc = incRes.soc;
  const incId = incRes.incident!.id;

  soc = linkAlertToIncident(soc, hijack2.id, incId, 'Alex Mercer', '22:26');
  const mergedInc = soc.incidents.find((i) => i.id === incId)!;
  assert.equal(mergedInc.linkedAlertIds.length, 2);
  assert.equal(mergedInc.severity, 'Critical');

  // Blast radius for AST-IDP-01 + AST-DB-CORE01 should be Critical with downstream dependents
  const blast = computeBlastRadius(soc.assets, mergedInc.affectedAssetIds);
  assert.equal(blast.businessImpactLevel, 'Critical');
  assert.ok(blast.downstreamDependents.length > 0);

  // Execute targeted defensive responses (revoke_sessions + notify_owner) and verify stage-2 respects containment
  const revRes = executeDefensiveResponse(
    soc,
    incId,
    'revoke_sessions',
    'hannah.kim',
    'Alex Mercer',
    26,
    '22:26',
  );
  soc = revRes.soc;
  assert.equal(revRes.executed?.prematureWarning, undefined);

  soc = executeDefensiveResponse(
    soc,
    incId,
    'notify_owner',
    'Claire Vance',
    'Alex Mercer',
    27,
    '22:27',
  ).soc;

  // Stage-2 follow-up at +29m sees hannah.kim token revoked
  soc = stepSocSimulation(soc, 29, 22 * 60 + 29, 1998).soc;
  const stage2Evt = soc.events.find((e) => e.correlationId === 'CORR-HIJACK-HKIM' && e.simMinute === 29);
  assert.ok(stage2Evt?.summary.includes('revoked'), 'stage-2 event should reflect active containment');

  // Verify endpoint isolation + rollback restores asset to Online
  const hrAlert = soc.alerts.find((a) => a.scenarioKey === 'hr_phish_attachment')!;
  const hrInc = createIncidentFromAlert(soc, hrAlert.id, 'Alex Mercer', 30, 22 * 60 + 30);
  soc = hrInc.soc;
  const isoRes = executeDefensiveResponse(
    soc,
    hrInc.incident!.id,
    'isolate_endpoint',
    'WKSTN-HR-007',
    'Alex Mercer',
    30,
    '22:30',
  );
  soc = isoRes.soc;
  assert.equal(soc.assets.find((a) => a.id === 'WKSTN-HR-007')?.operatingStatus, 'Isolated');
  soc = rollbackDefensiveResponse(soc, hrInc.incident!.id, isoRes.executed!.id, 'Alex Mercer', '22:31');
  assert.equal(soc.assets.find((a) => a.id === 'WKSTN-HR-007')?.operatingStatus, 'Online');

  // Advance lifecycle through Eradicating -> Recovering -> Closed, check unified timeline & PIR
  soc = toggleIncidentValidationStep(soc, incId, 'eradication_confirmed', 'Alex Mercer', '22:32');
  soc = updateIncidentStatus(soc, incId, 'Eradicating', 'Alex Mercer', '22:32');
  soc = updateIncidentStatus(soc, incId, 'Recovering', 'Alex Mercer', '22:33');
  soc = generateIncidentReport(soc, incId, 'Alex Mercer', '22:34');

  const finalInc = soc.incidents.find((i) => i.id === incId)!;
  assert.ok(finalInc.report, 'PIR report should be attached');
  assert.ok(finalInc.report!.evaluation.score >= 70);
  const timeline = buildUnifiedIncidentTimeline(soc, finalInc);
  assert.ok(timeline.some((t) => t.kind === 'Telemetry'));
  assert.ok(timeline.some((t) => t.kind === 'Response'));
  assert.ok(timeline.some((t) => t.kind === 'Lifecycle'));
});

test('save v4 export/import and v1/v2/v3 -> v4 migrations normalize Phase 4 SOC state cleanly', () => {
  const sampleV4: SaveGame = {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    slotId: 'slot_1',
    label: 'Night Shift 4',
    savedAtIso: '2026-12-16T22:15:00.000Z',
    seed: 1042,
    clock: createInitialClock(),
    weather: createInitialWeatherState(1042),
    player: {
      name: 'Elena Cross',
      roleTitle: 'Junior SOC Analyst',
      position: INITIAL_PLAYER_SPAWN.position,
      facing: INITIAL_PLAYER_SPAWN.facing,
      animState: 'idle',
      currentRoom: 'soc_floor',
      seatedAtId: null,
      needs: createInitialNeeds(),
      caffeineCoffeesToday: 1,
      shiftsCompleted: 0,
    },
    npcs: createInitialNpcs(),
    soc: createInitialSocState(),
    settings: DEFAULT_SETTINGS,
  };

  const json = serializeSaveForExport(sampleV4);
  const restored = parseImportedSave(json);
  assert.equal(restored.player.name, 'Elena Cross');
  assert.equal(restored.schemaVersion, 4);
  assert.equal(restored.npcs.length, 4);
  assert.equal(restored.soc.assets.length, sampleV4.soc.assets.length);
  assert.ok(Array.isArray(restored.soc.isolatedAssetIds));

  // Test v1 -> v4 migration
  const legacyV1: SaveGameV1 = {
    schemaVersion: 1,
    slotId: 'slot_legacy',
    label: 'Legacy Save',
    savedAtIso: '2026-12-16T22:05:00.000Z',
    seed: 1998,
    clock: createInitialClock(),
    player: sampleV4.player,
    npc: { ...sampleV4.npcs[0], trust: 81 },
    alerts: [
      {
        id: 'ALRT-4018',
        timestamp: '21:54 UTC',
        title: 'Legacy',
        source: 'Identity Gateway',
        assetName: 'AST-VPN-GW02',
        severity: 'High',
        status: 'Closed',
        summary: 'Legacy',
        recommendedAction: 'Legacy',
        analystNote: 'Verified CHG-219',
      },
    ],
    settings: DEFAULT_SETTINGS,
  };
  const migratedV1 = migrateSaveData(legacyV1);
  assert.equal(migratedV1.schemaVersion, 4);
  assert.equal(migratedV1.npcs[0].trust, 81);
  const migrated4018 = migratedV1.soc.alerts.find((a) => a.id === 'ALRT-4018');
  assert.equal(migrated4018?.status, 'Closed');
  assert.equal(migrated4018?.analystNote, 'Verified CHG-219');

  // Test v2 -> v4 migration
  const legacyV2: SaveGameV2 = {
    schemaVersion: 2,
    slotId: 'slot_v2',
    label: 'V2 Shift',
    savedAtIso: '2026-12-16T22:10:00.000Z',
    seed: 2024,
    clock: createInitialClock(),
    player: sampleV4.player,
    npc: { ...sampleV4.npcs[0], trust: 74, coffeeCount: 3 },
    soc: sampleV4.soc,
    settings: DEFAULT_SETTINGS,
  };
  const migratedV2 = migrateSaveData(legacyV2);
  assert.equal(migratedV2.schemaVersion, 4);
  assert.equal(migratedV2.npcs.length, 4);
  assert.equal(migratedV2.npcs[0].trust, 74);

  // Test v3 -> v4 migration
  const legacyV3: SaveGameV3 = {
    ...sampleV4,
    schemaVersion: 3,
  };
  const migratedV3 = migrateSaveData(legacyV3);
  assert.equal(migratedV3.schemaVersion, 4);
  assert.ok(Array.isArray(migratedV3.soc.triggeredStage2Keys));
});
