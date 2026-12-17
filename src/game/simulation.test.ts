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
  CAREER_RANKS,
  applyDimensionDelta,
  applyMessageReply,
  applyShiftHandover,
  createInitialCareerState,
  evaluatePlayerPerformance,
  stepCareerSimulation,
} from './career/careerSimulation';
import {
  createInitialOperationsState,
  delegateAlertToNpc,
  getAvailableBudgetK,
  mentorTeamMember,
  startSecurityProject,
  stepOperationsSimulation,
  updateBudgetReserve,
} from './operations/operationsSimulation';
import {
  analyzeForensicArtifact,
  attestGrcComplianceControl,
  blockThreatIntelIndicator,
  createInitialSpecializationsState,
  registerCapturedSnapshot,
  remediateCloudPostureFinding,
  remediateVulnerability,
  runThreatHuntQuery,
  tuneDetectionRulePrecision,
} from './specializations/specializationsSimulation';
import {
  adoptEnterpriseStrategyCharter,
  createInitialEndgameState,
  createNewGamePlusCarryover,
  issueMajorGovernanceBriefing,
  stepEndgameSimulation,
  updateSocManagementPolicy,
} from './endgame/endgameSimulation';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  DEFAULT_SETTINGS,
  migrateSaveData,
  normalizeSettings,
  parseImportedSave,
  serializeSaveForExport,
} from '../persistence/saveSystem';
import {
  completeNpcStoryBeat,
  createInitialAtmosphereState,
  discoverMysteryClue,
  getAvailableNpcStoryBeat,
  stepAtmosphereSimulation,
} from './atmosphere/atmosphereSimulation';
import { evaluateAudioDirector } from './audio/audioDirector';
import { OfficeAudioEngine } from './audio/audioEngine';
import { NIGHTWATCH_AUDIO_MANIFEST } from './audio/audioManifest';
import { DYNAMIC_EVENT_CATALOG } from './events/eventCatalog';
import {
  MAX_SIMULTANEOUS_EVENTS,
  advanceEventChainForAction,
  buildEventDirectorContext,
  createInitialEventDirectorState,
  isDefinitionEligible,
  resolveDynamicEventChoice,
  stepEventDirector,
  triggerSpecificDynamicEvent,
} from './events/eventDirector';
import {
  SaveGame,
  SaveGameV1,
  SaveGameV2,
  SaveGameV3,
  SaveGameV4,
  SaveGameV5,
  SaveGameV6,
  SaveGameV7,
  SaveGameV8,
  SaveGameV9,
} from './types';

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

