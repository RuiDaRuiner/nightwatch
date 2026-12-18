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

export type ServiceDeskCategory = 'Change Window' | 'Employee Support' | 'Facility';
export type ServiceDeskStatus = 'Open' | 'Verified' | 'Resolved' | 'Closed';

export interface ServiceDeskTicket {
  id: string;
  title: string;
  category: ServiceDeskCategory;
  requesterName: string;
  requesterDepartment: string;
  assetId?: string;
  userRef?: string;
  relatedAlertId?: string;
  status: ServiceDeskStatus;
  createdDay: number;
  createdTimestamp: string;
  summary: string;
  resolutionNote?: string;
  shiftIndex: number;
}

export interface ChatMessage {
  id: string;
  npcId: string;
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
  nextTicketSeq: number;
  nextChatSeq: number;
  nextFileSeq: number;
  nextAuthSeq: number;
  shift5AssistUsed: boolean;
}
