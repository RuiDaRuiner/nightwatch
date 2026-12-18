import { CareerRankId, CareerState, HandoverRecord } from '../career/types';
import { SCENARIO_TRUTHS } from '../soc/scenarios';
import { SocAlert, SocIncident, SocState } from '../soc/types';
import { DEFAULT_RETENTION_LIMITS, NpcState, RetentionLimits } from '../types';
import { formatClockTime } from '../time/clock';
import {
  AwosState,
  ChatChannelId,
  ChatMessage,
  DesktopNotification,
  DesktopState,
  PortalAnnouncement,
  SeniorAuthRecord,
  ServiceDeskTicket,
  ShiftArchetype,
  VirtualFileRecord,
} from './types';
import { canUseShift5SupervisedAssist } from './authority';

export function inferChatChannelForMessage(m: ChatMessage): ChatChannelId {
  if (m.channelId) return m.channelId;
  switch (m.npcId) {
    case 'npc_marcus':
      return 'dm_marcus';
    case 'npc_elena':
      return 'dm_elena';
    case 'npc_devon':
      return 'dm_devon';
    case 'npc_priya':
      return 'dm_priya';
    default:
      return 'chan_nightwatch';
  }
}

export function createInitialAwosState(): AwosState {
  return {
    openWindowIds: ['soc_center'],
    minimizedWindowIds: [],
    focusedWindowId: 'soc_center',
    windowBounds: {},
    activeSocTab: 'shift_queue',
    selectedAlertId: 'ALRT-4018',
    selectedIncidentId: '',
    startMenuOpen: false,
    notificationCenterOpen: false,
    switcherOpen: false,
  };
}

export function createInitialRunbookFiles(): VirtualFileRecord[] {
  return [
    {
      id: 'FILE-RUNBOOK-01',
      folder: '/Runbooks',
      filename: '01-triage-and-baselines.md',
      title: 'SOC Runbook 01 — Triage, Baselines & Change Tickets',
      createdDay: 1,
      createdTimestamp: '22:00',
      author: 'Marcus Vance · Senior SOC Analyst',
      content:
        '1. Never isolate a shared gateway or database on a single anomaly.\n2. Always check Asset Baseline Notes and Service Desk tickets (#CHG-*, #IT-*) first.\n3. Pin matching logs before requesting Senior Authorization or escalating.',
    },
    {
      id: 'FILE-RUNBOOK-02',
      folder: '/Runbooks',
      filename: '02-blast-radius-containment.md',
      title: 'SOC Runbook 02 — Surgical Containment & Rollback',
      createdDay: 1,
      createdTimestamp: '22:00',
      author: 'Elena Park · Incident Response Lead',
      content:
        'Target the compromised user, email, or domain indicator whenever possible before touching shared infrastructure. Preserve volatile evidence before eradication, and verify clearing proof before rolling back.',
    },
    {
      id: 'FILE-RUNBOOK-03',
      folder: '/Runbooks',
      filename: '03-phishing-and-identity-checks.md',
      title: 'SOC Runbook 03 — Phishing & Identity Session Verification',
      createdDay: 1,
      createdTimestamp: '22:00',
      author: 'Elena Park · Incident Response Lead',
      content:
        'When reviewing phishing or MFA fatigue alerts:\n• Confirm sender authentication (SPF/DKIM) and attachment lineage in Email logs.\n• Cross-check employee reports in Service Desk (#SD-*) before revoking sessions.\n• Preserve snapshot and document root cause for morning handover.',
    },
    {
      id: 'FILE-NOTE-00',
      folder: '/Archive-Notes',
      filename: 'shift-0-evening-summary.md',
      title: 'Evening Crew Quick Desk Note (Pre-22:00)',
      createdDay: 1,
      createdTimestamp: '21:50',
      author: 'Elena Park · Incident Response Lead',
      content:
        'Welcome to your first night watch on Desk #01.\nDevon is testing #CHG-219 VPN failover until 01:30 UTC, and Finance has routine certificate maintenance on #IT-8841.\nKeep calm, pin supporting telemetry, and check with Marcus or me anytime.',
    },
  ];
}

