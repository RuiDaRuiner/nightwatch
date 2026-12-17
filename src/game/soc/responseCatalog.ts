import { SCENARIO_TRUTHS, ScenarioTruth } from './scenarios';
import {
  DefensiveActionDef,
  EnterpriseAsset,
  PirEvaluation,
  PostIncidentReview,
  SocIncident,
  SocState,
  UnifiedTimelineItem,
} from './types';

export const DEFENSIVE_ACTIONS: readonly DefensiveActionDef[] = [
  {
    id: 'isolate_endpoint',
    label: 'Isolate Endpoint / Host',
    category: 'Containment',
    description: 'Places network quarantine policy on the selected host via EDR / perimeter control.',
    expectedBenefit: 'Immediately blocks lateral movement and outbound C2 traffic from the host.',
    businessImpact: 'Takes the target host offline for its owner and any downstream dependent services.',
    operationalCost: 'Medium — Interrupts user or service workload until recovery.',
    reversible: true,
    requiresApproval: false,
    sideEffects: 'Active sessions on host drop; shared servers/DBs trigger company-wide outages if isolated.',
    targetKind: 'asset',
  },
  {
    id: 'suspend_account',
    label: 'Suspend User / Service Account',
    category: 'Containment',
    description: 'Temporarily disables sign-in and token issuance for the target identity.',
    expectedBenefit: 'Stops credential abuse without taking shared infrastructure offline.',
    businessImpact: 'Target user or automated service cannot authenticate until IT restores access.',
    operationalCost: 'Low — Targeted identity disruption only.',
    reversible: true,
    requiresApproval: false,
    sideEffects: 'Scheduled batch jobs using a service account will fail until re-enabled.',
    targetKind: 'user',
  },
  {
    id: 'revoke_sessions',
    label: 'Revoke Active Sessions & Tokens',
    category: 'Containment',
    description: 'Invalidates current SSO refresh tokens and active VPN leases for the user.',
    expectedBenefit: 'Terminates hijacked sessions immediately while preserving account password state.',
    businessImpact: 'Minimal — Legitimate user must re-authenticate with MFA.',
    operationalCost: 'Very Low — Zero infrastructure downtime.',
    reversible: false,
    requiresApproval: false,
    sideEffects: 'Open dashboards or VPN tunnels for this account drop immediately.',
    targetKind: 'user',
  },
  {
    id: 'block_indicator',
    label: 'Block Domain / IP Indicator',
    category: 'Containment',
    description: 'Adds external domain or IP indicator to DNS sinkhole & perimeter deny list.',
    expectedBenefit: 'Blocks outbound beaconing or data exfiltration across all Asterion endpoints.',
    businessImpact: 'Low unless an internal or partner domain is mistakenly blocked.',
    operationalCost: 'Low — Policy push across DNS Resolver and Egress Proxy.',
    reversible: true,
    requiresApproval: false,
    sideEffects: 'Future DNS/HTTP requests to indicator return sinkhole NXDOMAIN.',
    targetKind: 'indicator',
  },
  {
    id: 'quarantine_email',
    label: 'Quarantine Phishing Email',
    category: 'Eradication',
    description: 'Purges matching external message & attachment from corporate mailboxes via AST-MAIL-GW01.',
    expectedBenefit: 'Prevents additional staff from opening malicious attachments.',
    businessImpact: 'None for legitimate mail when sender domain is verified malicious.',
    operationalCost: 'Low — Automated mail sweep across Mail Gateway.',
    reversible: true,
    requiresApproval: false,
    sideEffects: 'Removes message copies from recipient inboxes into Mail Quarantine.',
    targetKind: 'indicator',
  },
  {
    id: 'enable_monitoring',
    label: 'Enable Enhanced Monitoring',
    category: 'Forensics',
    description: 'Elevates EDR/audit verbosity on the target asset without interrupting availability.',
    expectedBenefit: 'Captures process trees and network flows cleanly when confirming borderline findings.',
    businessImpact: 'None — Service remains fully online.',
    operationalCost: 'Very Low — Slightly higher telemetry volume.',
    reversible: true,
    requiresApproval: false,
    sideEffects: 'Marks asset operating status as Monitoring in Asset Registry.',
    targetKind: 'asset',
  },
  {
    id: 'preserve_snapshot',
    label: 'Preserve Forensic Snapshot',
    category: 'Forensics',
    description: 'Locks volatile process memory, auth logs, and disk metadata into Evidence Vault.',
    expectedBenefit: 'Protects chain of evidence before eradication or cleanup overwrites artifacts.',
    businessImpact: 'None — Read-only snapshot capture.',
    operationalCost: 'Low — Vault storage allocation.',
    reversible: false,
    requiresApproval: false,
    sideEffects: 'Immutable evidence digest recorded for Post-Incident Review.',
    targetKind: 'asset',
  },
  {
    id: 'notify_owner',
    label: 'Notify Asset / Business Owner',
    category: 'Communication',
    description: 'Dispatches structured advisory to the business owner and on-call lead.',
    expectedBenefit: 'Confirms operational context, ticket authorization, and stakeholder alignment.',
    businessImpact: 'None — Essential governance & escalation hygiene.',
    operationalCost: 'Very Low — Notification & tracking.',
    reversible: false,
    requiresApproval: false,
    sideEffects: 'Logs stakeholder notification on incident record and validation checklist.',
    targetKind: 'incident',
  },
  {
    id: 'request_it_support',
    label: 'Coordinate IT Remediation / Patch',
    category: 'Eradication',
    description: 'Queues IT Operations to rotate secrets, revert misconfigured ACLs, or clean host artifacts.',
    expectedBenefit: 'Ensures permanent eradication of root cause rather than temporary containment.',
    businessImpact: 'Low — Coordinated maintenance window with IT Ops.',
    operationalCost: 'Medium — Requires cross-team IT engineering time.',
    reversible: false,
    requiresApproval: true,
    sideEffects: 'Updates Incident to Eradicating readiness and schedules IT handoff.',
    targetKind: 'incident',
  },
  {
    id: 'initiate_recovery',
    label: 'Initiate Service Recovery',
    category: 'Recovery',
    description: 'Lifts isolation/monitoring constraints on affected assets after eradication is verified.',
    expectedBenefit: 'Restores normal business operations cleanly and verifies service health.',
    businessImpact: 'Positive — Restores full availability.',
    operationalCost: 'Low — Post-recovery health validation.',
    reversible: false,
    requiresApproval: true,
    sideEffects: 'Returns affected assets to Online status and advances Recovery checklist.',
    targetKind: 'asset',
  },
];

