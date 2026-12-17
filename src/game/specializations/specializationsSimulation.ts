import {
  appendConsequence,
  applyDimensionDelta,
  applyReputationDelta,
  clamp100,
} from '../career/careerSimulation';
import { CareerState } from '../career/types';
import { SocState } from '../soc/types';
import {
  CloudPostureFinding,
  DetectionRule,
  DetectionRuleStatus,
  ForensicArtifact,
  GrcControlRecord,
  SpecializationsState,
  ThreatHuntLead,
  ThreatIntelIndicator,
  VulnerabilityRecord,
} from './types';

export function createInitialHunts(): ThreatHuntLead[] {
  return [
    {
      id: 'HNT-01',
      title: 'Encoded PowerShell & Parent-Child Anomalies',
      hypothesis:
        'Look for Office or browser-spawned PowerShell execution with encoded payloads across Finance and HR workstations.',
      mitreTechnique: 'T1059.001 · Command & Scripting Interpreter',
      categoryFilter: 'Process',
      keywordQuery: 'powershell',
      status: 'Ready',
      matchedEventIds: [],
      findingsSummary: 'Run hunt to sweep process creation telemetry.',
    },
    {
      id: 'HNT-02',
      title: 'Rare Outbound DNS Beaconing & Newly Observed Domains',
      hypothesis:
        'Detect periodic TXT/A queries to unverified staging or package domains outside standard CDN baselines.',
      mitreTechnique: 'T1071.004 · Application Layer Protocol: DNS',
      categoryFilter: 'DNS',
      keywordQuery: 'beacon',
      status: 'Ready',
      matchedEventIds: [],
      findingsSummary: 'Run hunt to sweep DNS resolver history.',
    },
    {
      id: 'HNT-03',
      title: 'Impossible Travel & MFA Fatigue Push Bursts',
      hypothesis:
        'Correlate anomalous ASN authentication spikes with legacy push-notification approvals on AST-IDP-01.',
      mitreTechnique: 'T1621 · Multi-Factor Authentication Request Generation',
      categoryFilter: 'Authentication',
      keywordQuery: 'frankfurt',
      status: 'Ready',
      matchedEventIds: [],
      findingsSummary: 'Run hunt to sweep authentication and VPN events.',
    },
    {
      id: 'HNT-04',
      title: 'Privileged Cloud Role & OAuth Consent Drift',
      hypothesis:
        'Audit high-privilege IAM token grants and cross-region admin API invocations on production cloud workloads.',
      mitreTechnique: 'T1098.003 · Additional Cloud Roles',
      categoryFilter: 'CloudAPI',
      keywordQuery: 'oauth',
      status: 'Ready',
      matchedEventIds: [],
      findingsSummary: 'Run hunt to sweep Cloud Audit records.',
    },
  ];
}

export function createInitialForensics(): ForensicArtifact[] {
  return [
    {
      id: 'FOR-101',
      assetId: 'AST-FIN-WK14',
      artifactType: 'PowerShell Script Block',
      capturedAt: '21:56 UTC',
      hashSha256Short: '8b2e...c91f',
      integrityStatus: 'Verified',
      status: 'Queued',
      extractedClues: [],
      recommendedFollowUp: 'Decode script block buffer and verify outbound staging socket.',
      relatedAlertId: 'ALRT-4020',
    },
    {
      id: 'FOR-102',
      assetId: 'AST-IDP-01',
      artifactType: 'OAuth Token Ledger',
      capturedAt: '22:02 UTC',
      hashSha256Short: '4d71...a02e',
      integrityStatus: 'Verified',
      status: 'Queued',
      extractedClues: [],
      recommendedFollowUp: 'Inspect refresh-token lifetime and originating ASN session bindings.',
    },
    {
      id: 'FOR-103',
      assetId: 'WKSTN-HR-007',
      artifactType: 'MFT & Shimcache',
      capturedAt: '22:08 UTC',
      hashSha256Short: '91fa...34d8',
      integrityStatus: 'Preserved',
      status: 'Queued',
      extractedClues: [],
      recommendedFollowUp: 'Validate attachment execution artifacts in user AppData directory.',
    },
  ];
}

