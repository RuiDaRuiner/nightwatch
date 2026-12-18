import { applyNpcTrustDelta } from '../npc/npcSimulation';
import { SocState } from '../soc/types';
import { formatCalendarDate, formatClockTime } from '../time/clock';
import { DEFAULT_RETENTION_LIMITS, NpcState, RetentionLimits } from '../types';
import { CareerRankId, CareerSpecialization, CareerState, ConsequenceLogEntry, DepartmentReputation, HandoverRecord, InternalMessage, LegacyCareerRankId, PerformanceDimensions, PerformanceReviewRecord, ShiftCalendarEntry } from './types';

export interface RankDefinition {
  id: CareerRankId;
  title: string;
  order: number;
  minAvgScore: number;
  minShifts: number;
  guaranteedCeilingShift: number;
  minPirReports: number;
  responsibilities: string;
}

export const CAREER_RANKS: readonly RankDefinition[] = [
  {
    id: 'soc_intern',
    title: 'SOC Intern',
    order: 0,
    minAvgScore: 0,
    minShifts: 0,
    guaranteedCeilingShift: 0,
    minPirReports: 0,
    responsibilities:
      'Triage routine alerts, verify baselines & Service Desk tickets, and request Senior Sign-Off for containment.',
  },
  {
    id: 'junior_analyst',
    title: 'Junior SOC Analyst',
    order: 1,
    minAvgScore: 54,
    minShifts: 2,
    guaranteedCeilingShift: 3,
    minPirReports: 0,
    responsibilities:
      'Execute solo containment and action rollback, own alerts end-to-end, and author concise incident wrap-ups.',
  },
  {
    id: 'soc_analyst',
    title: 'SOC Analyst',
    order: 2,
    minAvgScore: 62,
    minShifts: 4,
    guaranteedCeilingShift: 6,
    minPirReports: 1,
    responsibilities:
      'Correlate multi-alert cases, delegate secondary checks to on-duty coworkers, and tune noisy detection rules.',
  },
  {
    id: 'senior_analyst',
    title: 'Senior SOC Analyst',
    order: 3,
    minAvgScore: 70,
    minShifts: 7,
    guaranteedCeilingShift: 9,
    minPirReports: 2,
    responsibilities:
      'Run multi-day threat hunts, sign off service recovery independently, mentor crew, and issue executive advisories.',
  },
  {
    id: 'night_watch_lead',
    title: 'Night Watch Lead',
    order: 4,
    minAvgScore: 76,
    minShifts: 11,
    guaranteedCeilingShift: 13,
    minPirReports: 3,
    responsibilities:
      'Approve overnight maintenance windows, steer active security upgrades, and lead Endless Night Watch operations.',
  },
];

export function mapLegacyRankId(rawRank: string | undefined): CareerRankId {
  switch (rawRank as LegacyCareerRankId | undefined) {
    case 'soc_intern':
      return 'soc_intern';
    case 'junior_analyst':
      return 'junior_analyst';
    case 'soc_analyst':
      return 'soc_analyst';
    case 'senior_analyst':
    case 'ir_specialist':
      return 'senior_analyst';
    case 'night_watch_lead':
    case 'soc_team_lead':
    case 'soc_manager':
    case 'head_of_secops':
    case 'director_of_cybersecurity':
      return 'night_watch_lead';
    default:
      return 'soc_intern';
  }
}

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

export function getRankDef(rankId: CareerRankId | string): RankDefinition {
  const mapped = mapLegacyRankId(rankId);
  return CAREER_RANKS.find((r) => r.id === mapped) ?? CAREER_RANKS[0];
}

