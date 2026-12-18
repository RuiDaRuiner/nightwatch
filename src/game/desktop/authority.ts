import { CareerRankId } from '../career/types';
import { isMinuteWithinShift } from '../npc/npcSimulation';
import { computeBlastRadius, DEFENSIVE_ACTIONS } from '../soc/responseCatalog';
import { SCENARIO_TRUTHS } from '../soc/scenarios';
import {
  DefensiveResponseId,
  SocAlert,
  SocIncident,
  SocState,
  TelemetryCategory,
  TelemetryEvent,
} from '../soc/types';
import { NpcState } from '../types';
import {
  ActionAuthorityLevel,
  DesktopState,
  EvidenceEligibilityResult,
  SeniorAuthDecisionStatus,
  SeniorAuthRecord,
  ServiceDeskTicket,
  ToolPermissionId,
} from './types';

export function resolveActionAuthority(
  rankId: CareerRankId,
  actionId: DefensiveResponseId,
): ActionAuthorityLevel {
  if (
    actionId === 'enable_monitoring' ||
    actionId === 'preserve_snapshot' ||
    actionId === 'notify_owner'
  ) {
    return 'independent';
  }

  if (actionId === 'initiate_recovery') {
    if (rankId === 'soc_intern') return 'locked';
    if (rankId === 'junior_analyst' || rankId === 'soc_analyst') return 'senior_auth';
    return 'independent';
  }

  // Containment & IT remediation actions
  if (rankId === 'soc_intern') {
    return 'senior_auth';
  }
  return 'independent';
}

export function resolveToolAuthority(
  rankId: CareerRankId,
  toolId: ToolPermissionId,
): ActionAuthorityLevel {
  switch (toolId) {
    case 'rollback':
      return rankId === 'soc_intern' ? 'senior_auth' : 'independent';
    case 'delegation':
    case 'rule_tuning':
      return rankId === 'soc_intern' || rankId === 'junior_analyst' ? 'locked' : 'independent';
    case 'threat_hunt':
      return rankId === 'senior_analyst' || rankId === 'night_watch_lead'
        ? 'independent'
        : 'locked';
    case 'lead_upgrade':
      return rankId === 'night_watch_lead' ? 'independent' : 'locked';
  }
}

export function canUseShift5SupervisedAssist(
  rankId: CareerRankId,
  shiftIndex: number,
  targetAlert: SocAlert | undefined,
  desktop: DesktopState,
): boolean {
  if (rankId !== 'junior_analyst') return false;
  if (shiftIndex !== 5) return false;
  if (desktop.shift5AssistUsed) return false;
  if (!targetAlert || targetAlert.status === 'Closed') return false;
  return targetAlert.assetId === 'AST-FIN-PAY01' || targetAlert.scenarioKey === 'shift5_payroll_noise';
}

export interface ReviewerSelection {
  npcId: string;
  name: string;
  role: string;
}

export function selectOnDutySeniorReviewer(
  npcs: readonly NpcState[],
  minuteOfDay: number,
): ReviewerSelection | null {
  const marcus = npcs.find((n) => n.id === 'npc_marcus');
  if (
    marcus &&
    (marcus.onDuty || isMinuteWithinShift(minuteOfDay, marcus.shiftStartMinute, marcus.shiftEndMinute))
  ) {
    return { npcId: marcus.id, name: marcus.name, role: marcus.role };
  }
  const elena = npcs.find((n) => n.id === 'npc_elena');
  if (
    elena &&
    (elena.onDuty || isMinuteWithinShift(minuteOfDay, elena.shiftStartMinute, elena.shiftEndMinute))
  ) {
    return { npcId: elena.id, name: elena.name, role: elena.role };
  }
  return null;
}

const PRIMARY_PROOF_CATEGORIES: Record<DefensiveResponseId, TelemetryCategory[]> = {
  enable_monitoring: ['Authentication', 'Process', 'DNS', 'Email', 'CloudAPI', 'DataAccess', 'System'],
  preserve_snapshot: ['Authentication', 'Process', 'DNS', 'Email', 'CloudAPI', 'DataAccess', 'System'],
  notify_owner: ['Authentication', 'Process', 'DNS', 'Email', 'CloudAPI', 'DataAccess', 'System'],
  quarantine_email: ['Email'],
  block_indicator: ['DNS', 'Email', 'CloudAPI', 'Authentication'],
  revoke_sessions: ['Authentication', 'CloudAPI', 'DataAccess'],
  suspend_account: ['Authentication', 'CloudAPI', 'DataAccess', 'Process'],
  isolate_endpoint: ['Process', 'DNS', 'CloudAPI', 'Email'],
  request_it_support: ['CloudAPI', 'Process', 'DataAccess', 'System'],
  initiate_recovery: ['Authentication', 'Process', 'DNS', 'Email', 'CloudAPI', 'DataAccess', 'System'],
};

