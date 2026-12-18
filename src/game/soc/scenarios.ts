import { AlertSeverity, DefensiveResponseId, TelemetryEvent } from './types';

export interface BenignTemplate {
  source: TelemetryEvent['source'];
  category: TelemetryEvent['category'];
  assetId: string;
  userRef: string;
  summary: string;
  metadata: Record<string, string>;
}

export const BENIGN_TEMPLATES: readonly BenignTemplate[] = [
  {
    source: 'Identity Gateway',
    category: 'Authentication',
    assetId: 'AST-IDP-01',
    userRef: 'samir.patel',
    summary: 'Routine SSO token refresh completed with valid FIDO2 session.',
    metadata: { mfa: 'FIDO2', region: 'US-East', result: 'Success', asn: 'AS7922' },
  },
  {
    source: 'Backup Monitor',
    category: 'System',
    assetId: 'AST-BKP-01',
    userRef: 'svc-backup',
    summary: 'Incremental volume checksum verification passed for AST-DB-CORE01.',
    metadata: { job: 'Nightly-Verify', integrity: 'SHA256-OK', durationSec: '42' },
  },
  {
    source: 'DNS Resolver',
    category: 'DNS',
    assetId: 'APP-BUILD-03',
    userRef: 'ci-runner',
    summary: 'Package registry lookup resolved internal mirror endpoint.',
    metadata: { queryType: 'A', domain: 'registry.asterion-packages.internal', rcode: 'NOERROR' },
  },
  {
    source: 'Email Security',
    category: 'Email',
    assetId: 'AST-MAIL-GW01',
    userRef: 'claire.vance',
    summary: 'Outbound quarterly statement signed with valid DKIM policy.',
    metadata: { dkim: 'pass', spf: 'pass', tls: '1.3', gateway: 'AST-MAIL-GW01' },
  },
  {
    source: 'Cloud Audit',
    category: 'CloudAPI',
    assetId: 'AST-CLD-REG01',
    userRef: 'svc-telemetry',
    summary: 'Automated log archival rotated object lifecycle index.',
    metadata: { api: 'PutLifecyclePolicy', bucket: 'asterion-logs-archive', status: '200' },
  },
];

export interface ScenarioTemplate {
  key: string;
  correlationId: string;
  triggerOffsetMinutes: number;
  title: string;
  severity: AlertSeverity;
  confidence: number;
  source: TelemetryEvent['source'];
  assetId: string;
  userRef: string;
  businessImpact: string;
  detectionRationale: string;
  summary: string;
  recommendedAction: string;
  events: Array<{
    category: TelemetryEvent['category'];
    summary: string;
    metadata: Record<string, string>;
  }>;
  guidedSteps: Array<{ label: string; hint: string }>;
  stage2?: {
    offsetAfterTriggerMinutes: number;
    category: TelemetryEvent['category'];
    assetId?: string;
    summaryUncontained: string;
    summaryContained: string;
    metadataUncontained: Record<string, string>;
    metadataContained: Record<string, string>;
  };
}