export function createInitialDetectionRules(): DetectionRule[] {
  return [
    {
      id: 'RULE-01',
      name: 'Encoded PowerShell From Non-Admin Parent',
      source: 'Endpoint EDR',
      mitreTechnique: 'T1059.001',
      logicSummary: 'parent_proc IN (winword.exe, outlook.exe, excel.exe) AND cmd CONTAINS "-enc"',
      status: 'Active',
      precisionScore: 91,
      weeklyHits: 4,
      falsePositiveRate: 5,
      tuned: false,
    },
    {
      id: 'RULE-02',
      name: 'VPN Split-Tunnel ASN Jump Inside 15m Window',
      source: 'Identity Gateway',
      mitreTechnique: 'T1078',
      logicSummary: 'distinct(src_asn) >= 2 AND time_delta <= 15m EXCLUDE change_ticket="#CHG-*"',
      status: 'Testing',
      precisionScore: 72,
      weeklyHits: 19,
      falsePositiveRate: 28,
      tuned: false,
    },
    {
      id: 'RULE-03',
      name: 'CI/CD Package Registry Burst DNS Lookup',
      source: 'DNS Resolver',
      mitreTechnique: 'T1195.002',
      logicSummary: 'dns_qps > 45 on *.asterion-build.internal WITHOUT allowlist tag',
      status: 'Active',
      precisionScore: 61,
      weeklyHits: 42,
      falsePositiveRate: 38,
      tuned: false,
    },
    {
      id: 'RULE-04',
      name: 'Unauthorized Backup Policy Deletion / Snapshot Hold',
      source: 'Backup Monitor',
      mitreTechnique: 'T1490',
      logicSummary: 'action IN (delete_snapshot, disable_immutability) AND caller != breakglass_svc',
      status: 'Active',
      precisionScore: 96,
      weeklyHits: 1,
      falsePositiveRate: 2,
      tuned: true,
    },
  ];
}

export function createInitialThreatIntel(): ThreatIntelIndicator[] {
  return [
    {
      id: 'IOC-01',
      indicator: '185.220.101.44 (AS-FRA-HOST)',
      indicatorType: 'IP / ASN',
      threatCluster: 'VELVET-TOKEN (MFA Relay Kit)',
      confidence: 'High',
      firstSeen: '21:40 UTC',
      summary:
        'Observed conducting overnight MFA push-fatigue and adversary-in-the-middle token capture against SaaS SSO endpoints.',
      correlatedAssetIds: ['AST-IDP-01', 'AST-VPN-GW02'],
      blockedInSoc: false,
    },
    {
      id: 'IOC-02',
      indicator: 'cdn-sync-update[.]net',
      indicatorType: 'Domain',
      threatCluster: 'FIN-SPARROW Loader',
      confidence: 'High',
      firstSeen: '21:52 UTC',
      summary:
        'Staging domain referenced by encoded PowerShell cradles delivered via spoofed Finance invoice reminders.',
      correlatedAssetIds: ['AST-FIN-WK14', 'WKSTN-HR-007'],
      blockedInSoc: false,
    },
    {
      id: 'IOC-03',
      indicator: 'a94d8c1e77f1...08bc',
      indicatorType: 'SHA-256',
      threatCluster: 'FIN-SPARROW Macro Dropper',
      confidence: 'Medium',
      firstSeen: '22:04 UTC',
      summary:
        'LNK/XLSM drop artifact that queries DNS TXT records for secondary command relays.',
      correlatedAssetIds: ['WKSTN-HR-007'],
      blockedInSoc: false,
    },
  ];
}

export function createInitialCloudFindings(): CloudPostureFinding[] {
  return [
    {
      id: 'CLD-01',
      assetId: 'AST-CLD-REG01',
      providerScope: 'AWS IAM / OAuth Federation',
      title: 'Over-Privileged Legacy Analytics Service Role',
      severity: 'High',
      status: 'Open',
      remediationTradeOff:
        'Enforces least-privilege IAM boundary (+5 Posture); Engineering pipeline tokens rotate in 5m window.',
      postureGain: 5,
    },
    {
      id: 'CLD-02',
      assetId: 'AST-DB-CORE01',
      providerScope: 'Storage & Snapshot KMS',
      title: 'Cross-Region Read Replica Missing Strict VPC Endpoint Policy',
      severity: 'Medium',
      status: 'Open',
      remediationTradeOff:
        'Restricts DB telemetry/snapshot access to internal VPC endpoints (+4 Posture, zero downtime).',
      postureGain: 4,
    },
    {
      id: 'CLD-03',
      assetId: 'AST-IDP-01',
      providerScope: 'Identity Provider Policy',
      title: 'Legacy Consent Allowed Unverified Third-Party OAuth Apps',
      severity: 'High',
      status: 'Open',
      remediationTradeOff:
        'Requires Admin approval for new OAuth scopes (+5 Posture, +Engineering trust).',
      postureGain: 5,
    },
  ];
}

