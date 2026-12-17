import { SocState } from '../soc/types';
import { formatCalendarDate, formatClockTime } from '../time/clock';
import { NpcState } from '../types';
import {
  CareerRankId,
  CareerSpecialization,
  CareerState,
  ConsequenceLogEntry,
  DepartmentReputation,
  HandoverRecord,
  InternalMessage,
  PerformanceDimensions,
  PerformanceReviewRecord,
  ShiftCalendarEntry,
} from './types';

export interface RankDefinition {
  id: CareerRankId;
  title: string;
  order: number;
  minAvgScore: number;
  minShifts: number;
  minPirReports: number;
  responsibilities: string;
}

export const CAREER_RANKS: readonly RankDefinition[] = [
  {
    id: 'soc_intern',
    title: 'SOC Intern / Trainee',
    order: 0,
    minAvgScore: 0,
    minShifts: 0,
    minPirReports: 0,
    responsibilities: 'Shadow Tier-1 triage and document initial evidence timelines.',
  },
  {
    id: 'junior_analyst',
    title: 'Junior SOC Analyst',
    order: 1,
    minAvgScore: 52,
    minShifts: 0,
    minPirReports: 0,
    responsibilities: 'Triage incoming alerts, verify maintenance windows, and escalate verified threats.',
  },
  {
    id: 'soc_analyst',
    title: 'SOC Analyst',
    order: 2,
    minAvgScore: 60,
    minShifts: 1,
    minPirReports: 1,
    responsibilities: 'Lead alert investigations, coordinate containment, and choose an operational specialty.',
  },
  {
    id: 'senior_analyst',
    title: 'Senior SOC Analyst',
    order: 3,
    minAvgScore: 68,
    minShifts: 2,
    minPirReports: 2,
    responsibilities: 'Own multi-stage incident response, author Post-Incident Reviews, and mentor night crew.',
  },
  {
    id: 'ir_specialist',
    title: 'Incident Response Lead',
    order: 4,
    minAvgScore: 76,
    minShifts: 4,
    minPirReports: 3,
    responsibilities: 'Direct cross-department containment and executive stakeholder communications.',
  },
  {
    id: 'soc_team_lead',
    title: 'SOC Team Lead',
    order: 5,
    minAvgScore: 83,
    minShifts: 6,
    minPirReports: 4,
    responsibilities: 'Shape shift coverage, quality standards, and Asterion security operations maturity.',
  },
  {
    id: 'soc_manager',
    title: 'SOC Manager',
    order: 6,
    minAvgScore: 87,
    minShifts: 8,
    minPirReports: 5,
    responsibilities: 'Direct shift staffing, team workload balance, quarterly SOC budgets, and SLA governance.',
  },
  {
    id: 'head_of_secops',
    title: 'Head of Security Operations',
    order: 7,
    minAvgScore: 91,
    minShifts: 10,
    minPirReports: 6,
    responsibilities: 'Align Detection Engineering, Threat Intel, DFIR, and Cloud SecOps under enterprise strategy.',
  },
  {
    id: 'director_of_cybersecurity',
    title: 'Director of Cybersecurity',
    order: 8,
    minAvgScore: 94,
    minShifts: 12,
    minPirReports: 7,
    responsibilities: 'Lead Asterion board security governance, major incident command, and multi-year resilience.',
  },
];

export interface SpecializationDefinition {
  id: CareerSpecialization;
  summary: string;
  focusBonusLabel: string;
}

