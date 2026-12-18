import {
  appendConsequence,
  applyDimensionDelta,
  applyReputationDelta,
  clamp100,
  createInitialCareerState,
} from '../career/careerSimulation';
import { CareerState } from '../career/types';
import { createInitialOperationsState } from '../operations/operationsSimulation';
import { OperationsState } from '../operations/types';
import { mulberry32, pruneSocState } from '../soc/socSimulation';
import { SocAlert, SocState, TelemetryEvent } from '../soc/types';
import { createInitialSpecializationsState } from '../specializations/specializationsSimulation';
import { SpecializationsState } from '../specializations/types';
import {
  EndgameState,
  EnterpriseStrategyCharter,
  GovernanceBriefingRecord,
  GovernancePostureChoice,
  SocManagementPolicy,
} from './types';

export function createInitialStrategyCharters(): EnterpriseStrategyCharter[] {
  return [
    {
      id: 'STR-01',
      title: 'Zero-Trust Identity & Conditional Access Charter',
      pillar: 'Zero Trust',
      description:
        'Mandate FIDO2 hardware keys, device posture checks, and strict OAuth publisher allowlisting across all Asterion business units.',
      minLeadershipRep: 55,
      status: 'Draft',
      postureBonus: 6,
      confidenceBonus: 5,
      operationalBenefit: '+6 Security Posture, +5 Stakeholder Confidence, +4 Leadership Trust',
    },
    {
      id: 'STR-02',
      title: 'Automated Containment & SOAR Playbook Governance',
      pillar: 'Automation',
      description:
        'Standardize peer-reviewed containment guardrails so Tier-1 alerts auto-enrich without risking shared production outages.',
      minLeadershipRep: 62,
      status: 'Draft',
      postureBonus: 5,
      confidenceBonus: 4,
      operationalBenefit: '+5 Security Posture, lowers enterprise alert noise to Low',
    },
    {
      id: 'STR-03',
      title: 'Multi-Region Disaster & Major Incident Resilience',
      pillar: 'Resilience',
      description:
        'Establish board-tested tabletop exercises, immutable vault recovery SLAs, and cross-office 24/7 watch continuity.',
      minLeadershipRep: 68,
      status: 'Draft',
      postureBonus: 7,
      confidenceBonus: 6,
      operationalBenefit: '+7 Security Posture, +6 Stakeholder Confidence, clears disruption',
    },
  ];
}

export function createInitialEndgameState(ngPlusCycle = 0): EndgameState {
  return {
    managementPolicy: {
      coverageStrategy: 'Balanced Watch',
      slaTargetMinutes: 30,
      autoDedupEnabled: false,
      delegatedSignOffThreshold: 'Lead Approval',
    },
    strategies: createInitialStrategyCharters(),
    governanceBriefings: [],
    endlessModeEnabled: false,
    endlessWaveCount: 0,
    lastEndlessWaveMinute: 0,
    ngPlusCycle,
    nextGovernanceSeq: 1,
  };
}

export function normalizeEndgameState(raw: Partial<EndgameState> | undefined): EndgameState {
  const base = createInitialEndgameState();
  if (!raw) return base;
  return {
    managementPolicy: { ...base.managementPolicy, ...(raw.managementPolicy ?? {}) },
    strategies:
      Array.isArray(raw.strategies) && raw.strategies.length > 0
        ? raw.strategies
        : base.strategies,
    governanceBriefings: Array.isArray(raw.governanceBriefings) ? raw.governanceBriefings : [],
    endlessModeEnabled: raw.endlessModeEnabled ?? false,
    endlessWaveCount: raw.endlessWaveCount ?? 0,
    lastEndlessWaveMinute: raw.lastEndlessWaveMinute ?? 0,
    ngPlusCycle: raw.ngPlusCycle ?? 0,
    nextGovernanceSeq: raw.nextGovernanceSeq ?? 1,
  };
}