export function createInitialVulnerabilities(): VulnerabilityRecord[] {
  return [
    {
      id: 'VLN-01',
      cve: 'CVE-2026-2148',
      assetId: 'AST-VPN-GW02',
      packageOrService: 'EdgeVPN Gateway Daemon 9.4.1',
      cvss: 8.6,
      exposureNote: 'Internet-facing VPN concentrator; virtual patch WAF rule available during #CHG-219.',
      status: 'Open',
      disruptionRiskNote: 'Full patch requires 12-minute standby failover; virtual patch has 0% downtime.',
    },
    {
      id: 'VLN-02',
      cve: 'CVE-2026-1904',
      assetId: 'AST-FIN-WK14',
      packageOrService: 'Office Document Preview Handler',
      cvss: 7.8,
      exposureNote: 'Finance workstation active during payroll reconciliation batch.',
      status: 'Open',
      disruptionRiskNote: 'Reboot patch conflicts with active payroll batch unless scheduled after close.',
    },
    {
      id: 'VLN-03',
      cve: 'CVE-2025-4410',
      assetId: 'AST-MAIL-01',
      packageOrService: 'MIME Attachment Sanitizer',
      cvss: 7.4,
      exposureNote: 'Mail gateway parsing nested archive attachments.',
      status: 'Open',
      disruptionRiskNote: 'Rolling worker reload adds < 20s mail queue latency.',
    },
  ];
}

export function createInitialGrcControls(): GrcControlRecord[] {
  return [
    {
      id: 'GRC-01',
      framework: 'SOC 2 Type II',
      controlName: 'CC6.1 · Privileged Session & MFA Enforcement',
      ownerDept: 'Identity & Security',
      requirementSummary: 'Verify conditional access, token revocation SOPs, and admin session timeouts.',
      status: 'Pending Review',
      evidenceNote: 'Requires active Identity detection rules or completed incident response checks.',
    },
    {
      id: 'GRC-02',
      framework: 'ISO 27001',
      controlName: 'A.16 · Incident Post-Mortem & Evidence Chain',
      ownerDept: 'Security Operations',
      requirementSummary: 'Confirm incidents maintain tamper-evident timelines and Post-Incident Reviews.',
      status: 'Pending Review',
      evidenceNote: 'Linked to SOC forensic captures and PIR documentation.',
    },
    {
      id: 'GRC-03',
      framework: 'NIST CSF 2.0',
      controlName: 'DE.CM · Continuous Cloud & Vulnerability Posture',
      ownerDept: 'Engineering & IT Ops',
      requirementSummary: 'Track cloud IAM drift remediation and high-CVSS asset patch SLAs.',
      status: 'Pending Review',
      evidenceNote: 'Validated via Cloud SecOps remediation & Vulnerability Management tracking.',
    },
  ];
}

export function createInitialSpecializationsState(): SpecializationsState {
  return {
    hunts: createInitialHunts(),
    forensics: createInitialForensics(),
    detectionRules: createInitialDetectionRules(),
    intelIndicators: createInitialThreatIntel(),
    cloudFindings: createInitialCloudFindings(),
    vulnerabilities: createInitialVulnerabilities(),
    grcControls: createInitialGrcControls(),
    specialistPoints: 0,
    completedModulesCount: 0,
    nextForensicSeq: 104,
  };
}