export const CAREER_SPECIALIZATIONS: readonly SpecializationDefinition[] = [
  {
    id: 'SOC Operations',
    summary: 'High-signal queue discipline, crisp shift handovers, and false-positive noise reduction.',
    focusBonusLabel: '+Collaboration & Triage Judgment growth',
  },
  {
    id: 'Incident Response',
    summary: 'Rapid blast-radius assessment, surgical containment, and stakeholder bridge leadership.',
    focusBonusLabel: '+Response Appropriateness & Business Awareness growth',
  },
  {
    id: 'Threat Hunting',
    summary: 'Hypothesis-driven telemetry correlation across identity, DNS, and cloud audit trails.',
    focusBonusLabel: '+Evidence Handling & Triage Judgment growth',
  },
  {
    id: 'Digital Forensics',
    summary: 'Volatile memory capture, artifact timeline reconstruction, and root-cause verification.',
    focusBonusLabel: '+Evidence Handling & Documentation growth',
  },
  {
    id: 'Detection Engineering',
    summary: 'Turning post-incident lessons and misconfigurations into higher-confidence detections.',
    focusBonusLabel: '+Documentation & Evidence Handling growth',
  },
  {
    id: 'Threat Intelligence',
    summary: 'Tracking external campaigns, TTP mapping, and proactive IOC enrichment & blocking.',
    focusBonusLabel: '+Triage Judgment & Evidence Handling growth',
  },
  {
    id: 'Cloud Security',
    summary: 'Hardening IAM roles, OAuth grants, workload drift, and regional SaaS gateways.',
    focusBonusLabel: '+Response Appropriateness & Business Awareness growth',
  },
  {
    id: 'Vulnerability Management',
    summary: 'Prioritizing CVEs by asset exposure and coordinating low-disruption patch windows.',
    focusBonusLabel: '+Business Awareness & Documentation growth',
  },
  {
    id: 'GRC',
    summary: 'Compliance attestation, policy enforcement, and enterprise security risk governance.',
    focusBonusLabel: '+Documentation & Collaboration growth',
  },
];