export function createInitialTickets(): ServiceDeskTicket[] {
  return [
    {
      id: 'CHG-219',
      title: 'Scheduled VPN ASN Failover Test on AST-VPN-GW02',
      category: 'Change Window',
      priority: 'Medium',
      requesterName: 'Devon Reyes',
      requesterDepartment: 'IT Operations',
      assignedTeam: 'IT Infrastructure',
      assetId: 'AST-VPN-GW02',
      userRef: 'svc-payroll-sync',
      relatedAlertId: 'ALRT-4018',
      status: 'Verified',
      createdDay: 1,
      createdTimestamp: '21:45',
      summary:
        'Authorized failover routing check from AS64512 (198.51.100.42) running 21:45–01:30. Payroll batch cert auth traffic expected.',
      comments: [
        {
          id: 'TC-1',
          author: 'Devon Reyes',
          timestamp: '21:48',
          body: 'Change window active. Verified secondary path failover checksums before starting.',
        },
      ],
      shiftIndex: 1,
    },
    {
      id: 'IT-8841',
      title: 'Remote Finance ERP Certificate Refresh on WKSTN-FIN-014',
      category: 'Change Window',
      priority: 'Medium',
      requesterName: 'Devon Reyes',
      requesterDepartment: 'IT Operations',
      assignedTeam: 'Endpoint Management',
      assetId: 'WKSTN-FIN-014',
      userRef: 'it-admin-dreyes',
      relatedAlertId: 'ALRT-4019',
      status: 'Verified',
      createdDay: 1,
      createdTimestamp: '21:55',
      summary:
        'Approved remote RMM script via signed itsm-agent.exe to renew ERP TLS certificate for Hannah Kim workstation.',
      comments: [
        {
          id: 'TC-2',
          author: 'Devon Reyes',
          timestamp: '21:56',
          body: 'Signed RMM payload SHA-256 confirmed against IT Ops golden manifest.',
        },
      ],
      shiftIndex: 1,
    },
    {
      id: 'IT-902',
      title: '4th-Floor Docking Station DisplayPort Flicker — Desk #04',
      category: 'Hardware & IT',
      priority: 'Low',
      requesterName: 'Priya Nair',
      requesterDepartment: 'Security Operations',
      assignedTeam: 'Desktop Support',
      status: 'Open',
      createdDay: 1,
      createdTimestamp: '21:30',
      summary:
        'Monitor B on Day Shift Desk #04 intermittently drops signal when USB-C dock warms up. Replacement cable requested for morning crew.',
      comments: [],
      shiftIndex: 1,
    },
    {
      id: 'ACC-118',
      title: 'Quarterly Contractor Badge Audit — Server Vault Escort Policy',
      category: 'Access & Identity',
      priority: 'Low',
      requesterName: 'Nadia Okafor',
      requesterDepartment: 'Security Leadership',
      assignedTeam: 'Physical & IAM Security',
      status: 'Resolved',
      createdDay: 1,
      createdTimestamp: '20:40',
      summary:
        'Confirmed all temporary vendor badges expired at 19:00; overnight vault access remains limited to SOC & IT Operations badges.',
      resolutionNote: 'Verified zero active vendor access tokens remaining after 19:00.',
      comments: [],
      shiftIndex: 1,
    },
  ];
}

export function createInitialChatMessages(playerName = 'Alex Mercer'): ChatMessage[] {
  return [
    {
      id: 'CHAT-1',
      npcId: 'npc_marcus',
      channelId: 'dm_marcus',
      senderName: 'Marcus Vance',
      senderKind: 'npc',
      day: 1,
      simMinute: 0,
      timestamp: '22:00',
      body: `Welcome to Night Watch, ${playerName}. Start cleanly in SOC Center → Shift Queue, and check Service Desk if #CHG-219 pops up. Ping me on the floor or request Senior Sign-Off anytime you confirm an actual threat.`,
      read: false,
      relatedAlertId: 'ALRT-4018',
      relatedTicketId: 'CHG-219',
    },
    {
      id: 'CHAT-2',
      npcId: 'npc_elena',
      channelId: 'dm_elena',
      senderName: 'Elena Park',
      senderKind: 'npc',
      day: 1,
      simMinute: 0,
      timestamp: '22:00',
      body: 'I am at Lead Desk #03 wrapping evening notes until 01:30. No rush timers tonight—use Hold whenever you want to read logs or runbooks calmly.',
      read: false,
    },
    {
      id: 'CHAT-3',
      npcId: 'npc_marcus',
      channelId: 'chan_nightwatch',
      senderName: 'Marcus Vance',
      senderKind: 'npc',
      day: 1,
      simMinute: 0,
      timestamp: '22:00',
      body: 'Night crew logged in at 22:00. Espresso machine is warmed up in the Pantry, and evening handover left the queue tidy.',
      read: true,
    },
    {
      id: 'CHAT-4',
      npcId: 'npc_devon',
      channelId: 'chan_itops',
      senderName: 'Devon Reyes',
      senderKind: 'npc',
      day: 1,
      simMinute: 0,
      timestamp: '22:00',
      body: 'IT Ops notice: #CHG-219 (VPN failover) and #IT-8841 (Finance cert refresh) are both live and approved.',
      read: true,
      relatedTicketId: 'CHG-219',
    },
  ];
}

