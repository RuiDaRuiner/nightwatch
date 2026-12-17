import {
  AlertSeverity,
  AlertStatus,
  HypothesisStatus,
  IncidentStatus,
} from '../../game/soc/types';

export type SocTabId =
  | 'overview'
  | 'alerts'
  | 'investigations'
  | 'incidents'
  | 'reports'
  | 'events'
  | 'assets'
  | 'messages'
  | 'calendar'
  | 'team'
  | 'projects'
  | 'specializations'
  | 'career'
  | 'executive'
  | 'company';

export function severityBadgeClass(severity: AlertSeverity): string {
  switch (severity) {
    case 'Critical':
      return 'text-rose-200 border-rose-500/50 bg-rose-950/60';
    case 'High':
      return 'text-amber-200 border-amber-500/50 bg-amber-950/50';
    case 'Medium':
      return 'text-sky-200 border-sky-500/50 bg-sky-950/50';
    default:
      return 'text-slate-300 border-slate-600/60 bg-slate-900/70';
  }
}

export function alertStatusClass(status: AlertStatus): string {
  switch (status) {
    case 'Escalated':
      return 'text-rose-300 border-rose-500/40 bg-rose-950/40';
    case 'In Progress':
      return 'text-teal-200 border-teal-500/40 bg-teal-950/50';
    case 'Monitoring':
      return 'text-sky-200 border-sky-500/40 bg-sky-950/40';
    case 'Closed':
      return 'text-slate-400 border-slate-700 bg-slate-900/50';
    case 'Reopened':
      return 'text-amber-200 border-amber-500/40 bg-amber-950/40';
    default:
      return 'text-amber-300 border-amber-500/50 bg-amber-950/40';
  }
}

export function incidentStatusClass(status: IncidentStatus): string {
  switch (status) {
    case 'Open':
      return 'text-rose-200 border-rose-500/50 bg-rose-950/50';
    case 'Investigating':
      return 'text-amber-200 border-amber-500/50 bg-amber-950/50';
    case 'Contained':
      return 'text-teal-200 border-teal-500/50 bg-teal-950/50';
    case 'Eradicating':
      return 'text-sky-200 border-sky-500/50 bg-sky-950/50';
    case 'Recovering':
      return 'text-emerald-200 border-emerald-500/50 bg-emerald-950/50';
    case 'Closed':
      return 'text-slate-400 border-slate-700 bg-slate-900/60';
  }
}

export function hypothesisStatusClass(status: HypothesisStatus): string {
  switch (status) {
    case 'Supported':
      return 'text-emerald-200 border-emerald-500/50 bg-emerald-950/50';
    case 'Refuted':
      return 'text-rose-200 border-rose-500/40 bg-rose-950/40';
    default:
      return 'text-amber-200 border-amber-500/40 bg-amber-950/40';
  }
}