test('save v10 export/import and v1..v9 -> v10 migrations normalize Phase 10 state cleanly', () => {
  const sampleV10: SaveGame = {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    slotId: 'slot_1',
    label: 'Night Shift 10',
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
    career: createInitialCareerState('Elena Cross'),
    operations: createInitialOperationsState(),
    specializations: createInitialSpecializationsState(),
    endgame: createInitialEndgameState(),
    atmosphere: createInitialAtmosphereState(),
    events: createInitialEventDirectorState(),
    audioMood: 'Normal',
    settings: DEFAULT_SETTINGS,
  };

  const json = serializeSaveForExport(sampleV10);
  const restored = parseImportedSave(json);
  assert.equal(restored.player.name, 'Elena Cross');
  assert.equal(restored.schemaVersion, 10);
  assert.equal(restored.audioMood, 'Normal');
  assert.equal(restored.npcs.length, 4);
  assert.equal(restored.soc.assets.length, sampleV10.soc.assets.length);
  assert.ok(Array.isArray(restored.soc.isolatedAssetIds));
  assert.equal(restored.career.rankId, 'junior_analyst');
  assert.ok(restored.career.messages.length >= 2);
  assert.equal(restored.operations.teamProfiles.length, 4);
  assert.equal(restored.operations.projects.length, 4);
  assert.equal(restored.specializations.hunts.length, 4);
  assert.equal(restored.specializations.grcControls.length, 3);
  assert.equal(restored.endgame.strategies.length, 3);
  assert.equal(restored.atmosphere.mysteryClues.length, 3);
  assert.equal(restored.settings.uiTextScale, 'normal');

  // Test v1 -> v10 migration
  const legacyV1: SaveGameV1 = {
    schemaVersion: 1,
    slotId: 'slot_legacy',
    label: 'Legacy Save',
    savedAtIso: '2026-12-16T22:05:00.000Z',
    seed: 1998,
    clock: createInitialClock(),
    player: sampleV10.player,
    npc: { ...sampleV10.npcs[0], trust: 81 },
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
  assert.equal(migratedV1.schemaVersion, 10);
  assert.equal(migratedV1.npcs[0].trust, 81);
  assert.equal(migratedV1.operations.projects.length, 4);
  assert.equal(migratedV1.specializations.detectionRules.length, 4);
  assert.equal(migratedV1.endgame.ngPlusCycle, 0);
  assert.equal(migratedV1.atmosphere.optionalMysteryEnabled, true);
  assert.equal(migratedV1.audioMood, 'Calm');
  const migrated4018 = migratedV1.soc.alerts.find((a) => a.id === 'ALRT-4018');
  assert.equal(migrated4018?.status, 'Closed');
  assert.equal(migrated4018?.analystNote, 'Verified CHG-219');

  // Test v2 -> v10 migration
  const legacyV2: SaveGameV2 = {
    schemaVersion: 2,
    slotId: 'slot_v2',
    label: 'V2 Shift',
    savedAtIso: '2026-12-16T22:10:00.000Z',
    seed: 2024,
    clock: createInitialClock(),
    player: sampleV10.player,
    npc: { ...sampleV10.npcs[0], trust: 74, coffeeCount: 3 },
    soc: sampleV10.soc,
    settings: DEFAULT_SETTINGS,
  };
  const migratedV2 = migrateSaveData(legacyV2);
  assert.equal(migratedV2.schemaVersion, 10);
  assert.equal(migratedV2.npcs.length, 4);
  assert.equal(migratedV2.npcs[0].trust, 74);

  // Test v3 -> v10 migration
  const legacyV3: SaveGameV3 = {
    schemaVersion: 3,
    slotId: sampleV10.slotId,
    label: sampleV10.label,
    savedAtIso: sampleV10.savedAtIso,
    seed: sampleV10.seed,
    clock: sampleV10.clock,
    weather: sampleV10.weather,
    player: sampleV10.player,
    npcs: sampleV10.npcs,
    soc: sampleV10.soc,
    settings: sampleV10.settings,
  };
  const migratedV3 = migrateSaveData(legacyV3);
  assert.equal(migratedV3.schemaVersion, 10);
  assert.ok(Array.isArray(migratedV3.soc.triggeredStage2Keys));

  // Test v4 -> v10 migration
  const legacyV4: SaveGameV4 = {
    ...legacyV3,
    schemaVersion: 4,
  };
  const migratedV4 = migrateSaveData(legacyV4);
  assert.equal(migratedV4.schemaVersion, 10);
  assert.equal(migratedV4.career.company.name, 'Asterion Technologies');

  // Test v5 -> v10 migration
  const legacyV5: SaveGameV5 = {
    ...legacyV3,
    schemaVersion: 5,
    career: sampleV10.career,
  };
  const migratedV5 = migrateSaveData(legacyV5);
  assert.equal(migratedV5.schemaVersion, 10);
  assert.equal(migratedV5.operations.budget.quarterlyTotalK, 180);

  // Test v6 -> v10 migration
  const legacyV6: SaveGameV6 = {
    ...legacyV5,
    schemaVersion: 6,
    operations: sampleV10.operations,
  };
  const migratedV6 = migrateSaveData(legacyV6);
  assert.equal(migratedV6.schemaVersion, 10);
  assert.equal(migratedV6.specializations.intelIndicators.length, 3);

  // Test v7 -> v10 migration
  const legacyV7: SaveGameV7 = {
    ...legacyV6,
    schemaVersion: 7,
    specializations: sampleV10.specializations,
  };
  const migratedV7 = migrateSaveData(legacyV7);
  assert.equal(migratedV7.schemaVersion, 10);
  assert.equal(migratedV7.endgame.managementPolicy.coverageStrategy, 'Balanced Watch');

  // Test v8 -> v10 migration
  const legacyV8: SaveGameV8 = {
    ...legacyV7,
    schemaVersion: 8,
    endgame: sampleV10.endgame,
  };
  const migratedV8 = migrateSaveData(legacyV8);
  assert.equal(migratedV8.schemaVersion, 10);
  assert.equal(migratedV8.atmosphere.mysteryClues.length, 3);

  // Test v9 -> v10 migration
  const legacyV9: SaveGameV9 = {
    ...legacyV8,
    schemaVersion: 9,
    atmosphere: sampleV10.atmosphere,
  };
  const migratedV9 = migrateSaveData(legacyV9);
  assert.equal(migratedV9.schemaVersion, 10);
  assert.equal(migratedV9.events.activeEvents.length, 0);
  assert.equal(migratedV9.settings.audio.paranormalEventsEnabled, true);
  assert.equal(migratedV9.settings.highContrastHud, false);
});

test('Phase 5 career messages, shift handover, evaluations, and promotions function coherently', () => {
  let career = createInitialCareerState('Alex Mercer');
  let npcs = createInitialNpcs();
  let soc = createInitialSocState();

  assert.equal(career.rankId, 'junior_analyst');
  assert.ok(career.messages.some((m) => !m.read));

  // Reply to Devon's #CHG-219 message and confirm trust + IT Ops reputation increase
  const devonBefore = npcs.find((n) => n.id === 'npc_devon')?.trust ?? 0;
  const repBefore = career.reputation.itOperations;
  const msgRes = applyMessageReply(career, npcs, 'MSG-102', 'devon_sync', 1, '22:08');
  career = msgRes.career;
  npcs = msgRes.npcs;
  assert.ok((npcs.find((n) => n.id === 'npc_devon')?.trust ?? 0) > devonBefore);
  assert.ok(career.reputation.itOperations > repBefore);
  assert.equal(career.messages.find((m) => m.id === 'MSG-102')?.repliedChoiceId, 'devon_sync');

  // Step career simulation past 35 mins -> Finance stakeholder check-in message arrives
  const stepRes = stepCareerSimulation(career, soc, 40, 1, 22 * 60 + 40);
  career = stepRes.career;
  assert.equal(stepRes.newMessages.length, 1);
  assert.equal(stepRes.newMessages[0].category, 'Stakeholder');

  // Generate a PIR report and complete a thorough shift handover -> eligible for promotion to SOC Analyst
  const incRes = createIncidentFromAlert(soc, 'ALRT-4020', 'Alex Mercer', 25, 22 * 60 + 25);
  soc = incRes.soc;
  assert.ok(incRes.incident);
  soc = generateIncidentReport(soc, incRes.incident.id, 'Alex Mercer', '23:10', {
    rootCause: 'Unauthorized PowerShell download cradle on AST-FIN-WK14.',
    lessonsLearned: 'Correlate process creation with DNS beacons prior to isolation.',
  });

  const handoverRes = applyShiftHandover(
    career,
    soc,
    npcs,
    'Alex Mercer',
    1,
    '05:45',
    'Verified #CHG-219 benign window, generated PIR for AST-FIN-WK14, and documented open items.',
  );
  career = handoverRes.career;
  npcs = handoverRes.npcs;
  assert.equal(handoverRes.handover.qualityVerdict, 'Thorough');
  assert.ok(career.messages.some((m) => m.senderName === 'Priya Nair'));

  // Boost dimensions to meet SOC Analyst threshold and run performance evaluation
  career = {
    ...career,
    dimensions: {
      triageJudgment: 68,
      evidenceHandling: 66,
      responseAppropriateness: 65,
      documentation: 68,
      collaboration: 67,
      businessAwareness: 65,
    },
  };
  const evalRes = evaluatePlayerPerformance(career, soc, npcs, 1, 2, '23:15');
  assert.equal(evalRes.promotedTo, 'soc_analyst');
  assert.equal(evalRes.career.rankId, 'soc_analyst');
  assert.equal(evalRes.career.reviews.length, 1);
});

test('Phase 6 team delegation, mentoring, multi-week security projects, budget trade-offs, and expansion', () => {
  let ops = createInitialOperationsState();
  let soc = createInitialSocState();
  let npcs = createInitialNpcs();
  let career = createInitialCareerState('Alex Mercer');

  const initialAvailableK = getAvailableBudgetK(ops.budget);
  assert.equal(initialAvailableK, 70);

  // Delegate ALRT-4020 to Priya -> workload rises, alert assigned
  const priyaBefore = ops.teamProfiles.find((p) => p.npcId === 'npc_priya')!;
  const delRes = delegateAlertToNpc(
    ops,
    soc,
    npcs,
    career,
    'ALRT-4020',
    'npc_priya',
    'Alex Mercer',
    1,
    '22:15',
  );
  assert.equal(delRes.error, undefined);
  ops = delRes.ops;
  soc = delRes.soc;
  career = delRes.career;
  const priyaAfter = ops.teamProfiles.find((p) => p.npcId === 'npc_priya')!;
  assert.equal(priyaAfter.assignedAlertId, 'ALRT-4020');
  assert.ok(priyaAfter.workload > priyaBefore.workload);
  assert.equal(soc.alerts.find((a) => a.id === 'ALRT-4020')?.owner, 'Priya Nair');

  // Mentor Marcus -> skill & morale increase, workload decreases
  const marcusBefore = ops.teamProfiles.find((p) => p.npcId === 'npc_marcus')!;
  const mentorRes = mentorTeamMember(ops, npcs, career, 'npc_marcus', 1, '22:18');
  assert.equal(mentorRes.error, undefined);
  ops = mentorRes.ops;
  npcs = mentorRes.npcs;
  career = mentorRes.career;
  const marcusAfter = ops.teamProfiles.find((p) => p.npcId === 'npc_marcus')!;
  assert.equal(marcusAfter.skillLevel, marcusBefore.skillLevel + 3);
  assert.equal(marcusAfter.morale, marcusBefore.morale + 7);
  assert.equal(marcusAfter.mentoredToday, true);

  // Boost training reserve (+5k -> $30k) and fund PRJ-02 (Alert Noise Reduction, $30k, 2 shifts)
  ops = updateBudgetReserve(ops, 'trainingReserveK', 5);
  assert.equal(ops.budget.trainingReserveK, 30);
  const prjRes = startSecurityProject(ops, npcs, career, 'PRJ-02', 'npc_elena', 1, '22:20');
  assert.equal(prjRes.error, undefined);
  ops = prjRes.ops;
  career = prjRes.career;
  assert.equal(getAvailableBudgetK(ops.budget), 35);
  assert.equal(ops.projects.find((p) => p.id === 'PRJ-02')?.status, 'Active');

  // Step operations across 2 shifts -> delegated alert finishes, PRJ-02 completes (Low alert noise), Day 2 expansion onboards AST-ANL-GW01
  const postureBefore = career.company.securityPosture;
  const step1 = stepOperationsSimulation(ops, soc, npcs, career, 200, 1, '01:20', true);
  ops = step1.ops;
  soc = step1.soc;
  career = step1.career;

  const step2 = stepOperationsSimulation(ops, soc, npcs, career, 500, 2, '06:20', true);
  ops = step2.ops;
  soc = step2.soc;
  career = step2.career;

  assert.equal(ops.teamProfiles.find((p) => p.npcId === 'npc_priya')?.assignedAlertId, null);
  assert.ok(
    soc.alerts.find((a) => a.id === 'ALRT-4020')?.analystNote.includes('Priya Nair'),
    'delegated alert should contain analyst triage note',
  );
  assert.equal(ops.projects.find((p) => p.id === 'PRJ-02')?.status, 'Completed');
  assert.equal(career.company.alertNoiseLevel, 'Low');
  assert.ok(career.company.securityPosture > postureBefore);
  assert.ok(
    soc.assets.some((a) => a.id === 'AST-ANL-GW01'),
    'Day 2 enterprise expansion should register AST-ANL-GW01 in asset inventory',
  );
});

test('Phase 7 specialist tracks, hunting, forensics, detection tuning, threat intel, cloud, vulns, and GRC work end-to-end', () => {
  let specs = createInitialSpecializationsState();
  let soc = createInitialSocState();
  let career = createInitialCareerState('Alex Mercer');
  career = { ...career, specialization: 'Threat Hunting' };

  // Specialist bonus on Threat Hunting boosts triageJudgment & evidenceHandling by +1 extra
  const boosted = applyDimensionDelta(
    career.dimensions,
    { triageJudgment: 2, evidenceHandling: 2 },
    career.specialization,
  );
  assert.equal(boosted.triageJudgment, career.dimensions.triageJudgment + 3);

  // 1. Threat Hunting query matches PowerShell event in initial telemetry
  const huntRes = runThreatHuntQuery(specs, soc, career, 'HNT-01', 'powershell', 1, '22:25');
  specs = huntRes.specs;
  career = huntRes.career;
  assert.ok(huntRes.matchedCount >= 1);
  assert.equal(specs.hunts.find((h) => h.id === 'HNT-01')?.status, 'Investigated');

  // 2. Digital Forensics extracts clues and appends to linked ALRT-4020 + snapshot registration
  const foreRes = analyzeForensicArtifact(specs, soc, career, 'FOR-101', 1, '22:28');
  assert.equal(foreRes.error, undefined);
  specs = foreRes.specs;
  soc = foreRes.soc;
  career = foreRes.career;
  assert.ok(
    soc.alerts.find((a) => a.id === 'ALRT-4020')?.analystNote.includes('[Forensics FOR-101]'),
  );
  specs = registerCapturedSnapshot(specs, 'AST-DB-CORE01', '22:30');
  assert.ok(specs.forensics.some((f) => f.assetId === 'AST-DB-CORE01'));

  // 3. Detection Engineering rule tuning improves precision & lowers alert noise
  const tuneRes = tuneDetectionRulePrecision(specs, career, 'RULE-03', 1, '22:32');
  specs = tuneRes.specs;
  career = tuneRes.career;
  assert.equal(specs.detectionRules.find((r) => r.id === 'RULE-03')?.tuned, true);
  assert.equal(career.company.alertNoiseLevel, 'Low');

  // 4. Threat Intelligence IOC block propagates to soc.blockedIndicators
  const intelRes = blockThreatIntelIndicator(specs, soc, career, 'IOC-01', 1, '22:34');
  specs = intelRes.specs;
  soc = intelRes.soc;
  career = intelRes.career;
  assert.ok(soc.blockedIndicators.includes('185.220.101.44 (AS-FRA-HOST)'));

  // 5. Cloud SecOps remediation raises posture
  const postureBeforeCloud = career.company.securityPosture;
  const cloudRes = remediateCloudPostureFinding(specs, career, 'CLD-01', 1, '22:36');
  specs = cloudRes.specs;
  career = cloudRes.career;
  assert.ok(career.company.securityPosture > postureBeforeCloud);

  // 6. Vulnerability Management virtual mitigation & 7. GRC compliance attestation
  const vulnRes = remediateVulnerability(specs, career, 'VLN-01', 'mitigate', 1, '22:38');
  specs = vulnRes.specs;
  career = vulnRes.career;
  assert.equal(specs.vulnerabilities.find((v) => v.id === 'VLN-01')?.status, 'Mitigated');

  const confBeforeGrc = career.company.stakeholderConfidence;
  const grcRes = attestGrcComplianceControl(specs, career, 'GRC-01', 1, '22:40');
  specs = grcRes.specs;
  career = grcRes.career;
  assert.equal(specs.grcControls.find((g) => g.id === 'GRC-01')?.status, 'Attested');
  assert.ok(career.company.stakeholderConfidence > confBeforeGrc);
  assert.ok(specs.specialistPoints >= 70);
});

test('Phase 8 executive ranks, expanded scenarios, management policy, governance, endless ops, and New Game+', () => {
  assert.equal(CAREER_RANKS[CAREER_RANKS.length - 1].id, 'director_of_cybersecurity');

  let soc = createInitialSocState();
  // Step through 58 minutes so expanded Phase 8 scenarios spawn cleanly
  soc = stepSocSimulation(soc, 45, 22 * 60 + 45, 1998).soc;
  soc = stepSocSimulation(soc, 58, 22 * 60 + 58, 1998).soc;
  assert.ok(
    soc.alerts.some((a) => a.scenarioKey === 'cicd_supply_chain_secret'),
    'expanded CI/CD supply-chain scenario should trigger',
  );
  assert.ok(
    soc.alerts.some((a) => a.scenarioKey === 'oauth_consent_campaign'),
    'expanded OAuth consent scenario should trigger',
  );

  let endgame = createInitialEndgameState();
  let ops = createInitialOperationsState();
  let career = createInitialCareerState('Alex Mercer');
  career = { ...career, specialization: 'Detection Engineering' };
  let specs = { ...createInitialSpecializationsState(), specialistPoints: 80 };

  // 1. SOC Management staffing policy shifts workload
  const marcusLoadBefore = ops.teamProfiles.find((t) => t.npcId === 'npc_marcus')!.workload;
  const polRes = updateSocManagementPolicy(
    endgame,
    ops,
    career,
    { coverageStrategy: 'Surge Containment', autoDedupEnabled: true },
    1,
    '23:00',
  );
  endgame = polRes.endgame;
  ops = polRes.ops;
  career = polRes.career;
  assert.equal(endgame.managementPolicy.coverageStrategy, 'Surge Containment');
  assert.equal(career.company.alertNoiseLevel, 'Low');
  assert.equal(
    ops.teamProfiles.find((t) => t.npcId === 'npc_marcus')!.workload,
    marcusLoadBefore + 6,
  );

  // 2. Major Incident Governance raises stakeholder confidence & leadership rep
  const confBefore = career.company.stakeholderConfidence;
  const govRes = issueMajorGovernanceBriefing(
    endgame,
    soc,
    career,
    'Enterprise Readiness',
    'Executive War Room & Client Advisory',
    'Aligned Legal and Engineering around rogue OAuth revocation.',
    1,
    '23:05',
  );
  endgame = govRes.endgame;
  career = govRes.career;
  assert.equal(endgame.governanceBriefings.length, 1);
  assert.ok(career.company.stakeholderConfidence > confBefore);

  // 3. Enterprise Security Strategy adoption (Leadership rep >= 55)
  const stratRes = adoptEnterpriseStrategyCharter(endgame, career, 'STR-01', 1, '23:10');
  assert.equal(stratRes.error, undefined);
  endgame = stratRes.endgame;
  career = stratRes.career;
  assert.equal(endgame.strategies.find((s) => s.id === 'STR-01')?.status, 'Adopted');

  // 4. Endless Operations generates continuous wave alert when enabled (after prior campaign alerts are closed)
  soc = {
    ...soc,
    alerts: soc.alerts.map((a) => ({ ...a, status: 'Closed' as const })),
  };
  endgame = { ...endgame, endlessModeEnabled: true, lastEndlessWaveMinute: 0 };
  const alertsBeforeEndless = soc.alerts.length;
  const endStep = stepEndgameSimulation(endgame, soc, 60, '23:15', 1998);
  endgame = endStep.endgame;
  soc = endStep.soc;
  assert.ok(endStep.generatedAlert);
  assert.equal(soc.alerts.length, alertsBeforeEndless + 1);
  assert.equal(endgame.endlessWaveCount, 1);

  // 5. New Game+ carries over specialization, NG+ cycle, half specialist points, and higher budget
  const ngPlus = createNewGamePlusCarryover('Alex Mercer', career, specs, endgame);
  assert.equal(ngPlus.endgame.ngPlusCycle, 1);
  assert.equal(ngPlus.career.specialization, 'Detection Engineering');
  assert.equal(ngPlus.specializations.specialistPoints, 40);
  assert.equal(ngPlus.operations.budget.quarterlyTotalK, 200);
  assert.ok(ngPlus.career.company.employeeCount > 420);
});

test('Phase 9 East Wing navigation, Harbor Fog, atmosphere events, NPC story beats, and optional mystery thread', () => {
  // 1. East Wing room classification, interaction proximity, and A* navigation across Doorways 7 & 8
  assert.equal(getRoomForPosition({ x: 12.2, z: -3.2 }), 'executive_suite');
  assert.equal(getRoomForPosition({ x: 13.4, z: 2.05 }), 'archive_lounge');

  const npcs = createInitialNpcs();
  const nearExec = findNearestInteraction({ x: 12.45, z: -3.6 }, npcs, null);
  assert.equal(nearExec?.id, 'executive_terminal');
  const nearArchive = findNearestInteraction({ x: 13.55, z: 2.05 }, npcs, null);
  assert.equal(nearArchive?.id, 'archive_cabinet');

  const graph = buildNavGraph(OFFICE_NAV_WAYPOINTS, OFFICE_COLLIDERS, 0.3);
  const eastPath = findPath(
    INITIAL_PLAYER_SPAWN.position,
    { x: 13.4, z: 2.05 },
    graph,
    OFFICE_COLLIDERS,
    0.3,
  );
  assert.ok(eastPath.length >= 3, 'should navigate through Corridor -> Doorway 7 -> Doorway 8 -> Archive Lounge');
  let prev = INITIAL_PLAYER_SPAWN.position;
  for (const pt of eastPath) {
    assert.equal(segmentHasLineOfSight(prev, pt, OFFICE_COLLIDERS, 0.25), true);
    prev = pt;
  }

  // 2. Harbor Fog weather label
  assert.equal(formatWeatherLabel('Harbor Fog', 23 * 60), 'Harbor Fog');

  // 3. Night atmosphere events + NPC story beats
  let atm = createInitialAtmosphereState(true);
  const stepAtm1 = stepAtmosphereSimulation(atm, npcs, 'Light Rain', 1, 22 * 60 + 20, '22:20');
  atm = stepAtm1.atmosphere;
  assert.equal(stepAtm1.newAtmosphereEvent?.id, 'atm_hvac_purge');
  assert.ok(atm.lastAudioCaption?.includes('HVAC'));

  const marcus = npcs.find((n) => n.id === 'npc_marcus')!;
  const beat = getAvailableNpcStoryBeat(atm, marcus);
  assert.equal(beat?.id, 'story_marcus_1');
  atm = completeNpcStoryBeat(atm, beat!.id);
  assert.ok(atm.completedStoryIds.includes('story_marcus_1'));

  // 4. Optional Meridian-04 mystery clue thread
  const disabledAtm = createInitialAtmosphereState(false);
  const disabledRes = discoverMysteryClue(disabledAtm, 'clue_archive_binder', 1, '22:30');
  assert.equal(disabledRes.newlyDiscovered, undefined);

  const c1 = discoverMysteryClue(atm, 'clue_archive_binder', 1, '22:30');
  assert.equal(c1.newlyDiscovered?.code, 'M04-01');
  assert.equal(c1.resolvedNow, false);

  const c2 = discoverMysteryClue(c1.atmosphere, 'clue_vault_checksum', 1, '22:32');
  assert.equal(c2.newlyDiscovered?.code, 'M04-02');
  assert.equal(c2.resolvedNow, false);

  const c3 = discoverMysteryClue(c2.atmosphere, 'clue_exec_seal', 1, '22:35');
  assert.equal(c3.newlyDiscovered?.code, 'M04-03');
  assert.equal(c3.resolvedNow, true);
  assert.equal(c3.atmosphere.mysteryResolved, true);
});

test('Phase 9.5 7-day continuous simulation verification across all subsystems and save persistence', () => {
  const seed = 1998;
  let clock = createInitialClock();
  let weather = createInitialWeatherState(seed);
  let needs = createInitialNeeds();
  let npcs = createInitialNpcs();
  let soc = createInitialSocState();
  let career = createInitialCareerState('Alex Mercer');
  let ops = createInitialOperationsState();
  const specs = createInitialSpecializationsState();
  let endgame = createInitialEndgameState();
  let atmosphere = createInitialAtmosphereState(true);

  // Activate a multi-shift security project (PRJ-01, $45k, 3 shifts) on Day 1
  const prjStart = startSecurityProject(ops, npcs, career, 'PRJ-01', 'npc_elena', 1, '22:10');
  assert.equal(prjStart.error, undefined);
  ops = prjStart.ops;
  career = prjStart.career;

  const totalDays = 7;
  const totalMinutesToSimulate = totalDays * 1440; // 10,080 sim minutes (Day 1 22:00 -> Day 8 22:00)
  const stepMinutes = 1;

  const observedWeather = new Set<string>();
  const npcOnDutyDays = new Map<string, Set<number>>(npcs.map((n) => [n.id, new Set()]));
  const npcOffDutyDays = new Map<string, Set<number>>(npcs.map((n) => [n.id, new Set()]));
  let sawDaylightFull = false;
  let sawNightDeep = false;
  let shiftsHandedOver = 0;

  for (let m = 1; m <= totalMinutesToSimulate; m += stepMinutes) {
    const prevDay = clock.day;
    clock = advanceClock(clock, stepMinutes);
    const ts = formatClockTime(clock.minuteOfDay);

    const daylight = getDaylightFactor(clock.minuteOfDay);
    if (daylight === 1) sawDaylightFull = true;
    if (daylight === 0) sawNightDeep = true;

    weather = stepWeatherSimulation(weather, clock.totalMinutes, clock.minuteOfDay, seed);
    observedWeather.add(weather.condition);
    assert.ok(weather.intensity >= 0 && weather.intensity <= 1);
    assert.ok(weather.windStrength >= 0 && weather.windStrength <= 1);
    assert.ok(Number.isFinite(weather.temperatureC));

    // Simulate realistic analyst self-care & shift cadence
    const isResting = clock.minuteOfDay >= 6 * 60 + 30 && clock.minuteOfDay < 14 * 60;
    needs = advanceNeeds(needs, stepMinutes, {
      isWorkingAtSoc: !isResting,
      isResting,
      isBriskWalking: false,
    });
    if (needs.thirst >= 70) needs = applyWaterEffect(needs);
    if (needs.hunger >= 70) needs = applySnackEffect(needs);
    if (needs.bladder >= 75) needs = applyRestroomEffect(needs);
    if (needs.energy <= 30) needs = applyShortRestEffect(needs, 0);

    for (const val of Object.values(needs)) {
      assert.ok(Number.isFinite(val) && val >= 0 && val <= 100, `need out of bounds: ${val}`);
    }

    const npcStep = stepAllNpcs(npcs, stepMinutes * 2.0, clock.minuteOfDay);
    npcs = npcStep.npcs;
    for (const npc of npcs) {
      assert.ok(Number.isFinite(npc.position.x) && Number.isFinite(npc.position.z));
      assert.ok(
        npc.position.x >= WORLD_BOUNDS.minX &&
          npc.position.x <= WORLD_BOUNDS.maxX &&
          npc.position.z >= WORLD_BOUNDS.minZ &&
          npc.position.z <= WORLD_BOUNDS.maxZ,
        `${npc.id} left world bounds at day ${clock.day} ${ts}: (${npc.position.x}, ${npc.position.z})`,
      );
      if (npc.onDuty) npcOnDutyDays.get(npc.id)!.add(clock.day);
      else npcOffDutyDays.get(npc.id)!.add(clock.day);
    }

    soc = stepSocSimulation(soc, clock.totalMinutes, clock.minuteOfDay, seed).soc;
    career = stepCareerSimulation(career, soc, clock.totalMinutes, clock.day, clock.minuteOfDay).career;

    // Close handled alerts periodically after Day 1 so Endless Ops waves continue cycling cleanly
    if (m === 90) {
      endgame = { ...endgame, endlessModeEnabled: true, lastEndlessWaveMinute: m };
    }
    if (m > 90 && m % 180 === 0) {
      soc = {
        ...soc,
        alerts: soc.alerts.map((al) =>
          al.status === 'New' || al.status === 'In Progress'
            ? { ...al, status: 'Closed' as const }
            : al,
        ),
      };
    }

    const opsStep = stepOperationsSimulation(
      ops,
      soc,
      npcs,
      career,
      clock.totalMinutes,
      clock.day,
      ts,
      clock.day > prevDay,
    );
    ops = opsStep.ops;
    soc = opsStep.soc;
    career = opsStep.career;

    const endStep = stepEndgameSimulation(endgame, soc, clock.totalMinutes, ts, seed);
    endgame = endStep.endgame;
    soc = endStep.soc;

    atmosphere = stepAtmosphereSimulation(
      atmosphere,
      npcs,
      weather.condition,
      clock.day,
      clock.minuteOfDay,
      ts,
    ).atmosphere;

    // Submit shift handover once per day at 05:50
    if (clock.minuteOfDay === 5 * 60 + 50 && shiftsHandedOver < 7) {
      const handover = applyShiftHandover(
        career,
        soc,
        npcs,
        'Alex Mercer',
        clock.day,
        ts,
        'Completed overnight triage, verified #CHG-219 and endless watch queue cleanly.',
      );
      career = handover.career;
      npcs = handover.npcs;
      shiftsHandedOver++;
    }

    // Bounded history invariants at every tick
    assert.ok(soc.events.length <= 180, `events exceeded cap: ${soc.events.length}`);
    assert.ok(career.messages.length <= 40, `messages exceeded cap: ${career.messages.length}`);
    assert.ok(
      career.consequenceLog.length <= 60,
      `consequenceLog exceeded cap: ${career.consequenceLog.length}`,
    );
    assert.ok(
      atmosphere.eventLog.length <= 30,
      `atmosphere eventLog exceeded cap: ${atmosphere.eventLog.length}`,
    );
  }

  // Day 8 completion assertions
  assert.equal(clock.day, 8);
  assert.equal(clock.totalMinutes, totalMinutesToSimulate);
  assert.equal(formatClockTime(clock.minuteOfDay), '22:00');
  assert.equal(formatCalendarDate(clock.day), 'Mon · Nov 9');
  assert.ok(sawDaylightFull && sawNightDeep, 'full 24h daylight cycle should occur');
  assert.ok(observedWeather.size >= 3, 'multiple weather states should cycle across 7 days');

  // All 4 NPCs should cycle on-duty and off-duty across the week
  for (const npc of npcs) {
    assert.ok(npcOnDutyDays.get(npc.id)!.size >= 6, `${npc.id} should work across the week`);
    assert.ok(npcOffDutyDays.get(npc.id)!.size >= 6, `${npc.id} should go off duty across the week`);
    assert.ok(npc.trust >= 0 && npc.trust <= 100);
  }

  // All 8 scripted scenarios + multi-day Endless Ops waves + both Enterprise Expansions + PRJ-01 completed
  assert.ok(soc.alerts.some((a) => a.scenarioKey === 'oauth_consent_campaign'));
  assert.ok(endgame.endlessWaveCount >= 20, `expected >= 20 endless waves, got ${endgame.endlessWaveCount}`);
  assert.ok(ops.expansions.every((e) => e.triggered), 'both EXP-1 (Day 2) and EXP-2 (Day 4) should trigger');
  assert.ok(soc.assets.some((a) => a.id === 'AST-ANL-GW01'));
  assert.ok(soc.assets.some((a) => a.id === 'AST-FIN-API02'));
  assert.equal(ops.projects.find((p) => p.id === 'PRJ-01')?.status, 'Completed');
  assert.equal(shiftsHandedOver, 7);
  assert.equal(atmosphere.triggeredEventIds.length, 5);
  assert.ok(getAvailableBudgetK(ops.budget) >= 0);

  for (const tp of ops.teamProfiles) {
    assert.ok(tp.workload >= 0 && tp.workload <= 100);
    assert.ok(tp.morale >= 0 && tp.morale <= 100);
  }

  // Save v10 export/import round-trip on 7-day state
  const sevenDaySave: SaveGame = {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    slotId: 'slot_7day',
    label: '7-Day Endurance Verification',
    savedAtIso: '2026-12-16T23:00:00.000Z',
    seed,
    clock,
    weather,
    player: {
      name: 'Alex Mercer',
      roleTitle: 'SOC Team Lead',
      position: INITIAL_PLAYER_SPAWN.position,
      facing: INITIAL_PLAYER_SPAWN.facing,
      animState: 'idle',
      currentRoom: 'soc_floor',
      seatedAtId: null,
      needs,
      caffeineCoffeesToday: 0,
      shiftsCompleted: shiftsHandedOver,
    },
    npcs,
    soc,
    career,
    operations: ops,
    specializations: specs,
    endgame,
    atmosphere,
    events: createInitialEventDirectorState(),
    audioMood: 'Normal',
    settings: DEFAULT_SETTINGS,
  };

  const exportedJson = serializeSaveForExport(sevenDaySave);
  const reimported = parseImportedSave(exportedJson);
  assert.equal(reimported.schemaVersion, 10);
  assert.equal(reimported.clock.day, 8);
  assert.equal(reimported.clock.totalMinutes, totalMinutesToSimulate);
  assert.equal(reimported.endgame.endlessWaveCount, endgame.endlessWaveCount);
  assert.equal(reimported.career.handovers.length, 7);
  assert.ok(reimported.soc.assets.some((a) => a.id === 'AST-FIN-API02'));
});

// ===========================================================================
// PHASE 10 VERIFICATION TESTS (14 ACCEPTANCE CHECKS)
// ===========================================================================

test('Phase 10 (1-5): Adaptive Audio transitions Calm -> Normal/Busy -> Tension/Critical -> Horror (strictly paranormal-gated) -> Relief', () => {
  const weather = createInitialWeatherState(1998);
  const quietNpcs = createInitialNpcs().map((n, i) => ({
    ...n,
    onDuty: i === 0,
    activity: i === 0 ? ('working' as const) : ('off_duty' as const),
  }));
  const cleanSoc = {
    ...createInitialSocState(),
    alerts: [],
    incidents: [],
  };
  const emptyEvents = createInitialEventDirectorState();

  // 1. Peaceful period -> Calm (even at night!)
  const calmSnap = evaluateAudioDirector({
    phase: 'playing',
    playMode: 'office',
    totalMinutes: 120,
    playerRoom: 'soc_floor',
    weather,
    npcs: quietNpcs,
    soc: cleanSoc,
    events: emptyEvents,
    settings: DEFAULT_SETTINGS.audio,
    dialogueOpen: false,
    hasWarningBanner: false,
  });
  assert.equal(calmSnap.mood, 'Calm');
  assert.equal(calmSnap.layerTargets.horrorDrone, 0);

  // 2. Active staff / SOC work -> Normal & Busy
  const fullNpcs = createInitialNpcs().map((n) => ({ ...n, onDuty: true, activity: 'working' as const }));
  const normalSnap = evaluateAudioDirector({
    phase: 'playing',
    playMode: 'soc',
    totalMinutes: 180,
    playerRoom: 'soc_floor',
    weather,
    npcs: fullNpcs,
    soc: cleanSoc,
    events: emptyEvents,
    settings: DEFAULT_SETTINGS.audio,
    dialogueOpen: false,
    hasWarningBanner: false,
  });
  assert.equal(normalSnap.mood, 'Normal');

  const busySoc = createInitialSocState(); // 3+ open alerts
  const busySnap = evaluateAudioDirector({
    phase: 'playing',
    playMode: 'soc',
    totalMinutes: 185,
    playerRoom: 'soc_floor',
    weather,
    npcs: fullNpcs,
    soc: busySoc,
    events: emptyEvents,
    settings: DEFAULT_SETTINGS.audio,
    dialogueOpen: false,
    hasWarningBanner: false,
  });
  assert.equal(busySnap.mood, 'Busy');

  // 3. Tension during active incident / power outage, Critical during fire alarm
  const outageEvents = {
    ...emptyEvents,
    activeEffects: { ...emptyEvents.activeEffects, powerOutageUntilMin: 240 },
  };
  const tensionSnap = evaluateAudioDirector({
    phase: 'playing',
    playMode: 'office',
    totalMinutes: 200,
    playerRoom: 'corridor',
    weather,
    npcs: fullNpcs,
    soc: cleanSoc,
    events: outageEvents,
    settings: DEFAULT_SETTINGS.audio,
    dialogueOpen: false,
    hasWarningBanner: false,
  });
  assert.equal(tensionSnap.mood, 'Tension');
  assert.equal(tensionSnap.environmentModifiers.powerOutage, true);

  const fireEvents = {
    ...emptyEvents,
    activeEffects: { ...emptyEvents.activeEffects, fireAlarmUntilMin: 240 },
  };
  const criticalSnap = evaluateAudioDirector({
    phase: 'playing',
    playMode: 'office',
    totalMinutes: 205,
    playerRoom: 'corridor',
    weather,
    npcs: fullNpcs,
    soc: cleanSoc,
    events: fireEvents,
    settings: DEFAULT_SETTINGS.audio,
    dialogueOpen: true,
    hasWarningBanner: true,
  });
  assert.equal(criticalSnap.mood, 'Critical');
  assert.equal(criticalSnap.duckingActive, true);
  assert.ok(criticalSnap.layerTargets.music <= 0.1, 'Fire alarm should duck ambient music');

  // 4. Horror mood ONLY triggers for active paranormal events (never mere nighttime)
  const career = createInitialCareerState('Alex Mercer');
  const ops = createInitialOperationsState();
  const needs = createInitialNeeds();
  const ctx = buildEventDirectorContext({
    day: 2,
    minuteOfDay: 120,
    totalMinutes: 1560,
    weatherCondition: 'Clear',
    npcs: quietNpcs,
    operations: ops,
    playerNeeds: needs,
    playerRoom: 'server_room',
    soc: cleanSoc,
    career,
    paranormalEventsEnabled: true,
    seed: 1998,
  });
  const paraTrigger = triggerSpecificDynamicEvent(emptyEvents, 'evt_para_server_noise', ctx);
  assert.ok(paraTrigger.triggeredEvent);
  const horrorSnap = evaluateAudioDirector({
    phase: 'playing',
    playMode: 'office',
    totalMinutes: 1562,
    playerRoom: 'server_room',
    weather,
    npcs: quietNpcs,
    soc: cleanSoc,
    events: paraTrigger.director,
    settings: DEFAULT_SETTINGS.audio,
    dialogueOpen: false,
    hasWarningBanner: false,
  });
  assert.equal(horrorSnap.mood, 'Horror');
  assert.ok(horrorSnap.layerTargets.horrorDrone > 0);
  assert.ok(horrorSnap.layerTargets.officeRoomTone < 0.15, 'Horror audio drops room tone low');

  // 5. Resolving paranormal / crisis transitions into Relief mood
  let chainState = paraTrigger.director;
  chainState = stepEventDirector(chainState, { ...ctx, totalMinutes: ctx.totalMinutes + 6 }).director;
  chainState = stepEventDirector(chainState, { ...ctx, totalMinutes: ctx.totalMinutes + 14 }).director;
  chainState = advanceEventChainForAction(chainState, 'room:server_room', ctx).director;
  chainState = advanceEventChainForAction(chainState, 'interact:server_terminal', ctx).director;
  const activeEv = chainState.activeEvents[0];
  assert.equal(activeEv.currentStageIndex, 5);
  const resolved = resolveDynamicEventChoice(
    chainState,
    activeEv.instanceId,
    activeEv.pendingChoices[0].id,
    ctx,
    career,
    quietNpcs,
    ops,
    needs,
  );
  assert.equal(resolved.wasCrisisOrHorror, true);
  const reliefSnap = evaluateAudioDirector({
    phase: 'playing',
    playMode: 'office',
    totalMinutes: 1565,
    playerRoom: 'soc_floor',
    weather,
    npcs: quietNpcs,
    soc: cleanSoc,
    events: resolved.director,
    settings: DEFAULT_SETTINGS.audio,
    dialogueOpen: false,
    hasWarningBanner: false,
  });
  assert.equal(reliefSnap.mood, 'Relief');
});

test('Phase 10 (6-7): Environmental spatial audio (windows, server vault, rain) & NPC occupancy scaling', () => {
  const stormWeather = {
    ...createInitialWeatherState(1998),
    condition: 'Thunderstorm' as const,
    intensity: 0.9,
    windStrength: 0.85,
  };
  const soc = createInitialSocState();
  const events = createInitialEventDirectorState();
  const oneNpc = createInitialNpcs().map((n, i) => ({
    ...n,
    onDuty: i === 0,
    activity: i === 0 ? ('working' as const) : ('off_duty' as const),
  }));
  const allNpcs = createInitialNpcs().map((n) => ({
    ...n,
    onDuty: true,
    activity: 'working' as const,
  }));

  const corridorStorm = evaluateAudioDirector({
    phase: 'playing',
    playMode: 'office',
    totalMinutes: 100,
    playerRoom: 'corridor',
    weather: stormWeather,
    npcs: oneNpc,
    soc,
    events,
    settings: DEFAULT_SETTINGS.audio,
    dialogueOpen: false,
    hasWarningBanner: false,
  });
  const serverStorm = evaluateAudioDirector({
    phase: 'playing',
    playMode: 'office',
    totalMinutes: 100,
    playerRoom: 'server_room',
    weather: stormWeather,
    npcs: allNpcs,
    soc,
    events,
    settings: DEFAULT_SETTINGS.audio,
    dialogueOpen: false,
    hasWarningBanner: false,
  });

  assert.ok(
    corridorStorm.layerTargets.rain > serverStorm.layerTargets.rain,
    'Rain near windows (corridor) should be louder than interior server vault',
  );
  assert.ok(
    serverStorm.layerTargets.serverHum > corridorStorm.layerTargets.serverHum,
    'Server rack hum should be louder inside the server room',
  );
  assert.ok(
    serverStorm.environmentModifiers.occupancyFactor > corridorStorm.environmentModifiers.occupancyFactor,
    'Occupancy factor scales with on-duty NPC count',
  );
  assert.ok(
    serverStorm.layerTargets.officeRoomTone > corridorStorm.layerTargets.officeRoomTone,
    'Room tone scales up when more colleagues are on duty',
  );
});

test('Phase 10 (8-10): Audio settings persistence, save v10 mood restoration & paranormal toggle isolation', () => {
  const normalized = normalizeSettings({
    audio: {
      muted: false,
      masterVolume: 0.8,
      ambienceVolume: 0.6,
      musicVolume: 0.35,
      sfxVolume: 0.9,
      adaptiveAudioEnabled: false,
      environmentalAudioEnabled: false,
      paranormalEventsEnabled: false,
      horrorIntensity: 0.2,
    },
  });
  assert.equal(normalized.audio.musicVolume, 0.35);
  assert.equal(normalized.audio.adaptiveAudioEnabled, false);
  assert.equal(normalized.audio.paranormalEventsEnabled, false);
  assert.equal(normalized.audio.horrorIntensity, 0.2);

  // Paranormal disabled blocks paranormal triggers while allowing normal office events
  const weather = createInitialWeatherState(1998);
  const npcs = createInitialNpcs();
  const soc = createInitialSocState();
  const career = createInitialCareerState();
  const ops = createInitialOperationsState();
  const needs = createInitialNeeds();
  const disabledCtx = buildEventDirectorContext({
    day: 3,
    minuteOfDay: 120,
    totalMinutes: 3000,
    weatherCondition: weather.condition,
    npcs,
    operations: ops,
    playerNeeds: needs,
    playerRoom: 'server_room',
    soc,
    career,
    paranormalEventsEnabled: false,
    seed: 1998,
  });

  const director = createInitialEventDirectorState();
  const blockedPara = triggerSpecificDynamicEvent(director, 'evt_para_server_noise', disabledCtx);
  assert.equal(blockedPara.triggeredEvent, undefined);
  const normalDaily = triggerSpecificDynamicEvent(director, 'evt_coffee_malfunction', disabledCtx);
  assert.ok(normalDaily.triggeredEvent, 'Normal office events must still trigger when paranormal is disabled');

  // Verify Save v10 preserves active EventDirector state & audioMood
  const savePayload: SaveGame = {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    slotId: 'slot_audio',
    label: 'Phase 10 Restore',
    savedAtIso: '2026-12-16T23:45:00.000Z',
    seed: 5511,
    clock: createInitialClock(),
    weather,
    player: {
      name: 'Alex Mercer',
      roleTitle: 'SOC Analyst',
      position: INITIAL_PLAYER_SPAWN.position,
      facing: INITIAL_PLAYER_SPAWN.facing,
      animState: 'idle',
      currentRoom: 'soc_floor',
      seatedAtId: null,
      needs,
      caffeineCoffeesToday: 0,
      shiftsCompleted: 2,
    },
    npcs,
    soc,
    career,
    operations: ops,
    specializations: createInitialSpecializationsState(),
    endgame: createInitialEndgameState(),
    atmosphere: createInitialAtmosphereState(),
    events: normalDaily.director,
    audioMood: 'Tension',
    settings: normalized,
  };
  const restored = parseImportedSave(serializeSaveForExport(savePayload));
  assert.equal(restored.audioMood, 'Tension');
  assert.equal(restored.events.activeEvents.length, 1);
  assert.equal(restored.settings.audio.paranormalEventsEnabled, false);
});

test('Phase 10 (11-12): 5-stage Event Chain progression, concealed explanations, cooldowns, anti-repetition, and max simultaneous cap', () => {
  const weather = createInitialWeatherState(1998);
  const npcs = createInitialNpcs();
  const soc = createInitialSocState();
  const career = createInitialCareerState();
  const ops = createInitialOperationsState();
  const needs = createInitialNeeds();
  const ctx = buildEventDirectorContext({
    day: 2,
    minuteOfDay: 140,
    totalMinutes: 1600,
    weatherCondition: weather.condition,
    npcs,
    operations: ops,
    playerNeeds: needs,
    playerRoom: 'soc_floor',
    soc,
    career,
    paranormalEventsEnabled: true,
    seed: 4242,
  });

  // Trigger 5-stage server room acoustic anomaly (Stage 1 -> timed Stage 2 -> timed Stage 3 -> room:server_room Stage 4 -> interact:server_terminal Stage 5)
  const t1 = triggerSpecificDynamicEvent(createInitialEventDirectorState(), 'evt_para_server_noise', ctx);
  assert.equal(t1.director.activeEvents[0].totalStages, 5);
  assert.equal(t1.director.journal[0].discoveredExplanation, undefined, 'Explanation must stay hidden before resolution');

  let dir = t1.director;
  dir = stepEventDirector(dir, { ...ctx, totalMinutes: ctx.totalMinutes + 6 }).director;
  assert.equal(dir.activeEvents[0].currentStageIndex, 2);
  dir = stepEventDirector(dir, { ...ctx, totalMinutes: ctx.totalMinutes + 14 }).director;
  assert.equal(dir.activeEvents[0].currentStageIndex, 3);
  dir = advanceEventChainForAction(dir, 'room:server_room', ctx).director;
  assert.equal(dir.activeEvents[0].currentStageIndex, 4);
  dir = advanceEventChainForAction(dir, 'interact:server_terminal', ctx).director;
  assert.equal(dir.activeEvents[0].currentStageIndex, 5);

  const resolveRes = resolveDynamicEventChoice(
    dir,
    dir.activeEvents[0].instanceId,
    'leave_unexplained',
    ctx,
    career,
    npcs,
    ops,
    needs,
  );
  assert.equal(resolveRes.director.activeEvents.length, 0);
  assert.equal(resolveRes.director.journal[0].discoveryStatus, 'Unexplained');
  assert.ok(resolveRes.director.journal[0].discoveredExplanation, 'Resolved/Unexplained event reveals explanation');

  // Cooldown + anti-repetition check
  const serverDef = DYNAMIC_EVENT_CATALOG.find((d) => d.id === 'evt_para_server_noise')!;
  assert.equal(
    isDefinitionEligible(serverDef, resolveRes.director, ctx),
    false,
    'Recently triggered/cooldown event cannot immediately re-trigger',
  );

  // Max simultaneous events <= MAX_SIMULTANEOUS_EVENTS (2)
  let multi = createInitialEventDirectorState();
  multi = triggerSpecificDynamicEvent(multi, 'evt_coffee_malfunction', ctx).director;
  multi = triggerSpecificDynamicEvent(multi, 'evt_employees_arguing', ctx).director;
  assert.equal(multi.activeEvents.length, MAX_SIMULTANEOUS_EVENTS);
  for (let m = 1; m <= 12; m++) {
    const stepped = stepEventDirector(multi, { ...ctx, totalMinutes: ctx.totalMinutes + m * 15 });
    multi = stepped.director;
    assert.ok(multi.activeEvents.length <= MAX_SIMULTANEOUS_EVENTS);
  }
});

test('Phase 10 (13): OfficeAudioEngine & NIGHTWATCH_AUDIO_MANIFEST dispose cleanly with zero leaked nodes', () => {
  assert.ok(NIGHTWATCH_AUDIO_MANIFEST.length >= 10);
  for (const item of NIGHTWATCH_AUDIO_MANIFEST) {
    assert.equal(item.sourceAndLicense, 'Original Web Audio Synthesis (Project Native)');
    assert.ok(item.usage.length > 0);
  }

  let stoppedCount = 0;
  let disconnectedCount = 0;
  let closedCount = 0;
  const mockGain = () => ({
    gain: { value: 0, setTargetAtTime: () => {}, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
    connect: () => {},
    disconnect: () => {
      disconnectedCount++;
    },
  });
  const mockSource = () => ({
    buffer: null as unknown,
    loop: false,
    type: 'sine' as OscillatorType,
    frequency: { value: 0, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
    connect: () => {},
    disconnect: () => {
      disconnectedCount++;
    },
    start: () => {},
    stop: () => {
      stoppedCount++;
    },
    onended: null as null | (() => void),
  });

  const origWindow = (globalThis as Record<string, unknown>).window;
  (globalThis as Record<string, unknown>).window = {
    AudioContext: class MockAudioContext {
      sampleRate = 44100;
      currentTime = 0;
      state = 'running';
      destination = {};
      createDynamicsCompressor() {
        return {
          threshold: { value: 0 },
          knee: { value: 0 },
          ratio: { value: 0 },
          attack: { value: 0 },
          release: { value: 0 },
          connect: () => {},
        };
      }
      createGain() {
        return mockGain();
      }
      createBiquadFilter() {
        return {
          type: 'lowpass',
          frequency: { value: 0, setTargetAtTime: () => {} },
          Q: { value: 0 },
          connect: () => {},
          disconnect: () => {},
        };
      }
      createBuffer(_ch: number, len: number) {
        return { getChannelData: () => new Float32Array(len) };
      }
      createBufferSource() {
        return mockSource();
      }
      createOscillator() {
        return mockSource();
      }
      resume() {
        return Promise.resolve();
      }
      close() {
        closedCount++;
        return Promise.resolve();
      }
    },
  };

  try {
    const engine = new OfficeAudioEngine(DEFAULT_SETTINGS.audio);
    engine.unlock();
    const snap = evaluateAudioDirector({
      phase: 'playing',
      playMode: 'office',
      totalMinutes: 30,
      playerRoom: 'corridor',
      weather: createInitialWeatherState(1998),
      npcs: createInitialNpcs(),
      soc: createInitialSocState(),
      events: createInitialEventDirectorState(),
      settings: DEFAULT_SETTINGS.audio,
      dialogueOpen: false,
      hasWarningBanner: false,
    });
    engine.updateAdaptiveState(0.5, snap, 2, 'Thunderstorm');
    engine.play('click');
    engine.play('alarm');
    engine.play('relief');
    engine.dispose();
    assert.ok(stoppedCount >= 10, `expected >= 10 persistent audio nodes stopped, got ${stoppedCount}`);
    assert.ok(disconnectedCount >= 10, 'all persistent audio nodes must disconnect');
    assert.equal(closedCount, 1, 'AudioContext should close cleanly on dispose');
  } finally {
    if (origWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = origWindow;
    }
  }
});

test('Phase 10 (14): 7-day Event Director & Adaptive Audio continuous multi-day endurance verification', () => {
  let clock = createInitialClock();
  let weather = createInitialWeatherState(4242);
  let npcs = createInitialNpcs();
  let soc = createInitialSocState();
  let career = createInitialCareerState('Alex Mercer');
  let ops = createInitialOperationsState();
  const needs = createInitialNeeds();
  let director = createInitialEventDirectorState();
  const observedMoods = new Set<string>();
  const observedCategories = new Set<string>();

  const totalStepMinutes = 7 * 24 * 60;
  for (let m = 0; m < totalStepMinutes; m += 15) {
    clock = advanceClock(clock, 15);
    weather = stepWeatherSimulation(weather, clock.totalMinutes, clock.minuteOfDay, 4242);
    npcs = stepAllNpcs(npcs, 15 * 2, clock.minuteOfDay).npcs;
    soc = stepSocSimulation(soc, clock.totalMinutes, clock.minuteOfDay, 4242).soc;
    career = stepCareerSimulation(career, soc, clock.totalMinutes, clock.day, clock.minuteOfDay).career;
    ops = stepOperationsSimulation(
      ops,
      soc,
      npcs,
      career,
      clock.totalMinutes,
      clock.day,
      formatClockTime(clock.minuteOfDay),
    ).ops;

    // Simulate realistic analyst triage clearing handled alerts periodically so queue pressure fluctuates naturally
    if (m % 90 === 0) {
      const openAlert = soc.alerts.find((a) => a.status !== 'Closed');
      if (openAlert) {
        soc = transitionAlertStatus(soc, openAlert.id, 'Closed', 'Alex Mercer', formatClockTime(clock.minuteOfDay));
      }
    }

    const ctx = buildEventDirectorContext({
      day: clock.day,
      minuteOfDay: clock.minuteOfDay,
      totalMinutes: clock.totalMinutes,
      weatherCondition: weather.condition,
      npcs,
      operations: ops,
      playerNeeds: needs,
      playerRoom: m % 90 === 0 ? 'server_room' : 'soc_floor',
      soc,
      career,
      paranormalEventsEnabled: true,
      seed: 4242,
    });

    const stepRes = stepEventDirector(director, ctx);
    director = stepRes.director;
    assert.ok(director.activeEvents.length <= MAX_SIMULTANEOUS_EVENTS);

    // Resolve any active event waiting on a player choice so the queue cycles realistically over 7 days
    for (const active of [...director.activeEvents]) {
      if (active.requiredActionHint) {
        director = advanceEventChainForAction(director, active.requiredActionHint, ctx).director;
      }
      const updated = director.activeEvents.find((a) => a.instanceId === active.instanceId);
      if (updated?.awaitingPlayerChoice && updated.pendingChoices.length > 0) {
        const res = resolveDynamicEventChoice(
          director,
          updated.instanceId,
          updated.pendingChoices[0].id,
          ctx,
          career,
          npcs,
          ops,
          needs,
        );
        director = res.director;
        career = res.career;
        npcs = res.npcs;
        ops = res.operations;
      }
    }

    for (const entry of director.journal) {
      observedCategories.add(entry.category);
    }

    const audioSnap = evaluateAudioDirector({
      phase: 'playing',
      playMode: m % 60 === 0 ? 'soc' : 'office',
      totalMinutes: clock.totalMinutes,
      playerRoom: 'soc_floor',
      weather,
      npcs,
      soc,
      events: director,
      settings: DEFAULT_SETTINGS.audio,
      dialogueOpen: false,
      hasWarningBanner: false,
    });
    observedMoods.add(audioSnap.mood);
  }

  assert.ok(director.totalEventsTriggered >= 15, `expected >= 15 dynamic events over 7 days, got ${director.totalEventsTriggered}`);
  assert.ok(observedCategories.size >= 3, `expected >= 3 dynamic event categories over 7 days, got ${[...observedCategories].join(',')}`);
  assert.ok(observedMoods.size >= 3, `expected >= 3 adaptive audio moods over 7 days, got ${[...observedMoods].join(',')}`);
  assert.ok(
    director.paranormalEventsTriggered <= Math.ceil(director.totalEventsTriggered * 0.35),
    'Paranormal events must remain significantly rarer than everyday/SOC events',
  );
});