export function createInitialNotifications(): DesktopNotification[] {
  return [
    {
      id: 'NOTIF-1',
      title: 'Shift #1 Desk Ready',
      body: 'AWOS Desk #01 initialized. Review Shift Queue and Service Desk change windows before acting.',
      appId: 'soc_center',
      day: 1,
      timestamp: '22:00',
      read: false,
      tone: 'info',
      relatedAlertId: 'ALRT-4018',
    },
    {
      id: 'NOTIF-2',
      title: 'Unread Handover Mail from Elena Park',
      body: 'Welcome to Night Shift — Priority Handover Notes awaits in Asterion Mail.',
      appId: 'mail',
      day: 1,
      timestamp: '22:00',
      read: false,
      tone: 'info',
    },
  ];
}

export function createInitialPortalAnnouncements(): PortalAnnouncement[] {
  return [
    {
      id: 'ANN-1',
      title: 'Night Operations Quiet-Hours & Evidence Discipline',
      department: 'Security Leadership',
      author: 'Nadia Okafor · Director of Cybersecurity',
      dateLabel: 'Updated This Week',
      summary:
        'Verify Asset Baselines and Service Desk change tickets before isolating shared servers. Intern containment actions require Senior Sign-Off with pinned primary evidence.',
      read: false,
    },
    {
      id: 'ANN-2',
      title: 'Seattle Satellite Onboarding & Finance Payroll Windows',
      department: 'IT Operations',
      author: 'Devon Reyes · IT Systems Engineer',
      dateLabel: 'Today · 18:30',
      summary:
        'Finance payroll reconciliation batches run overnight; always coordinate with Claire Novak before disrupting AST-FIN-* endpoints unless active compromise is verified.',
      read: false,
    },
    {
      id: 'ANN-3',
      title: '4th-Floor Pantry & Ergonomics Refresh',
      department: 'Facilities & Workplace',
      author: 'Asterion Workplace Ops',
      dateLabel: 'Yesterday',
      summary:
        'Chamomile herbal tea, filtered water dispenser cartridges, and quiet break sofa cushions have been refreshed for the overnight watch.',
      read: true,
    },
  ];
}

export function createInitialDesktopState(playerName = 'Alex Mercer'): DesktopState {
  return {
    awos: createInitialAwosState(),
    tickets: createInitialTickets(),
    chatMessages: createInitialChatMessages(playerName),
    files: createInitialRunbookFiles(),
    authorizationLog: [],
    sentEmails: [],
    mailDrafts: [],
    archivedMailIds: [],
    notifications: createInitialNotifications(),
    portalAnnouncements: createInitialPortalAnnouncements(),
    dismissedOnboardingShifts: [],
    nextTicketSeq: 303,
    nextChatSeq: 5,
    nextFileSeq: 1,
    nextAuthSeq: 1,
    nextSentMailSeq: 1,
    nextNotificationSeq: 3,
    shift5AssistUsed: false,
  };
}