export const SOC_SCENARIOS: readonly ScenarioTemplate[] = [
  {
    key: 'cloud_acl_drift',
    correlationId: 'CORR-cloud_acl_drift',
    triggerOffsetMinutes: 4,
    title: 'Cloud Storage Bucket Policy Modified to Allow Public Read',
    severity: 'Critical',
    confidence: 88,
    source: 'Cloud Audit',
    assetId: 'AST-CLD-REG01',
    userRef: 'deploy-bot-staging',
    businessImpact: 'Critical — AST-CLD-REG01 stores customer telemetry artifacts.',
    detectionRationale: 'Cloud IAM guard detected public-read ACL modification outside release window.',
    summary:
      'API call PutBucketAcl granted anonymous read access on cld-storage-prod-01 via staging deployment token.',
    recommendedAction:
      'Pin Cloud Audit evidence, escalate to Incident, revoke staging session / notify Samir Patel, and coordinate ACL rollback.',
    events: [
      {
        category: 'CloudAPI',
        summary: 'Staging token deploy-bot-staging assumed cross-env role on AST-CLD-REG01.',
        metadata: { action: 'AssumeRole', sourceIp: '203.0.113.77', env: 'Staging->Prod', mfa: 'None' },
      },
      {
        category: 'CloudAPI',
        summary: 'PutBucketAcl applied public-read policy to cld-storage-prod-01.',
        metadata: { acl: 'public-read', policyGuard: 'VIOLATION', ticketRef: 'None', bucket: 'cld-storage-prod-01' },
      },
    ],
    guidedSteps: [
      {
        label: 'Check AST-CLD-REG01 data sensitivity & policy rules in Asset Registry',
        hint: 'Asset baseline explicitly prohibits public ACL changes.',
      },
      {
        label: 'Inspect correlated Cloud Audit events for change ticket or staging pivot',
        hint: 'Notice no change ticket exists and staging credentials touched production.',
      },
      {
        label: 'Escalate alert, apply safe containment, and notify business owner',
        hint: 'Mark Misconfiguration or True Positive, Create Incident, and revoke/notify without isolating shared DNS.',
      },
    ],
    stage2: {
      offsetAfterTriggerMinutes: 5,
      category: 'DataAccess',
      summaryUncontained:
        'Unauthenticated GET /artifacts/index.json probed cld-storage-prod-01 from 198.51.100.91.',
      summaryContained:
        'Blocked external probe against cld-storage-prod-01 following active SOC mitigation.',
      metadataUncontained: { sourceIp: '198.51.100.91', bytesOut: '18420', status: '200 OK' },
      metadataContained: { sourceIp: '198.51.100.91', status: '403 Denied', control: 'SOC-Mitigated' },
    },
  },
  {
    key: 'hr_phish_attachment',
    correlationId: 'CORR-hr_phish_attachment',
    triggerOffsetMinutes: 10,
    title: 'Suspicious Macro-Enabled Invoice Opened from External Sender',
    severity: 'High',
    confidence: 81,
    source: 'Email Security',
    assetId: 'WKSTN-HR-007',
    userRef: 'miriam.solis',
    businessImpact: 'High — HR endpoint accesses restricted onboarding & payroll records.',
    detectionRationale: 'Email gateway flagged lookalike vendor domain followed by local script spawn.',
    summary:
      'WKSTN-HR-007 opened Invoice_Q4_Updated.xlsm from external domain asteri0n-billing.example, spawning wscript.exe.',
    recommendedAction:
      'Correlate Email Security & Endpoint EDR events, create Incident, isolate WKSTN-HR-007, and quarantine the phishing email.',
    events: [
      {
        category: 'Email',
        summary: 'Inbound email from billing@asteri0n-billing.example passed SPF softfail.',
        metadata: {
          attachment: 'Invoice_Q4_Updated.xlsm',
          senderDomain: 'asteri0n-billing.example',
          dkim: 'none',
          spf: 'softfail',
        },
      },
      {
        category: 'Process',
        summary: 'EXCEL.EXE spawned wscript.exe attempting outbound HTTP lookup.',
        metadata: {
          parent: 'EXCEL.EXE',
          child: 'wscript.exe',
          host: 'WKSTN-HR-007',
          sha256: 'c81d...f09a',
        },
      },
    ],
    guidedSteps: [
      {
        label: 'Verify sender domain authenticity against Asterion vendor list',
        hint: 'Notice typosquatted domain "asteri0n-billing.example" (zero instead of o).',
      },
      {
        label: 'Correlate Email Security delivery with Endpoint EDR child process',
        hint: 'Office application spawning wscript.exe is a strong malicious indicator.',
      },
      {
        label: 'Escalate to Incident, isolate WKSTN-HR-007, and quarantine email',
        hint: 'Workstation isolation affects only Miriam Solis and prevents lateral spread.',
      },
    ],
    stage2: {
      offsetAfterTriggerMinutes: 4,
      category: 'DNS',
      summaryUncontained:
        'WKSTN-HR-007 wscript.exe resolved C2 staging host cdn-update.asteri0n-billing.example.',
      summaryContained:
        'WKSTN-HR-007 outbound DNS query to asteri0n-billing.example was blocked by SOC containment.',
      metadataUncontained: { domain: 'cdn-update.asteri0n-billing.example', queryType: 'A', rcode: 'NOERROR' },
      metadataContained: { domain: 'cdn-update.asteri0n-billing.example', status: 'BLOCKED', policy: 'SOC-Containment' },
    },
  },
  {
    key: 'backup_job_warning',
    correlationId: 'CORR-backup_job_warning',
    triggerOffsetMinutes: 17,
    title: 'Immutable Backup Verification Checksum Delayed',
    severity: 'Low',
    confidence: 52,
    source: 'Backup Monitor',
    assetId: 'AST-BKP-01',
    userRef: 'svc-backup',
    businessImpact: 'Low — Verification delay only; primary snapshot completed.',
    detectionRationale: 'Snapshot verification took 22 minutes longer than 15-minute SLA.',
    summary:
      'AST-BKP-01 reported elevated I/O latency during nightly verification against AST-DB-CORE01.',
    recommendedAction:
      'Confirm snapshot integrity event in feed and set alert to Monitoring or Closed if benign (do NOT isolate AST-BKP-01).',
    events: [
      {
        category: 'System',
        summary: 'Backup verification throughput dipped during DB index compaction.',
        metadata: { vault: 'AST-BKP-01', snapshotStatus: 'Valid', latencyMs: '310', integrity: 'SHA256-OK' },
      },
    ],
    guidedSteps: [
      {
        label: 'Verify snapshotStatus in Backup Monitor telemetry',
        hint: 'Snapshot itself is valid; only latency exceeded threshold.',
      },
      {
        label: 'Classify as Benign / Expected and close or monitor',
        hint: 'No attacker activity present — isolating the backup vault would disrupt disaster recovery.',
      },
    ],
  },
  {
    key: 'vpn_session_hijack_1',
    correlationId: 'CORR-HIJACK-HKIM',
    triggerOffsetMinutes: 22,
    title: 'Impossible Travel VPN Login & MFA Fatigue Approval for Finance User',
    severity: 'High',
    confidence: 86,
    source: 'Identity Gateway',
    assetId: 'AST-IDP-01',
    userRef: 'hannah.kim',
    businessImpact: 'High — Compromised finance credentials risk payroll and core ledger access.',
    detectionRationale: 'User authenticated from Frankfurt ASN 12 minutes after Boston workstation check-in.',
    summary:
      'Account hannah.kim experienced 6 rapid MFA push prompts followed by approval from unrecognized IP 185.220.101.44.',
    recommendedAction:
      'Inspect hannah.kim baseline, correlate any DB/endpoint alerts under CORR-HIJACK-HKIM, revoke active sessions, and suspend user.',
    events: [
      {
        category: 'Authentication',
        summary: 'Multiple MFA push denials followed by unexpected approval for hannah.kim.',
        metadata: {
          sourceIp: '185.220.101.44',
          geoLocation: 'Frankfurt, DE (Anomalous)',
          mfaPrompts: '7',
          asn: 'AS205100',
        },
      },
    ],
    guidedSteps: [
      {
        label: 'Check User Baseline for hannah.kim in Evidence Workspace',
        hint: 'Hannah normally logs in from Boston/NYC during daytime hours.',
      },
      {
        label: 'Correlate related CORR-HIJACK-HKIM alerts across Identity & Database',
        hint: 'Watch for follow-up queries targeting AST-DB-CORE01.',
      },
      {
        label: 'Revoke sessions & suspend hannah.kim without isolating shared AST-IDP-01',
        hint: 'Isolating AST-IDP-01 would take down SSO for all 10 Asterion systems — target the user account instead!',
      },
    ],
  },
  {
    key: 'vpn_session_hijack_2',
    correlationId: 'CORR-HIJACK-HKIM',
    triggerOffsetMinutes: 24,
    title: 'Anomalous Read Query on Core Customer Ledger via Hijacked Session',
    severity: 'Critical',
    confidence: 92,
    source: 'Cloud Audit',
    assetId: 'AST-DB-CORE01',
    userRef: 'hannah.kim',
    businessImpact: 'Critical — AST-DB-CORE01 houses restricted customer & employee ledger.',
    detectionRationale: 'Account hannah.kim queried customer_accounts schema outside normal finance workflow.',
    summary:
      'Session issued SELECT * FROM customer_accounts LIMIT 5000 on AST-DB-CORE01 from remote VPN session.',
    recommendedAction:
      'Correlate this alert directly into the hannah.kim Incident, preserve forensic snapshot, and suspend/revoke user sessions.',
    events: [
      {
        category: 'DataAccess',
        summary: 'Privileged read query executed against customer_accounts table by hannah.kim.',
        metadata: {
          database: 'AST-DB-CORE01',
          rowsReturned: '5000',
          sourceIp: '185.220.101.44',
          queryHash: '91ef...42c1',
        },
      },
    ],
    guidedSteps: [
      {
        label: 'Correlate with ALRT for CORR-HIJACK-HKIM in Investigations',
        hint: 'Merge both alerts into one unified Incident for complete root cause.',
      },
      {
        label: 'Preserve forensic snapshot & suspend hannah.kim',
        hint: 'Target the hijacked user & session rather than taking AST-DB-CORE01 offline unless escalation continues.',
      },
    ],
    stage2: {
      offsetAfterTriggerMinutes: 4,
      category: 'DataAccess',
      summaryUncontained:
        'Second bulk export query attempted on AST-DB-CORE01 under hijacked hannah.kim token.',
      summaryContained:
        'Follow-up export query rejected — hannah.kim session token already revoked by SOC.',
      metadataUncontained: { database: 'AST-DB-CORE01', bytesOut: '24800000', status: 'Exporting' },
      metadataContained: { database: 'AST-DB-CORE01', status: '401 Token Revoked', control: 'SOC-Session-Revoke' },
    },
  },
  {
    key: 'insider_bulk_export',
    correlationId: 'CORR-INSIDER-EXPORT',
    triggerOffsetMinutes: 32,
    title: 'After-Hours Contractor Bulk Export to External Transfer Host',
    severity: 'High',
    confidence: 79,
    source: 'Endpoint EDR',
    assetId: 'APP-BUILD-03',
    userRef: 'dev-contractor-09',
    businessImpact: 'High — Potential unauthorized intellectual property / dataset egress.',
    detectionRationale: 'Contractor account archived 412 MB and opened HTTPS upload to unknown transfer domain.',
    summary:
      'dev-contractor-09 ran tar/curl pipeline on APP-BUILD-03 uploading build-secrets-bundle.tar.gz to drop-vault.example.',
    recommendedAction:
      'Correlate user baseline for dev-contractor-09, block drop-vault.example indicator, suspend account, and notify Samir Patel.',
    events: [
      {
        category: 'Process',
        summary: 'Contractor shell created archive build-secrets-bundle.tar.gz in /tmp.',
        metadata: { cmdline: 'tar -czf /tmp/build-secrets-bundle.tar.gz /srv/keys', user: 'dev-contractor-09' },
      },
      {
        category: 'DNS',
        summary: 'Outbound lookup & transfer attempt to external file drop domain drop-vault.example.',
        metadata: { domain: 'drop-vault.example', bytesOut: '412000000', asset: 'APP-BUILD-03' },
      },
    ],
    guidedSteps: [
      {
        label: 'Check dev-contractor-09 User Activity Baseline',
        hint: 'Contractor is restricted to sandbox schema and normal EST hours.',
      },
      {
        label: 'Escalate to Incident, block indicator drop-vault.example, and suspend account',
        hint: 'Preserve forensic snapshot before wiping /tmp artifacts during eradication.',
      },
    ],
  },
  {
    key: 'cicd_supply_chain_secret',
    correlationId: 'CORR-CICD-SUPPLY',
    triggerOffsetMinutes: 44,
    title: 'CI/CD Pipeline Runner Accessed Production Signing Key Outside Release',
    severity: 'Critical',
    confidence: 89,
    source: 'Cloud Audit',
    assetId: 'APP-BUILD-03',
    userRef: 'ci-runner',
    businessImpact: 'Critical — Compromised build signing keys jeopardize downstream customer updates.',
    detectionRationale: 'Unverified pull-request workflow invoked KMS ExportKey outside signed main branch.',
    summary:
      'Ephemeral workflow job on APP-BUILD-03 attempted unsigned secret export toward external webhook telemetry-sync.example.',
    recommendedAction:
      'Pin Cloud Audit & DNS telemetry, create Incident, revoke CI runner sessions, block telemetry-sync.example, and notify Samir Patel.',
    events: [
      {
        category: 'CloudAPI',
        summary: 'Unsigned branch workflow queried KMS secret asterion-release-signing-key.',
        metadata: { caller: 'ci-runner', branch: 'pr-419-external', status: 'Flagged', asset: 'APP-BUILD-03' },
      },
      {
        category: 'DNS',
        summary: 'Build runner attempted outbound lookup to webhook telemetry-sync.example.',
        metadata: { domain: 'telemetry-sync.example', queryType: 'A', rcode: 'NOERROR' },
      },
    ],
    guidedSteps: [
      {
        label: 'Verify PR origin & CI/CD runner privileges on APP-BUILD-03',
        hint: 'External PR forks must never touch production signing KMS keys.',
      },
      {
        label: 'Create Incident, revoke sessions, block telemetry-sync.example, and notify Samir Patel',
        hint: 'Do not shut down core AST-IDP-01; rotate CI tokens and block the exfiltration domain.',
      },
    ],
    stage2: {
      offsetAfterTriggerMinutes: 5,
      category: 'CloudAPI',
      summaryUncontained:
        'Second pipeline job replayed ci-runner token against AST-CLD-REG01 artifact bucket.',
      summaryContained:
        'Follow-up CI runner token replay blocked by SOC revocation & indicator blocklist.',
      metadataUncontained: { tokenState: 'Active', target: 'AST-CLD-REG01', status: '200 OK' },
      metadataContained: { tokenState: 'Revoked', policy: 'SOC-Blocklist', status: '403 Denied' },
    },
  },
  {
    key: 'oauth_consent_campaign',
    correlationId: 'CORR-OAUTH-CONSENT',
    triggerOffsetMinutes: 56,
    title: 'Rogue Third-Party OAuth Application Granted Executive Mail.ReadWrite',
    severity: 'High',
    confidence: 84,
    source: 'Identity Gateway',
    assetId: 'AST-IDP-01',
    userRef: 'claire.vance',
    businessImpact: 'High — Broad OAuth grant exposes confidential Finance & executive correspondence.',
    detectionRationale: 'Unverified app Asterion-PDF-Sync requested Mail.ReadWrite and Files.Read.All.',
    summary:
      'User claire.vance consented to unverified OAuth app Asterion-PDF-Sync on AST-IDP-01 outside approved catalog.',
    recommendedAction:
      'Escalate to Incident, revoke OAuth user sessions, notify Claire Novak / business owner, and harden Cloud SecOps OAuth consent policy.',
    events: [
      {
        category: 'Authentication',
        summary: 'OAuth consent grant issued to unverified publisher Asterion-PDF-Sync.',
        metadata: { scope: 'Mail.ReadWrite Files.Read.All', appId: 'oauth-9914-rogue', user: 'claire.vance' },
      },
    ],
    guidedSteps: [
      {
        label: 'Inspect granted OAuth scopes & publisher trust status',
        hint: 'Unverified external apps should never hold Mail.ReadWrite.',
      },
      {
        label: 'Escalate to Incident, revoke sessions, and notify executive stakeholder',
        hint: 'Target claire.vance session tokens rather than isolating enterprise AST-IDP-01.',
      },
    ],
  },
];