export function clamp100(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function getRankDef(rankId: CareerRankId): RankDefinition {
  return CAREER_RANKS.find((r) => r.id === rankId) ?? CAREER_RANKS[1];
}

export function getNextRankDef(rankId: CareerRankId): RankDefinition | null {
  const cur = getRankDef(rankId);
  return CAREER_RANKS.find((r) => r.order === cur.order + 1) ?? null;
}

export function getAveragePerformance(dims: PerformanceDimensions): number {
  const vals = [
    dims.triageJudgment,
    dims.evidenceHandling,
    dims.responseAppropriateness,
    dims.documentation,
    dims.collaboration,
    dims.businessAwareness,
  ];
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}

export function buildInitialCalendar(): ShiftCalendarEntry[] {
  return [
    {
      id: 'cal-d1-shift',
      day: 1,
      startMinute: 22 * 60,
      endMinute: 6 * 60,
      title: 'Night Shift — SOC Operations Desk #01',
      kind: 'Assigned Shift',
      location: 'SOC Operations Floor',
      notes: 'Primary overnight monitoring with Marcus Vance (Desk #02) and Elena Park (until 01:30).',
      completed: false,
    },
    {
      id: 'cal-d1-chg219',
      day: 1,
      startMinute: 22 * 60 + 5,
      endMinute: 1 * 60 + 30,
      title: 'Change #CHG-219: VPN Failover Check',
      kind: 'Maintenance Window',
      location: 'Server & Evidence Vault',
      notes: 'Devon Reyes (IT Ops) running ASN failover test on AST-VPN-GW02.',
      completed: false,
    },
    {
      id: 'cal-d2-shift',
      day: 2,
      startMinute: 22 * 60,
      endMinute: 6 * 60,
      title: 'Night Shift — Escalation & Continuity',
      kind: 'Assigned Shift',
      location: 'SOC Operations Floor',
      notes: 'Follow up on prior-shift monitoring items and morning handover notes.',
      completed: false,
    },
    {
      id: 'cal-d2-review',
      day: 2,
      startMinute: 23 * 60,
      endMinute: 23 * 60 + 30,
      title: 'Check-In Performance Evaluation',
      kind: 'Performance Review',
      location: 'Briefing Room / Career Portal',
      notes: 'Elena Park reviews triage judgment, evidence quality, and handover clarity.',
      completed: false,
    },
    {
      id: 'cal-d3-shift',
      day: 3,
      startMinute: 22 * 60,
      endMinute: 6 * 60,
      title: 'Night Shift — Cloud & Identity Audit',
      kind: 'Assigned Shift',
      location: 'SOC Operations Floor',
      notes: 'Monitor regional sales endpoints and Finance payroll cycle.',
      completed: false,
    },
    {
      id: 'cal-d4-briefing',
      day: 4,
      startMinute: 22 * 60 + 30,
      endMinute: 23 * 60,
      title: 'Weekly Security Posture Briefing',
      kind: 'Briefing',
      location: 'Briefing Room',
      notes: 'Cross-team sync with IT Operations and Engineering leads.',
      completed: false,
    },
  ];
}

export function createInitialCareerState(playerName = 'Alex Mercer'): CareerState {
  const initialMessages: InternalMessage[] = [
    {
      id: 'MSG-101',
      simMinute: 0,
      day: 1,
      timestamp: '22:00',
      senderName: 'Elena Park',
      senderRole: 'Incident Response Lead',
      senderDepartment: 'Security Operations',
      npcId: 'npc_elena',
      category: 'Handover',
      subject: 'Welcome to Night Shift — Priority Handover Notes',
      body: `${playerName}, glad to have you on Desk #01 tonight. Evening team closed routine patch checks, leaving three active alerts in the queue. Note that Devon has #CHG-219 scheduled on AST-VPN-GW02 until 01:30 — verify evidence before isolating shared infrastructure. Ping me at Lead Desk #03 or reply here once you have reviewed the queue.`,
      read: false,
      replyOptions: [
        {
          id: 'ack_careful',
          label: 'Confirm queue review & #CHG-219 verification plan',
          replyBody:
            'Acknowledged, Elena. I will correlate telemetry around #CHG-219 before taking any containment action on shared gateways.',
          reputationChanges: { socColleagues: 3, leadership: 2 },
          npcTrustDelta: { npcId: 'npc_elena', delta: 4 },
          collaborationDelta: 3,
          businessDelta: 2,
          consequenceSummary: 'Elena noted your disciplined verification plan before touching shared VPN infrastructure.',
        },
        {
          id: 'ack_fast',
          label: 'Will isolate any suspicious host immediately',
          replyBody:
            'Copy that — I will lock down anything anomalous right away to keep risk near zero.',
          reputationChanges: { socColleagues: 1, businessUnits: -2 },
          npcTrustDelta: { npcId: 'npc_elena', delta: -1 },
          collaborationDelta: 1,
          businessDelta: -2,
          consequenceSummary: 'Elena cautioned against isolating production systems before verifying business impact.',
        },
      ],
    },
    {
      id: 'MSG-102',
      simMinute: 0,
      day: 1,
      timestamp: '22:00',
      senderName: 'Devon Reyes',
      senderRole: 'IT Systems Engineer',
      senderDepartment: 'IT Operations',
      npcId: 'npc_devon',
      category: 'Operations',
      subject: 'Heads-up: Scheduled VPN Failover Test (#CHG-219)',
      body: 'Hey night crew — I am heading to the Server Vault at 22:05 for #CHG-219 on AST-VPN-GW02. Expect a couple of synthetic ASN routing checks for user m.keller@asterion.local. Please do not take AST-VPN-GW02 offline unless you see non-change-window lateral activity.',
      read: false,
      replyOptions: [
        {
          id: 'devon_sync',
          label: 'Thanks for the heads-up — will tag #CHG-219 in notes',
          replyBody:
            'Appreciate the notice, Devon. I will inspect the ASN metadata and keep AST-VPN-GW02 online if it matches #CHG-219.',
          reputationChanges: { itOperations: 4, socColleagues: 1 },
          npcTrustDelta: { npcId: 'npc_devon', delta: 5 },
          collaborationDelta: 3,
          businessDelta: 3,
          consequenceSummary: 'IT Operations trust increased after coordinating change window #CHG-219.',
        },
        {
          id: 'devon_strict',
          label: 'Log full ticket hash in SOC comments for audit trail',
          replyBody:
            'Please attach the change ticket approval ID in case any downstream alerts correlate with your test.',
          reputationChanges: { itOperations: 2, leadership: 2 },
          npcTrustDelta: { npcId: 'npc_devon', delta: 2 },
          collaborationDelta: 2,
          consequenceSummary: 'Requested formal audit linkage for #CHG-219 from IT Operations.',
        },
      ],
    },
  ];

  return {
    rankId: 'junior_analyst',
    specialization: 'None',
    dimensions: {
      triageJudgment: 58,
      evidenceHandling: 56,
      responseAppropriateness: 58,
      documentation: 55,
      collaboration: 60,
      businessAwareness: 56,
    },
    reputation: {
      socColleagues: 62,
      itOperations: 55,
      engineering: 54,
      businessUnits: 52,
      leadership: 55,
    },
    messages: initialMessages,
    calendar: buildInitialCalendar(),
    reviews: [],
    handovers: [],
    consequenceLog: [
      {
        id: 'CON-1',
        day: 1,
        timestamp: '22:00',
        category: 'Career',
        summary: `${playerName} assigned to Junior SOC Analyst — Night Shift Desk #01.`,
        impactNote: 'Asterion Technologies security baseline active; #CHG-219 maintenance window scheduled.',
      },
    ],
    company: {
      name: 'Asterion Technologies',
      securityPosture: 64,
      stakeholderConfidence: 60,
      operationalDisruption: 8,
      alertNoiseLevel: 'Moderate',
      activeInitiative: 'Q4 Zero-Trust VPN & Endpoint Telemetry Baseline',
      employeeCount: 420,
      regionalOffices: 3,
    },
    triggeredStoryKeys: ['init_messages'],
    nextMessageSeq: 103,
    nextReviewSeq: 1,
    nextHandoverSeq: 1,
    nextConsequenceSeq: 2,
    lastEvaluatedShiftDay: 0,
  };
}

export function normalizeCareerState(
  raw: Partial<CareerState> | undefined,
  playerName = 'Alex Mercer',
): CareerState {
  const base = createInitialCareerState(playerName);
  if (!raw) return base;
  return {
    rankId: raw.rankId ?? base.rankId,
    specialization: raw.specialization ?? base.specialization,
    dimensions: { ...base.dimensions, ...(raw.dimensions ?? {}) },
    reputation: { ...base.reputation, ...(raw.reputation ?? {}) },
    messages: Array.isArray(raw.messages) ? raw.messages : base.messages,
    calendar: Array.isArray(raw.calendar) && raw.calendar.length > 0 ? raw.calendar : base.calendar,
    reviews: Array.isArray(raw.reviews) ? raw.reviews : [],
    handovers: Array.isArray(raw.handovers) ? raw.handovers : [],
    consequenceLog: Array.isArray(raw.consequenceLog) ? raw.consequenceLog : base.consequenceLog,
    company: { ...base.company, ...(raw.company ?? {}) },
    triggeredStoryKeys: Array.isArray(raw.triggeredStoryKeys)
      ? raw.triggeredStoryKeys
      : base.triggeredStoryKeys,
    nextMessageSeq: raw.nextMessageSeq ?? base.nextMessageSeq,
    nextReviewSeq: raw.nextReviewSeq ?? base.nextReviewSeq,
    nextHandoverSeq: raw.nextHandoverSeq ?? base.nextHandoverSeq,
    nextConsequenceSeq: raw.nextConsequenceSeq ?? base.nextConsequenceSeq,
    lastEvaluatedShiftDay: raw.lastEvaluatedShiftDay ?? 0,
  };
}

export function appendConsequence(
  career: CareerState,
  entry: Omit<ConsequenceLogEntry, 'id'>,
): CareerState {
  const item: ConsequenceLogEntry = {
    id: `CON-${career.nextConsequenceSeq}`,
    ...entry,
  };
  return {
    ...career,
    consequenceLog: [item, ...career.consequenceLog].slice(0, 60),
    nextConsequenceSeq: career.nextConsequenceSeq + 1,
  };
}

export function applyReputationDelta(
  rep: DepartmentReputation,
  delta: Partial<DepartmentReputation>,
): DepartmentReputation {
  return {
    socColleagues: clamp100(rep.socColleagues + (delta.socColleagues ?? 0)),
    itOperations: clamp100(rep.itOperations + (delta.itOperations ?? 0)),
    engineering: clamp100(rep.engineering + (delta.engineering ?? 0)),
    businessUnits: clamp100(rep.businessUnits + (delta.businessUnits ?? 0)),
    leadership: clamp100(rep.leadership + (delta.leadership ?? 0)),
  };
}

export function applyDimensionDelta(
  dims: PerformanceDimensions,
  delta: Partial<PerformanceDimensions>,
  specialization: CareerSpecialization,
): PerformanceDimensions {
  const specBoost = (field: keyof PerformanceDimensions): number => {
    const baseDelta = delta[field] ?? 0;
    if (baseDelta <= 0) return baseDelta;
    if (
      specialization === 'SOC Operations' &&
      (field === 'collaboration' || field === 'triageJudgment')
    ) {
      return baseDelta + 1;
    }
    if (
      specialization === 'Incident Response' &&
      (field === 'responseAppropriateness' || field === 'businessAwareness')
    ) {
      return baseDelta + 1;
    }
    if (
      specialization === 'Threat Hunting' &&
      (field === 'evidenceHandling' || field === 'triageJudgment')
    ) {
      return baseDelta + 1;
    }
    if (
      specialization === 'Digital Forensics' &&
      (field === 'evidenceHandling' || field === 'documentation')
    ) {
      return baseDelta + 1;
    }
    if (
      specialization === 'Detection Engineering' &&
      (field === 'documentation' || field === 'evidenceHandling')
    ) {
      return baseDelta + 1;
    }
    if (
      specialization === 'Threat Intelligence' &&
      (field === 'triageJudgment' || field === 'evidenceHandling')
    ) {
      return baseDelta + 1;
    }
    if (
      specialization === 'Cloud Security' &&
      (field === 'responseAppropriateness' || field === 'businessAwareness')
    ) {
      return baseDelta + 1;
    }
    if (
      specialization === 'Vulnerability Management' &&
      (field === 'businessAwareness' || field === 'documentation')
    ) {
      return baseDelta + 1;
    }
    if (
      specialization === 'GRC' &&
      (field === 'documentation' || field === 'collaboration')
    ) {
      return baseDelta + 1;
    }
    return baseDelta;
  };

  return {
    triageJudgment: clamp100(dims.triageJudgment + specBoost('triageJudgment')),
    evidenceHandling: clamp100(dims.evidenceHandling + specBoost('evidenceHandling')),
    responseAppropriateness: clamp100(
      dims.responseAppropriateness + specBoost('responseAppropriateness'),
    ),
    documentation: clamp100(dims.documentation + specBoost('documentation')),
    collaboration: clamp100(dims.collaboration + specBoost('collaboration')),
    businessAwareness: clamp100(dims.businessAwareness + specBoost('businessAwareness')),
  };
}

export function applyMessageReply(
  career: CareerState,
  npcs: NpcState[],
  messageId: string,
  choiceId: string,
  day: number,
  timestamp: string,
): {
  career: CareerState;
  npcs: NpcState[];
  replyOption?: CareerState['messages'][number]['replyOptions'][number];
} {
  const msg = career.messages.find((m) => m.id === messageId);
  if (!msg || msg.repliedChoiceId) return { career, npcs };
  const choice = msg.replyOptions.find((o) => o.id === choiceId);
  if (!choice) return { career, npcs };

  const messages = career.messages.map((m) =>
    m.id === messageId ? { ...m, read: true, repliedChoiceId: choiceId } : m,
  );

  const reputation = applyReputationDelta(career.reputation, choice.reputationChanges);
  const dimensions = applyDimensionDelta(
    career.dimensions,
    {
      collaboration: choice.collaborationDelta ?? 1,
      businessAwareness: choice.businessDelta ?? 0,
    },
    career.specialization,
  );

  let nextNpcs = npcs;
  if (choice.npcTrustDelta) {
    nextNpcs = npcs.map((n) =>
      n.id === choice.npcTrustDelta?.npcId
        ? { ...n, trust: clamp100(n.trust + choice.npcTrustDelta.delta) }
        : n,
    );
  }

  let nextCareer: CareerState = {
    ...career,
    messages,
    reputation,
    dimensions,
  };

  nextCareer = appendConsequence(nextCareer, {
    day,
    timestamp,
    category: 'Communication',
    summary: `Replied to ${msg.senderName} (${msg.subject})`,
    impactNote: choice.consequenceSummary,
  });

  return { career: nextCareer, npcs: nextNpcs, replyOption: choice };
}

export function evaluatePlayerPerformance(
  career: CareerState,
  soc: SocState,
  npcs: NpcState[],
  shiftsCompleted: number,
  day: number,
  timestamp: string,
): {
  career: CareerState;
  review: PerformanceReviewRecord;
  promotedTo?: CareerRankId;
} {
  const avgDims = getAveragePerformance(career.dimensions);
  const pirCount = soc.incidents.filter((i) => Boolean(i.report)).length;
  const closedAlerts = soc.alerts.filter((a) => a.status === 'Closed').length;
  const avgTrust = Math.round(
    npcs.reduce((acc, n) => acc + n.trust, 0) / Math.max(1, npcs.length),
  );
  const avgRep = Math.round(
    (career.reputation.socColleagues +
      career.reputation.itOperations +
      career.reputation.engineering +
      career.reputation.businessUnits +
      career.reputation.leadership) /
      5,
  );

  const overallScore = clamp100(
    avgDims * 0.62 + avgRep * 0.2 + avgTrust * 0.1 + Math.min(10, pirCount * 4 + closedAlerts),
  );

  const verdict: PerformanceReviewRecord['verdict'] =
    overallScore >= 76
      ? 'Exceeds Expectations'
      : overallScore >= 58
        ? 'Meets Expectations'
        : 'Needs Coaching';

  const nextRank = getNextRankDef(career.rankId);
  let promotedTo: CareerRankId | undefined;
  let nextRankId = career.rankId;
  if (
    nextRank &&
    overallScore >= nextRank.minAvgScore &&
    shiftsCompleted >= nextRank.minShifts &&
    pirCount >= nextRank.minPirReports
  ) {
    promotedTo = nextRank.id;
    nextRankId = nextRank.id;
  }

  const strengths: string[] = [];
  const growthAreas: string[] = [];
  if (career.dimensions.triageJudgment >= 62) {
    strengths.push('Consistent alert classification under uncertainty');
  } else {
    growthAreas.push('Verify baseline & maintenance context before escalating alerts');
  }
  if (career.dimensions.evidenceHandling >= 62) {
    strengths.push('Strong evidence pinning and hypothesis logging');
  } else {
    growthAreas.push('Pin supporting telemetry events and test hypotheses in Investigations');
  }
  if (career.dimensions.businessAwareness >= 60) {
    strengths.push('Measured containment mindful of downstream business dependencies');
  } else {
    growthAreas.push('Assess blast radius and notify business owners prior to isolation');
  }
  if (career.dimensions.documentation >= 62) {
    strengths.push('Clear Post-Incident Reviews and handover documentation');
  } else {
    growthAreas.push('Complete Post-Incident Reviews and handover notes before shift end');
  }

  const review: PerformanceReviewRecord = {
    id: `REV-${career.nextReviewSeq}`,
    day,
    dateLabel: formatCalendarDate(day),
    reviewer: 'Elena Park · Incident Response Lead',
    rankAtReview: career.rankId,
    overallScore,
    verdict,
    promotedTo,
    strengths,
    growthAreas,
    summary: promotedTo
      ? `Overall score ${overallScore}/100 (${verdict}). Approved for promotion to ${getRankDef(promotedTo).title}.`
      : `Overall score ${overallScore}/100 (${verdict}). ${
          nextRank
            ? `Next rank (${nextRank.title}) requires ${nextRank.minAvgScore}+ review score, ${nextRank.minShifts} completed shift(s), and ${nextRank.minPirReports} PIR report(s).`
            : 'Highest operational tier achieved.'
        }`,
  };

  let nextCareer: CareerState = {
    ...career,
    rankId: nextRankId,
    reviews: [review, ...career.reviews],
    nextReviewSeq: career.nextReviewSeq + 1,
    lastEvaluatedShiftDay: day,
    calendar: career.calendar.map((c) =>
      c.kind === 'Performance Review' && c.day <= day ? { ...c, completed: true } : c,
    ),
    reputation: applyReputationDelta(career.reputation, {
      leadership: verdict === 'Exceeds Expectations' ? 4 : verdict === 'Meets Expectations' ? 2 : -1,
    }),
  };

  nextCareer = appendConsequence(nextCareer, {
    day,
    timestamp,
    category: 'Career',
    summary: promotedTo
      ? `Promoted to ${getRankDef(promotedTo).title} (${overallScore}/100)`
      : `Performance Review completed (${verdict} · ${overallScore}/100)`,
    impactNote: review.summary,
  });

  return { career: nextCareer, review, promotedTo };
}

export function applyShiftHandover(
  career: CareerState,
  soc: SocState,
  npcs: NpcState[],
  playerName: string,
  day: number,
  timestamp: string,
  summaryNote: string,
): {
  career: CareerState;
  npcs: NpcState[];
  handover: HandoverRecord;
} {
  const openAlertsCount = soc.alerts.filter((a) => a.status !== 'Closed').length;
  const openIncidentsCount = soc.incidents.filter((i) => i.status !== 'Closed').length;
  const cleanNote = summaryNote.trim();

  const qualityVerdict: HandoverRecord['qualityVerdict'] =
    cleanNote.length >= 45 && openIncidentsCount <= 2
      ? 'Thorough'
      : cleanNote.length >= 16
        ? 'Adequate'
        : 'Brief';

  const handover: HandoverRecord = {
    id: `HND-${career.nextHandoverSeq}`,
    day,
    timestamp,
    author: playerName,
    incomingLead: 'Priya Nair · Day Shift Analyst',
    openAlertsCount,
    openIncidentsCount,
    summaryNote:
      cleanNote ||
      `Routine handover submitted with ${openAlertsCount} open alerts and ${openIncidentsCount} active incidents.`,
    qualityVerdict,
  };

  const docBoost = qualityVerdict === 'Thorough' ? 4 : qualityVerdict === 'Adequate' ? 2 : 0;
  const colBoost = qualityVerdict === 'Thorough' ? 3 : 1;

  const nextCalendar = career.calendar.map((entry) =>
    entry.day === day && entry.kind === 'Assigned Shift'
      ? { ...entry, completed: true }
      : entry,
  );

  // Add incoming morning crew acknowledgement message
  const nextMsgId = `MSG-${career.nextMessageSeq}`;
  const replyMessage: InternalMessage = {
    id: nextMsgId,
    simMinute: day * 1440,
    day: day + 1,
    timestamp: '06:15',
    senderName: 'Priya Nair',
    senderRole: 'Day Shift SOC Analyst',
    senderDepartment: 'Security Operations',
    npcId: 'npc_priya',
    category: 'Handover',
    subject: `Day ${day}→${day + 1} Handover Received (${qualityVerdict})`,
    body:
      qualityVerdict === 'Thorough'
        ? `Thanks ${playerName} — your handover notes on ${openAlertsCount} open alert(s) and ${openIncidentsCount} incident(s) saved morning crew at least 30 minutes of re-triage. Have a restful off-shift.`
        : `Got your shift handover (${openAlertsCount} open alerts, ${openIncidentsCount} active incidents). Adding fuller context next time will help morning triage faster.`,
    read: false,
    replyOptions: [],
  };

  const nextNpcs = npcs.map((n) =>
    n.id === 'npc_priya' || n.id === 'npc_marcus'
      ? {
          ...n,
          trust: clamp100(n.trust + (qualityVerdict === 'Thorough' ? 3 : 1)),
        }
      : n,
  );

  let nextCareer: CareerState = {
    ...career,
    dimensions: applyDimensionDelta(
      career.dimensions,
      { documentation: docBoost, collaboration: colBoost },
      career.specialization,
    ),
    reputation: applyReputationDelta(career.reputation, {
      socColleagues: qualityVerdict === 'Thorough' ? 3 : 1,
      leadership: qualityVerdict === 'Thorough' ? 2 : 0,
    }),
    handovers: [handover, ...career.handovers],
    calendar: nextCalendar,
    messages: [replyMessage, ...career.messages].slice(0, 40),
    company: {
      ...career.company,
      securityPosture: clamp100(
        career.company.securityPosture + (openIncidentsCount === 0 ? 2 : 0),
      ),
      stakeholderConfidence: clamp100(
        career.company.stakeholderConfidence + (qualityVerdict === 'Thorough' ? 2 : 0),
      ),
    },
    nextHandoverSeq: career.nextHandoverSeq + 1,
    nextMessageSeq: career.nextMessageSeq + 1,
  };

  nextCareer = appendConsequence(nextCareer, {
    day,
    timestamp,
    category: 'Handover',
    summary: `Completed Shift #${day} handover (${qualityVerdict})`,
    impactNote: `Handed over ${openAlertsCount} open alert(s) and ${openIncidentsCount} active incident(s) to Priya Nair.`,
  });

  return { career: nextCareer, npcs: nextNpcs, handover };
}

export function stepCareerSimulation(
  career: CareerState,
  soc: SocState,
  totalSimMinutes: number,
  day: number,
  minuteOfDay: number,
): { career: CareerState; newMessages: InternalMessage[] } {
  const newMessages: InternalMessage[] = [];
  let next = career;
  const triggered = new Set(next.triggeredStoryKeys);
  const ts = formatClockTime(minuteOfDay);

  // Story beat 1: At 22:35 on Day 1, Finance stakeholder checks in if Finance workstation/alerts are active
  if (totalSimMinutes >= 35 && !triggered.has('story_finance_checkin')) {
    triggered.add('story_finance_checkin');
    const msg: InternalMessage = {
      id: `MSG-${next.nextMessageSeq}`,
      simMinute: totalSimMinutes,
      day,
      timestamp: ts,
      senderName: 'Claire Novak',
      senderRole: 'Finance Operations Manager',
      senderDepartment: 'Finance',
      category: 'Stakeholder',
      subject: 'Payroll Batch Close & Workstation AST-FIN-WK14',
      body: 'Hi Security — we have an automated payroll reconciliation run queued tonight. Please coordinate with us before isolating Finance endpoints unless there is confirmed malicious execution.',
      read: false,
      relatedAlertId: soc.alerts.find((a) => a.assetId === 'AST-FIN-WK14')?.id,
      replyOptions: [
        {
          id: 'finance_reassure',
          label: 'Confirm evidence-first protocol & direct notice',
          replyBody:
            'Understood, Claire. We will review process/DNS evidence thoroughly and notify Finance before disrupting AST-FIN-WK14.',
          reputationChanges: { businessUnits: 4, leadership: 1 },
          businessDelta: 3,
          collaborationDelta: 2,
          consequenceSummary: 'Finance Operations appreciated proactive communication before payroll run.',
        },
        {
          id: 'finance_policy',
          label: 'Security containment overrides payroll schedule if needed',
          replyBody:
            'If endpoint telemetry confirms active credential risk, policy requires immediate isolation regardless of batch windows.',
          reputationChanges: { businessUnits: -3, leadership: 1 },
          businessDelta: -1,
          consequenceSummary: 'Finance noted strict security-first stance; stakeholder patience reduced.',
        },
      ],
    };
    newMessages.push(msg);
    next = {
      ...next,
      messages: [msg, ...next.messages].slice(0, 40),
      nextMessageSeq: next.nextMessageSeq + 1,
    };
  }

  // Story beat 2: When an asset is isolated, trigger IT/Stakeholder feedback if not yet triggered for that asset
  for (const assetId of soc.isolatedAssetIds) {
    const key = `isolated_msg_${assetId}`;
    if (!triggered.has(key)) {
      triggered.add(key);
      const asset = soc.assets.find((a) => a.id === assetId);
      const isSharedInfra =
        asset && (asset.criticality === 'Mission Critical' || asset.criticality === 'High');
      const msg: InternalMessage = {
        id: `MSG-${next.nextMessageSeq}`,
        simMinute: totalSimMinutes,
        day,
        timestamp: ts,
        senderName: isSharedInfra ? 'Soren Lindqvist' : 'Devon Reyes',
        senderRole: isSharedInfra ? 'VP of Infrastructure' : 'IT Systems Engineer',
        senderDepartment: isSharedInfra ? 'Engineering' : 'IT Operations',
        npcId: isSharedInfra ? undefined : 'npc_devon',
        category: 'Incident',
        subject: `Containment Impact Notice: ${assetId} Isolated`,
        body: isSharedInfra
          ? `${assetId} (${asset?.department}) was just isolated from the network. Downstream services are reporting degraded reachability. Please confirm whether forensic evidence justified taking a ${asset?.criticality} asset offline.`
          : `Saw ${assetId} move to Isolated status. Let IT Operations know when containment is verified so we can help with clean recovery.`,
        read: false,
        replyOptions: [
          {
            id: 'iso_brief',
            label: 'Share evidence summary & recovery ETA',
            replyBody:
              'Confirmed — isolation is temporary while we preserve volatile evidence and validate eradication. Will restore service via Recovery workflow shortly.',
            reputationChanges: isSharedInfra
              ? { engineering: 3, leadership: 2 }
              : { itOperations: 3 },
            collaborationDelta: 2,
            businessDelta: 2,
            consequenceSummary: `Provided clear containment rationale to ${isSharedInfra ? 'Engineering' : 'IT Operations'} for ${assetId}.`,
          },
        ],
      };
      newMessages.push(msg);
      next = {
        ...next,
        messages: [msg, ...next.messages].slice(0, 40),
        nextMessageSeq: next.nextMessageSeq + 1,
      };
    }
  }

  // Story beat 3: Day 2 milestone message from CISO / Security Director
  if (day >= 2 && !triggered.has('story_day2_director')) {
    triggered.add('story_day2_director');
    const msg: InternalMessage = {
      id: `MSG-${next.nextMessageSeq}`,
      simMinute: totalSimMinutes,
      day,
      timestamp: ts,
      senderName: 'Nadia Okafor',
      senderRole: 'Director of Cybersecurity',
      senderDepartment: 'Security Leadership',
      category: 'Review',
      subject: 'Day 2 Operations & Specialization Readiness',
      body: 'Thank you for covering the overnight watch. As you complete incidents and Post-Incident Reviews, Elena Park will run your check-in evaluation in the Career & Reviews tab. Once promoted to SOC Analyst, choose a focus track that matches how you want to grow at Asterion.',
      read: false,
      replyOptions: [],
    };
    newMessages.push(msg);
    next = {
      ...next,
      messages: [msg, ...next.messages].slice(0, 40),
      nextMessageSeq: next.nextMessageSeq + 1,
    };
  }

  if (triggered.size !== next.triggeredStoryKeys.length) {
    next = {
      ...next,
      triggeredStoryKeys: Array.from(triggered),
    };
  }

  return { career: next, newMessages };
}