export function getNextRankDef(rankId: CareerRankId | string): RankDefinition | null {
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
      shiftIndex: 1,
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
      shiftIndex: 1,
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
      shiftIndex: 2,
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
      shiftIndex: 2,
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
      shiftIndex: 3,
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
      shiftIndex: 4,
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

const ROTATING_SHIFT_TITLES = [
  'Night Shift — SOC Operations Watch',
  'Night Shift — Escalation & Continuity',
  'Night Shift — Cloud & Identity Audit',
  'Night Shift — Threat Hunting & Telemetry Sweep',
  'Night Shift — Endpoint & Recovery Readiness',
] as const;

export function ensureCalendarSchedule(
  calendar: ShiftCalendarEntry[],
  currentShiftIndex: number,
  currentShiftStartDay: number,
): ShiftCalendarEntry[] {
  const safeShiftIdx = Math.max(1, currentShiftIndex);
  const safeStartDay = Math.max(1, currentShiftStartDay);

  // Align uncompleted future entries' calendar days with the active shift timeline
  const synced = calendar.map((entry) => {
    const entryShift = entry.shiftIndex ?? entry.day;
    if (!entry.completed && entryShift >= safeShiftIdx) {
      const targetDay = safeStartDay + (entryShift - safeShiftIdx);
      if (entry.day !== targetDay || entry.shiftIndex !== entryShift) {
        return { ...entry, day: targetDay, shiftIndex: entryShift };
      }
    } else if (entry.shiftIndex === undefined) {
      return { ...entry, shiftIndex: entryShift };
    }
    return entry;
  });

  const targetMaxShift = Math.max(4, safeShiftIdx + 3);
  for (let s = safeShiftIdx; s <= targetMaxShift; s++) {
    const dayForShift = safeStartDay + (s - safeShiftIdx);
    const hasShiftEntry = synced.some(
      (e) => e.kind === 'Assigned Shift' && (e.shiftIndex ?? e.day) === s,
    );
    if (!hasShiftEntry) {
      synced.push({
        id: `cal-s${s}-shift`,
        day: dayForShift,
        shiftIndex: s,
        startMinute: 22 * 60,
        endMinute: 6 * 60,
        title: ROTATING_SHIFT_TITLES[(s - 1) % ROTATING_SHIFT_TITLES.length],
        kind: 'Assigned Shift',
        location: 'SOC Operations Floor',
        notes: `Shift #${s} overnight monitoring and morning handover coordination with Priya Nair.`,
        completed: false,
      });
    }

    if (s >= 5 && s % 3 === 2) {
      const hasReview = synced.some(
        (e) => e.kind === 'Performance Review' && (e.shiftIndex ?? e.day) === s,
      );
      if (!hasReview) {
        synced.push({
          id: `cal-s${s}-review`,
          day: dayForShift,
          shiftIndex: s,
          startMinute: 23 * 60,
          endMinute: 23 * 60 + 30,
          title: `Shift #${s} Performance Evaluation`,
          kind: 'Performance Review',
          location: 'Briefing Room / Career Portal',
          notes: 'Periodic evaluation of triage accuracy, evidence discipline, and leadership readiness.',
          completed: false,
        });
      }
    }

    if (s > 4 && s % 4 === 0) {
      const hasBriefing = synced.some(
        (e) => e.kind === 'Briefing' && (e.shiftIndex ?? e.day) === s,
      );
      if (!hasBriefing) {
        synced.push({
          id: `cal-s${s}-briefing`,
          day: dayForShift,
          shiftIndex: s,
          startMinute: 22 * 60 + 30,
          endMinute: 23 * 60,
          title: 'Weekly Security Posture Briefing',
          kind: 'Briefing',
          location: 'Briefing Room',
          notes: 'Cross-team sync with IT Operations and Engineering leads.',
          completed: false,
        });
      }
    }
  }

  return synced.sort((a, b) => {
    const sa = a.shiftIndex ?? a.day;
    const sb = b.shiftIndex ?? b.day;
    if (sa !== sb) return sa - sb;
    const norm = (m: number) => (m >= 1200 ? m : m + 1440);
    return norm(a.startMinute) - norm(b.startMinute);
  });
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
    rankId: 'soc_intern',
    specialization: 'None',
    dimensions: {
      triageJudgment: 55,
      evidenceHandling: 54,
      responseAppropriateness: 55,
      documentation: 54,
      collaboration: 58,
      businessAwareness: 54,
    },
    reputation: {
      socColleagues: 60,
      itOperations: 55,
      engineering: 54,
      businessUnits: 52,
      leadership: 54,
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
        summary: `${playerName} started Shift #1 as SOC Intern — Night Shift Desk #01.`,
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
    currentShiftIndex: 1,
    currentShiftStartDay: 1,
    currentShiftStartTotalMinutes: 0,
    lastDailyResetDay: 1,
    shiftEndReminderShownForShift: 0,
    archivedHandoversCount: 0,
    archivedReviewsCount: 0,
    shiftArchetypeHistory: ['Routine Operations'],
    activeUpgradeId: null,
    completedUpgradeIds: [],
  };
}

export function pruneCareerState(
  career: CareerState,
  currentShiftIndex = career.currentShiftIndex || 1,
  limits: RetentionLimits = DEFAULT_RETENTION_LIMITS,
): CareerState {
  const safeShift = Math.max(1, currentShiftIndex);

  // Calendar: retain all upcoming/active/uncompleted items + bounded past completed shifts
  const keepEssentialCal: ShiftCalendarEntry[] = [];
  const pastCompletedCal: ShiftCalendarEntry[] = [];
  for (const entry of career.calendar) {
    const entryShift = entry.shiftIndex ?? entry.day;
    if (!entry.completed || entryShift >= safeShift - 1) {
      keepEssentialCal.push(entry);
    } else {
      pastCompletedCal.push(entry);
    }
  }
  pastCompletedCal.sort((a, b) => (b.shiftIndex ?? b.day) - (a.shiftIndex ?? a.day));
  const keptPastCal = pastCompletedCal.slice(
    0,
    Math.max(0, limits.maxPastCompletedCalendarEntries),
  );
  const nextCalendar = [...keepEssentialCal, ...keptPastCal].sort((a, b) => {
    const sa = a.shiftIndex ?? a.day;
    const sb = b.shiftIndex ?? b.day;
    if (sa !== sb) return sa - sb;
    const norm = (m: number) => (m >= 1200 ? m : m + 1440);
    return norm(a.startMinute) - norm(b.startMinute);
  });

  // Handovers & Reviews: keep newest up to limits and archive excess count
  const maxHnd = Math.max(1, limits.maxHandovers);
  const keptHandovers = career.handovers.slice(0, maxHnd);
  const droppedHandovers = Math.max(0, career.handovers.length - keptHandovers.length);

  const maxRev = Math.max(1, limits.maxReviews);
  const keptReviews = career.reviews.slice(0, maxRev);
  const droppedReviews = Math.max(0, career.reviews.length - keptReviews.length);

  // Consequence log: newest first bounded
  const nextConsequenceLog = career.consequenceLog.slice(
    0,
    Math.max(1, limits.maxConsequenceLog),
  );

  // Messages: prioritize unread or pending-reply messages alongside newest items
  const maxMsgs = Math.max(1, limits.maxMessages);
  let nextMessages = career.messages;
  if (nextMessages.length > maxMsgs) {
    const priority = nextMessages.filter(
      (m) => !m.read || (m.replyOptions.length > 0 && !m.repliedChoiceId),
    );
    const others = nextMessages.filter(
      (m) => m.read && !(m.replyOptions.length > 0 && !m.repliedChoiceId),
    );
    nextMessages = [...priority, ...others]
      .slice(0, maxMsgs)
      .sort((a, b) => b.simMinute - a.simMinute);
  }

  return {
    ...career,
    calendar: nextCalendar,
    handovers: keptHandovers,
    reviews: keptReviews,
    consequenceLog: nextConsequenceLog,
    messages: nextMessages,
    archivedHandoversCount: (career.archivedHandoversCount ?? 0) + droppedHandovers,
    archivedReviewsCount: (career.archivedReviewsCount ?? 0) + droppedReviews,
  };
}

export function normalizeCareerState(
  raw: Partial<CareerState> | undefined,
  playerName = 'Alex Mercer',
): CareerState {
  const base = createInitialCareerState(playerName);
  if (!raw) return base;
  const currentShiftIndex = Math.max(1, raw.currentShiftIndex ?? 1);
  const currentShiftStartDay = Math.max(1, raw.currentShiftStartDay ?? 1);
  const rawCalendar =
    Array.isArray(raw.calendar) && raw.calendar.length > 0 ? raw.calendar : base.calendar;
  const calendar = ensureCalendarSchedule(rawCalendar, currentShiftIndex, currentShiftStartDay);
  const handovers = Array.isArray(raw.handovers)
    ? raw.handovers.map((h) => ({ ...h, shiftIndex: h.shiftIndex ?? h.day }))
    : [];
  return {
    rankId: mapLegacyRankId(raw.rankId),
    specialization: raw.specialization ?? base.specialization,
    dimensions: { ...base.dimensions, ...(raw.dimensions ?? {}) },
    reputation: { ...base.reputation, ...(raw.reputation ?? {}) },
    messages: Array.isArray(raw.messages) ? raw.messages : base.messages,
    calendar,
    reviews: Array.isArray(raw.reviews)
      ? raw.reviews.map((r) => ({
          ...r,
          rankAtReview: mapLegacyRankId(r.rankAtReview),
          promotedTo: r.promotedTo ? mapLegacyRankId(r.promotedTo) : undefined,
        }))
      : [],
    handovers,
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
    currentShiftIndex,
    currentShiftStartDay,
    currentShiftStartTotalMinutes: raw.currentShiftStartTotalMinutes ?? 0,
    lastDailyResetDay: raw.lastDailyResetDay ?? 1,
    shiftEndReminderShownForShift: raw.shiftEndReminderShownForShift ?? 0,
    archivedHandoversCount: raw.archivedHandoversCount ?? 0,
    archivedReviewsCount: raw.archivedReviewsCount ?? 0,
    shiftArchetypeHistory: Array.isArray(raw.shiftArchetypeHistory)
      ? raw.shiftArchetypeHistory.slice(0, 12)
      : base.shiftArchetypeHistory,
    activeUpgradeId: raw.activeUpgradeId ?? null,
    completedUpgradeIds: Array.isArray(raw.completedUpgradeIds) ? raw.completedUpgradeIds : [],
  };
}

export function appendConsequence(
  career: CareerState,
  entry: Omit<ConsequenceLogEntry, 'id'>,
  limits: RetentionLimits = DEFAULT_RETENTION_LIMITS,
): CareerState {
  const item: ConsequenceLogEntry = {
    id: `CON-${career.nextConsequenceSeq}`,
    ...entry,
  };
  return {
    ...career,
    consequenceLog: [item, ...career.consequenceLog].slice(
      0,
      Math.max(1, limits.maxConsequenceLog),
    ),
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
    nextNpcs = applyNpcTrustDelta(
      npcs,
      choice.npcTrustDelta.npcId,
      choice.npcTrustDelta.delta,
      `Replied on Mail: ${msg.subject}`,
      timestamp,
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
  shiftIndex = career.currentShiftIndex || 1,
): {
  career: CareerState;
  review: PerformanceReviewRecord;
  promotedTo?: CareerRankId;
} {
  const avgDims = getAveragePerformance(career.dimensions);
  const pirCount =
    soc.incidents.filter((i) => Boolean(i.report)).length + (soc.archivedPirReportsCount ?? 0);
  const closedAlerts =
    soc.alerts.filter((a) => a.status === 'Closed').length + (soc.archivedClosedAlertsCount ?? 0);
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

  const currentRank = getRankDef(career.rankId);
  const nextRank = getNextRankDef(currentRank.id);
  let promotedTo: CareerRankId | undefined;
  let nextRankId: CareerRankId = currentRank.id;
  if (nextRank) {
    const meetsMerit =
      overallScore >= nextRank.minAvgScore &&
      shiftsCompleted >= nextRank.minShifts &&
      pirCount >= nextRank.minPirReports;
    const reachedCeiling = shiftsCompleted >= nextRank.guaranteedCeilingShift;
    if (meetsMerit || reachedCeiling) {
      promotedTo = nextRank.id;
      nextRankId = nextRank.id;
    }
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
    lastEvaluatedShiftDay: shiftIndex,
    calendar: career.calendar.map((c) =>
      c.kind === 'Performance Review' && (c.shiftIndex ?? c.day) <= shiftIndex
        ? { ...c, completed: true }
        : c,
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

  return { career: pruneCareerState(nextCareer, shiftIndex), review, promotedTo };
}

function parseMinuteOfDay(timestamp: string, fallbackMinute?: number): number {
  if (typeof fallbackMinute === 'number' && !Number.isNaN(fallbackMinute)) {
    return ((Math.floor(fallbackMinute) % 1440) + 1440) % 1440;
  }
  const m = /^(\d{1,2}):(\d{2})/.exec(timestamp.trim());
  if (m) {
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (h >= 0 && h < 24 && min >= 0 && min < 60) return h * 60 + min;
  }
  return 6 * 60;
}

export function applyShiftHandover(
  career: CareerState,
  soc: SocState,
  npcs: NpcState[],
  playerName: string,
  day: number,
  timestamp: string,
  summaryNote: string,
  minuteOfDay?: number,
): {
  career: CareerState;
  npcs: NpcState[];
  handover: HandoverRecord;
} {
  const shiftIndex = Math.max(1, career.currentShiftIndex || 1);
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
    shiftIndex,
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
    (entry.shiftIndex ?? entry.day) === shiftIndex && entry.kind === 'Assigned Shift'
      ? { ...entry, completed: true }
      : entry,
  );

  // Add incoming morning crew acknowledgement message dated accurately for morning handover
  const currentMinute = parseMinuteOfDay(timestamp, minuteOfDay);
  let replyDay = day;
  let replyTimestamp = '06:15';
  if (currentMinute >= 22 * 60) {
    replyDay = day + 1;
    replyTimestamp = '06:15';
  } else if (currentMinute <= 6 * 60 + 15) {
    replyDay = day;
    replyTimestamp = '06:15';
  } else {
    replyDay = day;
    replyTimestamp = formatClockTime(currentMinute);
  }

  const nextMsgId = `MSG-${career.nextMessageSeq}`;
  const replyMessage: InternalMessage = {
    id: nextMsgId,
    simMinute: Math.max(0, (replyDay - 1) * 1440 + parseMinuteOfDay(replyTimestamp)),
    day: replyDay,
    timestamp: replyTimestamp,
    senderName: 'Priya Nair',
    senderRole: 'Day Shift SOC Analyst',
    senderDepartment: 'Security Operations',
    npcId: 'npc_priya',
    category: 'Handover',
    subject: `Shift #${shiftIndex} Handover Received (${qualityVerdict})`,
    body:
      qualityVerdict === 'Thorough'
        ? `Thanks ${playerName} — your handover notes on ${openAlertsCount} open alert(s) and ${openIncidentsCount} incident(s) saved morning crew at least 30 minutes of re-triage. Have a restful off-shift.`
        : `Got your shift handover (${openAlertsCount} open alerts, ${openIncidentsCount} active incidents). Adding fuller context next time will help morning triage faster.`,
    read: false,
    replyOptions: [],
  };

  const trustGain = qualityVerdict === 'Thorough' ? 3 : 1;
  let nextNpcs = applyNpcTrustDelta(
    npcs,
    'npc_priya',
    trustGain,
    `Completed Shift #${shiftIndex} handover (${qualityVerdict})`,
    timestamp,
  );
  nextNpcs = applyNpcTrustDelta(
    nextNpcs,
    'npc_marcus',
    trustGain,
    `Shared Shift #${shiftIndex} night watch`,
    timestamp,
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
    summary: `Completed Shift #${shiftIndex} handover (${qualityVerdict})`,
    impactNote: `Handed over ${openAlertsCount} open alert(s) and ${openIncidentsCount} active incident(s) to Priya Nair.`,
  });

  return { career: pruneCareerState(nextCareer, shiftIndex), npcs: nextNpcs, handover };
}

export function stepCareerSimulation(
  career: CareerState,
  soc: SocState,
  totalSimMinutes: number,
  day: number,
  minuteOfDay: number,
  shiftIndex = career.currentShiftIndex || 1,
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

  // Story beat 3: Shift #2 milestone message from CISO / Security Director (gated on shiftIndex, never midnight rollover)
  if (shiftIndex >= 2 && !triggered.has('story_day2_director')) {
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
      subject: `Shift #${shiftIndex} Operations & Specialization Readiness`,
      body: 'Thank you for covering the overnight watch. As you complete incidents and Post-Incident Reviews, Elena Park will run your check-in evaluation in Desk & Team. Once promoted to SOC Analyst, choose a focus track that matches how you want to grow at Asterion.',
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

  // Story beat 4: Shift #1 facility & kitchen bulletin (adds realistic company life feel)
  if (shiftIndex === 1 && totalSimMinutes >= 50 && !triggered.has('story_shift1_ops_note')) {
    triggered.add('story_shift1_ops_note');
    const msg: InternalMessage = {
      id: `MSG-${next.nextMessageSeq}`,
      simMinute: totalSimMinutes,
      day,
      timestamp: ts,
      senderName: 'Asterion Workplace Ops',
      senderRole: 'Facilities & Security',
      senderDepartment: 'Facilities',
      category: 'Operations',
      subject: '4th Floor Pantry Restock & Overnight Badge Reminder',
      body: 'Fresh herbal tea, cold brew canisters, and evening sandwiches are stocked in the 4th-floor Pantry. North glass acoustic seals were serviced this afternoon, and overnight lobby access remains restricted to authorized badge holders.',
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

  // Story beat 5: Shift #3 cloud/identity audit notice
  if (shiftIndex >= 3 && !triggered.has('story_shift3_identity')) {
    triggered.add('story_shift3_identity');
    const msg: InternalMessage = {
      id: `MSG-${next.nextMessageSeq}`,
      simMinute: totalSimMinutes,
      day,
      timestamp: ts,
      senderName: 'Elena Park',
      senderRole: 'Incident Response Lead',
      senderDepartment: 'Security Operations',
      npcId: 'npc_elena',
      category: 'Operations',
      subject: 'Shift #3 Focus: Identity Hygiene & Service Desk Correlation',
      body: 'Regional sales travel has increased VPN and MFA volume tonight. Cross-check employee reports in Service Desk (#SD-*) before deciding whether a session is legitimate travel or credential misuse.',
      read: false,
      replyOptions: [
        {
          id: 'shift3_ack',
          label: 'Will correlate Service Desk #SD tickets with Identity logs',
          replyBody: 'Got it, Elena — I will verify travel/employee tickets in Service Desk alongside Authentication events.',
          reputationChanges: { socColleagues: 2, businessUnits: 1 },
          npcTrustDelta: { npcId: 'npc_elena', delta: 2 },
          collaborationDelta: 2,
          consequenceSummary: 'Elena noted thorough identity-ticket correlation plan for Shift #3.',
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

  // Story beat 6: Shift #4 Quiet Watch & patch status
  if (shiftIndex >= 4 && !triggered.has('story_shift4_quiet')) {
    triggered.add('story_shift4_quiet');
    const msg: InternalMessage = {
      id: `MSG-${next.nextMessageSeq}`,
      simMinute: totalSimMinutes,
      day,
      timestamp: ts,
      senderName: 'Devon Reyes',
      senderRole: 'IT Systems Engineer',
      senderDepartment: 'IT Operations',
      npcId: 'npc_devon',
      category: 'Operations',
      subject: 'Weekly Posture Sync & Backup Vault Check',
      body: 'Calm floor tonight so far. I cleared the backlog on workstation certificate renewals and verified AST-BKP-01 checksums. Good night to catch up on Runbooks, PIRs, or check-in chats.',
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

  // Story beat 7: Shift #5 Critical Night briefing
  if (shiftIndex >= 5 && !triggered.has('story_shift5_critical')) {
    triggered.add('story_shift5_critical');
    const msg: InternalMessage = {
      id: `MSG-${next.nextMessageSeq}`,
      simMinute: totalSimMinutes,
      day,
      timestamp: ts,
      senderName: 'Marcus Vance',
      senderRole: 'Senior SOC Analyst',
      senderDepartment: 'Security Operations',
      npcId: 'npc_marcus',
      category: 'Handover',
      subject: 'Shift #5 High-Tempo Watch: Dual Queue Triage',
      body: 'Friday close brings concurrent payroll jobs and external scan noise. Prioritize active beacons and data exfiltration indicators, and lean on our team chat if two alerts land at once.',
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

  // Keep calendar populated for upcoming shifts
  const maxScheduledShift = next.calendar.reduce(
    (max, e) => (e.kind === 'Assigned Shift' ? Math.max(max, e.shiftIndex ?? e.day) : max),
    0,
  );
  if (maxScheduledShift < shiftIndex + 3) {
    next = {
      ...next,
      calendar: ensureCalendarSchedule(
        next.calendar,
        shiftIndex,
        next.currentShiftStartDay || day,
      ),
    };
  }

  if (triggered.size !== next.triggeredStoryKeys.length) {
    next = {
      ...next,
      triggeredStoryKeys: Array.from(triggered),
    };
  }

  return { career: pruneCareerState(next, shiftIndex), newMessages };
}