export function pruneDesktopState(
  desktop: DesktopState,
  limits: RetentionLimits = DEFAULT_RETENTION_LIMITS,
): DesktopState {
  const openTickets = desktop.tickets.filter((t) => t.status === 'Open' || t.status === 'Verified');
  const closedTickets = desktop.tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed');
  const keptClosedTickets = closedTickets.slice(
    0,
    Math.max(0, limits.maxTickets - openTickets.length),
  );
  const tickets = [...openTickets, ...keptClosedTickets].slice(0, Math.max(1, limits.maxTickets));

  const runbooks = desktop.files.filter((f) => f.folder === '/Runbooks');
  const dynamicFiles = desktop.files
    .filter((f) => f.folder !== '/Runbooks')
    .slice(0, Math.max(1, limits.maxVirtualFiles - runbooks.length));
  const files = [...dynamicFiles, ...runbooks];

  return {
    ...desktop,
    tickets,
    files,
    chatMessages: desktop.chatMessages.slice(0, Math.max(1, limits.maxChatMessages)),
    authorizationLog: desktop.authorizationLog.slice(0, Math.max(1, limits.maxAuthLog)),
    sentEmails: (desktop.sentEmails ?? []).slice(0, 30),
    mailDrafts: (desktop.mailDrafts ?? []).slice(0, 12),
    archivedMailIds: (desktop.archivedMailIds ?? []).slice(0, 40),
    notifications: (desktop.notifications ?? []).slice(0, 30),
  };
}

export function appendDesktopNotification(
  desktop: DesktopState,
  notif: Omit<DesktopNotification, 'id'>,
): DesktopState {
  const seq = desktop.nextNotificationSeq ?? 10;
  const full: DesktopNotification = {
    id: `NOTIF-${seq}`,
    ...notif,
  };
  return pruneDesktopState({
    ...desktop,
    notifications: [full, ...(desktop.notifications ?? [])],
    nextNotificationSeq: seq + 1,
  });
}

export function normalizeDesktopState(
  raw: Partial<DesktopState> | undefined,
  soc?: SocState,
  career?: CareerState,
  playerName = 'Alex Mercer',
): DesktopState {
  const base = createInitialDesktopState(playerName);
  const awos: AwosState = {
    ...base.awos,
    ...(raw?.awos ?? {}),
    openWindowIds:
      Array.isArray(raw?.awos?.openWindowIds) && raw.awos.openWindowIds.length > 0
        ? raw.awos.openWindowIds
        : base.awos.openWindowIds,
    minimizedWindowIds: Array.isArray(raw?.awos?.minimizedWindowIds)
      ? raw.awos.minimizedWindowIds
      : [],
    windowBounds: raw?.awos?.windowBounds ? { ...raw.awos.windowBounds } : {},
    notificationCenterOpen: raw?.awos?.notificationCenterOpen ?? false,
    switcherOpen: raw?.awos?.switcherOpen ?? false,
  };

  const files = Array.isArray(raw?.files) && raw.files.length > 0 ? [...raw.files] : [...base.files];
  if ((!raw || !Array.isArray(raw.files)) && soc) {
    for (const inc of soc.incidents) {
      if (inc.report && !files.some((f) => f.sourceRefId === inc.id)) {
        files.unshift({
          id: `FILE-PIR-${inc.id}`,
          folder: '/Incident-Reports',
          filename: `PIR-${inc.id}.md`,
          title: `Post-Incident Review: ${inc.id} (${inc.title})`,
          createdDay: 1,
          createdTimestamp: inc.report.generatedAt,
          author: inc.report.author,
          sourceRefId: inc.id,
          content: `Executive Summary: ${inc.report.executiveSummary}\nRoot Cause: ${inc.report.rootCause}\nLessons Learned: ${inc.report.lessonsLearned}`,
        });
      }
    }
  }
  if ((!raw || !Array.isArray(raw.files)) && career) {
    for (const h of career.handovers) {
      if (!files.some((f) => f.sourceRefId === h.id)) {
        files.unshift({
          id: `FILE-HND-${h.id}`,
          folder: '/Handovers',
          filename: `SHIFT-${h.shiftIndex ?? h.day}.md`,
          title: `Shift #${h.shiftIndex ?? h.day} Handover (${h.qualityVerdict})`,
          createdDay: h.day,
          createdTimestamp: h.timestamp,
          shiftIndex: h.shiftIndex ?? h.day,
          author: h.author,
          sourceRefId: h.id,
          content: `Incoming: ${h.incomingLead}\nOpen Alerts: ${h.openAlertsCount} · Open Incidents: ${h.openIncidentsCount}\nNotes: ${h.summaryNote}`,
        });
      }
    }
  }

  return pruneDesktopState({
    awos,
    tickets: Array.isArray(raw?.tickets) && raw.tickets.length > 0 ? raw.tickets : base.tickets,
    chatMessages:
      Array.isArray(raw?.chatMessages) && raw.chatMessages.length > 0
        ? raw.chatMessages
        : base.chatMessages,
    files,
    authorizationLog: Array.isArray(raw?.authorizationLog) ? raw.authorizationLog : [],
    sentEmails: Array.isArray(raw?.sentEmails) ? raw.sentEmails : [],
    mailDrafts: Array.isArray(raw?.mailDrafts) ? raw.mailDrafts : [],
    archivedMailIds: Array.isArray(raw?.archivedMailIds) ? raw.archivedMailIds : [],
    notifications:
      Array.isArray(raw?.notifications) && raw.notifications.length > 0
        ? raw.notifications
        : base.notifications,
    portalAnnouncements:
      Array.isArray(raw?.portalAnnouncements) && raw.portalAnnouncements.length > 0
        ? raw.portalAnnouncements
        : base.portalAnnouncements,
    dismissedOnboardingShifts: Array.isArray(raw?.dismissedOnboardingShifts)
      ? raw.dismissedOnboardingShifts
      : [],
    nextTicketSeq: raw?.nextTicketSeq ?? base.nextTicketSeq,
    nextChatSeq: raw?.nextChatSeq ?? base.nextChatSeq,
    nextFileSeq: raw?.nextFileSeq ?? base.nextFileSeq,
    nextAuthSeq: raw?.nextAuthSeq ?? base.nextAuthSeq,
    nextSentMailSeq: raw?.nextSentMailSeq ?? base.nextSentMailSeq,
    nextNotificationSeq: raw?.nextNotificationSeq ?? base.nextNotificationSeq,
    shift5AssistUsed: raw?.shift5AssistUsed ?? false,
  });
}