export function evaluateActionEvidenceEligibility(
  actionId: DefensiveResponseId,
  pinnedEvents: readonly TelemetryEvent[],
  tickets: readonly ServiceDeskTicket[],
  relatedAlert: SocAlert | undefined,
): EvidenceEligibilityResult {
  const matchedTicket = tickets.some(
    (t) =>
      (t.status === 'Verified' || t.status === 'Resolved') &&
      ((relatedAlert && t.relatedAlertId === relatedAlert.id) ||
        (relatedAlert && t.assetId === relatedAlert.assetId)),
  );

  if (pinnedEvents.length === 0 && !matchedTicket) {
    return {
      eligible: false,
      reasonCode: 'missing_any_evidence',
      primaryCategoriesMatched: [],
      verifiedTicketMatched: false,
      feedback:
        'Pin at least one correlated telemetry event in Case Workspace before requesting Senior Authorization.',
    };
  }

  const requiredCats = PRIMARY_PROOF_CATEGORIES[actionId];
  const matchedCats = Array.from(
    new Set(pinnedEvents.map((e) => e.category).filter((c) => requiredCats.includes(c))),
  );

  if (matchedCats.length > 0 || (actionId === 'request_it_support' && matchedTicket)) {
    return {
      eligible: true,
      reasonCode: 'ok',
      primaryCategoriesMatched: matchedCats,
      verifiedTicketMatched: matchedTicket,
      feedback: 'Pinned evidence meets primary proof requirements for authorization.',
    };
  }

  if (actionId === 'quarantine_email') {
    return {
      eligible: false,
      reasonCode: 'incomplete_primary_proof',
      primaryCategoriesMatched: [],
      verifiedTicketMatched: matchedTicket,
      feedback:
        'You pinned peripheral context, not the Email Security trace showing sender/DKIM or attachment details. Pin the Email log first.',
    };
  }

  if (actionId === 'isolate_endpoint') {
    return {
      eligible: false,
      reasonCode: 'incomplete_primary_proof',
      primaryCategoriesMatched: [],
      verifiedTicketMatched: matchedTicket,
      feedback:
        'Host isolation requires pinned endpoint Process, DNS beacon, or CloudAPI telemetry—not just a generic login or system alert.',
    };
  }

  return {
    eligible: false,
    reasonCode: 'incomplete_primary_proof',
    primaryCategoriesMatched: [],
    verifiedTicketMatched: matchedTicket,
    feedback: `Pinned telemetry (${pinnedEvents.map((e) => e.category).join(', ') || 'Ticket only'}) is incomplete for ${actionId}. Pin primary ${requiredCats.slice(0, 3).join('/')} evidence first.`,
  };
}

export interface EmergencyAuthRequestInput {
  soc: SocState;
  rankId: CareerRankId;
  actionId: DefensiveResponseId;
  targetRef: string;
  alertId?: string;
  incidentId?: string;
  tickets: readonly ServiceDeskTicket[];
  npcs: readonly NpcState[];
  shiftIndex: number;
  day: number;
  timestamp: string;
  minuteOfDay: number;
  nextAuthSeq: number;
}

export interface EmergencyAuthResult {
  decision: SeniorAuthDecisionStatus;
  approved: boolean;
  reviewer: ReviewerSelection | null;
  reason: string;
  record: SeniorAuthRecord;
}