export interface ScenarioTruth {
  scenarioKey: string;
  expectedVerdict: 'Malicious' | 'Misconfiguration' | 'Benign / Change Ticket';
  requiresContainment: boolean;
  recommendedActions: DefensiveResponseId[];
  avoidIsolatingAssets: string[];
  overreactionWarning: string;
  summaryNote: string;
}

export const SCENARIO_TRUTHS: Record<string, ScenarioTruth> = {
  chg_219_vpn: {
    scenarioKey: 'chg_219_vpn',
    expectedVerdict: 'Benign / Change Ticket',
    requiresContainment: false,
    recommendedActions: ['enable_monitoring', 'notify_owner'],
    avoidIsolatingAssets: ['AST-VPN-GW02', 'AST-FIN-PAY01', 'AST-IDP-01'],
    overreactionWarning:
      'AST-VPN-GW02 failover was authorized under Ticket #CHG-219. Disabling or isolating the VPN gateway or payroll service account disrupts legitimate night operations.',
    summaryNote: 'Authorized failover test documented in Asset Registry (#CHG-219).',
  },
  it_8841_ps: {
    scenarioKey: 'it_8841_ps',
    expectedVerdict: 'Benign / Change Ticket',
    requiresContainment: false,
    recommendedActions: ['notify_owner'],
    avoidIsolatingAssets: ['WKSTN-FIN-014'],
    overreactionWarning:
      'Signed itsm-agent.exe ran PowerShell under Ticket #IT-8841 by IT Admin Devon Reyes. Isolating Finance workstations without checking parent process & ticket causes avoidable downtime.',
    summaryNote: 'Authorized remote ERP certificate refresh under #IT-8841.',
  },
  dns_txt_build: {
    scenarioKey: 'dns_txt_build',
    expectedVerdict: 'Benign / Change Ticket',
    requiresContainment: false,
    recommendedActions: [],
    avoidIsolatingAssets: ['APP-BUILD-03'],
    overreactionWarning:
      'APP-BUILD-03 regularly queries internal *.asterion-packages.internal TXT records for signature checks. Isolating CI runners halts engineering releases on a false positive.',
    summaryNote: 'Internal package signature lookup (expected CI/CD baseline behavior).',
  },
  backup_job_warning: {
    scenarioKey: 'backup_job_warning',
    expectedVerdict: 'Benign / Change Ticket',
    requiresContainment: false,
    recommendedActions: ['enable_monitoring'],
    avoidIsolatingAssets: ['AST-BKP-01', 'AST-DB-CORE01'],
    overreactionWarning:
      'AST-BKP-01 checksum verification remained valid; isolating the backup vault compromises disaster recovery continuity.',
    summaryNote: 'Harmless I/O latency spike caused by overlapping DB index compaction.',
  },
  cloud_acl_drift: {
    scenarioKey: 'cloud_acl_drift',
    expectedVerdict: 'Misconfiguration',
    requiresContainment: true,
    recommendedActions: ['revoke_sessions', 'suspend_account', 'notify_owner', 'request_it_support'],
    avoidIsolatingAssets: ['AST-IDP-01'],
    overreactionWarning:
      'Avoid isolating core Identity Provider AST-IDP-01; contain the staging token and coordinate ACL rollback on AST-CLD-REG01.',
    summaryNote: 'Staging deployment token erroneously exposed production cloud object ACL.',
  },
  hr_phish_attachment: {
    scenarioKey: 'hr_phish_attachment',
    expectedVerdict: 'Malicious',
    requiresContainment: true,
    recommendedActions: ['isolate_endpoint', 'quarantine_email', 'block_indicator', 'preserve_snapshot'],
    avoidIsolatingAssets: ['AST-IDP-01', 'AST-MAIL-GW01'],
    overreactionWarning:
      'Isolate the affected HR workstation WKSTN-HR-007 rather than shutting down enterprise AST-MAIL-GW01.',
    summaryNote: 'Lookalike invoice macro dropped wscript.exe payload on WKSTN-HR-007.',
  },
  vpn_session_hijack_1: {
    scenarioKey: 'vpn_session_hijack_1',
    expectedVerdict: 'Malicious',
    requiresContainment: true,
    recommendedActions: ['revoke_sessions', 'suspend_account', 'preserve_snapshot', 'notify_owner'],
    avoidIsolatingAssets: ['AST-IDP-01', 'AST-DB-CORE01'],
    overreactionWarning:
      'Do not isolate shared core AST-IDP-01 or AST-DB-CORE01 for a single compromised account; revoke sessions and suspend hannah.kim.',
    summaryNote: 'MFA fatigue + impossible travel hijacked hannah.kim and queried customer ledger.',
  },
  vpn_session_hijack_2: {
    scenarioKey: 'vpn_session_hijack_2',
    expectedVerdict: 'Malicious',
    requiresContainment: true,
    recommendedActions: ['revoke_sessions', 'suspend_account', 'preserve_snapshot', 'notify_owner'],
    avoidIsolatingAssets: ['AST-IDP-01', 'AST-DB-CORE01'],
    overreactionWarning:
      'Isolating AST-DB-CORE01 causes severe company-wide outage; revoking the hijacked user session contains the leak cleanly.',
    summaryNote: 'Correlated stage-2 database query from hijacked hannah.kim session.',
  },
  insider_bulk_export: {
    scenarioKey: 'insider_bulk_export',
    expectedVerdict: 'Malicious',
    requiresContainment: true,
    recommendedActions: ['suspend_account', 'block_indicator', 'preserve_snapshot', 'notify_owner'],
    avoidIsolatingAssets: ['AST-IDP-01'],
    overreactionWarning:
      'Suspend dev-contractor-09 and block drop-vault.example; preserve /tmp archive evidence before eradication.',
    summaryNote: 'Unauthorized after-hours contractor archive & exfiltration attempt.',
  },
  cicd_supply_chain_secret: {
    scenarioKey: 'cicd_supply_chain_secret',
    expectedVerdict: 'Malicious',
    requiresContainment: true,
    recommendedActions: ['revoke_sessions', 'block_indicator', 'preserve_snapshot', 'notify_owner'],
    avoidIsolatingAssets: ['AST-IDP-01', 'AST-CLD-REG01'],
    overreactionWarning:
      'Revoke CI tokens and block telemetry-sync.example rather than shutting down core cloud storage or identity.',
    summaryNote: 'External PR workflow probed production signing secret and exfiltration webhook.',
  },
  oauth_consent_campaign: {
    scenarioKey: 'oauth_consent_campaign',
    expectedVerdict: 'Malicious',
    requiresContainment: true,
    recommendedActions: ['revoke_sessions', 'notify_owner', 'enable_monitoring'],
    avoidIsolatingAssets: ['AST-IDP-01', 'AST-MAIL-GW01'],
    overreactionWarning:
      'Revoke the rogue OAuth session grant for claire.vance rather than taking enterprise mail/SSO offline.',
    summaryNote: 'Unverified third-party OAuth app obtained Mail.ReadWrite consent.',
  },
  md_idp_spray: {
    scenarioKey: 'md_idp_spray',
    expectedVerdict: 'Malicious',
    requiresContainment: true,
    recommendedActions: ['block_indicator', 'revoke_sessions', 'enable_monitoring'],
    avoidIsolatingAssets: ['AST-IDP-01'],
    overreactionWarning:
      'Do not isolate shared identity provider AST-IDP-01; block the attacking IP and rotate targeted sessions.',
    summaryNote: 'Automated credential stuffing burst targeted regional VPN accounts.',
  },
  md_sales_beacon: {
    scenarioKey: 'md_sales_beacon',
    expectedVerdict: 'Malicious',
    requiresContainment: true,
    recommendedActions: ['isolate_endpoint', 'block_indicator', 'preserve_snapshot'],
    avoidIsolatingAssets: ['AST-DB-CORE01'],
    overreactionWarning:
      'Isolate the affected sales endpoint WKSTN-SLS-019 and sinkhole the C2 domain cleanly.',
    summaryNote: 'Sales laptop spawned suspicious PowerShell download cradle beaconing externally.',
  },
  md_cloud_snapshot_share: {
    scenarioKey: 'md_cloud_snapshot_share',
    expectedVerdict: 'Misconfiguration',
    requiresContainment: true,
    recommendedActions: ['request_it_support', 'notify_owner', 'enable_monitoring'],
    avoidIsolatingAssets: ['AST-BKP-01', 'AST-CLD-REG01'],
    overreactionWarning:
      'Coordinate private snapshot revocation with Cloud Ops rather than taking production backups offline.',
    summaryNote: 'External snapshot share permission misconfigured on dev-mirror export.',
  },
  md_maint_cert_renew: {
    scenarioKey: 'md_maint_cert_renew',
    expectedVerdict: 'Benign / Change Ticket',
    requiresContainment: false,
    recommendedActions: ['enable_monitoring'],
    avoidIsolatingAssets: ['AST-VPN-GW02', 'AST-MAIL-GW01'],
    overreactionWarning:
      'Routine automated TLS certificate renewal under IT Ops change policy is benign.',
    summaryNote: 'Automated ACME certificate rotation verified against IT change schedule.',
  },
  shift5_payroll_noise: {
    scenarioKey: 'shift5_payroll_noise',
    expectedVerdict: 'Benign / Change Ticket',
    requiresContainment: false,
    recommendedActions: ['enable_monitoring', 'notify_owner'],
    avoidIsolatingAssets: ['AST-FIN-PAY01', 'AST-DB-CORE01'],
    overreactionWarning:
      'AST-FIN-PAY01 is processing the scheduled Friday payroll reconciliation batch. Isolating payroll infrastructure causes immediate business outage.',
    summaryNote: 'Scheduled Friday Finance batch reconciliation checksum burst (Benign).',
  },
};

