import { DepartmentReputation } from '../career/types';
import { EnterpriseAsset } from '../soc/types';

export type ProjectStatus = 'Proposed' | 'Active' | 'Paused' | 'Completed';

export type ProjectCategory =
  | 'Telemetry'
  | 'Response'
  | 'Identity'
  | 'Infrastructure'
  | 'Governance';

export interface SecurityProject {
  id: string;
  title: string;
  category: ProjectCategory;
  description: string;
  costBudgetK: number;
  durationShifts: number;
  progress: number; // 0..100
  status: ProjectStatus;
  leadNpcId: string | null;
  sponsorDept: keyof DepartmentReputation;
  measurableOutcome: string;
  riskNote: string;
  postureGain: number;
  confidenceGain: number;
  reducesNoise: boolean;
}

export interface TeamMemberOpsProfile {
  npcId: string;
  skillLevel: number; // 0..100
  workload: number; // 0..100
  morale: number; // 0..100
  strengths: string;
  tradeOffNote: string;
  assignedAlertId: string | null;
  assignmentProgress: number; // 0..100
  assignmentNote: string;
  mentoredToday: boolean;
}

export interface BudgetAllocation {
  quarterlyTotalK: number;
  spentOnProjectsK: number;
  toolingReserveK: number;
  trainingReserveK: number;
  incidentReadinessK: number;
}

export interface EnterpriseExpansionEvent {
  id: string;
  minShiftDay: number;
  title: string;
  description: string;
  triggered: boolean;
  newEmployees: number;
  newOffices: number;
  newAsset?: EnterpriseAsset;
  postureDelta: number;
}

export interface OperationsState {
  teamProfiles: TeamMemberOpsProfile[];
  projects: SecurityProject[];
  budget: BudgetAllocation;
  expansions: EnterpriseExpansionEvent[];
  lastOpsTickMinute: number;
}