export function normalizeSpecializationsState(
  raw: Partial<SpecializationsState> | undefined,
): SpecializationsState {
  const base = createInitialSpecializationsState();
  if (!raw) return base;
  return {
    hunts: Array.isArray(raw.hunts) && raw.hunts.length > 0 ? raw.hunts : base.hunts,
    forensics: Array.isArray(raw.forensics) && raw.forensics.length > 0 ? raw.forensics : base.forensics,
    detectionRules:
      Array.isArray(raw.detectionRules) && raw.detectionRules.length > 0
        ? raw.detectionRules
        : base.detectionRules,
    intelIndicators:
      Array.isArray(raw.intelIndicators) && raw.intelIndicators.length > 0
        ? raw.intelIndicators
        : base.intelIndicators,
    cloudFindings:
      Array.isArray(raw.cloudFindings) && raw.cloudFindings.length > 0
        ? raw.cloudFindings
        : base.cloudFindings,
    vulnerabilities:
      Array.isArray(raw.vulnerabilities) && raw.vulnerabilities.length > 0
        ? raw.vulnerabilities
        : base.vulnerabilities,
    grcControls:
      Array.isArray(raw.grcControls) && raw.grcControls.length > 0 ? raw.grcControls : base.grcControls,
    specialistPoints: raw.specialistPoints ?? 0,
    completedModulesCount: raw.completedModulesCount ?? 0,
    nextForensicSeq: raw.nextForensicSeq ?? base.nextForensicSeq,
  };
}

/**
 * 1. Threat Hunting: Executes structured query against live soc.events telemetry.
 */
export function runThreatHuntQuery(
  specs: SpecializationsState,
  soc: SocState,
  career: CareerState,
  huntId: string,
  customKeyword: string | undefined,
  day: number,
  timestamp: string,
): {
  specs: SpecializationsState;
  career: CareerState;
  matchedCount: number;
} {
  const target = specs.hunts.find((h) => h.id === huntId);
  if (!target) return { specs, career, matchedCount: 0 };

  const queryTerm = (customKeyword?.trim() || target.keywordQuery).toLowerCase();
  const matches = soc.events.filter((ev) => {
    const catOk = target.categoryFilter === 'All' || ev.category === target.categoryFilter;
    if (!catOk) return false;
    const blob = `${ev.summary} ${ev.assetId} ${ev.userRef} ${Object.values(ev.metadata).join(' ')}`.toLowerCase();
    return blob.includes(queryTerm);
  });

  const matchedIds = matches.map((m) => m.id);
  const wasInvestigated = target.status !== 'Ready';
  const findingsSummary =
    matches.length > 0
      ? `Matched ${matches.length} telemetry event(s) for "${queryTerm}" (${matches
          .slice(0, 2)
          .map((m) => `${m.assetId}:${m.id}`)
          .join(', ')}).`
      : `Sweep completed for "${queryTerm}" across ${soc.events.length} telemetry events — zero anomalous matches.`;

  const hunts = specs.hunts.map((h) =>
    h.id === huntId
      ? {
          ...h,
          keywordQuery: queryTerm,
          status: 'Investigated' as const,
          matchedEventIds: matchedIds,
          findingsSummary,
          lastRunTimestamp: timestamp,
        }
      : h,
  );

  let nextCareer = career;
  if (!wasInvestigated) {
    nextCareer = {
      ...nextCareer,
      dimensions: applyDimensionDelta(
        nextCareer.dimensions,
        { triageJudgment: 2, evidenceHandling: 2 },
        nextCareer.specialization,
      ),
    };
    nextCareer = appendConsequence(nextCareer, {
      day,
      timestamp,
      category: 'Operations',
      summary: `Executed Threat Hunt ${huntId}: ${target.title}`,
      impactNote: findingsSummary,
    });
  }

  return {
    specs: {
      ...specs,
      hunts,
      specialistPoints: specs.specialistPoints + (wasInvestigated ? 2 : 12),
      completedModulesCount: specs.completedModulesCount + (wasInvestigated ? 0 : 1),
    },
    career: nextCareer,
    matchedCount: matches.length,
  };
}

/**
 * 2. Digital Forensics: Examines preserved volatile/disk artifacts and surfaces concrete clues.
 */