export interface BlastRadiusReport {
  directAssets: EnterpriseAsset[];
  upstreamDependencies: EnterpriseAsset[];
  downstreamDependents: EnterpriseAsset[];
  affectedDepartments: string[];
  businessImpactLevel: 'Low' | 'Moderate' | 'High' | 'Critical';
  impactSummary: string;
}

export function computeBlastRadius(
  assets: readonly EnterpriseAsset[],
  targetAssetIds: readonly string[],
): BlastRadiusReport {
  const targetSet = new Set(targetAssetIds);
  const directAssets = assets.filter((a) => targetSet.has(a.id));

  // Upstream: assets that targetAssets depend on
  const upstreamSet = new Set<string>();
  for (const a of directAssets) {
    for (const dep of a.dependencies) {
      if (!targetSet.has(dep)) upstreamSet.add(dep);
    }
  }

  // Downstream: assets across the enterprise that depend on any targetAsset (recursive 2-hop)
  const downstreamSet = new Set<string>();
  let frontier = [...targetSet];
  for (let hop = 0; hop < 3; hop++) {
    const nextFrontier: string[] = [];
    for (const candidate of assets) {
      if (targetSet.has(candidate.id) || downstreamSet.has(candidate.id)) continue;
      if (candidate.dependencies.some((d) => frontier.includes(d))) {
        downstreamSet.add(candidate.id);
        nextFrontier.push(candidate.id);
      }
    }
    if (nextFrontier.length === 0) break;
    frontier = nextFrontier;
  }

  const upstreamDependencies = assets.filter((a) => upstreamSet.has(a.id));
  const downstreamDependents = assets.filter((a) => downstreamSet.has(a.id));

  const allInvolved = [...directAssets, ...downstreamDependents];
  const deptSet = new Set(allInvolved.map((a) => a.department));

  const hasMissionCritical = allInvolved.some((a) => a.criticality === 'Mission Critical');
  const hasHigh = allInvolved.some((a) => a.criticality === 'High');

  let businessImpactLevel: BlastRadiusReport['businessImpactLevel'] = 'Low';
  if (hasMissionCritical || downstreamDependents.length >= 4) {
    businessImpactLevel = 'Critical';
  } else if (hasHigh || downstreamDependents.length >= 2) {
    businessImpactLevel = 'High';
  } else if (allInvolved.some((a) => a.criticality === 'Medium')) {
    businessImpactLevel = 'Moderate';
  }

  const impactSummary =
    downstreamDependents.length > 0
      ? `Direct impact on ${directAssets.map((a) => a.id).join(', ') || 'target'}; ${downstreamDependents.length} dependent system(s) (${downstreamDependents.map((a) => a.id).join(', ')}) rely on these assets across ${deptSet.size} department(s).`
      : `Localized to ${directAssets.map((a) => a.id).join(', ') || 'target'} (${[...deptSet].join(', ') || 'Single Team'}); zero downstream enterprise service dependencies.`;

  return {
    directAssets,
    upstreamDependencies,
    downstreamDependents,
    affectedDepartments: [...deptSet],
    businessImpactLevel,
    impactSummary,
  };
}

