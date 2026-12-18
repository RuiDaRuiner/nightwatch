export type AssetType =
  | 'Workstation'
  | 'Server'
  | 'IdentityProvider'
  | 'NetworkGateway'
  | 'Database'
  | 'CloudWorkload'
  | 'EmailGateway';

export type AssetCriticality = 'Low' | 'Medium' | 'High' | 'Mission Critical';
export type AssetOperatingStatus = 'Online' | 'Maintenance' | 'Monitoring' | 'Isolated';

export interface EnterpriseAsset {
  id: string;
  hostname: string;
  assetType: AssetType;
  owner: string;
  department: string;
  location: string;
  environment: 'Production' | 'Corporate' | 'Staging';
  criticality: AssetCriticality;
  dataSensitivity: 'Internal' | 'Confidential' | 'Restricted';
  exposure: 'Internal Only' | 'VPN / Remote' | 'Internet-Facing';
  operatingStatus: AssetOperatingStatus;
  dependencies: string[];
  securityControls: string[];
  baselineNotes: string;
  riskState: 'Normal' | 'Elevated' | 'Under Investigation';
}

export interface UserBaselineProfile {
  userRef: string;
  displayName: string;
  department: string;
  role: string;
  normalHours: string;
  usualAssets: string[];
  notes: string;
}

export type TelemetrySource =
  | 'Identity Gateway'
  | 'Endpoint EDR'
  | 'DNS Resolver'
  | 'Email Security'
  | 'Cloud Audit'
  | 'Backup Monitor';

export type TelemetryCategory =
  | 'Authentication'
  | 'Process'
  | 'DNS'
  | 'Email'
  | 'CloudAPI'
  | 'DataAccess'
  | 'System';

export interface TelemetryEvent {
  id: string;
  simMinute: number;
  timestamp: string;
  source: TelemetrySource;
  category: TelemetryCategory;
  assetId: string;
  userRef: string;
  summary: string;
  metadata: Record<string, string>;
  correlationId: string;
  reliability: 'High' | 'Medium' | 'Low';
}

export type AlertSeverity = 'Low' | 'Medium' | 'High' | 'Critical';
export type AlertStatus =
  | 'New'
  | 'In Progress'
  | 'Monitoring'
  | 'Escalated'
  | 'Closed'
  | 'Reopened';

export type AlertClassification =
  | 'Unclassified'
  | 'True Positive'
  | 'Benign / Expected'
  | 'Misconfiguration'
  | 'False Positive';

export interface GuidedStep {
  id: string;
  label: string;
  hint: string;
  completed: boolean;
}

export interface AlertTimelineEntry {
  timestamp: string;
  actor: string;
  action: string;
}

export type HypothesisStatus = 'Open' | 'Supported' | 'Refuted';

export interface InvestigationHypothesis {
  id: string;
  statement: string;
  status: HypothesisStatus;
  supportingEventIds: string[];
  confidenceNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface SocAlert {
  id: string;
  createdSimMinute: number;
  timestamp: string;
  title: string;
  source: TelemetrySource;
  assetId: string;
  assetName: string;
  userRef: string;
  severity: AlertSeverity;
  confidence: number;
  businessImpact: string;
  detectionRationale: string;
  summary: string;
  recommendedAction: string;
  correlationId: string;
  relatedEventIds: string[];
  pinnedEvidenceIds: string[];
  status: AlertStatus;
  classification: AlertClassification;
  owner: string;
  analystNote: string;
  guidedSteps: GuidedStep[];
  timeline: AlertTimelineEntry[];
  hypotheses: InvestigationHypothesis[];
  scenarioKey?: string;
  incidentId?: string;
}

export type IncidentStatus =
  | 'Open'
  | 'Investigating'
  | 'Contained'
  | 'Eradicating'
  | 'Recovering'
  | 'Closed';

export type DefensiveActionCategory =
  | 'Containment'
  | 'Eradication'
  | 'Recovery'
  | 'Communication'
  | 'Forensics';

export type DefensiveResponseId =
  | 'isolate_endpoint'
  | 'suspend_account'
  | 'revoke_sessions'
  | 'block_indicator'
  | 'quarantine_email'
  | 'enable_monitoring'
  | 'preserve_snapshot'
  | 'notify_owner'
  | 'request_it_support'
  | 'initiate_recovery';

export interface DefensiveActionDef {
  id: DefensiveResponseId;
  label: string;
  category: DefensiveActionCategory;
  description: string;
  expectedBenefit: string;
  businessImpact: string;
  operationalCost: string;
  reversible: boolean;
  requiresApproval: boolean;
  sideEffects: string;
  targetKind: 'asset' | 'user' | 'indicator' | 'incident';
}

export interface ExecutedResponseAction {
  id: string;
  actionId: DefensiveResponseId;
  label: string;
  category: DefensiveActionCategory;
  targetRef: string;
  timestamp: string;
  simMinute: number;
  actor: string;
  businessImpactNote: string;
  reversible: boolean;
  status: 'Applied' | 'Rolled Back';
  prematureWarning?: string;
}

export type ValidationStepId =
  | 'containment_verified'
  | 'eradication_confirmed'
  | 'service_recovered'
  | 'stakeholder_notified'
  | 'pir_completed';

export type IncidentValidationState = Record<ValidationStepId, boolean>;

export interface PirEvaluation {
  verdict: 'Strong' | 'Adequate' | 'Needs Review';
  score: number;
  strengths: string[];
  improvements: string[];
  judgmentNote: string;
}

export interface PostIncidentReview {
  generatedAt: string;
  author: string;
  executiveSummary: string;
  rootCause: string;
  containmentSummary: string;
  businessImpactSummary: string;
  lessonsLearned: string;
  followUpActions: string[];
  evaluation: PirEvaluation;
}

export interface UnifiedTimelineItem {
  id: string;
  simMinute: number;
  timestamp: string;
  kind: 'Telemetry' | 'Alert' | 'Response' | 'Lifecycle';
  actor: string;
  summary: string;
  detail?: string;
}

export interface SocIncident {
  id: string;
  title: string;
  severity: AlertSeverity;
  status: IncidentStatus;
  createdSimMinute: number;
  createdTimestamp: string;
  leadOwner: string;
  linkedAlertIds: string[];
  linkedEventIds: string[];
  affectedAssetIds: string[];
  impactedDependencyIds: string[];
  businessImpactLevel: 'Low' | 'Moderate' | 'High' | 'Critical';
  summary: string;
  handoverNotes: string;
  executedActions: ExecutedResponseAction[];
  validationChecklist: IncidentValidationState;
  timeline: AlertTimelineEntry[];
  report?: PostIncidentReview;
}

export interface SocState {
  assets: EnterpriseAsset[];
  events: TelemetryEvent[];
  alerts: SocAlert[];
  incidents: SocIncident[];
  isolatedAssetIds: string[];
  suspendedUsers: string[];
  blockedIndicators: string[];
  enhancedMonitoringAssetIds: string[];
  triggeredStage2Keys: string[];
  nextEventSeq: number;
  nextAlertSeq: number;
  nextIncidentSeq: number;
  nextActionSeq: number;
  lastEventGenSimMinute: number;
  lastScenarioCheckSimMinute: number;
  /** Historical counts preserved when old closed Endless Ops records age out */
  archivedClosedAlertsCount?: number;
  archivedClosedIncidentsCount?: number;
  archivedPirReportsCount?: number;
}