export function analyzeForensicArtifact(
  specs: SpecializationsState,
  soc: SocState,
  career: CareerState,
  artifactId: string,
  day: number,
  timestamp: string,
): {
  specs: SpecializationsState;
  soc: SocState;
  career: CareerState;
  error?: string;
} {
  const artifact = specs.forensics.find((f) => f.id === artifactId);
  if (!artifact) return { specs, soc, career, error: 'Forensic artifact not found.' };
  if (artifact.status === 'Analyzed') {
    return { specs, soc, career, error: `${artifact.id} has already been analyzed.` };
  }

  const cluesByAsset: Record<string, string[]> = {
    'AST-FIN-WK14': [
      'Decoded base64 PowerShell stage downloading payload from cdn-sync-update[.]net',
      'Parent process verified as WINWORD.EXE spawned via Finance invoice attachment',
    ],
    'AST-IDP-01': [
      'Refresh token minted 45s after 6 consecutive MFA push denials from AS-FRA-HOST',
      'Session scope includes Mail.Read and Directory.Read.All without compliant-device claim',
    ],
    'WKSTN-HR-007': [
      'Shimcache shows temporary archive extraction under AppData\\Local\\Temp\\BenefitNotice',
      'No persistence registry Run key written prior to isolation window',
    ],
  };

  const clues = cluesByAsset[artifact.assetId] ?? [
    `Verified SHA-256 chain of custody (${artifact.hashSha256Short}) on ${artifact.assetId}.`,
    'Correlated process memory timestamps with active SOC incident window.',
  ];

  const forensics = specs.forensics.map((f) =>
    f.id === artifactId ? { ...f, status: 'Analyzed' as const, extractedClues: clues } : f,
  );

  // Append forensic note to linked alert if present
  let nextSoc = soc;
  if (artifact.relatedAlertId) {
    nextSoc = {
      ...nextSoc,
      alerts: nextSoc.alerts.map((al) =>
        al.id === artifact.relatedAlertId
          ? {
              ...al,
              analystNote: al.analystNote
                ? `${al.analystNote}\n[Forensics ${artifact.id}] ${clues[0]}`
                : `[Forensics ${artifact.id}] ${clues[0]}`,
            }
          : al,
      ),
    };
  }

  let nextCareer: CareerState = {
    ...career,
    dimensions: applyDimensionDelta(
      career.dimensions,
      { evidenceHandling: 3, documentation: 2 },
      career.specialization,
    ),
  };
  nextCareer = appendConsequence(nextCareer, {
    day,
    timestamp,
    category: 'Incident',
    summary: `Analyzed Forensic Artifact ${artifact.id} (${artifact.assetId})`,
    impactNote: clues[0],
  });

  return {
    specs: {
      ...specs,
      forensics,
      specialistPoints: specs.specialistPoints + 14,
      completedModulesCount: specs.completedModulesCount + 1,
    },
    soc: nextSoc,
    career: nextCareer,
  };
}

/**
 * Registers a forensic snapshot automatically when the player uses preserve_snapshot in an incident.
 */
export function registerCapturedSnapshot(
  specs: SpecializationsState,
  assetId: string,
  timestamp: string,
): SpecializationsState {
  if (specs.forensics.some((f) => f.assetId === assetId && f.artifactType === 'Volatile Memory Dump')) {
    return specs;
  }
  const newArtifact: ForensicArtifact = {
    id: `FOR-${specs.nextForensicSeq}`,
    assetId,
    artifactType: 'Volatile Memory Dump',
    capturedAt: timestamp,
    hashSha256Short: `${assetId.slice(0, 4).toLowerCase()}...9e4a`,
    integrityStatus: 'Preserved',
    status: 'Queued',
    extractedClues: [],
    recommendedFollowUp: `Analyze live memory capture from ${assetId} for injected threads or sockets.`,
  };
  return {
    ...specs,
    forensics: [newArtifact, ...specs.forensics],
    nextForensicSeq: specs.nextForensicSeq + 1,
  };
}

/**
 * 3. Detection Engineering: Toggle rule lifecycle or tune false-positive noise.
 */
export function updateDetectionRuleStatus(
  specs: SpecializationsState,
  career: CareerState,
  ruleId: string,
  nextStatus: DetectionRuleStatus,
  day: number,
  timestamp: string,
): { specs: SpecializationsState; career: CareerState } {
  const rule = specs.detectionRules.find((r) => r.id === ruleId);
  if (!rule || rule.status === nextStatus) return { specs, career };

  const detectionRules = specs.detectionRules.map((r) =>
    r.id === ruleId ? { ...r, status: nextStatus } : r,
  );
  const nextCareer = appendConsequence(career, {
    day,
    timestamp,
    category: 'Operations',
    summary: `Detection Rule ${rule.id} set to ${nextStatus}`,
    impactNote: `${rule.name} (${rule.mitreTechnique}) lifecycle updated.`,
  });
  return {
    specs: { ...specs, detectionRules, specialistPoints: specs.specialistPoints + 5 },
    career: nextCareer,
  };
}