export function updateSocManagementPolicy(
  endgame: EndgameState,
  ops: OperationsState,
  career: CareerState,
  patch: Partial<SocManagementPolicy>,
  day: number,
  timestamp: string,
): {
  endgame: EndgameState;
  ops: OperationsState;
  career: CareerState;
} {
  const nextPolicy: SocManagementPolicy = { ...endgame.managementPolicy, ...patch };
  let nextOps = ops;
  let nextCareer = career;

  if (patch.coverageStrategy && patch.coverageStrategy !== endgame.managementPolicy.coverageStrategy) {
    const workloadDelta =
      patch.coverageStrategy === 'Surge Containment'
        ? 6
        : patch.coverageStrategy === 'Balanced Watch'
          ? -4
          : 2;
    const moraleDelta = patch.coverageStrategy === 'Balanced Watch' ? 3 : -1;
    nextOps = {
      ...nextOps,
      teamProfiles: nextOps.teamProfiles.map((tp) => ({
        ...tp,
        workload: clamp100(tp.workload + workloadDelta),
        morale: clamp100(tp.morale + moraleDelta),
      })),
    };
    nextCareer = appendConsequence(nextCareer, {
      day,
      timestamp,
      category: 'Operations',
      summary: `Updated SOC Coverage Strategy to ${patch.coverageStrategy}`,
      impactNote:
        patch.coverageStrategy === 'Surge Containment'
          ? 'Faster incident containment response; higher team watch workload.'
          : patch.coverageStrategy === 'Proactive Hunting'
            ? 'Prioritizes proactive threat sweeps across overnight shifts.'
            : 'Stabilized team workload and shift morale balance.',
    });
  }

  if (typeof patch.autoDedupEnabled === 'boolean' && patch.autoDedupEnabled) {
    nextCareer = {
      ...nextCareer,
      company: {
        ...nextCareer.company,
        alertNoiseLevel: 'Low',
      },
    };
  }

  return {
    endgame: { ...endgame, managementPolicy: nextPolicy },
    ops: nextOps,
    career: nextCareer,
  };
}

export function adoptEnterpriseStrategyCharter(
  endgame: EndgameState,
  career: CareerState,
  strategyId: string,
  day: number,
  timestamp: string,
): {
  endgame: EndgameState;
  career: CareerState;
  error?: string;
} {
  const strat = endgame.strategies.find((s) => s.id === strategyId);
  if (!strat) return { endgame, career, error: 'Strategy charter not found.' };
  if (strat.status === 'Adopted') {
    return { endgame, career, error: `${strat.id} is already adopted.` };
  }
  if (career.reputation.leadership < strat.minLeadershipRep) {
    return {
      endgame,
      career,
      error: `Requires Leadership Reputation ${strat.minLeadershipRep}+ (currently ${career.reputation.leadership}).`,
    };
  }

  const strategies = endgame.strategies.map((s) =>
    s.id === strategyId ? { ...s, status: 'Adopted' as const } : s,
  );

  let nextCareer: CareerState = {
    ...career,
    dimensions: applyDimensionDelta(
      career.dimensions,
      { businessAwareness: 3, collaboration: 2 },
      career.specialization,
    ),
    reputation: applyReputationDelta(career.reputation, {
      leadership: 4,
      engineering: 2,
      businessUnits: 2,
    }),
    company: {
      ...career.company,
      securityPosture: clamp100(career.company.securityPosture + strat.postureBonus),
      stakeholderConfidence: clamp100(
        career.company.stakeholderConfidence + strat.confidenceBonus,
      ),
      operationalDisruption:
        strat.pillar === 'Resilience'
          ? Math.max(0, career.company.operationalDisruption - 4)
          : career.company.operationalDisruption,
      alertNoiseLevel: strat.pillar === 'Automation' ? 'Low' : career.company.alertNoiseLevel,
      activeInitiative: strat.title,
    },
  };
  nextCareer = appendConsequence(nextCareer, {
    day,
    timestamp,
    category: 'Career',
    summary: `Adopted Enterprise Strategy ${strat.id}: ${strat.title}`,
    impactNote: strat.operationalBenefit,
  });

  return {
    endgame: { ...endgame, strategies },
    career: nextCareer,
  };
}

export function issueMajorGovernanceBriefing(
  endgame: EndgameState,
  soc: SocState,
  career: CareerState,
  incidentRef: string,
  postureChoice: GovernancePostureChoice,
  executiveSummary: string,
  day: number,
  timestamp: string,
): {
  endgame: EndgameState;
  career: CareerState;
} {
  const cleanSummary =
    executiveSummary.trim() ||
    `Issued ${postureChoice} directive for ${incidentRef || 'Enterprise Watch'}.`;

  let repDelta: Partial<CareerState['reputation']> = { leadership: 3 };
  let confidenceDelta = 3;
  let disruptionDelta = 0;

  if (postureChoice === 'Targeted Engineering Containment') {
    repDelta = { engineering: 3, itOperations: 2, leadership: 2 };
    confidenceDelta = 3;
    disruptionDelta = -1;
  } else if (postureChoice === 'Executive War Room & Client Advisory') {
    repDelta = { leadership: 4, businessUnits: 3 };
    confidenceDelta = 5;
    disruptionDelta = 2;
  } else {
    repDelta = { leadership: 3, socColleagues: 2 };
    confidenceDelta = 4;
  }

  const record: GovernanceBriefingRecord = {
    id: `GOV-${endgame.nextGovernanceSeq}`,
    day,
    timestamp,
    incidentRef: incidentRef || 'Enterprise Readiness',
    postureChoice,
    executiveSummary: cleanSummary,
    impactNote: `Aligned ${soc.incidents.length} tracked incident(s) under ${postureChoice}.`,
  };

  let nextCareer: CareerState = {
    ...career,
    dimensions: applyDimensionDelta(
      career.dimensions,
      { businessAwareness: 2, documentation: 2 },
      career.specialization,
    ),
    reputation: applyReputationDelta(career.reputation, repDelta),
    company: {
      ...career.company,
      stakeholderConfidence: clamp100(career.company.stakeholderConfidence + confidenceDelta),
      operationalDisruption: clamp100(career.company.operationalDisruption + disruptionDelta),
    },
  };
  nextCareer = appendConsequence(nextCareer, {
    day,
    timestamp,
    category: 'Communication',
    summary: `Major Governance Directive ${record.id}: ${postureChoice}`,
    impactNote: cleanSummary,
  });

  return {
    endgame: {
      ...endgame,
      governanceBriefings: [record, ...endgame.governanceBriefings].slice(0, 30),
      nextGovernanceSeq: endgame.nextGovernanceSeq + 1,
    },
    career: nextCareer,
  };
}