export function buildUnifiedIncidentTimeline(
  soc: SocState,
  incident: SocIncident,
): UnifiedTimelineItem[] {
  const items: UnifiedTimelineItem[] = [];
  const linkedAlerts = soc.alerts.filter((a) => incident.linkedAlertIds.includes(a.id));

  const eventIdSet = new Set<string>(incident.linkedEventIds);
  const corrIds = new Set<string>();
  for (const al of linkedAlerts) {
    corrIds.add(al.correlationId);
    al.relatedEventIds.forEach((id) => eventIdSet.add(id));
    al.pinnedEvidenceIds.forEach((id) => eventIdSet.add(id));
  }

  const relatedEvents = soc.events.filter(
    (ev) => eventIdSet.has(ev.id) || corrIds.has(ev.correlationId),
  );
  for (const ev of relatedEvents) {
    items.push({
      id: `tl-evt-${ev.id}`,
      simMinute: ev.simMinute,
      timestamp: ev.timestamp,
      kind: 'Telemetry',
      actor: `${ev.source} (${ev.assetId})`,
      summary: `${ev.id}: ${ev.summary}`,
      detail: `User: ${ev.userRef} · Corr: ${ev.correlationId}`,
    });
  }

  for (const al of linkedAlerts) {
    al.timeline.forEach((entry, idx) => {
      items.push({
        id: `tl-al-${al.id}-${idx}`,
        simMinute: al.createdSimMinute + idx * 0.01,
        timestamp: entry.timestamp,
        kind: 'Alert',
        actor: entry.actor,
        summary: `${al.id}: ${entry.action}`,
      });
    });
  }

  for (const act of incident.executedActions) {
    items.push({
      id: `tl-act-${act.id}`,
      simMinute: act.simMinute,
      timestamp: act.timestamp,
      kind: 'Response',
      actor: act.actor,
      summary: `${act.label} on ${act.targetRef} [${act.status}]`,
      detail: act.prematureWarning || act.businessImpactNote,
    });
  }

  incident.timeline.forEach((entry, idx) => {
    items.push({
      id: `tl-inc-${incident.id}-${idx}`,
      simMinute: incident.createdSimMinute + 0.02 + idx * 0.01,
      timestamp: entry.timestamp,
      kind: 'Lifecycle',
      actor: entry.actor,
      summary: entry.action,
    });
  });

  items.sort((a, b) => a.simMinute - b.simMinute);
  return items;
}