export function tuneDetectionRulePrecision(
  specs: SpecializationsState,
  career: CareerState,
  ruleId: string,
  day: number,
  timestamp: string,
): { specs: SpecializationsState; career: CareerState } {
  const rule = specs.detectionRules.find((r) => r.id === ruleId);
  if (!rule || rule.tuned) return { specs, career };

  const detectionRules = specs.detectionRules.map((r) =>
    r.id === ruleId
      ? {
          ...r,
          tuned: true,
          status: 'Active' as const,
          precisionScore: clamp100(r.precisionScore + 16),
          falsePositiveRate: Math.max(2, r.falsePositiveRate - 18),
          weeklyHits: Math.max(2, Math.round(r.weeklyHits * 0.55)),
        }
      : r,
  );

  const highNoiseRemains = detectionRules.some(
    (r) => r.status === 'Active' && r.falsePositiveRate >= 25,
  );

  let nextCareer: CareerState = {
    ...career,
    dimensions: applyDimensionDelta(
      career.dimensions,
      { documentation: 2, evidenceHandling: 2 },
      career.specialization,
    ),
    reputation: applyReputationDelta(career.reputation, { socColleagues: 2, engineering: 2 }),
    company: {
      ...career.company,
      securityPosture: clamp100(career.company.securityPosture + 2),
      alertNoiseLevel: highNoiseRemains ? career.company.alertNoiseLevel : 'Low',
    },
  };
  nextCareer = appendConsequence(nextCareer, {
    day,
    timestamp,
    category: 'Operations',
    summary: `Tuned Detection Rule ${rule.id}: ${rule.name}`,
    impactNote: 'Reduced false-positive volume and raised detection signal precision.',
  });

  return {
    specs: {
      ...specs,
      detectionRules,
      specialistPoints: specs.specialistPoints + 12,
      completedModulesCount: specs.completedModulesCount + 1,
    },
    career: nextCareer,
  };
}

/**
 * 4. Threat Intelligence: Block confirmed IOC directly into SOC edge controls.
 */
export function blockThreatIntelIndicator(
  specs: SpecializationsState,
  soc: SocState,
  career: CareerState,
  iocId: string,
  day: number,
  timestamp: string,
): { specs: SpecializationsState; soc: SocState; career: CareerState } {
  const ioc = specs.intelIndicators.find((i) => i.id === iocId);
  if (!ioc || ioc.blockedInSoc) return { specs, soc, career };

  const intelIndicators = specs.intelIndicators.map((i) =>
    i.id === iocId ? { ...i, blockedInSoc: true } : i,
  );

  const blockedIndicators = soc.blockedIndicators.includes(ioc.indicator)
    ? soc.blockedIndicators
    : [...soc.blockedIndicators, ioc.indicator];

  let nextCareer: CareerState = {
    ...career,
    dimensions: applyDimensionDelta(
      career.dimensions,
      { triageJudgment: 2, responseAppropriateness: 1 },
      career.specialization,
    ),
    company: {
      ...career.company,
      securityPosture: clamp100(career.company.securityPosture + 2),
    },
  };
  nextCareer = appendConsequence(nextCareer, {
    day,
    timestamp,
    category: 'Operations',
    summary: `Blocked Threat Intel IOC ${ioc.id} (${ioc.indicator})`,
    impactNote: `Published ${ioc.threatCluster} indicator to SOC perimeter blocklist.`,
  });

  return {
    specs: {
      ...specs,
      intelIndicators,
      specialistPoints: specs.specialistPoints + 10,
      completedModulesCount: specs.completedModulesCount + 1,
    },
    soc: { ...soc, blockedIndicators },
    career: nextCareer,
  };
}

/**
 * 5. Cloud Security Operations: Remediate IAM / OAuth / VPC exposure.
 */