const ENDLESS_SCENARIO_POOL = [
  {
    title: 'Cross-Region API Token Replay on Production Analytics Gateway',
    source: 'Cloud Audit' as const,
    category: 'CloudAPI' as const,
    severity: 'High' as const,
    summary: 'Burst bearer-token calls originated outside expected regional egress CIDRs.',
    recommendedAction: 'Verify OAuth token owner, revoke anomalous sessions, and check Cloud SecOps.',
  },
  {
    title: 'Unsigned Scheduled Task Creation on Finance Workstation',
    source: 'Endpoint EDR' as const,
    category: 'Process' as const,
    severity: 'High' as const,
    summary: 'schtasks.exe registered an encrypted payload launch outside IT change tickets.',
    recommendedAction: 'Pin Endpoint EDR process tree, isolate endpoint if unverified, and preserve dump.',
  },
  {
    title: 'Targeted Vendor Spearphish With OAuth Consent Redirect',
    source: 'Email Security' as const,
    category: 'Email' as const,
    severity: 'Medium' as const,
    summary: 'Spoofed supplier portal requested Mail.Read permission from Treasury staff.',
    recommendedAction: 'Quarantine message, block sender domain indicator, and brief Finance contact.',
  },
];

export function generateEndlessOperationsWave(
  endgame: EndgameState,
  soc: SocState,
  totalSimMinutes: number,
  timestamp: string,
  seed: number,
  currentShiftIndex?: number,
): {
  endgame: EndgameState;
  soc: SocState;
  generatedAlert: SocAlert;
} {
  const rand = mulberry32(seed + endgame.endlessWaveCount * 97 + totalSimMinutes);
  const template = ENDLESS_SCENARIO_POOL[endgame.endlessWaveCount % ENDLESS_SCENARIO_POOL.length];
  const asset =
    soc.assets[Math.floor(rand() * soc.assets.length)] ?? soc.assets[0];
  const eventId = `EVT-${soc.nextEventSeq}`;
  const alertId = `ALRT-${soc.nextAlertSeq}`;
  const corrId = `CORR-ENDLESS-${endgame.endlessWaveCount + 1}`;

  const evt: TelemetryEvent = {
    id: eventId,
    simMinute: totalSimMinutes,
    timestamp,
    source: template.source,
    category: template.category,
    assetId: asset.id,
    userRef: endgame.endlessWaveCount % 2 === 0 ? 'claire.vance' : 'samir.patel',
    summary: `${template.summary} (${asset.id})`,
    metadata: {
      endlessWave: String(endgame.endlessWaveCount + 1),
      ngPlusCycle: String(endgame.ngPlusCycle),
      asset: asset.id,
    },
    correlationId: corrId,
    reliability: 'High',
  };

  const alert: SocAlert = {
    id: alertId,
    createdSimMinute: totalSimMinutes,
    timestamp,
    title: template.title,
    source: template.source,
    assetId: asset.id,
    assetName: asset.hostname,
    userRef: evt.userRef,
    severity: template.severity,
    confidence: 82,
    businessImpact: `${asset.criticality} — Endless Operations incident wave on ${asset.department}.`,
    detectionRationale: 'Continuous Operations monitor escalated anomalous multi-shift pattern.',
    summary: `${template.summary} Detected on ${asset.id}.`,
    recommendedAction: template.recommendedAction,
    correlationId: corrId,
    relatedEventIds: [eventId],
    pinnedEvidenceIds: [],
    status: 'New',
    classification: 'Unclassified',
    owner: 'Unassigned',
    analystNote: '',
    guidedSteps: [
      {
        id: 'gs-1',
        label: 'Inspect Endless Operations telemetry & asset criticality',
        hint: 'Check Asset Registry dependencies before isolating shared hosts.',
        completed: false,
      },
      {
        id: 'gs-2',
        label: 'Correlate, contain, or delegate alert cleanly',
        hint: 'Use Team delegation or escalate into Incident workflow.',
        completed: false,
      },
    ],
    timeline: [
      {
        timestamp,
        actor: 'Endless Ops Engine',
        action: `Generated Wave #${endgame.endlessWaveCount + 1} (${alertId})`,
      },
    ],
    hypotheses: [],
  };

  const nextSoc = pruneSocState(
    {
      ...soc,
      events: [evt, ...soc.events],
      alerts: [alert, ...soc.alerts],
      nextEventSeq: soc.nextEventSeq + 1,
      nextAlertSeq: soc.nextAlertSeq + 1,
    },
    currentShiftIndex,
  );

  return {
    endgame: {
      ...endgame,
      endlessWaveCount: endgame.endlessWaveCount + 1,
      lastEndlessWaveMinute: totalSimMinutes,
    },
    soc: nextSoc,
    generatedAlert: alert,
  };
}

