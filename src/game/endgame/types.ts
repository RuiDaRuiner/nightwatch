export type ShiftCoverageStrategy = 'Balanced Watch' | 'Surge Containment' | 'Proactive Hunting';

export interface SocManagementPolicy {
  coverageStrategy: ShiftCoverageStrategy;
  slaTargetMinutes: 15 | 30 | 45;
  autoDedupEnabled: boolean;
  delegatedSignOffThreshold: 'Lead Approval' | 'Autonomous Low/Medium';
}

export interface EnterpriseStrategyCharter {
  id: string;
  title: string;
  pillar: 'Zero Trust' | 'Automation' | 'Resilience';
  description: string;
  minLeadershipRep: number;
  status: 'Draft' | 'Adopted';
  postureBonus: number;
  confidenceBonus: number;
  operationalBenefit: string;
}

export type GovernancePostureChoice =
  | 'Targeted Engineering Containment'
  | 'Executive War Room & Client Advisory'
  | 'Regulatory & Audit Evidence Hold';

export interface GovernanceBriefingRecord {
  id: string;
  day: number;
  timestamp: string;
  incidentRef: string;
  postureChoice: GovernancePostureChoice;
  executiveSummary: string;
  impactNote: string;
}

export interface EndgameState {
  managementPolicy: SocManagementPolicy;
  strategies: EnterpriseStrategyCharter[];
  governanceBriefings: GovernanceBriefingRecord[];
  endlessModeEnabled: boolean;
  endlessWaveCount: number;
  lastEndlessWaveMinute: number;
  ngPlusCycle: number;
  nextGovernanceSeq: number;
}