export function appendAuthorizationRecord(
  desktop: DesktopState,
  record: SeniorAuthRecord,
): DesktopState {
  return pruneDesktopState({
    ...desktop,
    authorizationLog: [record, ...desktop.authorizationLog],
    nextAuthSeq: desktop.nextAuthSeq + 1,
  });
}

export function appendChatMessage(
  desktop: DesktopState,
  msg: Omit<ChatMessage, 'id'>,
): DesktopState {
  const full: ChatMessage = {
    id: `CHAT-${desktop.nextChatSeq}`,
    ...msg,
    channelId: msg.channelId ?? inferChatChannelForMessage({ id: '', ...msg }),
  };
  return pruneDesktopState({
    ...desktop,
    chatMessages: [full, ...desktop.chatMessages],
    nextChatSeq: desktop.nextChatSeq + 1,
  });
}

export function recordPirFileInDesktop(
  desktop: DesktopState,
  incident: SocIncident,
  day: number,
  shiftIndex: number,
): DesktopState {
  if (!incident.report) return desktop;
  const existingIdx = desktop.files.findIndex((f) => f.sourceRefId === incident.id);
  const fileRecord: VirtualFileRecord = {
    id: existingIdx >= 0 ? desktop.files[existingIdx].id : `FILE-${desktop.nextFileSeq}`,
    folder: '/Incident-Reports',
    filename: `PIR-${incident.id}.md`,
    title: `Post-Incident Review: ${incident.id} (${incident.title})`,
    createdDay: day,
    createdTimestamp: incident.report.generatedAt,
    shiftIndex,
    author: incident.report.author,
    sourceRefId: incident.id,
    content: `Executive Summary: ${incident.report.executiveSummary}\nRoot Cause: ${incident.report.rootCause}\nContainment: ${incident.report.containmentSummary}\nLessons Learned: ${incident.report.lessonsLearned}`,
  };
  const files =
    existingIdx >= 0
      ? desktop.files.map((f, idx) => (idx === existingIdx ? fileRecord : f))
      : [fileRecord, ...desktop.files];
  return pruneDesktopState({
    ...desktop,
    files,
    nextFileSeq: existingIdx >= 0 ? desktop.nextFileSeq : desktop.nextFileSeq + 1,
  });
}