export function remediateCloudPostureFinding(
  specs: SpecializationsState,
  career: CareerState,
  findingId: string,
  day: number,
  timestamp: string,
): { specs: SpecializationsState; career: CareerState } {
  const finding = specs.cloudFindings.find((f) => f.id === findingId);
  if (!finding || finding.status === 'Remediated') return { specs, career };

  const cloudFindings = specs.cloudFindings.map((f) =>
    f.id === findingId ? { ...f, status: 'Remediated' as const } : f,
  );

  let nextCareer: CareerState = {
    ...career,
    dimensions: applyDimensionDelta(
      career.dimensions,
      { businessAwareness: 2, responseAppropriateness: 2 },
      career.specialization,
    ),
    reputation: applyReputationDelta(career.reputation, { engineering: 3, leadership: 2 }),
    company: {
      ...career.company,
      securityPosture: clamp100(career.company.securityPosture + finding.postureGain),
    },
  };
  nextCareer = appendConsequence(nextCareer, {
    day,
    timestamp,
    category: 'Operations',
    summary: `Remediated Cloud SecOps Finding ${finding.id} (${finding.assetId})`,
    impactNote: `${finding.title} hardened (+${finding.postureGain} Security Posture).`,
  });

  return {
    specs: {
      ...specs,
      cloudFindings,
      specialistPoints: specs.specialistPoints + 12,
      completedModulesCount: specs.completedModulesCount + 1,
    },
    career: nextCareer,
  };
}

/**
 * 6. Vulnerability Management: Schedule full patch or apply zero-downtime mitigation.
 */
export function remediateVulnerability(
  specs: SpecializationsState,
  career: CareerState,
  vulnId: string,
  mode: 'patch' | 'mitigate',
  day: number,
  timestamp: string,
): { specs: SpecializationsState; career: CareerState } {
  const vuln = specs.vulnerabilities.find((v) => v.id === vulnId);
  if (!vuln || vuln.status !== 'Open') return { specs, career };

  const nextStatus = mode === 'patch' ? ('Patch Scheduled' as const) : ('Mitigated' as const);
  const vulnerabilities = specs.vulnerabilities.map((v) =>
    v.id === vulnId ? { ...v, status: nextStatus } : v,
  );

  const postureGain = mode === 'patch' ? 4 : 2;
  const itOpsDelta = mode === 'mitigate' ? 3 : 1;

  let nextCareer: CareerState = {
    ...career,
    dimensions: applyDimensionDelta(
      career.dimensions,
      { businessAwareness: 2, documentation: 1 },
      career.specialization,
    ),
    reputation: applyReputationDelta(career.reputation, { itOperations: itOpsDelta }),
    company: {
      ...career.company,
      securityPosture: clamp100(career.company.securityPosture + postureGain),
    },
  };
  nextCareer = appendConsequence(nextCareer, {
    day,
    timestamp,
    category: 'Operations',
    summary: `${nextStatus} for ${vuln.cve} (${vuln.assetId})`,
    impactNote:
      mode === 'patch'
        ? `Scheduled maintenance window patch for ${vuln.packageOrService}.`
        : `Applied virtual patch control for ${vuln.cve} with zero service interruption.`,
  });

  return {
    specs: {
      ...specs,
      vulnerabilities,
      specialistPoints: specs.specialistPoints + 10,
      completedModulesCount: specs.completedModulesCount + 1,
    },
    career: nextCareer,
  };
}

/**
 * 7. GRC: Attest compliance control and update executive governance posture.
 */
export function attestGrcComplianceControl(
  specs: SpecializationsState,
  career: CareerState,
  controlId: string,
  day: number,
  timestamp: string,
): { specs: SpecializationsState; career: CareerState } {
  const ctrl = specs.grcControls.find((c) => c.id === controlId);
  if (!ctrl || ctrl.status === 'Attested') return { specs, career };

  const grcControls = specs.grcControls.map((c) =>
    c.id === controlId
      ? {
          ...c,
          status: 'Attested' as const,
          lastReviewedDay: day,
          evidenceNote: `Verified Day ${day} (${timestamp}) against active SOC telemetry & controls.`,
        }
      : c,
  );

  let nextCareer: CareerState = {
    ...career,
    dimensions: applyDimensionDelta(
      career.dimensions,
      { documentation: 3, collaboration: 2 },
      career.specialization,
    ),
    reputation: applyReputationDelta(career.reputation, { leadership: 4, businessUnits: 2 }),
    company: {
      ...career.company,
      stakeholderConfidence: clamp100(career.company.stakeholderConfidence + 4),
    },
  };
  nextCareer = appendConsequence(nextCareer, {
    day,
    timestamp,
    category: 'Career',
    summary: `Attested GRC Control ${ctrl.id} (${ctrl.framework})`,
    impactNote: `${ctrl.controlName} attested; leadership confidence increased.`,
  });

  return {
    specs: {
      ...specs,
      grcControls,
      specialistPoints: specs.specialistPoints + 12,
      completedModulesCount: specs.completedModulesCount + 1,
    },
    career: nextCareer,
  };
}
