import { DefensiveResponseId, TelemetryCategory } from '../soc/types';

export type AwosAppId =
  | 'mail'
  | 'service_desk'
  | 'soc_center'
  | 'chat'
  | 'files'
  | 'calendar'
  | 'portal';

export type SocCenterTabId =
  | 'shift_queue'
  | 'case_workspace'
  | 'network_logs'
  | 'desk_team';

export interface DesktopWindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  maximized: boolean;
}

export interface AwosState {
  openWindowIds: AwosAppId[];
  minimizedWindowIds: AwosAppId[];
  focusedWindowId: AwosAppId | null;
  windowBounds: Partial<Record<AwosAppId, DesktopWindowBounds>>;
  activeSocTab: SocCenterTabId;
  selectedAlertId: string;
  selectedIncidentId: string;
  startMenuOpen: boolean;
  notificationCenterOpen?: boolean;
  switcherOpen?: boolean;
}

export type ActionAuthorityLevel = 'independent' | 'senior_auth' | 'locked';

export type ToolPermissionId =
  | 'rollback'
  | 'rule_tuning'
  | 'delegation'
  | 'threat_hunt'
  | 'lead_upgrade';

export type SeniorAuthDecisionStatus =
  | 'Approved'
  | 'Returned - More Proof Needed'
  | 'Rejected - Business Impact'
  | 'Rejected - Hold';

export interface SeniorAuthRecord {
  id: string;
  shiftIndex: number;
  day: number;
  timestamp: string;
  requestKind: 'Action' | 'Rollback';
  actionId: DefensiveResponseId;
  targetRef: string;
  alertId?: string;
  incidentId?: string;
  reviewerNpcId: string;
  reviewerName: string;
  status: SeniorAuthDecisionStatus;
  reason: string;
  pinnedEvidenceCount: number;
}

export interface EvidenceEligibilityResult {
  eligible: boolean;
  reasonCode: 'ok' | 'missing_any_evidence' | 'incomplete_primary_proof' | 'missing_clearing_proof';
  primaryCategoriesMatched: TelemetryCategory[];
  verifiedTicketMatched: boolean;
  feedback: string;
}

export type ServiceDeskCategory =
  | 'Change Window'
  | 'Employee Support'
  | 'Facility'
  | 'Access & Identity'
  | 'Hardware & IT';
export type ServiceDeskStatus = 'Open' | 'Verified' | 'Resolved' | 'Closed';
export type ServiceDeskPriority = 'Low' | 'Medium' | 'High';

export interface TicketComment {
  id: string;
  author: string;
  timestamp: string;
  body: string;
}

export interface ServiceDeskTicket {
  id: string;
  title: string;
  category: ServiceDeskCategory;
  priority?: ServiceDeskPriority;
  requesterName: string;
  requesterDepartment: string;
  assignedTeam?: string;
  assetId?: string;
  userRef?: string;
  relatedAlertId?: string;
  status: ServiceDeskStatus;
  createdDay: number;
  createdTimestamp: string;
  summary: string;
  resolutionNote?: string;
  comments?: TicketComment[];
  shiftIndex: number;
}

export type ChatChannelId =
  | 'dm_marcus'
  | 'dm_elena'
  | 'dm_devon'
  | 'dm_priya'
  | 'chan_nightwatch'
  | 'chan_itops';

export interface ChatMessage {
  id: string;
  npcId: string;
  channelId?: ChatChannelId;
  senderName: string;
  senderKind: 'npc' | 'player' | 'system';
  day: number;
  simMinute: number;
  timestamp: string;
  body: string;
  read: boolean;
  relatedAlertId?: string;
  relatedTicketId?: string;
  isShift5AssistOffer?: boolean;
  assistAccepted?: boolean;
}

export type VirtualFolderPath = '/Handovers' | '/Incident-Reports' | '/Runbooks' | '/Archive-Notes';

export interface VirtualFileRecord {
  id: string;
  folder: VirtualFolderPath;
  filename: string;
  title: string;
  createdDay: number;
  createdTimestamp: string;
  shiftIndex?: number;
  author: string;
  content: string;
  sourceRefId?: string;
}

export interface SentEmailRecord {
  id: string;
  day: number;
  timestamp: string;
  to: string;
  subject: string;
  body: string;
  category: string;
  relatedAlertId?: string;
  relatedTicketId?: string;
}

export interface MailDraftRecord {
  id: string;
  to: string;
  subject: string;
  body: string;
  updatedAt: string;
}

export interface DesktopNotification {
  id: string;
  title: string;
  body: string;
  appId: AwosAppId;
  day: number;
  timestamp: string;
  read: boolean;
  tone: 'info' | 'warning' | 'positive';
  relatedAlertId?: string;
  relatedIncidentId?: string;
  relatedTicketId?: string;
}

export interface PortalAnnouncement {
  id: string;
  title: string;
  department: string;
  author: string;
  dateLabel: string;
  summary: string;
  read: boolean;
}

export type ShiftArchetype =
  | 'Quiet Watch'
  | 'Routine Operations'
  | 'Escalating Watch'
  | 'Critical Night';

export interface DesktopState {
  awos: AwosState;
  tickets: ServiceDeskTicket[];
  chatMessages: ChatMessage[];
  files: VirtualFileRecord[];
  authorizationLog: SeniorAuthRecord[];
  sentEmails?: SentEmailRecord[];
  mailDrafts?: MailDraftRecord[];
  archivedMailIds?: string[];
  notifications?: DesktopNotification[];
  portalAnnouncements?: PortalAnnouncement[];
  dismissedOnboardingShifts?: number[];
  nextTicketSeq: number;
  nextChatSeq: number;
  nextFileSeq: number;
  nextAuthSeq: number;
  nextSentMailSeq?: number;
  nextNotificationSeq?: number;
  shift5AssistUsed: boolean;
}