export function recordHandoverFileInDesktop(
  desktop: DesktopState,
  handover: HandoverRecord,
): DesktopState {
  const fileRecord: VirtualFileRecord = {
    id: `FILE-${desktop.nextFileSeq}`,
    folder: '/Handovers',
    filename: `SHIFT-${handover.shiftIndex ?? handover.day}.md`,
    title: `Shift #${handover.shiftIndex ?? handover.day} Handover (${handover.qualityVerdict})`,
    createdDay: handover.day,
    createdTimestamp: handover.timestamp,
    shiftIndex: handover.shiftIndex ?? handover.day,
    author: handover.author,
    sourceRefId: handover.id,
    content: `Incoming Lead: ${handover.incomingLead}\nOpen Alerts: ${handover.openAlertsCount} · Open Incidents: ${handover.openIncidentsCount}\nNotes: ${handover.summaryNote}`,
  };
  return pruneDesktopState({
    ...desktop,
    files: [fileRecord, ...desktop.files],
    nextFileSeq: desktop.nextFileSeq + 1,
  });
}

export function syncTicketsWithAlertOutcome(
  desktop: DesktopState,
  alert: SocAlert,
  resolutionNote: string,
): DesktopState {
  let changed = false;
  const tickets = desktop.tickets.map((t) => {
    if (t.relatedAlertId === alert.id || (alert.status === 'Closed' && t.assetId === alert.assetId && t.status === 'Open')) {
      changed = true;
      return {
        ...t,
        status: alert.status === 'Closed' ? ('Resolved' as const) : ('Verified' as const),
        resolutionNote: resolutionNote || t.resolutionNote || `Correlated via ${alert.id}.`,
      };
    }
    return t;
  });
  return changed ? { ...desktop, tickets } : desktop;
}

const ARCHETYPE_ROTATION: readonly ShiftArchetype[] = [
  'Routine Operations',
  'Escalating Watch',
  'Quiet Watch',
  'Routine Operations',
  'Critical Night',
  'Quiet Watch',
  'Escalating Watch',
];

export function selectNextShiftArchetype(
  shiftIndex: number,
  seed: number,
  history: readonly ShiftArchetype[] = [],
): ShiftArchetype {
  if (shiftIndex === 1) return 'Routine Operations';
  if (shiftIndex === 2) return 'Routine Operations';
  if (shiftIndex === 3) return 'Escalating Watch';
  if (shiftIndex === 4) return 'Quiet Watch';
  if (shiftIndex === 5) return 'Critical Night';

  const prev = history[0];
  const candidate = ARCHETYPE_ROTATION[(shiftIndex + (seed % 7)) % ARCHETYPE_ROTATION.length];
  if (prev === 'Critical Night' && candidate === 'Critical Night') {
    return 'Quiet Watch';
  }
  if (prev === 'Quiet Watch' && candidate === 'Quiet Watch') {
    return 'Routine Operations';
  }
  return candidate;
}

export function getShiftOnboardingGuide(shiftIndex: number): {
  title: string;
  subtitle: string;
  steps: string[];
} | null {
  switch (shiftIndex) {
    case 1:
      return {
        title: 'Shift #1 Orientation — Grounded Triage & Senior Sign-Off',
        subtitle: 'All 7 AWOS apps are openable from the desktop or taskbar. Use Hold anytime to read calmly.',
        steps: [
          'Check Asterion Mail & Service Desk (#CHG-219, #IT-8841) before isolating shared infrastructure.',
          'Pin correlated telemetry logs in Case Workspace before requesting Senior Sign-Off.',
          'Verify expected change tickets cleanly instead of blocking routine maintenance.',
        ],
      };
    case 2:
      return {
        title: 'Shift #2 Continuity — Noise Filtering & Workplace Notes',
        subtitle: 'Practice separating developer/RMM noise from genuine endpoint anomalies.',
        steps: [
          'Inspect #FAC-204 in Service Desk and chat with Marcus or Devon on the floor.',
          'Close verified false positives with concise analyst notes.',
        ],
      };
    case 3:
      return {
        title: 'Shift #3 Escalating Watch — Identity & Employee Correlation',
        subtitle: 'Correlate user support tickets with MFA & session telemetry.',
        steps: [
          'Watch Service Desk for employee-submitted MFA reports (#SD-302).',
          'Prefer targeted session revocation / account containment over broad host isolation.',
        ],
      };
    case 4:
      return {
        title: 'Shift #4 Quiet Watch — Recovery Readiness & Coworker Sync',
        subtitle: 'A calmer overnight watch to practice Runbook verification and team rapport.',
        steps: [
          'Review Files (/Runbooks) and Calendar for upcoming posture briefings.',
          'Use safe rollback or recovery workflows if clearing proof confirms maintenance.',
        ],
      };
    case 5:
      return {
        title: 'Shift #5 Critical Night — Concurrent Queue Priority',
        subtitle: 'Two active priorities may compete; prioritize active exfiltration or beacons.',
        steps: [
          'Use Asterion Chat if Marcus offers supervised verification on Friday Finance batch noise.',
          'Document root cause and lessons learned in a Post-Incident Review before 06:00 handover.',
        ],
      };
    default:
      return null;
  }
}