export function evaluateEmergencySeniorAuthorization(
  input: EmergencyAuthRequestInput,
): EmergencyAuthResult {
  const {
    soc,
    actionId,
    targetRef,
    alertId,
    incidentId,
    tickets,
    npcs,
    shiftIndex,
    day,
    timestamp,
    minuteOfDay,
    nextAuthSeq,
  } = input;

  const reviewer = selectOnDutySeniorReviewer(npcs, minuteOfDay);
  const incident = incidentId ? soc.incidents.find((i) => i.id === incidentId) : undefined;
  const alert =
    (alertId ? soc.alerts.find((a) => a.id === alertId) : undefined) ??
    (incident ? soc.alerts.find((a) => incident.linkedAlertIds.includes(a.id)) : undefined);

  const pinnedIds = new Set<string>([
    ...(alert?.pinnedEvidenceIds ?? []),
    ...(incident?.linkedEventIds ?? []),
  ]);
  const pinnedEvents = soc.events.filter((e) => pinnedIds.has(e.id));

  const recordBase = {
    id: `AUTH-${nextAuthSeq}`,
    shiftIndex,
    day,
    timestamp,
    requestKind: 'Action' as const,
    actionId,
    targetRef,
    alertId: alert?.id,
    incidentId: incident?.id,
    reviewerNpcId: reviewer?.npcId ?? 'none',
    reviewerName: reviewer?.name ?? 'Off-Duty (Daytime)',
    pinnedEvidenceCount: pinnedEvents.length,
  };

  if (!reviewer) {
    const reason =
      'No Senior Analyst is currently on floor during daytime hours. Submit your 06:00 Handover before daytime transition.';
    return {
      decision: 'Rejected - Hold',
      approved: false,
      reviewer: null,
      reason,
      record: { ...recordBase, status: 'Rejected - Hold', reason },
    };
  }

  // 1. Require at least minimal correlated evidence before senior review
  const evCheck = evaluateActionEvidenceEligibility(actionId, pinnedEvents, tickets, alert);
  if (!evCheck.eligible && evCheck.reasonCode === 'missing_any_evidence') {
    return {
      decision: 'Returned - More Proof Needed',
      approved: false,
      reviewer,
      reason: evCheck.feedback,
      record: {
        ...recordBase,
        status: 'Returned - More Proof Needed',
        reason: evCheck.feedback,
      },
    };
  }

  // 2. Blast-radius & benign change-ticket guard
  const truth = alert?.scenarioKey ? SCENARIO_TRUTHS[alert.scenarioKey] : undefined;
  const cleanTarget = targetRef.trim() || alert?.assetId || '';
  const targetAsset = soc.assets.find((a) => a.id === cleanTarget);

  if (
    truth &&
    !truth.requiresContainment &&
    (actionId === 'isolate_endpoint' ||
      actionId === 'suspend_account' ||
      actionId === 'revoke_sessions' ||
      actionId === 'block_indicator')
  ) {
    const reason = `${truth.overreactionWarning} Verify the documented change ticket instead of containing expected activity.`;
    return {
      decision: 'Rejected - Business Impact',
      approved: false,
      reviewer,
      reason,
      record: {
        ...recordBase,
        status: 'Rejected - Business Impact',
        reason,
      },
    };
  }

  if (
    actionId === 'isolate_endpoint' &&
    ((truth && truth.avoidIsolatingAssets.includes(cleanTarget)) ||
      targetAsset?.criticality === 'Mission Critical' ||
      targetAsset?.operatingStatus === 'Maintenance')
  ) {
    const blast = computeBlastRadius(soc.assets, [cleanTarget]);
    const depText =
      blast.downstreamDependents.length > 0
        ? ` (${blast.downstreamDependents.length} dependent systems rely on it)`
        : '';
    const reason =
      truth?.overreactionWarning ||
      `Rejected: isolating shared ${cleanTarget}${depText} would disrupt critical business services. Use targeted user/email/indicator containment instead.`;
    return {
      decision: 'Rejected - Business Impact',
      approved: false,
      reviewer,
      reason,
      record: {
        ...recordBase,
        status: 'Rejected - Business Impact',
        reason,
      },
    };
  }

  // 3. Enforce primary category proof completeness
  if (!evCheck.eligible) {
    return {
      decision: 'Returned - More Proof Needed',
      approved: false,
      reviewer,
      reason: evCheck.feedback,
      record: {
        ...recordBase,
        status: 'Returned - More Proof Needed',
        reason: evCheck.feedback,
      },
    };
  }

  // 3. Approve cleanly
  const def = DEFENSIVE_ACTIONS.find((a) => a.id === actionId);
  const reason = `Approved by ${reviewer.name}: verified ${pinnedEvents.length} pinned evidence record(s) for ${def?.label ?? actionId} on ${cleanTarget}.`;
  return {
    decision: 'Approved',
    approved: true,
    reviewer,
    reason,
    record: {
      ...recordBase,
      status: 'Approved',
      reason,
    },
  };
}

export interface SeniorRollbackInput {
  soc: SocState;
  rankId: CareerRankId;
  incidentId: string;
  executedActionId: string;
  rationaleNote: string;
  tickets: readonly ServiceDeskTicket[];
  npcs: readonly NpcState[];
  shiftIndex: number;
  day: number;
  timestamp: string;
  minuteOfDay: number;
  nextAuthSeq: number;
}

export interface SeniorRollbackResult {
  approved: boolean;
  decision: SeniorAuthDecisionStatus;
  reviewer: ReviewerSelection | null;
  reason: string;
  record?: SeniorAuthRecord;
}

