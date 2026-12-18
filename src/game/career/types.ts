export type CareerRankId =
  | 'soc_intern'
  | 'junior_analyst'
  | 'soc_analyst'
  | 'senior_analyst'
  | 'night_watch_lead';

export type LegacyCareerRankId =
  | CareerRankId
  | 'ir_specialist'
  | 'soc_team_lead'
  | 'soc_manager'
  | 'head_of_secops'
  | 'director_of_cybersecurity';

export type CareerSpecialization =
  | 'None'
  | 'SOC Operations'
  | 'Incident Response'
  | 'Threat Hunting'
  | 'Digital Forensics'
  | 'Detection Engineering'
  | 'Threat Intelligence'
  | 'Cloud Security'
  | 'Vulnerability Management'
  | 'GRC';

export interface PerformanceDimensions {
  triageJudgment: number; // 0..100
  evidenceHandling: number; // 0..100
  responseAppropriateness: number; // 0..100
  documentation: number; // 0..100
  collaboration: number; // 0..100
  businessAwareness: number; // 0..100
}

export interface PerformanceReviewRecord {
  id: string;
  day: number;
  dateLabel: string;
  reviewer: string;
  rankAtReview: CareerRankId;
  overallScore: number;
  verdict: 'Exceeds Expectations' | 'Meets Expectations' | 'Needs Coaching';
  promotedTo?: CareerRankId;
  strengths: string[];
  growthAreas: string[];
  summary: string;
}

export interface DepartmentReputation {
  socColleagues: number; // 0..100
  itOperations: number; // 0..100
  engineering: number; // 0..100
  businessUnits: number; // 0..100
  leadership: number; // 0..100
}

export type MessageCategory =
  | 'Handover'
  | 'Incident'
  | 'Stakeholder'
  | 'Operations'
  | 'Review';

export interface MessageReplyOption {
  id: string;
  label: string;
  replyBody: string;
  reputationChanges: Partial<DepartmentReputation>;
  npcTrustDelta?: { npcId: string; delta: number };
  stressDelta?: number;
  moodDelta?: number;
  collaborationDelta?: number;
  businessDelta?: number;
  consequenceSummary: string;
}

export interface InternalMessage {
  id: string;
  simMinute: number;
  day: number;
  timestamp: string;
  senderName: string;
  senderRole: string;
  senderDepartment: string;
  npcId?: string;
  category: MessageCategory;
  subject: string;
  body: string;
  read: boolean;
  repliedChoiceId?: string;
  replyOptions: MessageReplyOption[];
  relatedAlertId?: string;
  relatedIncidentId?: string;
}

export type CalendarEventKind =
  | 'Assigned Shift'
  | 'Maintenance Window'
  | 'Briefing'
  | 'Performance Review';

export interface ShiftCalendarEntry {
  id: string;
  day: number;
  shiftIndex?: number;
  startMinute: number;
  endMinute: number;
  title: string;
  kind: CalendarEventKind;
  location: string;
  notes: string;
  completed: boolean;
}

export interface HandoverRecord {
  id: string;
  day: number;
  shiftIndex?: number;
  timestamp: string;
  author: string;
  incomingLead: string;
  openAlertsCount: number;
  openIncidentsCount: number;
  summaryNote: string;
  qualityVerdict: 'Thorough' | 'Adequate' | 'Brief';
}

export interface ConsequenceLogEntry {
  id: string;
  day: number;
  timestamp: string;
  category: 'Incident' | 'Communication' | 'Handover' | 'Career' | 'Operations';
  summary: string;
  impactNote: string;
}

export interface CompanyState {
  name: string;
  securityPosture: number; // 0..100
  stakeholderConfidence: number; // 0..100
  operationalDisruption: number; // 0..100 (0 = smooth, higher = disrupted)
  alertNoiseLevel: 'Low' | 'Moderate' | 'Elevated';
  activeInitiative: string;
  employeeCount: number;
  regionalOffices: number;
}

export interface CareerState {
  rankId: CareerRankId;
  specialization: CareerSpecialization;
  dimensions: PerformanceDimensions;
  reputation: DepartmentReputation;
  messages: InternalMessage[];
  calendar: ShiftCalendarEntry[];
  reviews: PerformanceReviewRecord[];
  handovers: HandoverRecord[];
  consequenceLog: ConsequenceLogEntry[];
  company: CompanyState;
  triggeredStoryKeys: string[];
  nextMessageSeq: number;
  nextReviewSeq: number;
  nextHandoverSeq: number;
  nextConsequenceSeq: number;
  lastEvaluatedShiftDay: number;
  /** Persistent 1-based shift counter independent of calendar midnight rollovers */
  currentShiftIndex: number;
  /** Calendar day on which the active shift began */
  currentShiftStartDay: number;
  /** Clock totalMinutes at the start of the active shift */
  currentShiftStartTotalMinutes: number;
  /** Last calendar day on which daily resets were executed */
  lastDailyResetDay: number;
  /** Shift index for which the 06:00 handover reminder banner has been shown */
  shiftEndReminderShownForShift: number;
  /** Historical handover count preserved if old handovers are pruned */
  archivedHandoversCount?: number;
  /** Historical review count preserved if old reviews are pruned */
  archivedReviewsCount?: number;
  /** Recent shift archetypes used to ensure natural pacing without back-to-back extremes */
  shiftArchetypeHistory?: Array<'Quiet Watch' | 'Routine Operations' | 'Escalating Watch' | 'Critical Night'>;
  /** Single active security improvement selected at Night Watch Lead */
  activeUpgradeId?: string | null;
  /** Completed security improvements carried across shifts */
  completedUpgradeIds?: string[];
}