export interface MultiDayScenarioTemplate {
  key: string;
  title: string;
  severity: AlertSeverity;
  confidence: number;
  source: TelemetryEvent['source'];
  category: TelemetryEvent['category'];
  assetId: string;
  userRef: string;
  businessImpact: string;
  detectionRationale: string;
  summary: string;
  recommendedAction: string;
  metadata: Record<string, string>;
  guidedSteps: Array<{ label: string; hint: string }>;
}

export const SHIFT5_PAYROLL_SCENARIO: MultiDayScenarioTemplate = {
  key: 'shift5_payroll_noise',
  title: 'High-Volume Friday Payroll Ledger Sync Burst on AST-FIN-PAY01',
  severity: 'High',
  confidence: 68,
  source: 'Cloud Audit',
  category: 'DataAccess',
  assetId: 'AST-FIN-PAY01',
  userRef: 'svc-payroll-sync',
  businessImpact: 'High — Payroll Engine AST-FIN-PAY01 drives Friday employee disbursement.',
  detectionRationale:
    'Ledger API volume spiked 3.2x above baseline during overnight Friday close.',
  summary:
    'svc-payroll-sync opened 480 batch validation reads against AST-FIN-PAY01 matching scheduled Friday batch schedule.',
  recommendedAction:
    'Verify Friday payroll close schedule or accept Marcus supervised check; monitor passively instead of isolating AST-FIN-PAY01.',
  metadata: { batchWindow: 'FRI-CLOSE-05', rowsChecked: '48000', signer: 'Finance-Batch-Cert' },
  guidedSteps: [
    {
      label: 'Check AST-FIN-PAY01 baseline & Friday close window',
      hint: 'svc-payroll-sync is expected during scheduled payroll close windows.',
    },
    {
      label: 'Accept Marcus verification check or monitor without isolating AST-FIN-PAY01',
      hint: 'Do not isolate payroll infrastructure on scheduled batch traffic.',
    },
  ],
};