export function stepDesktopSimulation(
  desktop: DesktopState,
  soc: SocState,
  career: CareerState,
  npcs: readonly NpcState[],
  totalSimMinutes: number,
  day: number,
  minuteOfDay: number,
  shiftIndex: number,
): DesktopState {
  let next = desktop;
  const ts = formatClockTime(minuteOfDay);

  // Shift #3: Employee Support Ticket #SD-302 correlates with hannah.kim suspicious login
  const hannahAlert = soc.alerts.find(
    (a) => a.scenarioKey === 'vpn_session_hijack_1' || a.userRef === 'hannah.kim',
  );
  if (hannahAlert && !next.tickets.some((t) => t.id === 'SD-302')) {
    const ticket: ServiceDeskTicket = {
      id: 'SD-302',
      title: 'Unexpected Midnight MFA Prompt Reported by Finance',
      category: 'Employee Support',
      priority: 'High',
      requesterName: 'Hannah Kim',
      requesterDepartment: 'Finance & Payroll',
      assignedTeam: 'Security Operations',
      assetId: hannahAlert.assetId,
      userRef: 'hannah.kim',
      relatedAlertId: hannahAlert.id,
      status: 'Open',
      createdDay: day,
      createdTimestamp: ts,
      summary:
        'Hannah Kim submitted an after-hours ticket reporting unexpected MFA login prompts she did not initiate.',
      comments: [],
      shiftIndex,
    };
    next = pruneDesktopState({
      ...next,
      tickets: [ticket, ...next.tickets],
    });
    next = appendDesktopNotification(next, {
      title: 'New Service Desk Ticket #SD-302',
      body: `Hannah Kim reported unexpected midnight MFA prompts (${hannahAlert.assetId}).`,
      appId: 'service_desk',
      day,
      timestamp: ts,
      read: false,
      tone: 'warning',
      relatedAlertId: hannahAlert.id,
      relatedTicketId: 'SD-302',
    });
  }

  // Shift #2 non-cyber workplace ticket: Pantry espresso breaker
  if (
    shiftIndex === 2 &&
    minuteOfDay === 23 * 60 + 40 &&
    !next.tickets.some((t) => t.id === 'FAC-204')
  ) {
    const facTicket: ServiceDeskTicket = {
      id: 'FAC-204',
      title: 'Pantry Espresso Machine Breaker Tripped',
      category: 'Facility',
      priority: 'Low',
      requesterName: 'Marcus Vance',
      requesterDepartment: 'Security Operations',
      assignedTeam: 'Facilities',
      status: 'Open',
      createdDay: day,
      createdTimestamp: ts,
      summary:
        '4th-floor Pantry espresso outlet tripped again. Herbal tea kettle still works fine, or ask Devon in Server Vault before 23:50.',
      comments: [],
      shiftIndex,
    };
    next = appendChatMessage(
      { ...next, tickets: [facTicket, ...next.tickets] },
      {
        npcId: 'npc_marcus',
        channelId: 'chan_nightwatch',
        senderName: 'Marcus Vance',
        senderKind: 'npc',
        day,
        simMinute: totalSimMinutes,
        timestamp: ts,
        body: 'Espresso breaker tripped in the Pantry again. Grab chamomile tea or catch Devon before he leaves at 23:50.',
        read: false,
        relatedTicketId: 'FAC-204',
      },
    );
    next = appendDesktopNotification(next, {
      title: 'Facility Ticket #FAC-204',
      body: 'Pantry espresso breaker tripped — Marcus pinged #night-watch-floor.',
      appId: 'chat',
      day,
      timestamp: ts,
      read: false,
      tone: 'info',
      relatedTicketId: 'FAC-204',
    });
  }

  // Shift #5 supervised verification assist offer for coaching-buffered Junior Analyst
  const payrollAlert = soc.alerts.find(
    (a) =>
      (a.assetId === 'AST-FIN-PAY01' || a.scenarioKey === 'shift5_payroll_noise') &&
      a.status !== 'Closed',
  );
  if (
    canUseShift5SupervisedAssist(career.rankId as CareerRankId, shiftIndex, payrollAlert, next) &&
    !next.chatMessages.some((m) => m.isShift5AssistOffer) &&
    npcs.some((n) => n.id === 'npc_marcus' && n.onDuty)
  ) {
    next = appendChatMessage(next, {
      npcId: 'npc_marcus',
      channelId: 'dm_marcus',
      senderName: 'Marcus Vance',
      senderKind: 'npc',
      day,
      simMinute: totalSimMinutes,
      timestamp: ts,
      body: `I have eyes on the Friday batch schedule for ${payrollAlert!.assetId}. Want me to verify ${payrollAlert!.id} while you focus on the other alert?`,
      read: false,
      relatedAlertId: payrollAlert!.id,
      isShift5AssistOffer: true,
      assistAccepted: false,
    });
    next = appendDesktopNotification(next, {
      title: 'Marcus Vance Offered Assist',
      body: `Check Asterion Chat: Marcus can verify ${payrollAlert!.id} while you triage.`,
      appId: 'chat',
      day,
      timestamp: ts,
      read: false,
      tone: 'positive',
      relatedAlertId: payrollAlert!.id,
    });
  }

  return next;
}

