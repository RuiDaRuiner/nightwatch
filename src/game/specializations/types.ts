import { CareerSpecialization } from '../career/types';
import { TelemetryCategory } from '../soc/types';

export interface ThreatHuntLead {
  id: string;
  title: string;
  hypothesis: string;
  mitreTechnique: string;
  categoryFilter: TelemetryCategory | 'All';
  keywordQuery: string;
  status: 'Ready' | 'Investigated' | 'Escalated';
  matchedEventIds: string[];
  findingsSummary: string;
  lastRunTimestamp?: string;
}

export interface ForensicArtifact {
  id: string;
  assetId: string;
  artifactType: 'Volatile Memory Dump' | 'PowerShell Script Block' | 'MFT & Shimcache' | 'OAuth Token Ledger';
  capturedAt: string;
  hashSha256Short: string;
  integrityStatus: 'Verified' | 'Preserved';
  status: 'Queued' | 'Analyzed';
  extractedClues: string[];
  recommendedFollowUp: string;
  relatedAlertId?: string;
}

export type DetectionRuleStatus = 'Testing' | 'Active' | 'Suppressed';

export interface DetectionRule {
  id: string;
  name: string;
  source: string;
  mitreTechnique: string;
  logicSummary: string;
  status: DetectionRuleStatus;
  precisionScore: number; // 0..100
  weeklyHits: number;
  falsePositiveRate: number; // percentage 0..100
  tuned: boolean;
}

export interface ThreatIntelIndicator {
  id: string;
  indicator: string;
  indicatorType: 'IP / ASN' | 'Domain' | 'SHA-256' | 'TTP Pattern';
  threatCluster: string;
  confidence: 'High' | 'Medium';
  firstSeen: string;
  summary: string;
  correlatedAssetIds: string[];
  blockedInSoc: boolean;
}

export interface CloudPostureFinding {
  id: string;
  assetId: string;
  providerScope: string;
  title: string;
  severity: 'High' | 'Medium' | 'Low';
  status: 'Open' | 'Remediated';
  remediationTradeOff: string;
  postureGain: number;
}

export interface VulnerabilityRecord {
  id: string;
  cve: string;
  assetId: string;
  packageOrService: string;
  cvss: number;
  exposureNote: string;
  status: 'Open' | 'Patch Scheduled' | 'Mitigated';
  disruptionRiskNote: string;
}

export interface GrcControlRecord {
  id: string;
  framework: 'SOC 2 Type II' | 'ISO 27001' | 'NIST CSF 2.0' | 'PCI-DSS';
  controlName: string;
  ownerDept: string;
  requirementSummary: string;
  status: 'Pending Review' | 'Attested' | 'Exception Logged';
  lastReviewedDay?: number;
  evidenceNote: string;
}

export type SpecialistDomainKey = Exclude<CareerSpecialization, 'None' | 'SOC Operations' | 'Incident Response'>;

export interface SpecializationsState {
  hunts: ThreatHuntLead[];
  forensics: ForensicArtifact[];
  detectionRules: DetectionRule[];
  intelIndicators: ThreatIntelIndicator[];
  cloudFindings: CloudPostureFinding[];
  vulnerabilities: VulnerabilityRecord[];
  grcControls: GrcControlRecord[];
  specialistPoints: number;
  completedModulesCount: number;
  nextForensicSeq: number;
}