export const MULTI_DAY_SCENARIOS: readonly MultiDayScenarioTemplate[] = [
  {
    key: 'md_idp_spray',
    title: 'Distributed Password Spray Targeting Regional VPN Portal',
    severity: 'High',
    confidence: 85,
    source: 'Identity Gateway',
    category: 'Authentication',
    assetId: 'AST-IDP-01',
    userRef: 'm.keller',
    businessImpact: 'High — Sustained credential stuffing risks unauthorized VPN session access.',
    detectionRationale: '42 failed logins across 11 accounts originated from Tor/residential proxy pool 198.51.100.77.',
    summary:
      'AST-IDP-01 logged rapid password-spray failures with one late-shift MFA prompt on m.keller.',
    recommendedAction:
      'Block source IP 198.51.100.77, revoke active sessions if needed, and keep AST-IDP-01 online.',
    metadata: { sourceIp: '198.51.100.77', targetedAccounts: '11', protocol: 'SAML/VPN' },
    guidedSteps: [
      {
        label: 'Inspect authentication failure burst & check user baseline',
        hint: 'Verify whether any targeted account accepted MFA push.',
      },
      {
        label: 'Block attacking IP indicator without isolating shared AST-IDP-01',
        hint: 'AST-IDP-01 serves all 10+ enterprise systems.',
      },
    ],
  },
  {
    key: 'md_sales_beacon',
    title: 'Encoded PowerShell Process & Periodic C2 Beacon on Sales Laptop',
    severity: 'Critical',
    confidence: 90,
    source: 'Endpoint EDR',
    category: 'Process',
    assetId: 'WKSTN-FIN-014',
    userRef: 'claire.vance',
    businessImpact: 'Critical — Compromised corporate endpoint risks lateral movement into Finance.',
    detectionRationale: 'Endpoint EDR flagged -EncodedCommand spawn reaching external domain sync-edge.example.',
    summary:
      'Workstation spawned obfuscated powershell.exe issuing 60-second HTTPS heartbeats to sync-edge.example.',
    recommendedAction:
      'Escalate to Incident, preserve forensic snapshot, isolate endpoint, and block sync-edge.example.',
    metadata: { process: 'powershell.exe', beaconDomain: 'sync-edge.example', intervalSec: '60' },
    guidedSteps: [
      {
        label: 'Pin EDR process telemetry & verify change ticket absence',
        hint: 'EncodedCommand beacons outside #IT-* tickets require containment.',
      },
      {
        label: 'Isolate endpoint and preserve volatile forensic snapshot',
        hint: 'Notify Finance owner claire.vance alongside containment.',
      },
    ],
  },
  {
    key: 'md_cloud_snapshot_share',
    title: 'Cross-Account Cloud Snapshot Export Permission Detected',
    severity: 'Medium',
    confidence: 78,
    source: 'Cloud Audit',
    category: 'CloudAPI',
    assetId: 'AST-CLD-REG01',
    userRef: 'svc-telemetry',
    businessImpact: 'Medium — Snapshot share misconfiguration may expose staging configuration artifacts.',
    detectionRationale: 'ModifySnapshotAttribute added external AWS/Cloud account ID outside approved org list.',
    summary:
      'Cloud Audit recorded external snapshot share modification on AST-CLD-REG01 by svc-telemetry.',
    recommendedAction:
      'Classify as Misconfiguration, request IT/Cloud Ops remediation, and notify Engineering owner.',
    metadata: { api: 'ModifySnapshotAttribute', externalPrincipal: 'acct-991827', status: 'Flagged' },
    guidedSteps: [
      {
        label: 'Check AST-CLD-REG01 baseline & change approvals',
        hint: 'No maintenance ticket matches external account sharing.',
      },
      {
        label: 'Coordinate IT/Cloud remediation & notify owner',
        hint: 'Avoid taking production telemetry buckets offline abruptly.',
      },
    ],
  },
  {
    key: 'md_maint_cert_renew',
    title: 'Overnight Automated TLS Certificate Rotation on Mail Gateway',
    severity: 'Low',
    confidence: 48,
    source: 'DNS Resolver',
    category: 'System',
    assetId: 'AST-MAIL-GW01',
    userRef: 'svc-certbot',
    businessImpact: 'Low — Routine maintenance verification only; mail flow nominal.',
    detectionRationale: 'ACME DNS-01 TXT challenge and nginx reload triggered brief TLS handshake reset.',
    summary:
      'AST-MAIL-GW01 completed automated Let’s Encrypt/ACME renewal and reloaded mail relay daemon.',
    recommendedAction:
      'Verify expected certificate serial & close/monitor as Benign (do NOT isolate AST-MAIL-GW01).',
    metadata: { challenge: 'DNS-01', issuer: 'Asterion-Internal-CA', ticketRef: '#OPS-CERT-AUTO' },
    guidedSteps: [
      {
        label: 'Verify scheduled certificate renewal metadata',
        hint: 'Expected automated maintenance — safe to close cleanly.',
      },
    ],
  },
];

