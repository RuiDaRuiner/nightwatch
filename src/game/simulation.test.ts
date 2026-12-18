import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_REAL_SECONDS_PER_SIM_MINUTE,
  REAL_SECONDS_PER_SIM_MINUTE,
  advanceClock,
  createInitialClock,
  formatCalendarDate,
  formatClockTime,
  getDaylightFactor,
  getMinutesUntilNextNightShift,
  getRealSecondsPerSimMinute,
  getShiftType,
  hasReachedShiftEnd,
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
  applyNpcTrustDelta,
  buildNpcDialogue,
  createInitialNpc,
  createInitialNpcs,
  stepAllNpcs,
  stepNpcSimulation,
} from './npc/npcSimulation';
import { findNearestInteraction } from './interactions/interactionSystem';
import * as THREE from 'three';
import {
  NPC_PALETTES,
  PLAYER_PALETTE,
  createCharacterRig,
} from './character/characterRig';
import {
  addHypothesisToAlert,
  createInitialSocState,
  createIncidentFromAlert,
  executeDefensiveResponse,
  findCorrelatedAlerts,
  generateIncidentReport,
  linkAlertToIncident,
  pruneSocState,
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
  getRankDef,
  mapLegacyRankId,
  pruneCareerState,
  stepCareerSimulation,
} from './career/careerSimulation';
import {
  canUseShift5SupervisedAssist,
  evaluateActionEvidenceEligibility,
  evaluateEmergencySeniorAuthorization,
  evaluateSeniorRollbackRequest,
  resolveActionAuthority,
  resolveToolAuthority,
} from './desktop/authority';
import {
  createInitialDesktopState,
  getShiftOnboardingGuide,
  normalizeDesktopState,
  pruneDesktopState,
  selectNextShiftArchetype,
} from './desktop/desktopSimulation';
import {
  buildEventDirectorContext,
  createInitialEventDirectorState,
  stepEventDirector,
} from './events/eventDirector';
import { clampWindowBounds } from '../ui/awos/AwosWindow';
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
  generateEndlessOperationsWave,
  issueMajorGovernanceBriefing,
  stepEndgameSimulation,
  updateSocManagementPolicy,
} from './endgame/endgameSimulation';
import { useNightwatchStore } from './store';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  DEFAULT_SETTINGS,
  migrateSaveData,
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
import {
  DEFAULT_RETENTION_LIMITS,
  RetentionLimits,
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
      roleTitle: 'SOC Intern',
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
    desktop: createInitialDesktopState('Elena Cross'),
    settings: DEFAULT_SETTINGS,
  };

  const json = serializeSaveForExport(sampleV10);
  const restored = parseImportedSave(json);
  assert.equal(restored.player.name, 'Elena Cross');
  assert.equal(restored.schemaVersion, 10);
  assert.equal(restored.npcs.length, 4);
  assert.equal(restored.soc.assets.length, sampleV10.soc.assets.length);
  assert.ok(Array.isArray(restored.soc.isolatedAssetIds));
  assert.equal(restored.career.rankId, 'soc_intern');
  assert.ok(restored.career.messages.length >= 2);
  assert.equal(restored.operations.teamProfiles.length, 4);
  assert.equal(restored.operations.projects.length, 4);
  assert.equal(restored.specializations.hunts.length, 4);
  assert.equal(restored.specializations.grcControls.length, 3);
  assert.equal(restored.endgame.strategies.length, 3);
  assert.equal(restored.atmosphere.mysteryClues.length, 3);
  assert.ok(restored.desktop.files.some((f) => f.folder === '/Runbooks'));
  assert.ok(restored.desktop.tickets.some((t) => t.id === 'CHG-219'));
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
  assert.equal(migratedV1.npcs[0].relationshipTier, 'confidant');
  assert.equal(migratedV1.operations.projects.length, 4);
  assert.equal(migratedV1.specializations.detectionRules.length, 4);
  assert.equal(migratedV1.endgame.ngPlusCycle, 0);
  assert.equal(migratedV1.atmosphere.optionalMysteryEnabled, true);
  assert.ok(migratedV1.desktop.tickets.length >= 2);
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
  assert.equal(migratedV8.settings.highContrastHud, false);

  // Test v9 -> v10 migration with legacy ranks, completed projects, PIR/handover backfills
  const pirSocRes = createIncidentFromAlert(sampleV10.soc, 'ALRT-4020', 'Elena Cross', 25, 1345);
  const socWithPir = generateIncidentReport(
    pirSocRes.soc,
    pirSocRes.incident!.id,
    'Elena Cross',
    '23:10',
  );
  const hndRes = applyShiftHandover(
    {
      ...sampleV10.career,
      rankId: 'director_of_cybersecurity' as unknown as SaveGameV9['career']['rankId'],
    },
    socWithPir,
    sampleV10.npcs,
    'Elena Cross',
    1,
    '06:00',
    'Completed Shift #1 cleanly.',
  );
  const legacyV9: SaveGameV9 = {
    ...legacyV8,
    schemaVersion: 9,
    soc: socWithPir,
    career: hndRes.career,
    operations: {
      ...sampleV10.operations,
      projects: sampleV10.operations.projects.map((p, idx) =>
        idx === 0 ? { ...p, status: 'Completed', progress: 100 } : p,
      ),
    },
    atmosphere: sampleV10.atmosphere,
  };
  const migratedV9 = migrateSaveData(legacyV9);
  assert.equal(migratedV9.schemaVersion, 10);
  assert.equal(migratedV9.career.rankId, 'night_watch_lead');
  assert.equal(migratedV9.player.roleTitle, 'Night Watch Lead');
  assert.ok((migratedV9.career.completedUpgradeIds ?? []).includes('PRJ-01'));
  assert.ok(migratedV9.desktop.files.some((f) => f.folder === '/Incident-Reports'));
  assert.ok(migratedV9.desktop.files.some((f) => f.folder === '/Handovers'));
});