export function stepEndgameSimulation(
  endgame: EndgameState,
  soc: SocState,
  totalSimMinutes: number,
  timestamp: string,
  seed: number,
  currentShiftIndex?: number,
): {
  endgame: EndgameState;
  soc: SocState;
  generatedAlert?: SocAlert;
} {
  if (!endgame.endlessModeEnabled) {
    return { endgame, soc };
  }
  const intervalMinutes = endgame.ngPlusCycle > 0 ? 35 : 45;
  if (totalSimMinutes - endgame.lastEndlessWaveMinute < intervalMinutes) {
    return { endgame, soc };
  }
  // Keep alert backlog manageable
  if (soc.alerts.filter((a) => a.status !== 'Closed').length >= 10) {
    return { endgame, soc };
  }
  const res = generateEndlessOperationsWave(
    endgame,
    soc,
    totalSimMinutes,
    timestamp,
    seed,
    currentShiftIndex,
  );
  return { endgame: res.endgame, soc: res.soc, generatedAlert: res.generatedAlert };
}

export interface NewGamePlusBundle {
  career: CareerState;
  operations: OperationsState;
  specializations: SpecializationsState;
  endgame: EndgameState;
}

export function createNewGamePlusCarryover(
  playerName: string,
  previousCareer: CareerState,
  previousSpecs: SpecializationsState,
  previousEndgame: EndgameState,
): NewGamePlusBundle {
  const nextCycle = previousEndgame.ngPlusCycle + 1;
  const baseCareer = createInitialCareerState(playerName);
  const career: CareerState = {
    ...baseCareer,
    specialization: previousCareer.specialization,
    dimensions: {
      triageJudgment: clamp100(baseCareer.dimensions.triageJudgment + 6),
      evidenceHandling: clamp100(baseCareer.dimensions.evidenceHandling + 6),
      responseAppropriateness: clamp100(baseCareer.dimensions.responseAppropriateness + 5),
      documentation: clamp100(baseCareer.dimensions.documentation + 5),
      collaboration: clamp100(baseCareer.dimensions.collaboration + 5),
      businessAwareness: clamp100(baseCareer.dimensions.businessAwareness + 5),
    },
    company: {
      ...baseCareer.company,
      employeeCount: baseCareer.company.employeeCount + 60 * nextCycle,
      regionalOffices: baseCareer.company.regionalOffices + 1,
      activeInitiative: `New Game+ Cycle ${nextCycle} — Hardened Multi-Office Defense`,
    },
    consequenceLog: [
      {
        id: 'CON-1',
        day: 1,
        timestamp: '22:00',
        category: 'Career',
        summary: `Started New Game+ (Veteran Cycle #${nextCycle}) as ${playerName}`,
        impactNote: `Carried forward ${previousSpecs.specialistPoints} Specialist Pts and ${previousCareer.specialization} mastery into an expanded enterprise watch.`,
      },
    ],
  };

  const baseOps = createInitialOperationsState();
  const operations: OperationsState = {
    ...baseOps,
    budget: {
      ...baseOps.budget,
      quarterlyTotalK: baseOps.budget.quarterlyTotalK + 20 * nextCycle,
    },
  };

  const baseSpecs = createInitialSpecializationsState();
  const specializations: SpecializationsState = {
    ...baseSpecs,
    specialistPoints: Math.round(previousSpecs.specialistPoints * 0.5),
  };

  const endgame = createInitialEndgameState(nextCycle);

  return { career, operations, specializations, endgame };
}