export function acceptShift5SupervisedAssist(
  desktop: DesktopState,
  soc: SocState,
  rankId: CareerRankId,
  shiftIndex: number,
  alertId: string,
  day: number,
  simMinute: number,
  timestamp: string,
): { desktop: DesktopState; soc: SocState; error?: string } {
  const alert = soc.alerts.find((a) => a.id === alertId);
  if (!canUseShift5SupervisedAssist(rankId, shiftIndex, alert, desktop)) {
    return {
      desktop,
      soc,
      error: 'Supervised assist offer is only available to Junior Analysts during Shift #5.',
    };
  }
  const updatedAlerts = soc.alerts.map((a) =>
    a.id === alertId
      ? {
          ...a,
          owner: 'Marcus Vance (Verify)',
          status: 'Monitoring' as const,
          analystNote:
            (a.analystNote ? `${a.analystNote}\n` : '') +
            'Marcus Vance confirmed Friday payroll batch schedule match; keeping under passive watch.',
          timeline: [
            ...a.timeline,
            {
              timestamp,
              actor: 'Marcus Vance',
              action: 'Accepted supervised verification check on Finance batch window',
            },
          ],
        }
      : a,
  );
  const nextDesktop = appendChatMessage(
    {
      ...desktop,
      shift5AssistUsed: true,
      chatMessages: desktop.chatMessages.map((m) =>
        m.isShift5AssistOffer ? { ...m, assistAccepted: true, read: true } : m,
      ),
    },
    {
      npcId: 'npc_marcus',
      channelId: 'dm_marcus',
      senderName: 'Marcus Vance',
      senderKind: 'npc',
      day,
      simMinute,
      timestamp,
      body: `On it — checking ${alertId} against Finance's Friday batch ticket now. Focus on your primary trace.`,
      read: false,
      relatedAlertId: alertId,
    },
  );
  return {
    desktop: nextDesktop,
    soc: { ...soc, alerts: updatedAlerts },
  };
}

export function generateSafeScenarioSummaryNote(alert: SocAlert): string {
  const truth = alert.scenarioKey ? SCENARIO_TRUTHS[alert.scenarioKey] : undefined;
  return truth?.summaryNote ?? alert.summary;
}