test('Phase 5 career messages, shift handover, evaluations, and promotions function coherently', () => {
  let career = createInitialCareerState('Alex Mercer');
  let npcs = createInitialNpcs();
  let soc = createInitialSocState();

  assert.equal(career.rankId, 'soc_intern');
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

  // Generate a PIR report and complete a thorough shift handover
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

  // Boost dimensions and run performance evaluation at 2 completed shifts -> promoted to Junior SOC Analyst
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
  const evalShift1 = evaluatePlayerPerformance(career, soc, npcs, 1, 2, '23:15');
  assert.equal(evalShift1.promotedTo, undefined);
  const evalRes = evaluatePlayerPerformance(evalShift1.career, soc, npcs, 2, 3, '23:15', 2);
  assert.equal(evalRes.promotedTo, 'junior_analyst');
  assert.equal(evalRes.career.rankId, 'junior_analyst');
  assert.equal(evalRes.career.reviews.length, 2);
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
  assert.equal(CAREER_RANKS[CAREER_RANKS.length - 1].id, 'night_watch_lead');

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

test('Phase 9.5 calendar month and year rollover formats accurately across Nov -> Dec -> Jan', () => {
  assert.equal(formatCalendarDate(1), 'Mon · Nov 2');
  assert.equal(formatCalendarDate(2), 'Tue · Nov 3');
  assert.equal(formatCalendarDate(29), 'Mon · Nov 30');
  assert.equal(formatCalendarDate(30), 'Tue · Dec 1');
  assert.equal(formatCalendarDate(60), 'Thu · Dec 31');
  assert.equal(formatCalendarDate(61), 'Fri · Jan 1');
  assert.equal(getMinutesUntilNextNightShift(6 * 60), 16 * 60);
  assert.equal(getMinutesUntilNextNightShift(22 * 60), 24 * 60);
});

test('Phase 9.5 full 7-day shift lifecycle, midnight separation, handovers, recovery, NPC routines, saves, and endless ops', () => {
  const store = useNightwatchStore;
  store.getState().startNewCareer('Alex Mercer');

  // Helper to advance store clock in deterministic 5-minute real-tick steps
  const advanceStoreMinutes = (minutes: number) => {
    const stepMins = 5;
    const steps = Math.floor(minutes / stepMins);
    const rem = minutes - steps * stepMins;
    const dtFor = (m: number) => (m * REAL_SECONDS_PER_SIM_MINUTE) / store.getState().clock.speedMultiplier;
    for (let i = 0; i < steps; i++) {
      store.getState().stepSimulationTick(dtFor(stepMins));
    }
    if (rem > 0) {
      store.getState().stepSimulationTick(dtFor(rem));
    }
  };

  // 1. Speed multiplier unpauses paused clock
  store.getState().toggleClockPause();
  assert.equal(store.getState().clock.paused, true);
  store.getState().setSpeedMultiplier(2);
  assert.equal(store.getState().clock.paused, false);
  assert.equal(store.getState().clock.speedMultiplier, 2);

  // Use coffee / mentor before midnight so we can verify midnight daily resets
  store.setState((s) => ({
    player: { ...s.player, caffeineCoffeesToday: 2 },
    npcs: s.npcs.map((n) => (n.id === 'npc_marcus' ? { ...n, coffeeCount: 3 } : n)),
  }));
  store.getState().mentorNpc('npc_marcus');
  assert.equal(
    store.getState().operations.teamProfiles.find((p) => p.npcId === 'npc_marcus')?.mentoredToday,
    true,
  );

  // 2. Midnight transition (22:00 Day 1 -> 01:00 Day 2): stays Shift #1, daily resets run, no premature Shift #2 milestones
  advanceStoreMinutes(180);
  {
    const s = store.getState();
    assert.equal(s.clock.day, 2);
    assert.equal(formatClockTime(s.clock.minuteOfDay), '01:00');
    assert.equal(s.career.currentShiftIndex, 1);
    assert.equal(s.career.currentShiftStartDay, 1);
    assert.equal(s.career.lastDailyResetDay, 2);
    assert.equal(s.player.caffeineCoffeesToday, 0, 'caffeine count resets at calendar midnight');
    assert.equal(
      s.npcs.find((n) => n.id === 'npc_marcus')?.coffeeCount,
      0,
      'NPC coffee count resets at midnight',
    );
    assert.equal(
      s.operations.teamProfiles.find((p) => p.npcId === 'npc_marcus')?.mentoredToday,
      false,
      'mentoredToday resets at calendar midnight',
    );
    assert.equal(
      s.career.triggeredStoryKeys.includes('story_day2_director'),
      false,
      'Director Shift #2 milestone must NOT fire at midnight Day 1 -> Day 2',
    );
    assert.equal(
      s.operations.expansions.some((e) => e.id === 'EXP-1' && e.triggered),
      false,
      'EXP-1 expansion must NOT fire at midnight Day 1 -> Day 2',
    );
    assert.equal(
      hasReachedShiftEnd(s.clock, s.career.currentShiftStartDay, s.career.currentShiftStartTotalMinutes),
      false,
    );
  }

  // Save/load mid-Shift #1 (Day 2 01:00)
  const snapShift1 = store.getState().buildSaveSnapshot('slot_s1', 'Mid Shift 1');
  const roundTripShift1 = parseImportedSave(serializeSaveForExport(snapShift1));
  assert.equal(roundTripShift1.clock.day, 2);
  assert.equal(roundTripShift1.career.currentShiftIndex, 1);
  store.getState().applyLoadedSave(roundTripShift1);
  assert.equal(store.getState().career.currentShiftIndex, 1);

  // 3. Advance to 05:55 (still not due), then to 06:00 -> shift-end detected & reminder banner fires once
  advanceStoreMinutes(295); // 05:55
  assert.equal(
    hasReachedShiftEnd(
      store.getState().clock,
      store.getState().career.currentShiftStartDay,
      store.getState().career.currentShiftStartTotalMinutes,
    ),
    false,
  );
  advanceStoreMinutes(5); // 06:00 Day 2
  {
    const s = store.getState();
    assert.equal(s.clock.day, 2);
    assert.equal(formatClockTime(s.clock.minuteOfDay), '06:00');
    assert.equal(
      hasReachedShiftEnd(s.clock, s.career.currentShiftStartDay, s.career.currentShiftStartTotalMinutes),
      true,
    );
    assert.equal(s.career.shiftEndReminderShownForShift, 1);
    assert.ok(s.feedbackBanner?.text.includes('06:00 Shift #1 complete'));
  }
  advanceStoreMinutes(5); // 06:05 Day 2

  // Triage & close Shift #1 alerts before handing over (so Shift #2 queue starts under cap)
  store.setState((s) => ({
    soc: {
      ...s.soc,
      alerts: s.soc.alerts.map((a) => ({ ...a, status: 'Closed' as const })),
    },
  }));

  // Increase Marcus's workload and lower morale before handover to test passive daytime recovery
  store.setState((s) => ({
    operations: {
      ...s.operations,
      teamProfiles: s.operations.teamProfiles.map((tp) =>
        tp.npcId === 'npc_marcus' ? { ...tp, workload: 78, morale: 64 } : tp,
      ),
    },
  }));

  // 4. Complete Shift #1 handover at 06:05 Day 2 -> catches up to 22:00 Day 2, begins Shift #2
  store
    .getState()
    .completeShiftHandover('Completed Shift #1 review, verified #CHG-219, and closed open triage queue.');
  {
    const s = store.getState();
    assert.equal(s.clock.day, 2, '06:05 Day 2 handover must advance to 22:00 on Day 2 (not skip a day)');
    assert.equal(formatClockTime(s.clock.minuteOfDay), '22:00');
    assert.equal(s.career.currentShiftIndex, 2);
    assert.equal(s.career.currentShiftStartDay, 2);
    assert.equal(s.player.shiftsCompleted, 1);
    assert.equal(s.career.handovers[0].shiftIndex, 1);
    assert.equal(s.career.handovers[0].day, 2);

    const priyaReply = s.career.messages.find((m) => m.subject.includes('Shift #1 Handover'));
    assert.equal(priyaReply?.day, 2);
    assert.equal(priyaReply?.timestamp, '06:15');

    assert.equal(s.career.calendar.find((c) => c.id === 'cal-d1-shift')?.completed, true);
    assert.equal(s.career.calendar.find((c) => c.id === 'cal-d2-shift')?.completed, false);
    assert.ok(s.career.triggeredStoryKeys.includes('story_day2_director'));
    assert.ok(s.operations.expansions.some((e) => e.id === 'EXP-1' && e.triggered));

    const marcusProfile = s.operations.teamProfiles.find((tp) => tp.npcId === 'npc_marcus')!;
    assert.ok(marcusProfile.workload < 78, 'off-duty catch-up should passively reduce workload');
    assert.ok(marcusProfile.morale > 64, 'off-duty catch-up should passively recover morale');

    // NPC start-of-shift positioning check
    const priya = s.npcs.find((n) => n.id === 'npc_priya')!;
    const devon = s.npcs.find((n) => n.id === 'npc_devon')!;
    const marcus = s.npcs.find((n) => n.id === 'npc_marcus')!;
    assert.equal(priya.onDuty, false);
    assert.equal(priya.activity, 'off_duty');
    assert.deepEqual(priya.position, ENTRANCE_SPOT);
    assert.equal(devon.onDuty, false);
    assert.equal(devon.activity, 'off_duty');
    assert.deepEqual(devon.position, ENTRANCE_SPOT);
    assert.equal(marcus.onDuty, true);
    assert.equal(marcus.activity, 'working');
  }

  // Verify daytime NPC arrival/departure transitions cleanly via stepAllNpcs across 24h
  {
    let npcs = store.getState().npcs;
    const priyaArrives = stepAllNpcs(npcs, 1.0, 6 * 60 + 5); // 06:05
    npcs = priyaArrives.npcs;
    assert.equal(npcs.find((n) => n.id === 'npc_priya')?.onDuty, true);
    assert.equal(npcs.find((n) => n.id === 'npc_priya')?.activity, 'arriving');
    assert.equal(npcs.find((n) => n.id === 'npc_marcus')?.activity, 'departing');
    assert.equal(npcs.find((n) => n.id === 'npc_elena')?.activity, 'departing');

    // Let Marcus & Elena walk out the entrance (20 sim seconds = 10 sim mins)
    npcs = stepAllNpcs(npcs, 20.0, 6 * 60 + 15).npcs;
    assert.equal(npcs.find((n) => n.id === 'npc_marcus')?.onDuty, false);
    assert.equal(npcs.find((n) => n.id === 'npc_marcus')?.activity, 'off_duty');
    assert.equal(npcs.find((n) => n.id === 'npc_elena')?.onDuty, false);
    assert.equal(npcs.find((n) => n.id === 'npc_elena')?.activity, 'off_duty');

    const priyaDeparts = stepAllNpcs(npcs, 1.0, 15 * 60 + 15); // 15:15
    npcs = priyaDeparts.npcs;
    assert.equal(npcs.find((n) => n.id === 'npc_priya')?.activity, 'departing');

    const elenaArrives = stepAllNpcs(npcs, 1.0, 15 * 60 + 30); // 15:30
    npcs = elenaArrives.npcs;
    assert.equal(npcs.find((n) => n.id === 'npc_elena')?.onDuty, true);
    assert.equal(npcs.find((n) => n.id === 'npc_elena')?.activity, 'arriving');
  }

  // 5. Simulate Shifts #2 through #7+ (reaching Day 8) with SOC progression, atmosphere recurrence, and mid-shift saves
  let shift3SaveJson: string | null = null;
  let shift7SaveJson: string | null = null;
  const openCountBeforeShift2Alerts = store.getState().soc.alerts.filter((a) => a.status !== 'Closed').length;

  for (let shiftIdx = 2; shiftIdx <= 7; shiftIdx++) {
    // Advance 25 min into shift -> multi-day scenario slot 0 triggers at +15m, atmosphere events recur nightly
    advanceStoreMinutes(25);
    if (shiftIdx === 2) {
      const openNow = store.getState().soc.alerts.filter((a) => a.status !== 'Closed').length;
      assert.ok(
        openNow > openCountBeforeShift2Alerts || store.getState().soc.alerts.some((a) => a.correlationId.startsWith('CORR-SHIFT-2')),
        'Shift #2 should generate multi-day SOC alert progression',
      );
    }

    // Close Shift alerts cleanly so queue cap stays clear across 7 shifts
    store.setState((s) => ({
      soc: {
        ...s.soc,
        alerts: s.soc.alerts.map((a) => (a.status === 'New' ? { ...a, status: 'Closed' as const } : a)),
      },
    }));

    // Advance past midnight into 02:30 (crosses midnight during the shift)
    advanceStoreMinutes(245); // 22:25 -> 02:30 next calendar day
    assert.equal(store.getState().career.currentShiftIndex, shiftIdx);
    assert.equal(store.getState().clock.day, shiftIdx + 1);
    assert.equal(store.getState().career.lastDailyResetDay, shiftIdx + 1);

    if (shiftIdx === 3) {
      shift3SaveJson = serializeSaveForExport(
        store.getState().buildSaveSnapshot('slot_s3', 'Mid Shift 3'),
      );
    }
    if (shiftIdx === 7) {
      shift7SaveJson = serializeSaveForExport(
        store.getState().buildSaveSnapshot('slot_s7', 'Mid Shift 7'),
      );
    }

    // Advance to 06:00 shift end
    advanceStoreMinutes(210); // 02:30 -> 06:00
    assert.equal(
      hasReachedShiftEnd(
        store.getState().clock,
        store.getState().career.currentShiftStartDay,
        store.getState().career.currentShiftStartTotalMinutes,
      ),
      true,
    );
    assert.equal(store.getState().career.shiftEndReminderShownForShift, shiftIdx);

    // Hand over to next night shift at 22:00
    store
      .getState()
      .completeShiftHandover(`Shift #${shiftIdx} completed with full telemetry verification and clean queue.`);
  }

  // After 7 full consecutive shifts, we should be at Shift #8 on Day 8 at 22:00
  {
    const s = store.getState();
    assert.equal(s.clock.day, 8);
    assert.equal(formatClockTime(s.clock.minuteOfDay), '22:00');
    assert.equal(s.career.currentShiftIndex, 8);
    assert.equal(s.player.shiftsCompleted, 7);
    assert.equal(s.career.handovers.length, 7);

    // Calendar expanded dynamically beyond Shift #4
    assert.ok(s.career.calendar.some((c) => c.id === 'cal-s8-shift'));
    assert.ok(s.career.calendar.some((c) => c.id === 'cal-s10-shift'));

    // Multi-night atmosphere events recurred across multiple calendar days (not locked after Day 1)
    const loggedDays = new Set(s.atmosphere.eventLog.map((e) => e.day));
    assert.ok(loggedDays.size >= 4, `Atmosphere events should recur across multiple nights (saw ${loggedDays.size} days)`);

    // Multi-day SOC alerts generated across multiple shifts
    const shiftCorrAlerts = s.soc.alerts.filter((a) => a.correlationId.startsWith('CORR-SHIFT-'));
    assert.ok(shiftCorrAlerts.length >= 6, 'Multi-day scenarios should fire across Shifts #2-#7');
  }

  // 6. Endless Operations compatibility on Day 8: newest telemetry event must be prepended at index 0
  store.getState().toggleEndlessOperations(true);
  store.getState().triggerEndlessWaveNow();
  {
    const s = store.getState();
    assert.equal(s.endgame.endlessModeEnabled, true);
    assert.equal(s.endgame.endlessWaveCount, 1);
    assert.ok(s.soc.events[0].correlationId.startsWith('CORR-ENDLESS-1'));
    assert.ok(s.soc.events[0].simMinute >= s.soc.events[1].simMinute);

    // Also test direct generateEndlessOperationsWave ordering
    const wave2 = generateEndlessOperationsWave(
      s.endgame,
      s.soc,
      s.clock.totalMinutes + 30,
      '22:30',
      s.seed,
    );
    assert.ok(wave2.soc.events[0].correlationId.startsWith('CORR-ENDLESS-2'));
    assert.ok(wave2.soc.events[0].simMinute >= wave2.soc.events[1].simMinute);
  }

  // 7. Save/load verification across Shift #3 and Shift #7 plus legacy v8 mid-shift save migration
  assert.ok(shift3SaveJson && shift7SaveJson);
  const loadedS3 = parseImportedSave(shift3SaveJson);
  assert.equal(loadedS3.career.currentShiftIndex, 3);
  assert.equal(loadedS3.clock.day, 4);
  store.getState().applyLoadedSave(loadedS3);
  assert.equal(store.getState().career.currentShiftIndex, 3);
  assert.equal(store.getState().clock.day, 4);

  const loadedS7 = parseImportedSave(shift7SaveJson);
  assert.equal(loadedS7.career.currentShiftIndex, 7);
  assert.equal(loadedS7.clock.day, 8);
  store.getState().applyLoadedSave(loadedS7);
  assert.equal(store.getState().career.currentShiftIndex, 7);
  assert.equal(store.getState().clock.day, 8);

  // Simulate legacy v8 save mid-Shift #3 lacking Phase 9.5 shift fields
  const rawLegacyV8: Record<string, unknown> = JSON.parse(shift3SaveJson);
  rawLegacyV8.schemaVersion = 8;
  const legacyCareer = { ...(rawLegacyV8.career as Record<string, unknown>) };
  delete legacyCareer.currentShiftIndex;
  delete legacyCareer.currentShiftStartDay;
  delete legacyCareer.currentShiftStartTotalMinutes;
  delete legacyCareer.lastDailyResetDay;
  delete legacyCareer.shiftEndReminderShownForShift;
  rawLegacyV8.career = legacyCareer;
  const migratedMidShift = migrateSaveData(rawLegacyV8);
  assert.equal(migratedMidShift.schemaVersion, 10);
  assert.equal(migratedMidShift.career.currentShiftIndex, 3);
  assert.equal(migratedMidShift.career.currentShiftStartDay, 3);
  assert.equal(migratedMidShift.career.lastDailyResetDay, 4);
});

test('Phase 9.6 rig disposal frees tracked geometries/materials across remount cycles without disposing shared textures', () => {
  let sharedTextureDisposed = false;
  const fakeSharedShadowTex = new THREE.Texture();
  fakeSharedShadowTex.dispose = () => {
    sharedTextureDisposed = true;
  };

  for (let mountCycle = 0; mountCycle < 10; mountCycle++) {
    const rigs = [
      createCharacterRig(PLAYER_PALETTE, fakeSharedShadowTex, true),
      createCharacterRig(NPC_PALETTES.marcus, fakeSharedShadowTex, true),
      createCharacterRig(NPC_PALETTES.elena, fakeSharedShadowTex, true),
      createCharacterRig(NPC_PALETTES.devon, fakeSharedShadowTex, true),
      createCharacterRig(NPC_PALETTES.priya, fakeSharedShadowTex, true),
    ];

    for (const rig of rigs) {
      const countsBefore = rig.getTrackedResourceCounts();
      assert.ok(countsBefore.geometries >= 14, 'rig should track all limb/body geometries');
      assert.ok(countsBefore.materials >= 8, 'rig should track all rig materials');
      rig.dispose();
      const countsAfter = rig.getTrackedResourceCounts();
      assert.equal(countsAfter.geometries, 0, 'dispose should clear tracked geometries');
      assert.equal(countsAfter.materials, 0, 'dispose should clear tracked materials');
      // Idempotent second dispose call should remain safe
      rig.dispose();
    }
  }

  assert.equal(
    sharedTextureDisposed,
    false,
    'CharacterRig.dispose() must NOT dispose shared contactShadowTex owned by OfficeTextureSet',
  );
});

test('Phase 9.6 async restroom/sofa transitions cancel safely on new career, save load, or title return', async () => {
  const store = useNightwatchStore;
  const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

  // 1. Trigger restroom transition, then interrupt immediately with startNewCareer
  store.getState().startNewCareer('Original Analyst');
  const firstStartSeed = store.getState().seed;
  store.getState().syncLiveTransforms({
    position: { x: 7.9, z: -4.2 },
    facing: Math.PI / 2,
    animState: 'idle',
  });
  store.getState().triggerActiveInteraction();
  assert.equal(store.getState().transitionOverlayText, 'Using restroom...');

  // Capture clean snapshot before interruption for step 2
  const cleanSave = store.getState().buildSaveSnapshot('slot_async_test', 'Async Safety Save');

  store.getState().startNewCareer('New Career Analyst');
  assert.equal(store.getState().transitionOverlayText, null);
  await delay(760);

  assert.equal(store.getState().player.name, 'New Career Analyst');
  assert.equal(store.getState().clock.totalMinutes, 0, 'stale restroom timeout must not advance clock on new career');
  assert.ok(
    !store.getState().feedbackBanner?.text.includes('Restroom break complete'),
    'stale restroom banner must not fire into newly created career',
  );

  // 2. Trigger break_sofa transition, then interrupt with applyLoadedSave
  store.getState().syncLiveTransforms({
    position: { x: -5.8, z: 4.3 },
    facing: -Math.PI / 2,
    animState: 'idle',
  });
  store.getState().triggerActiveInteraction();
  assert.equal(store.getState().transitionOverlayText, 'Resting on lounge sofa (15 min)...');

  store.getState().applyLoadedSave({
    ...cleanSave,
    label: 'Restored Mid-Shift',
    seed: firstStartSeed + 77,
    clock: { ...cleanSave.clock, day: 3, minuteOfDay: 120, totalMinutes: 1620 },
  });
  assert.equal(store.getState().transitionOverlayText, null);
  await delay(760);
  assert.equal(
    store.getState().clock.totalMinutes,
    1620,
    'stale break_sofa timeout must not mutate restored save clock',
  );

  // 3. Verify undisturbed break_sofa transition completes cleanly
  store.getState().startNewCareer('Rest Test Analyst');
  store.getState().syncLiveTransforms({
    position: { x: -5.8, z: 4.3 },
    facing: -Math.PI / 2,
    animState: 'idle',
  });
  store.getState().triggerActiveInteraction();
  assert.equal(store.getState().transitionOverlayText, 'Resting on lounge sofa (15 min)...');
  await delay(780);
  assert.equal(store.getState().transitionOverlayText, null);
  assert.equal(store.getState().clock.totalMinutes, 15);
  assert.ok(
    store.getState().feedbackBanner?.text.includes('Short break complete'),
    'undisturbed break_sofa should complete cleanly',
  );

  // 4. Verify title return cancels pending restroom timer
  store.getState().syncLiveTransforms({
    position: { x: 7.9, z: -4.2 },
    facing: Math.PI / 2,
    animState: 'idle',
  });
  store.getState().triggerActiveInteraction();
  store.getState().setPhase('title');
  await delay(760);
  assert.equal(store.getState().phase, 'title');
  assert.equal(store.getState().clock.totalMinutes, 15);
});

test('Phase 9.6 Endless Operations retention limits bound growth while preserving active work and historical stats', () => {
  const customLimits: RetentionLimits = {
    ...DEFAULT_RETENTION_LIMITS,
    maxTelemetryEvents: 25,
    maxClosedAlerts: 5,
    maxClosedIncidents: 4,
    maxPastCompletedCalendarEntries: 6,
    maxHandovers: 5,
    maxConsequenceLog: 8,
    maxReviews: 4,
    maxMessages: 6,
    shiftScenarioKeyWindow: 2,
  };

  let soc = createInitialSocState();
  let career = createInitialCareerState('Endless Analyst');
  let endgame = createInitialEndgameState(0);
  endgame = { ...endgame, endlessModeEnabled: true };
  const npcs = createInitialNpcs();

  // Keep one active open alert & one active Investigating incident with pinned evidence from shift 1
  const openEvtId = soc.events[0].id;
  soc = togglePinEvidenceOnAlert(soc, 'ALRT-4020', openEvtId, 'Endless Analyst', '22:05');
  const activeIncRes = createIncidentFromAlert(soc, 'ALRT-4020', 'Endless Analyst', 10, 1330);
  soc = activeIncRes.soc;
  const activeIncId = activeIncRes.incident!.id;

  // Simulate 16 endless shifts generating alerts, closed incidents w/ PIRs, events, handovers, consequences, shift keys
  for (let wave = 1; wave <= 16; wave++) {
    const simMin = wave * 480;
    const waveRes = generateEndlessOperationsWave(endgame, soc, simMin, '23:10', 1998, wave);
    endgame = waveRes.endgame;
    soc = waveRes.soc;
    const genAlertId = waveRes.generatedAlert.id;

    // Create incident, write PIR, close incident & close alert on every wave
    const incRes = createIncidentFromAlert(soc, genAlertId, 'Endless Analyst', simMin + 5, 1395);
    soc = incRes.soc;
    if (incRes.incident) {
      soc = generateIncidentReport(soc, incRes.incident.id, 'Endless Analyst', '23:45', {
        rootCause: `Wave #${wave} isolated anomaly`,
        lessonsLearned: 'Verified continuous Endless Operations telemetry handling.',
      });
      soc = updateIncidentStatus(soc, incRes.incident.id, 'Closed', 'Endless Analyst', '23:50');
    }
    soc = transitionAlertStatus(soc, genAlertId, 'Closed', 'Endless Analyst', '23:50');
    soc = {
      ...soc,
      triggeredStage2Keys: [...soc.triggeredStage2Keys, `shift_alert:s${wave}_0`],
    };

    const handoverRes = applyShiftHandover(
      career,
      soc,
      npcs,
      'Endless Analyst',
      wave,
      '06:00',
      `Endless shift #${wave} complete with closed incident PIR and full handover verification.`,
      360,
    );
    career = {
      ...handoverRes.career,
      currentShiftIndex: wave + 1,
      currentShiftStartDay: wave + 1,
    };
    npcs.splice(0, npcs.length, ...handoverRes.npcs);
  }

  // Add Story-1 key to confirm non-shift keys are never pruned
  soc = {
    ...soc,
    triggeredStage2Keys: ['finance_powershell', ...soc.triggeredStage2Keys],
  };

  const prunedSoc = pruneSocState(soc, 16, customLimits);
  const prunedCareer = pruneCareerState(career, 16, customLimits);

  // Verify bounded sizes
  const closedAlertsRemaining = prunedSoc.alerts.filter((a) => a.status === 'Closed').length;
  const closedIncRemaining = prunedSoc.incidents.filter((i) => i.status === 'Closed').length;
  assert.equal(closedAlertsRemaining, 5);
  assert.equal(closedIncRemaining, 4);
  assert.ok(prunedSoc.events.length <= 32, 'telemetry events bounded with active evidence preserved');
  assert.ok(prunedCareer.handovers.length <= 5, 'handovers capped at configured maxHandovers');
  assert.ok(prunedCareer.consequenceLog.length <= 8, 'consequenceLog capped at maxConsequenceLog');
  assert.ok(prunedCareer.messages.length <= 6, 'messages capped at maxMessages');

  // Verify active alert, active incident, linked evidence, and Story-1 key were NEVER dropped
  assert.ok(
    prunedSoc.incidents.some((i) => i.id === activeIncId && i.status === 'Open'),
    'active ongoing incident must never be pruned',
  );
  assert.ok(
    prunedSoc.alerts.some((a) => a.id === 'ALRT-4020'),
    'open/active-incident alert must never be pruned',
  );
  assert.ok(
    prunedSoc.events.some((e) => e.id === openEvtId),
    'pinned telemetry evidence for active incident must never be pruned',
  );
  assert.ok(
    prunedSoc.triggeredStage2Keys.includes('finance_powershell'),
    'Story-1 scenario keys must never be pruned',
  );
  assert.ok(
    !prunedSoc.triggeredStage2Keys.includes('shift_alert:s1_0'),
    'ancient shift_alert keys outside retention window should be pruned',
  );
  assert.ok(
    prunedSoc.triggeredStage2Keys.includes('shift_alert:s16_0'),
    'recent shift_alert keys must be retained',
  );

  // Verify historical cumulative career counts preserved for performance review evaluation
  assert.equal(
    closedAlertsRemaining + (prunedSoc.archivedClosedAlertsCount ?? 0),
    soc.alerts.filter((a) => a.status === 'Closed').length + (soc.archivedClosedAlertsCount ?? 0),
  );
  assert.equal(
    prunedSoc.incidents.filter((i) => Boolean(i.report)).length + (prunedSoc.archivedPirReportsCount ?? 0),
    soc.incidents.filter((i) => Boolean(i.report)).length + (soc.archivedPirReportsCount ?? 0),
  );
  assert.equal(
    prunedCareer.handovers.length + (prunedCareer.archivedHandoversCount ?? 0),
    16,
  );

  // Verify evaluatePlayerPerformance still recognizes full PIR history even after closed incidents were pruned
  const evalAfterPrune = evaluatePlayerPerformance(
    prunedCareer,
    prunedSoc,
    npcs,
    16,
    16,
    '23:30',
    16,
  );
  assert.ok(evalAfterPrune.review.overallScore >= 60);
});

test('Phase 9.6 repeated save/load cycles preserve schema v9 integrity, archived stats, and large exports', () => {
  const store = useNightwatchStore;
  store.getState().startNewCareer('Persistence Veteran');
  store.getState().toggleEndlessOperations(true);

  for (let cycle = 1; cycle <= 5; cycle++) {
    store.getState().triggerEndlessWaveNow();
    store.getState().stepSimulationTick(20);

    const snapshot = store.getState().buildSaveSnapshot(`slot_cycle_${cycle}`, `Cycle ${cycle}`);
    const exportedJson = serializeSaveForExport(snapshot);
    const reimported = parseImportedSave(exportedJson);
    assert.equal(reimported.schemaVersion, CURRENT_SAVE_SCHEMA_VERSION);
    assert.equal(reimported.endgame.endlessWaveCount, cycle);
    assert.equal(reimported.player.name, 'Persistence Veteran');

    store.getState().applyLoadedSave(reimported);
    assert.equal(store.getState().endgame.endlessWaveCount, cycle);
    assert.equal(store.getState().transitionOverlayText, null);
    assert.equal(store.getState().clock.paused, false);
  }
});

test('Phase 10.1 5-rank progression schedule, legacy rank mapping, and anti-deadlock ceilings', () => {
  assert.equal(CAREER_RANKS.length, 5);
  assert.deepEqual(
    CAREER_RANKS.map((r) => r.id),
    ['soc_intern', 'junior_analyst', 'soc_analyst', 'senior_analyst', 'night_watch_lead'],
  );
  assert.equal(mapLegacyRankId('ir_specialist'), 'senior_analyst');
  assert.equal(mapLegacyRankId('director_of_cybersecurity'), 'night_watch_lead');
  assert.equal(mapLegacyRankId('unknown_rank'), 'soc_intern');

  const npcs = createInitialNpcs();
  let soc = createInitialSocState();
  // Create 3 PIR reports to test merit promotion schedule at shifts 2, 4, 7, 11
  for (const alertId of ['ALRT-4018', 'ALRT-4019', 'ALRT-4020']) {
    const incRes = createIncidentFromAlert(soc, alertId, 'Merit Analyst', 10, 1330);
    soc = generateIncidentReport(incRes.soc, incRes.incident!.id, 'Merit Analyst', '23:00');
  }

  let meritCareer = createInitialCareerState('Merit Analyst');
  meritCareer = {
    ...meritCareer,
    dimensions: {
      triageJudgment: 88,
      evidenceHandling: 88,
      responseAppropriateness: 88,
      documentation: 88,
      collaboration: 88,
      businessAwareness: 88,
    },
    reputation: {
      socColleagues: 85,
      itOperations: 85,
      engineering: 85,
      businessUnits: 85,
      leadership: 85,
    },
  };

  assert.equal(evaluatePlayerPerformance(meritCareer, soc, npcs, 1, 2, '23:00', 2).promotedTo, undefined);
  const r1 = evaluatePlayerPerformance(meritCareer, soc, npcs, 2, 3, '23:00', 2);
  assert.equal(r1.promotedTo, 'junior_analyst');
  const r2 = evaluatePlayerPerformance(r1.career, soc, npcs, 4, 5, '23:00', 4);
  assert.equal(r2.promotedTo, 'soc_analyst');
  const r3 = evaluatePlayerPerformance(r2.career, soc, npcs, 7, 8, '23:00', 7);
  assert.equal(r3.promotedTo, 'senior_analyst');
  const r4 = evaluatePlayerPerformance(r3.career, soc, npcs, 11, 12, '23:00', 11);
  assert.equal(r4.promotedTo, 'night_watch_lead');

  // Anti-deadlock ceiling guarantees progression at shifts 3, 6, 9, 13 even with low scores and 0 PIRs
  const emptySoc = createInitialSocState();
  let lowCareer = createInitialCareerState('Coaching Analyst');
  lowCareer = {
    ...lowCareer,
    dimensions: {
      triageJudgment: 32,
      evidenceHandling: 32,
      responseAppropriateness: 32,
      documentation: 32,
      collaboration: 32,
      businessAwareness: 32,
    },
  };
  assert.equal(evaluatePlayerPerformance(lowCareer, emptySoc, npcs, 2, 3, '23:00', 2).promotedTo, undefined);
  const c1 = evaluatePlayerPerformance(lowCareer, emptySoc, npcs, 3, 4, '23:00', 3);
  assert.equal(c1.promotedTo, 'junior_analyst');
  const c2 = evaluatePlayerPerformance(c1.career, emptySoc, npcs, 6, 7, '23:00', 6);
  assert.equal(c2.promotedTo, 'soc_analyst');
  const c3 = evaluatePlayerPerformance(c2.career, emptySoc, npcs, 9, 10, '23:00', 9);
  assert.equal(c3.promotedTo, 'senior_analyst');
  const c4 = evaluatePlayerPerformance(c3.career, emptySoc, npcs, 13, 14, '23:00', 13);
  assert.equal(c4.promotedTo, 'night_watch_lead');
});

test('Phase 10.1 action authority matrix, emergency senior authorization, evidence validation, and Shift #5 assist', () => {
  // Verify rank permission matrix cleanly
  assert.equal(resolveActionAuthority('soc_intern', 'enable_monitoring'), 'independent');
  assert.equal(resolveActionAuthority('soc_intern', 'preserve_snapshot'), 'independent');
  assert.equal(resolveActionAuthority('soc_intern', 'notify_owner'), 'independent');
  assert.equal(resolveActionAuthority('soc_intern', 'quarantine_email'), 'senior_auth');
  assert.equal(resolveActionAuthority('soc_intern', 'isolate_endpoint'), 'senior_auth');
  assert.equal(resolveActionAuthority('soc_intern', 'initiate_recovery'), 'locked');
  assert.equal(resolveActionAuthority('junior_analyst', 'quarantine_email'), 'independent');
  assert.equal(resolveActionAuthority('junior_analyst', 'initiate_recovery'), 'senior_auth');
  assert.equal(resolveActionAuthority('senior_analyst', 'initiate_recovery'), 'independent');

  assert.equal(resolveToolAuthority('soc_intern', 'rollback'), 'senior_auth');
  assert.equal(resolveToolAuthority('junior_analyst', 'rollback'), 'independent');
  assert.equal(resolveToolAuthority('junior_analyst', 'delegation'), 'locked');
  assert.equal(resolveToolAuthority('soc_analyst', 'delegation'), 'independent');
  assert.equal(resolveToolAuthority('soc_analyst', 'rule_tuning'), 'independent');
  assert.equal(resolveToolAuthority('senior_analyst', 'threat_hunt'), 'independent');
  assert.equal(resolveToolAuthority('night_watch_lead', 'lead_upgrade'), 'independent');

  // Setup Shift #1 store as SOC Intern and trigger hr_phish_attachment at minute 10
  const store = useNightwatchStore;
  store.getState().startNewCareer('InternTester');
  assert.equal(store.getState().career.rankId, 'soc_intern');
  store.getState().stepSimulationTick(10 * BASE_REAL_SECONDS_PER_SIM_MINUTE);

  const phishAlert = store.getState().soc.alerts.find((a) => a.scenarioKey === 'hr_phish_attachment');
  assert.ok(phishAlert, 'Shift #1 phishing alert should generate at +10m');
  const phishIncId = store.getState().openIncidentFromAlert(phishAlert.id)!;
  assert.ok(phishIncId);

  // 1. No pinned evidence -> Returned - More Proof Needed
  const noProofRes = store
    .getState()
    .requestActionWithAuthority(phishIncId, 'quarantine_email', 'asteri0n-billing.example', phishAlert.id);
  assert.equal(noProofRes.executed, false);
  assert.equal(noProofRes.decision, 'Returned - More Proof Needed');

  // 2. Pin ONLY Process event -> still insufficient for quarantine_email
  const processEvtId = phishAlert.relatedEventIds.find((id) =>
    store.getState().soc.events.find((e) => e.id === id)?.category === 'Process',
  )!;
  const emailEvtId = phishAlert.relatedEventIds.find((id) =>
    store.getState().soc.events.find((e) => e.id === id)?.category === 'Email',
  )!;
  store.getState().togglePinEvidence(phishAlert.id, processEvtId);
  const partialProofRes = store
    .getState()
    .requestActionWithAuthority(phishIncId, 'quarantine_email', 'asteri0n-billing.example', phishAlert.id);
  assert.equal(partialProofRes.executed, false);
  assert.equal(partialProofRes.decision, 'Returned - More Proof Needed');

  // 3. Pin the 1 Email telemetry event -> satisfies Shift #1 quarantine_email requirement -> Approved!
  store.getState().togglePinEvidence(phishAlert.id, emailEvtId);
  const approvedRes = store
    .getState()
    .requestActionWithAuthority(phishIncId, 'quarantine_email', 'asteri0n-billing.example', phishAlert.id);
  assert.equal(approvedRes.executed, true);
  assert.equal(approvedRes.decision, 'Approved');
  assert.ok(store.getState().soc.blockedIndicators.includes('asteri0n-billing.example'));
  assert.ok(
    store.getState().desktop.authorizationLog.some((r) => r.status === 'Approved' && r.actionId === 'quarantine_email'),
  );

  // 4. High blast radius / benign #CHG-219 overreaction returns Rejected - Business Impact
  const vpnAlert = store.getState().soc.alerts.find((a) => a.id === 'ALRT-4018')!;
  const vpnIncId = store.getState().openIncidentFromAlert(vpnAlert.id)!;
  store.getState().togglePinEvidence(vpnAlert.id, vpnAlert.relatedEventIds[0]);
  const impactReject = store
    .getState()
    .requestActionWithAuthority(vpnIncId, 'isolate_endpoint', 'AST-VPN-GW02', vpnAlert.id);
  assert.equal(impactReject.executed, false);
  assert.equal(impactReject.decision, 'Rejected - Business Impact');
  assert.equal(store.getState().soc.isolatedAssetIds.includes('AST-VPN-GW02'), false);

  // 5. Shift #5 supervised Marcus assist check for Junior Analyst (and does NOT unlock Delegation)
  store.setState((s) => ({
    career: {
      ...s.career,
      rankId: 'junior_analyst',
      currentShiftIndex: 5,
      currentShiftStartTotalMinutes: 0,
    },
    clock: { ...s.clock, day: 5, minuteOfDay: 22 * 60 + 16, totalMinutes: 16 },
  }));
  // Step to +17m -> Shift #5 AST-FIN-PAY01 alert + Marcus offer generate
  store.getState().stepSimulationTick(BASE_REAL_SECONDS_PER_SIM_MINUTE);
  const payrollAlert = store.getState().soc.alerts.find((a) => a.scenarioKey === 'shift5_payroll_noise');
  assert.ok(payrollAlert, 'Shift #5 AST-FIN-PAY01 payroll alert should generate');
  assert.equal(
    canUseShift5SupervisedAssist('junior_analyst', 5, payrollAlert, store.getState().desktop),
    true,
  );
  assert.ok(store.getState().desktop.chatMessages.some((m) => m.isShift5AssistOffer));

  const assistRes = store.getState().acceptMarcusShift5Assist(payrollAlert.id);
  assert.equal(assistRes.ok, true);
  assert.equal(store.getState().desktop.shift5AssistUsed, true);
  assert.equal(
    store.getState().soc.alerts.find((a) => a.id === payrollAlert.id)?.status,
    'Monitoring',
  );

  // General delegation remains locked for Junior Analyst even after Shift #5 assist
  store.getState().delegateAlert('ALRT-4019', 'npc_priya');
  assert.equal(
    store.getState().operations.teamProfiles.find((p) => p.npcId === 'npc_priya')?.assignedAlertId,
    null,
  );

  // Evidence evaluator sanity check
  const directCheck = evaluateActionEvidenceEligibility(
    'request_it_support',
    [],
    store.getState().desktop.tickets,
    vpnAlert,
  );
  assert.equal(directCheck.eligible, true);
  assert.equal(directCheck.verifiedTicketMatched, true);
});

test('Phase 10.1 intern rollback restrictions enforce clearing justification and active Stage-2 hold', () => {
  const store = useNightwatchStore;
  store.getState().startNewCareer('Rollback Intern');
  const alrt = store.getState().soc.alerts.find((a) => a.id === 'ALRT-4020')!;
  const incId = store.getState().openIncidentFromAlert(alrt.id)!;
  store.getState().executeIncidentResponse(incId, 'enable_monitoring', alrt.assetId);
  const execActId = store.getState().soc.incidents.find((i) => i.id === incId)!.executedActions[0].id;

  // 1. Missing clearing rationale returns Returned - More Proof Needed
  const missingNote = store.getState().requestRollbackWithAuthority(incId, execActId, '');
  assert.equal(missingNote.executed, false);
  assert.equal(missingNote.decision, 'Returned - More Proof Needed');

  // 2. Active Stage-2 malicious alert prevents intern rollback -> Rejected - Hold
  let soc = store.getState().soc;
  soc = setAlertClassification(soc, alrt.id, 'True Positive', 'Rollback Intern', '22:10');
  soc = {
    ...soc,
    triggeredStage2Keys: ['hr_phish_attachment'],
    alerts: soc.alerts.map((a) =>
      a.id === alrt.id ? { ...a, scenarioKey: 'hr_phish_attachment' } : a,
    ),
  };
  const stage2Hold = evaluateSeniorRollbackRequest({
    soc,
    rankId: 'soc_intern',
    incidentId: incId,
    executedActionId: execActId,
    rationaleNote: 'User wants workstation back online now',
    tickets: store.getState().desktop.tickets,
    npcs: store.getState().npcs,
    shiftIndex: 1,
    day: 1,
    timestamp: '22:15',
    minuteOfDay: 22 * 60 + 15,
    nextAuthSeq: 5,
  });
  assert.equal(stage2Hold.approved, false);
  assert.equal(stage2Hold.decision, 'Rejected - Hold');

  // 3. Clearing rationale approves intern rollback & Junior executes independently
  const approvedRb = store
    .getState()
    .requestRollbackWithAuthority(incId, execActId, 'Verified benign maintenance completion');
  assert.equal(approvedRb.executed, true);
  assert.equal(approvedRb.decision, 'Approved');
  assert.equal(
    store.getState().soc.incidents.find((i) => i.id === incId)!.executedActions[0].status,
    'Rolled Back',
  );
  assert.ok(
    store.getState().desktop.authorizationLog.some((r) => r.requestKind === 'Rollback' && r.status === 'Approved'),
  );
});

test('Phase 10.1 Section D.1 deterministic clock formula, Hold accumulator preservation, and FPS invariance', () => {
  assert.equal(getRealSecondsPerSimMinute(1), 2.0);
  assert.equal(getRealSecondsPerSimMinute(2), 1.0);
  assert.equal(getRealSecondsPerSimMinute(5), 0.4);

  const runWithFramePattern = (speed: 1 | 2 | 5, frameDts: number[]) => {
    const store = useNightwatchStore;
    store.getState().startNewCareer('Determinism Analyst');
    store.setState({ seed: 4242 });
    store.getState().setSpeedMultiplier(speed);
    for (const dt of frameDts) {
      store.getState().stepSimulationTick(dt);
    }
    const s = store.getState();
    return {
      totalMinutes: s.clock.totalMinutes,
      accumulator: s.simTimeAccumulator,
      needs: s.player.needs,
      npcCoords: s.npcs.map((n) => ({ id: n.id, x: n.position.x, z: n.position.z, act: n.activity })),
      alertIds: s.soc.alerts.map((a) => a.id),
      eventIds: s.soc.events.map((e) => e.id),
      stage2: s.soc.triggeredStage2Keys,
      weather: s.weather.condition,
      chatCount: s.desktop.chatMessages.length,
    };
  };

  // Run 20 real seconds at 1x (= 10 sim minutes) across 30 FPS (600 ticks), 60 FPS (1200 ticks), and 4x5s chunks
  const frames30fps = Array.from({ length: 600 }, () => 20 / 600);
  const frames60fps = Array.from({ length: 1200 }, () => 20 / 1200);
  const framesCoarse = [5, 5, 5, 5];

  const res30 = runWithFramePattern(1, frames30fps);
  const res60 = runWithFramePattern(1, frames60fps);
  const resCoarse = runWithFramePattern(1, framesCoarse);

  assert.equal(resCoarse.totalMinutes, 10);
  assert.equal(res30.totalMinutes, 10);
  assert.equal(res60.totalMinutes, 10);
  assert.deepEqual(res30.alertIds, resCoarse.alertIds);
  assert.deepEqual(res60.alertIds, resCoarse.alertIds);
  assert.deepEqual(res30.eventIds, resCoarse.eventIds);
  assert.deepEqual(res60.eventIds, resCoarse.eventIds);
  assert.deepEqual(res30.npcCoords, resCoarse.npcCoords);
  assert.deepEqual(res60.npcCoords, resCoarse.npcCoords);
  assert.deepEqual(res30.needs, resCoarse.needs);
  assert.deepEqual(res60.needs, resCoarse.needs);
  assert.deepEqual(res30.stage2, resCoarse.stage2);

  // Speed 2x (10 real seconds = 10 sim mins) & 5x (4 real seconds = 10 sim mins) produce identical sim state
  const res2x = runWithFramePattern(2, [2.5, 2.5, 2.5, 2.5]);
  const res5x = runWithFramePattern(5, [1, 1, 1, 1]);
  assert.equal(res2x.totalMinutes, 10);
  assert.equal(res5x.totalMinutes, 10);
  assert.deepEqual(res2x.alertIds, resCoarse.alertIds);
  assert.deepEqual(res5x.alertIds, resCoarse.alertIds);
  assert.deepEqual(res2x.npcCoords, resCoarse.npcCoords);
  assert.deepEqual(res5x.npcCoords, resCoarse.npcCoords);

  // Fractional accumulator survives Hold/resume & UI playMode transitions, resets on startNewCareer
  const store = useNightwatchStore;
  store.getState().startNewCareer('Hold Test');
  store.getState().stepSimulationTick(1.0); // 0.5 sim minutes accumulated at 1x
  assert.equal(store.getState().clock.totalMinutes, 0);
  assert.ok(Math.abs(store.getState().simTimeAccumulator - 0.5) < 1e-9);

  store.getState().toggleClockPause(); // Hold
  store.getState().stepSimulationTick(10.0);
  assert.equal(store.getState().clock.totalMinutes, 0);
  assert.ok(Math.abs(store.getState().simTimeAccumulator - 0.5) < 1e-9);

  store.getState().setPlayMode('soc');
  store.getState().setPlayMode('office');
  assert.ok(Math.abs(store.getState().simTimeAccumulator - 0.5) < 1e-9);

  store.getState().toggleClockPause(); // Resume
  store.getState().stepSimulationTick(1.0); // Completes 0.5 + 0.5 = 1 integer minute!
  assert.equal(store.getState().clock.totalMinutes, 1);

  // Shift archetype rotation keeps Calm/Quiet Watch balanced cleanly
  assert.equal(selectNextShiftArchetype(4, 1998, ['Escalating Watch']), 'Quiet Watch');
  assert.equal(selectNextShiftArchetype(5, 1998, ['Quiet Watch']), 'Critical Night');

  // Desktop retention limits cap log/chat/files cleanly while retaining Runbooks
  let desktop = createInitialDesktopState('Retention');
  for (let i = 0; i < 150; i++) {
    desktop = {
      ...desktop,
      chatMessages: [
        {
          id: `C-${i}`,
          npcId: 'npc_marcus',
          senderName: 'Marcus',
          senderKind: 'npc',
          day: 1,
          simMinute: i,
          timestamp: '22:00',
          body: `Msg ${i}`,
          read: true,
        },
        ...desktop.chatMessages,
      ],
    };
  }
  const prunedDesktop = pruneDesktopState(desktop);
  assert.ok(prunedDesktop.chatMessages.length <= DEFAULT_RETENTION_LIMITS.maxChatMessages);
  assert.ok(prunedDesktop.files.some((f) => f.folder === '/Runbooks'));
});

test('Phase 10.2-10.5 AWOS window management, seven-app data flows, and Shift 1-5 onboarding', () => {
  const store = useNightwatchStore;
  store.getState().startNewCareer('AWOS Analyst');

  // All 7 apps available from Shift 1; SocCenter opens by default
  assert.ok(store.getState().desktop.awos.openWindowIds.includes('soc_center'));
  for (let shift = 1; shift <= 5; shift++) {
    const guide = getShiftOnboardingGuide(shift);
    assert.ok(guide && guide.steps.length >= 2, `Shift ${shift} onboarding guide should exist`);
  }

  // Open, focus, minimize, maximize, resize/clamp, cycle Alt+Tab, and close windows
  store.getState().openAwosApp('mail');
  store.getState().openAwosApp('service_desk');
  assert.equal(store.getState().desktop.awos.focusedWindowId, 'service_desk');

  store.getState().minimizeAwosApp('service_desk');
  assert.ok(store.getState().desktop.awos.minimizedWindowIds.includes('service_desk'));
  assert.equal(store.getState().desktop.awos.focusedWindowId, 'mail');

  store.getState().cycleAwosWindowFocus();
  assert.ok(store.getState().desktop.awos.focusedWindowId !== null);

  store.getState().toggleMaximizeAwosApp('mail');
  assert.equal(store.getState().desktop.awos.windowBounds.mail?.maximized, true);

  const clamped = clampWindowBounds(
    { x: 5000, y: 5000, width: 900, height: 600, maximized: false },
    1000,
    700,
  );
  assert.ok(clamped.x <= 1000 - 440 + 4 && clamped.y <= 700 - 300 + 4);

  store.getState().closeAwosApp('service_desk');
  assert.equal(store.getState().desktop.awos.openWindowIds.includes('service_desk'), false);

  // Mail compose, drafts, and archive
  store.getState().saveDesktopMailDraft(
    'devon.brooks@asterion.tech',
    'Draft Follow-up',
    'Checking CHG-219 logs',
    'DRF-1',
  );
  assert.equal(store.getState().desktop.mailDrafts?.length, 1);

  store.getState().sendDesktopEmail(
    'devon.brooks@asterion.tech',
    'CHG-219 Verification',
    'Confirmed authorized maintenance window on AST-VPN-GW02.',
    'DRF-1',
    'ALRT-4018',
  );
  assert.equal(store.getState().desktop.mailDrafts?.length, 0);
  assert.equal(store.getState().desktop.sentEmails?.length, 1);

  store.getState().toggleArchiveMail('MSG-101');
  assert.ok(store.getState().desktop.archivedMailIds?.includes('MSG-101'));

  // Service Desk comments & status + Chat channels + Files + Calendar + Portal + Notifications + Onboarding
  store.getState().addServiceDeskComment('CHG-219', 'Verified with Devon Brooks.');
  store.getState().updateServiceDeskTicketStatus('IT-902', 'Resolved', 'Badge reset queued.');
  assert.equal(store.getState().desktop.tickets.find((t) => t.id === 'IT-902')?.status, 'Resolved');

  const chatBefore = store.getState().desktop.chatMessages.length;
  store.getState().sendDesktopChatMessage('chan_nightwatch', 'On shift and watching AST-FIN-WK14.');
  assert.ok(store.getState().desktop.chatMessages.length >= chatBefore + 1);
  assert.ok(
    store
      .getState()
      .desktop.chatMessages.some((m) => m.body === 'On shift and watching AST-FIN-WK14.'),
  );

  store.getState().createArchiveNoteFile('Shift 1 Note', 'Correlated telemetry for ALRT-4020.');
  assert.ok(store.getState().desktop.files.some((f) => f.folder === '/Archive-Notes'));

  const firstCal = store.getState().career.calendar[0];
  store.getState().toggleCalendarEntryComplete(firstCal.id);
  assert.equal(store.getState().career.calendar[0].completed, !firstCal.completed);

  const firstAnn = store.getState().desktop.portalAnnouncements?.[0];
  assert.ok(firstAnn);
  store.getState().markPortalAnnouncementRead(firstAnn.id);
  assert.equal(store.getState().desktop.portalAnnouncements?.[0].read, true);

  store.getState().dismissOnboardingForShift(1);
  assert.ok(store.getState().desktop.dismissedOnboardingShifts?.includes(1));

  // Normalization safely backfills legacy partial desktop state
  const normalized = normalizeDesktopState({ tickets: [] }, undefined, undefined, 'Fallback User');
  assert.ok(normalized.files.some((f) => f.folder === '/Runbooks'));
  assert.ok((normalized.portalAnnouncements?.length ?? 0) >= 2);
});

test('Phase 10.4 NPC trust tiers, interaction memories, cooldowns, optional zero-perk romance, and event incident guard', () => {
  // 1. Centralized trust helper syncs tier & memories cleanly
  const initialNpcs = createInitialNpcs();
  const updatedList = applyNpcTrustDelta(
    initialNpcs,
    initialNpcs[0].id,
    25,
    'Shared shift handover checklist',
  );
  const npc = updatedList[0];
  assert.equal(npc.trust, 87);
  assert.equal(npc.relationshipTier, 'close');
  assert.ok((npc.interactionMemories ?? []).some((m) => m.includes('Shared shift handover')));

  // 2. Social check-in cooldown (30m) + explicit opt-in optional romance with zero career bonus/penalty
  const store = useNightwatchStore;
  store.getState().startNewCareer('Social Analyst');
  store.setState((s) => ({
    npcs: applyNpcTrustDelta(s.npcs, 'npc_elena', 30, 'Worked concurrent triage'),
  }));

  const elenaReady = store.getState().npcs.find((n) => n.id === 'npc_elena')!;
  assert.ok(elenaReady.trust >= 70);
  const rankBefore = store.getState().career.rankId;
  const dimsBefore = { ...store.getState().career.dimensions };

  const dialogue = buildNpcDialogue(elenaReady, 2, 0, 'Light Rain', undefined, {
    rankTitle: store.getState().player.roleTitle,
    currentTotalMinutes: store.getState().clock.totalMinutes,
  });
  const optInChoice = dialogue.choices.find((c) => c.romanceAction === 'opt_in');
  assert.ok(optInChoice, 'Optional adult romance prompt should appear only as explicit opt-in at high trust');

  // Open and select opt-in romance choice -> updates romanceOptIn/romanceStage without altering career rank or competencies
  store.setState({ activeDialogue: dialogue });
  store.getState().selectDialogueChoice(optInChoice.id);
  const elenaAfterOptIn = store.getState().npcs.find((n) => n.id === 'npc_elena')!;
  assert.equal(elenaAfterOptIn.romanceOptIn, 'open');
  assert.equal(elenaAfterOptIn.romanceStage, 'interested');
  assert.equal(store.getState().career.rankId, rankBefore);
  assert.deepEqual(store.getState().career.dimensions, dimsBefore);

  // Declining romance when offered never penalizes trust or career
  const trustBeforeDecline = elenaReady.trust;
  const dialogueDecline = buildNpcDialogue(elenaReady, 2, 0, 'Light Rain', undefined, {
    rankTitle: store.getState().player.roleTitle,
    currentTotalMinutes: store.getState().clock.totalMinutes,
  });
  const declineChoice = dialogueDecline.choices.find((c) => c.romanceAction === 'decline');
  assert.ok(declineChoice);
  store.setState({ activeDialogue: dialogueDecline });
  store.getState().selectDialogueChoice(declineChoice.id);
  const elenaAfterDecline = store.getState().npcs.find((n) => n.id === 'npc_elena')!;
  assert.equal(elenaAfterDecline.romanceOptIn, 'declined');
  assert.equal(elenaAfterDecline.romanceStage, 'none');
  assert.ok(elenaAfterDecline.trust >= trustBeforeDecline);
  assert.deepEqual(store.getState().career.dimensions, dimsBefore);

  // Social check-in cooldown removes trust gain inside 30 minutes
  const elenaCooled = {
    ...elenaAfterDecline,
    lastSocialCheckinMinute: store.getState().clock.totalMinutes,
  };
  const dialogueCooldown = buildNpcDialogue(elenaCooled, 2, 0, 'Light Rain', undefined, {
    rankTitle: store.getState().player.roleTitle,
    currentTotalMinutes: store.getState().clock.totalMinutes + 5,
  });
  const cooledCheckin = dialogueCooldown.choices.find((c) => c.id === 'checkin');
  assert.equal(
    cooledCheckin?.trustDelta,
    0,
    'Social check-in should grant 0 trust inside 30-min anti-farming cooldown',
  );

  // 3. Event director suppresses new random event triggers while an incident is active
  const evState = createInitialEventDirectorState();
  const s = store.getState();
  const ctx = buildEventDirectorContext({
    day: 1,
    minuteOfDay: 22 * 60 + 45,
    totalMinutes: 45,
    weatherCondition: 'Light Rain',
    npcs: s.npcs,
    operations: s.operations,
    playerNeeds: s.player.needs,
    playerRoom: 'soc_floor',
    soc: {
      ...s.soc,
      incidents: [
        {
          id: 'INC-TEST',
          title: 'Active Incident',
          severity: 'High',
          status: 'Investigating',
          createdSimMinute: 15,
          createdTimestamp: '22:15',
          leadOwner: 'Alex Mercer',
          summary: 'Test active incident',
          linkedAlertIds: [],
          linkedEventIds: [],
          affectedAssetIds: [],
          impactedDependencyIds: [],
          businessImpactLevel: 'Moderate',
          executedActions: [],
          timeline: [],
          validationChecklist: {
            containment_verified: false,
            eradication_confirmed: false,
            service_recovered: false,
            stakeholder_notified: false,
            pir_completed: false,
          },
          handoverNotes: '',
        },
      ],
    },
    career: s.career,
    paranormalEventsEnabled: true,
    seed: 1998,
  });
  const suppressed = stepEventDirector(evState, ctx);
  assert.equal(suppressed.newEventBanner, undefined);
  assert.equal(suppressed.director.activeEvents.length, 0);
});