export function evaluateAndGeneratePirReport(
  soc: SocState,
  incident: SocIncident,
  author: string,
  timestamp: string,
  overrides?: { rootCause?: string; lessonsLearned?: string },
): PostIncidentReview {
  const linkedAlerts = soc.alerts.filter((a) => incident.linkedAlertIds.includes(a.id));
  const blast = computeBlastRadius(soc.assets, incident.affectedAssetIds);

  const pinnedCount = new Set(
    linkedAlerts.flatMap((a) => a.pinnedEvidenceIds).concat(incident.linkedEventIds),
  ).size;
  const hypotheses = linkedAlerts.flatMap((a) => a.hypotheses ?? []);
  const supportedHypotheses = hypotheses.filter((h) => h.status === 'Supported');
  const appliedActions = incident.executedActions.filter((a) => a.status === 'Applied');

  const truths: ScenarioTruth[] = linkedAlerts
    .map((a) => (a.scenarioKey ? SCENARIO_TRUTHS[a.scenarioKey] : undefined))
    .filter((t): t is ScenarioTruth => Boolean(t));

  const strengths: string[] = [];
  const improvements: string[] = [];
  let score = 55;

  if (pinnedCount >= 2) {
    score += 12;
    strengths.push(`Pinned ${pinnedCount} primary telemetry artifacts to establish chain of evidence.`);
  } else if (pinnedCount === 1) {
    score += 6;
    strengths.push('Pinned initial supporting telemetry event.');
  } else {
    improvements.push('Pin concrete telemetry events before escalating or closing an incident.');
  }

  if (supportedHypotheses.length > 0) {
    score += 10;
    strengths.push(`Formulated and validated ${supportedHypotheses.length} investigation hypothesis.`);
  } else if (hypotheses.length > 0) {
    score += 4;
    improvements.push('Mark open investigation hypotheses as Supported or Refuted with evidence.');
  } else {
    improvements.push('Document working hypotheses in the Evidence Workspace during triage.');
  }

  const allBenignTruths =
    truths.length > 0 && truths.every((t) => t.expectedVerdict === 'Benign / Change Ticket');
  const hasRealThreat = truths.some((t) => t.requiresContainment);

  const isolatedTargets = appliedActions
    .filter((a) => a.actionId === 'isolate_endpoint')
    .map((a) => a.targetRef);

  const prematureWarnings = appliedActions
    .map((a) => a.prematureWarning)
    .filter((w): w is string => Boolean(w));

  const intrusiveBenignActions = appliedActions.filter((a) =>
    ['isolate_endpoint', 'suspend_account', 'revoke_sessions'].includes(a.actionId),
  );

  if (allBenignTruths) {
    if (intrusiveBenignActions.length > 0 || prematureWarnings.length > 0) {
      score -= 22;
      improvements.push(
        truths[0]?.overreactionWarning ||
          'Containment interrupted a verified benign / change-ticketed service.',
      );
    } else {
      score += 15;
      strengths.push('Verified operational baseline / ticket context without causing unnecessary downtime.');
    }
  } else if (hasRealThreat) {
    const recommendedSet = new Set(truths.flatMap((t) => t.recommendedActions));
    const matchedRecommended = appliedActions.filter((a) => recommendedSet.has(a.actionId));
    if (matchedRecommended.length > 0) {
      score += Math.min(18, matchedRecommended.length * 7);
      strengths.push(
        `Applied targeted defensive response(s): ${matchedRecommended.map((m) => m.label).join(', ')}.`,
      );
    } else {
      improvements.push(
        'Apply targeted containment or eradication actions matching the threat vector.',
      );
    }

    const avoidedBadIsolations = truths.some((t) =>
      isolatedTargets.some((iso) => t.avoidIsolatingAssets.includes(iso)),
    );
    if (avoidedBadIsolations) {
      score -= 15;
      improvements.push(
        truths.find((t) => isolatedTargets.some((iso) => t.avoidIsolatingAssets.includes(iso)))
          ?.overreactionWarning ||
          'Over-broad isolation impacted shared enterprise infrastructure.',
      );
    }
  }

  const notifiedOwner = appliedActions.some((a) => a.actionId === 'notify_owner') ||
    incident.validationChecklist.stakeholder_notified;
  if (notifiedOwner) {
    score += 5;
    strengths.push('Coordinated with asset / business owner during response.');
  } else {
    improvements.push('Notify the asset owner so business impact and recovery expectations stay aligned.');
  }

  score = Math.max(20, Math.min(100, score));
  const verdict: PirEvaluation['verdict'] =
    score >= 80 ? 'Strong' : score >= 60 ? 'Adequate' : 'Needs Review';

  const judgmentNote =
    truths.map((t) => t.summaryNote).join(' ') ||
    'Assessment evaluated against Asterion Technologies containment precision, evidence quality, and business continuity.';

  const defaultRootCause =
    truths.length > 0
      ? truths.map((t) => `${t.expectedVerdict}: ${t.summaryNote}`).join(' ')
      : supportedHypotheses[0]?.statement || incident.summary;

  const containmentSummary =
    appliedActions.length > 0
      ? appliedActions
          .map((a) => `${a.label} (${a.targetRef}) at ${a.timestamp} — ${a.businessImpactNote}`)
          .join('; ')
      : 'No intrusive containment actions executed; handled via monitoring and triage validation.';

  const defaultLessons =
    improvements.length > 0
      ? improvements.join(' ')
      : 'Maintain cross-entity correlation discipline and verify Asset Registry baselines prior to containment.';

  const followUpActions: string[] = [];
  if (truths.some((t) => t.scenarioKey === 'cloud_acl_drift')) {
    followUpActions.push('Enforce SCP/IAM guardrail blocking non-prod principals from prod buckets.');
  }
  if (truths.some((t) => t.scenarioKey === 'hr_phish_attachment')) {
    followUpActions.push('Add asteri0n-billing.example lookalike rule & block Office child scripting.');
  }
  if (truths.some((t) => t.scenarioKey.startsWith('vpn_session_hijack'))) {
    followUpActions.push('Enable number-matching MFA to mitigate push fatigue on Finance accounts.');
  }
  if (truths.some((t) => t.scenarioKey === 'insider_bulk_export')) {
    followUpActions.push('Audit contractor SSH/archive permissions on APP-BUILD-03.');
  }
  if (followUpActions.length === 0) {
    followUpActions.push('Review detection threshold & document baseline ticket exception in Asset Registry.');
  }

  return {
    generatedAt: timestamp,
    author,
    executiveSummary: `${incident.id} (${incident.severity} Severity · Status: ${incident.status}): ${incident.summary} ${
      linkedAlerts.length > 1 ? `Correlated across ${linkedAlerts.length} alerts.` : ''
    }`.trim(),
    rootCause: overrides?.rootCause?.trim() || defaultRootCause,
    containmentSummary,
    businessImpactSummary: `${blast.businessImpactLevel} Business Impact — ${blast.impactSummary}`,
    lessonsLearned: overrides?.lessonsLearned?.trim() || defaultLessons,
    followUpActions,
    evaluation: {
      verdict,
      score,
      strengths: strengths.length > 0 ? strengths : ['Opened formal incident record for tracking.'],
      improvements,
      judgmentNote,
    },
  };
}

export function formatReportAsMarkdown(soc: SocState, incident: SocIncident): string {
  const report =
    incident.report ??
    evaluateAndGeneratePirReport(soc, incident, incident.leadOwner, incident.createdTimestamp);
  return [
    `# NIGHTWATCH Post-Incident Review — ${incident.id}`,
    `**Title:** ${incident.title}`,
    `**Severity:** ${incident.severity} | **Status:** ${incident.status} | **Generated:** ${report.generatedAt}`,
    `**Lead Analyst:** ${report.author}`,
    '',
    `## Executive Summary`,
    report.executiveSummary,
    '',
    `## Technical Root Cause`,
    report.rootCause,
    '',
    `## Containment & Defensive Actions`,
    report.containmentSummary,
    '',
    `## Business Impact & Blast Radius`,
    report.businessImpactSummary,
    '',
    `## Lessons Learned`,
    report.lessonsLearned,
    '',
    `## Follow-Up Actions`,
    ...report.followUpActions.map((f) => `- ${f}`),
    '',
    `## Debrief Evaluation (${report.evaluation.verdict} — ${report.evaluation.score}/100)`,
    report.evaluation.judgmentNote,
  ].join('\n');
}