export function evaluateSeniorRollbackRequest(
  input: SeniorRollbackInput,
): SeniorRollbackResult {
  const {
    soc,
    rankId,
    incidentId,
    executedActionId,
    rationaleNote,
    tickets,
    npcs,
    shiftIndex,
    day,
    timestamp,
    minuteOfDay,
    nextAuthSeq,
  } = input;

  const incident = soc.incidents.find((i) => i.id === incidentId);
  const targetAct = incident?.executedActions.find((a) => a.id === executedActionId);
  if (!incident || !targetAct) {
    return {
      approved: false,
      decision: 'Rejected - Hold',
      reviewer: null,
      reason: 'Target containment action not found on incident.',
    };
  }

  if (!targetAct.reversible) {
    return {
      approved: false,
      decision: 'Rejected - Hold',
      reviewer: null,
      reason: `${targetAct.label} is irreversible and cannot be rolled back.`,
    };
  }

  if (targetAct.status === 'Rolled Back') {
    return {
      approved: false,
      decision: 'Rejected - Hold',
      reviewer: null,
      reason: `${targetAct.label} was already rolled back.`,
    };
  }

  // Junior Analyst+ executes reversible rollback independently
  if (resolveToolAuthority(rankId, 'rollback') === 'independent') {
    return {
      approved: true,
      decision: 'Approved',
      reviewer: null,
      reason: `Independent rollback executed for ${targetAct.label} on ${targetAct.targetRef}.`,
    };
  }

  const reviewer = selectOnDutySeniorReviewer(npcs, minuteOfDay);
  const linkedAlerts = soc.alerts.filter((a) => incident.linkedAlertIds.includes(a.id));
  const totalPinned =
    incident.linkedEventIds.length +
    linkedAlerts.reduce((acc, a) => acc + a.pinnedEvidenceIds.length, 0);

  const baseRecord = {
    id: `AUTH-${nextAuthSeq}`,
    shiftIndex,
    day,
    timestamp,
    requestKind: 'Rollback' as const,
    actionId: targetAct.actionId,
    targetRef: targetAct.targetRef,
    alertId: linkedAlerts[0]?.id,
    incidentId: incident.id,
    reviewerNpcId: reviewer?.npcId ?? 'none',
    reviewerName: reviewer?.name ?? 'Off-Duty',
    pinnedEvidenceCount: totalPinned,
  };

  if (!reviewer) {
    const reason = 'No Senior Analyst currently on duty to approve an Intern rollback request.';
    return {
      approved: false,
      decision: 'Rejected - Hold',
      reviewer: null,
      reason,
      record: { ...baseRecord, status: 'Rejected - Hold', reason },
    };
  }

  // Require clearing rationale/evidence: benign/FP classification, verified Service Desk ticket, or concrete justification
  const hasBenignClassification = linkedAlerts.some(
    (a) => a.classification === 'Benign / Expected' || a.classification === 'False Positive',
  );
  const hasVerifiedTicket = tickets.some(
    (t) =>
      (t.status === 'Verified' || t.status === 'Resolved') &&
      (incident.affectedAssetIds.includes(t.assetId ?? '') ||
        linkedAlerts.some((a) => a.id === t.relatedAlertId)),
  );
  const hasClearNote = rationaleNote.trim().length >= 8;

  if (!hasBenignClassification && !hasVerifiedTicket && !hasClearNote) {
    const reason =
      'Provide a clearing rationale (e.g., matching #CHG/#IT ticket or Benign/False Positive verification) before requesting rollback.';
    return {
      approved: false,
      decision: 'Returned - More Proof Needed',
      reviewer,
      reason,
      record: { ...baseRecord, status: 'Returned - More Proof Needed', reason },
    };
  }

  // Block unsafe rollback if scenario truth requires containment and has triggered active Stage-2 uncontained spread
  const requiresOngoingHold = linkedAlerts.some((al) => {
    const truth = al.scenarioKey ? SCENARIO_TRUTHS[al.scenarioKey] : undefined;
    return Boolean(
      truth?.requiresContainment &&
        al.classification === 'True Positive' &&
        soc.triggeredStage2Keys.includes(al.scenarioKey ?? '') &&
        al.status !== 'Closed',
    );
  });

  if (requiresOngoingHold) {
    const reason =
      'Hold: active malicious spread is still logged on this case. Complete remediation/IT fix before reversing containment.';
    return {
      approved: false,
      decision: 'Rejected - Hold',
      reviewer,
      reason,
      record: { ...baseRecord, status: 'Rejected - Hold', reason },
    };
  }

  const reason = `Rollback approved by ${reviewer.name}: clearing justification verified for ${targetAct.targetRef}.`;
  return {
    approved: true,
    decision: 'Approved',
    reviewer,
    reason,
    record: { ...baseRecord, status: 'Approved', reason },
  };
}
