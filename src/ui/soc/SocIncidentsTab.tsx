import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckSquare,
  FileText,
  GitMerge,
  RotateCcw,
  Shield,
  Square,
} from 'lucide-react';
import {
  DEFENSIVE_ACTIONS,
  buildUnifiedIncidentTimeline,
  computeBlastRadius,
} from '../../game/soc/responseCatalog';
import {
  resolveActionAuthority,
  resolveToolAuthority,
} from '../../game/desktop/authority';
import {
  DefensiveResponseId,
  IncidentStatus,
  UnifiedTimelineItem,
  ValidationStepId,
} from '../../game/soc/types';
import { useNightwatchStore } from '../../game/store';
import { incidentStatusClass, severityBadgeClass } from './socStyles';

interface SocIncidentsTabProps {
  selectedIncidentId: string;
  onSelectIncident: (id: string) => void;
  onOpenAlert: (alertId: string) => void;
  onOpenReport: (incidentId: string) => void;
}

const INCIDENT_STATUSES: IncidentStatus[] = [
  'Open',
  'Investigating',
  'Contained',
  'Eradicating',
  'Recovering',
  'Closed',
];

const VALIDATION_STEPS: Array<{ id: ValidationStepId; label: string }> = [
  { id: 'containment_verified', label: 'Containment verified (spread stopped)' },
  { id: 'eradication_confirmed', label: 'Eradication confirmed (root cause removed)' },
  { id: 'service_recovered', label: 'Service recovery & health check complete' },
  { id: 'stakeholder_notified', label: 'Asset / business owner notified' },
  { id: 'pir_completed', label: 'Post-Incident Review generated' },
];

export function SocIncidentsTab({
  selectedIncidentId,
  onSelectIncident,
  onOpenAlert,
  onOpenReport,
}: SocIncidentsTabProps) {
  const soc = useNightwatchStore((s) => s.soc);
  const career = useNightwatchStore((s) => s.career);
  const desktop = useNightwatchStore((s) => s.desktop);
  const setIncidentStatus = useNightwatchStore((s) => s.setIncidentStatus);
  const setIncidentNotes = useNightwatchStore((s) => s.setIncidentNotes);
  const correlateAlertToIncident = useNightwatchStore((s) => s.correlateAlertToIncident);
  const requestActionWithAuthority = useNightwatchStore((s) => s.requestActionWithAuthority);
  const requestRollbackWithAuthority = useNightwatchStore((s) => s.requestRollbackWithAuthority);
  const toggleIncidentValidation = useNightwatchStore((s) => s.toggleIncidentValidation);
  const generateReportForIncident = useNightwatchStore((s) => s.generateReportForIncident);

  const [selectedActionId, setSelectedActionId] =
    useState<DefensiveResponseId>('isolate_endpoint');
  const [targetInput, setTargetInput] = useState('');
  const [rollbackNotes, setRollbackNotes] = useState<Record<string, string>>({});
  const [authFeedback, setAuthFeedback] = useState<{
    executed: boolean;
    decision: string;
    reason: string;
  } | null>(null);
  const [linkCandidateId, setLinkCandidateId] = useState('');
  const [timelineFilter, setTimelineFilter] = useState<
    'All' | UnifiedTimelineItem['kind']
  >('All');

  const actionAuthority = resolveActionAuthority(career.rankId, selectedActionId);
  const rollbackAuthority = resolveToolAuthority(career.rankId, 'rollback');

  const active =
    soc.incidents.find((i) => i.id === selectedIncidentId) ?? soc.incidents[0];

  const blast = useMemo(() => {
    if (!active) return null;
    return computeBlastRadius(soc.assets, active.affectedAssetIds);
  }, [soc.assets, active]);

  const unlinkedAlerts = useMemo(() => {
    if (!active) return [];
    return soc.alerts.filter((al) => !active.linkedAlertIds.includes(al.id));
  }, [soc.alerts, active]);

  const unifiedTimeline = useMemo(() => {
    if (!active) return [];
    return buildUnifiedIncidentTimeline(soc, active);
  }, [soc, active]);

  const filteredTimeline = useMemo(() => {
    if (timelineFilter === 'All') return unifiedTimeline;
    return unifiedTimeline.filter((item) => item.kind === timelineFilter);
  }, [unifiedTimeline, timelineFilter]);

  const selectedActionDef =
    DEFENSIVE_ACTIONS.find((a) => a.id === selectedActionId) ?? DEFENSIVE_ACTIONS[0];

  const suggestedTarget = useMemo(() => {
    if (!active) return '';
    const linkedUsers = soc.alerts
      .filter((a) => active.linkedAlertIds.includes(a.id))
      .map((a) => a.userRef);
    if (selectedActionDef.targetKind === 'asset') {
      return active.affectedAssetIds[0] ?? '';
    }
    if (selectedActionDef.targetKind === 'user') {
      return linkedUsers[0] ?? '';
    }
    if (selectedActionDef.targetKind === 'indicator') {
      const linkedEvs = soc.events.filter((e) =>
        soc.alerts
          .filter((a) => active.linkedAlertIds.includes(a.id))
          .some((a) => a.relatedEventIds.includes(e.id)),
      );
      for (const ev of linkedEvs) {
        if (ev.metadata.domain) return ev.metadata.domain;
        if (ev.metadata.senderDomain) return ev.metadata.senderDomain;
        if (ev.metadata.sourceIp) return ev.metadata.sourceIp;
      }
      return 'external-indicator';
    }
    return active.id;
  }, [active, selectedActionDef, soc.alerts, soc.events]);

  if (soc.incidents.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center">
        <AlertOctagon className="h-8 w-8 text-slate-600" />
        <h3 className="mt-3 text-sm font-semibold text-slate-200">
          No Active Incidents
        </h3>
        <p className="mt-1 max-w-md text-xs text-slate-400">
          Incidents are opened when you escalate confirmed threats or policy violations from
          the Alerts queue or Investigations workspace.
        </p>
      </div>
    );
  }

  return (
    <div className="grid h-full grid-cols-1 overflow-hidden md:grid-cols-12">
      <aside className="divide-y divide-slate-800/70 border-b border-teal-900/60 bg-[#070d11] md:col-span-4 md:border-b-0 md:border-r overflow-y-auto">
        {soc.incidents.map((inc) => (
          <button
            key={inc.id}
            type="button"
            onClick={() => onSelectIncident(inc.id)}
            className={`w-full px-4 py-3 text-left cursor-pointer ${
              active?.id === inc.id ? 'bg-teal-950/45' : 'hover:bg-slate-900/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-tabular text-xs font-semibold text-rose-300">
                {inc.id}
              </span>
              <span
                className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${incidentStatusClass(
                  inc.status,
                )}`}
              >
                {inc.status}
              </span>
            </div>
            <div className="mt-1 text-xs font-medium text-slate-100">{inc.title}</div>
            <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400 font-mono-tabular">
              <span>
                {inc.createdTimestamp} · {inc.linkedAlertIds.length} alert(s)
              </span>
              <span>{inc.executedActions.length} resp</span>
            </div>
          </button>
        ))}
      </aside>

      <main className="overflow-y-auto bg-[#081014] p-5 md:col-span-8">
        {active && (
          <div className="space-y-5">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="font-mono-tabular font-semibold text-rose-300">
                    {active.id}
                  </span>
                  <span>·</span>
                  <span>Opened {active.createdTimestamp}</span>
                  <span>·</span>
                  <span>Lead: {active.leadOwner}</span>
                </div>
                <h2 className="mt-1 text-lg font-semibold text-slate-100">
                  {active.title}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded border px-2.5 py-1 text-xs font-medium ${severityBadgeClass(
                    active.severity,
                  )}`}
                >
                  {active.severity} Severity
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (!active.report) generateReportForIncident(active.id);
                    onOpenReport(active.id);
                  }}
                  className="flex items-center gap-1.5 rounded border border-teal-500/60 bg-teal-500/15 px-3 py-1 text-xs font-semibold text-teal-200 hover:bg-teal-500/25 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>{active.report ? 'Open PIR Report' : 'Generate PIR Report'}</span>
                </button>
              </div>
            </div>

            {/* 6-Stage Incident Lifecycle */}
            <section className="rounded border border-slate-800 bg-[#0b1318] p-4">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                Incident Lifecycle ({active.status})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {INCIDENT_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setIncidentStatus(active.id, st)}
                    className={`rounded border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      active.status === st
                        ? 'border-teal-400 bg-teal-500/20 text-teal-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </section>

            {/* Summary & Dependency Blast Radius */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded border border-slate-800 bg-[#0b1318] p-4 text-xs space-y-2">
                <div className="font-semibold text-slate-300">Incident Summary</div>
                <p className="text-slate-200 leading-relaxed">{active.summary}</p>
                <div className="pt-1 text-slate-400">
                  Direct Assets:{' '}
                  <span className="font-mono-tabular text-teal-300">
                    {active.affectedAssetIds.join(', ')}
                  </span>
                </div>
              </div>

              {blast && (
                <div className="rounded border border-amber-900/50 bg-[#0d1417] p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-amber-300">
                      Business Impact &amp; Blast Radius
                    </span>
                    <span className="font-mono-tabular rounded border border-amber-500/40 bg-amber-950/50 px-2 py-0.5 text-[10px] text-amber-200">
                      {blast.businessImpactLevel}
                    </span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">{blast.impactSummary}</p>
                  <div className="text-[11px] text-slate-400">
                    Departments:{' '}
                    <span className="text-slate-200">
                      {blast.affectedDepartments.join(', ') || 'None'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Linked Alerts & Correlation Merge */}
            <section className="rounded border border-slate-800 bg-[#0b1318] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-300">
                  Correlated Alerts ({active.linkedAlertIds.length})
                </div>
                {unlinkedAlerts.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <select
                      aria-label="Select alert to correlate"
                      value={linkCandidateId || unlinkedAlerts[0]?.id || ''}
                      onChange={(e) => setLinkCandidateId(e.target.value)}
                      className="rounded border border-slate-700 bg-[#060c10] px-2 py-1 text-[11px] text-slate-200"
                    >
                      {unlinkedAlerts.map((al) => (
                        <option key={al.id} value={al.id}>
                          {al.id} · {al.assetId} ({al.userRef})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const target = linkCandidateId || unlinkedAlerts[0]?.id;
                        if (target) correlateAlertToIncident(target, active.id);
                      }}
                      className="flex items-center gap-1 rounded border border-teal-500/50 bg-teal-500/15 px-2.5 py-1 text-[11px] font-medium text-teal-200 hover:bg-teal-500/25 cursor-pointer"
                    >
                      <GitMerge className="h-3 w-3" />
                      <span>Correlate Alert</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {active.linkedAlertIds.map((aid) => {
                  const al = soc.alerts.find((x) => x.id === aid);
                  return (
                    <button
                      key={aid}
                      type="button"
                      onClick={() => onOpenAlert(aid)}
                      className="rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-teal-300 hover:border-teal-400 cursor-pointer"
                    >
                      {aid} {al ? `— ${al.title}` : ''}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Defensive Response Console */}
            <section className="rounded border border-teal-900/60 bg-[#0a1317] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-300">
                  <Shield className="h-4 w-4" />
                  <span>Defensive Response Console</span>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span
                    className={`rounded border px-2 py-0.5 font-medium ${
                      actionAuthority === 'independent'
                        ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                        : actionAuthority === 'senior_auth'
                          ? 'border-amber-500/40 bg-amber-950/30 text-amber-200'
                          : 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                    }`}
                  >
                    {actionAuthority === 'independent'
                      ? 'Independent Authority'
                      : actionAuthority === 'senior_auth'
                        ? 'Requires Senior Sign-Off'
                        : 'Locked at Current Rank'}
                  </span>
                  <span className="text-slate-400">
                    {active.executedActions.length} action(s) logged
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="md:col-span-6">
                  <label
                    htmlFor="defensive-action-select"
                    className="mb-1 block text-[11px] text-slate-400"
                  >
                    Defensive Action
                  </label>
                  <select
                    id="defensive-action-select"
                    value={selectedActionId}
                    onChange={(e) => {
                      setSelectedActionId(e.target.value as DefensiveResponseId);
                      setTargetInput('');
                      setAuthFeedback(null);
                    }}
                    className="w-full rounded border border-slate-700 bg-[#050a0d] px-3 py-1.5 text-xs text-slate-100"
                  >
                    {DEFENSIVE_ACTIONS.map((act) => {
                      const auth = resolveActionAuthority(career.rankId, act.id);
                      const tag =
                        auth === 'locked'
                          ? ' [Locked]'
                          : auth === 'senior_auth'
                            ? ' [Senior Auth]'
                            : '';
                      return (
                        <option key={act.id} value={act.id}>
                          [{act.category}] {act.label}
                          {tag}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="md:col-span-4">
                  <label
                    htmlFor="defensive-target-input"
                    className="mb-1 block text-[11px] text-slate-400"
                  >
                    Target ({selectedActionDef.targetKind})
                  </label>
                  <input
                    id="defensive-target-input"
                    type="text"
                    value={targetInput}
                    onChange={(e) => setTargetInput(e.target.value)}
                    placeholder={suggestedTarget}
                    className="w-full rounded border border-slate-700 bg-[#050a0d] px-3 py-1.5 font-mono-tabular text-xs text-slate-100 placeholder-slate-500"
                  />
                </div>

                <div className="flex items-end md:col-span-2">
                  <button
                    type="button"
                    data-testid="execute-response-btn"
                    disabled={actionAuthority === 'locked'}
                    onClick={() => {
                      const res = requestActionWithAuthority(
                        active.id,
                        selectedActionId,
                        targetInput.trim() || suggestedTarget,
                        active.linkedAlertIds[0],
                      );
                      setAuthFeedback(res);
                    }}
                    className="w-full rounded border border-amber-500/60 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                  >
                    {actionAuthority === 'senior_auth'
                      ? 'Request Auth'
                      : actionAuthority === 'locked'
                        ? 'Locked'
                        : 'Execute'}
                  </button>
                </div>
              </div>

              {authFeedback && (
                <div
                  data-testid="authority-feedback-banner"
                  className={`rounded border px-3 py-2 text-xs ${
                    authFeedback.executed
                      ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                      : 'border-amber-500/50 bg-amber-950/35 text-amber-100'
                  }`}
                >
                  <span className="font-semibold">{authFeedback.decision}:</span>{' '}
                  {authFeedback.reason}
                </div>
              )}

              {/* Action Trade-off Preview */}
              <div className="rounded border border-slate-800 bg-[#060c10] p-3 text-xs space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-200">
                    {selectedActionDef.label}
                  </span>
                  <div className="flex items-center gap-2 font-mono-tabular text-[10px]">
                    <span className="rounded border border-slate-700 px-1.5 py-0.5 text-slate-300">
                      {selectedActionDef.reversible ? 'Reversible' : 'Non-Reversible'}
                    </span>
                    {selectedActionDef.requiresApproval && (
                      <span className="rounded border border-amber-500/40 bg-amber-950/40 px-1.5 py-0.5 text-amber-200">
                        IT Approval Recommended
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-slate-300">{selectedActionDef.description}</p>
                <div className="grid grid-cols-1 gap-2 pt-1 md:grid-cols-2 text-[11px]">
                  <div className="text-emerald-300/90">
                    Benefit: <span className="text-slate-300">{selectedActionDef.expectedBenefit}</span>
                  </div>
                  <div className="text-amber-300/90">
                    Business Impact:{' '}
                    <span className="text-slate-300">{selectedActionDef.businessImpact}</span>
                  </div>
                  <div className="text-slate-400">
                    Operational Cost:{' '}
                    <span className="text-slate-300">{selectedActionDef.operationalCost}</span>
                  </div>
                  <div className="text-slate-400">
                    Side Effects:{' '}
                    <span className="text-slate-300">{selectedActionDef.sideEffects}</span>
                  </div>
                </div>
              </div>

              {/* Executed Actions Log */}
              {active.executedActions.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Executed Responses
                  </div>
                  {active.executedActions.map((act) => (
                    <div
                      key={act.id}
                      className="flex flex-col gap-2 rounded border border-slate-800 bg-[#070d11] p-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono-tabular text-teal-300">{act.id}</span>
                            <span className="font-medium text-slate-100">{act.label}</span>
                            <span className="font-mono-tabular text-amber-200">{act.targetRef}</span>
                            <span className="font-mono-tabular text-[11px] text-slate-500">
                              {act.timestamp}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] ${
                                act.status === 'Applied'
                                  ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                                  : 'border-slate-700 bg-slate-900 text-slate-400'
                              }`}
                            >
                              {act.status}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400">{act.businessImpactNote}</div>
                          {act.prematureWarning && (
                            <div className="flex items-center gap-1.5 text-[11px] text-amber-300">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              <span>{act.prematureWarning}</span>
                            </div>
                          )}
                        </div>

                        {act.reversible && act.status === 'Applied' && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {rollbackAuthority === 'senior_auth' && (
                              <input
                                type="text"
                                aria-label={`Clearing rationale for ${act.id}`}
                                value={rollbackNotes[act.id] ?? ''}
                                onChange={(e) =>
                                  setRollbackNotes((prev) => ({
                                    ...prev,
                                    [act.id]: e.target.value,
                                  }))
                                }
                                placeholder="Clearing rationale (ticket / FP)..."
                                className="w-48 rounded border border-slate-700 bg-[#050a0d] px-2 py-1 text-[11px] text-slate-200 placeholder-slate-500"
                              />
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                const res = requestRollbackWithAuthority(
                                  active.id,
                                  act.id,
                                  rollbackNotes[act.id] ?? '',
                                );
                                setAuthFeedback(res);
                              }}
                              className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-200 hover:border-amber-400 cursor-pointer whitespace-nowrap"
                            >
                              <RotateCcw className="h-3 w-3" />
                              <span>
                                {rollbackAuthority === 'senior_auth'
                                  ? 'Request Rollback'
                                  : 'Rollback'}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {desktop.authorizationLog.some((r) => r.incidentId === active.id) && (
                <div className="space-y-1.5 border-t border-slate-800/80 pt-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Senior Authorization Audit Log
                  </div>
                  {desktop.authorizationLog
                    .filter((r) => r.incidentId === active.id)
                    .slice(0, 4)
                    .map((rec) => (
                      <div
                        key={rec.id}
                        className="rounded border border-slate-800 bg-[#060c10] px-2.5 py-1.5 text-[11px] text-slate-300"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono-tabular text-teal-300">
                            {rec.id} · {rec.requestKind} ({rec.actionId})
                          </span>
                          <span className="text-amber-300">
                            {rec.status} · {rec.reviewerName}
                          </span>
                        </div>
                        <div className="mt-0.5 text-slate-400">{rec.reason}</div>
                      </div>
                    ))}
                </div>
              )}
            </section>

            {/* Validation Checklist & Handover Notes */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <section className="rounded border border-slate-800 bg-[#0b1318] p-4 space-y-2">
                <div className="text-xs font-semibold text-slate-300">
                  Response Validation Checklist
                </div>
                {VALIDATION_STEPS.map((st) => {
                  const checked = active.validationChecklist[st.id];
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => toggleIncidentValidation(active.id, st.id)}
                      className="flex w-full items-center gap-2 rounded border border-slate-800/80 bg-[#070d11] px-2.5 py-2 text-left text-xs hover:border-slate-700 cursor-pointer"
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-slate-500" />
                      )}
                      <span className={checked ? 'text-slate-400 line-through' : 'text-slate-200'}>
                        {st.label}
                      </span>
                    </button>
                  );
                })}
              </section>

              <section className="rounded border border-slate-800 bg-[#0b1318] p-4">
                <label
                  htmlFor="incident-handover-notes"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  Executive &amp; Handover Summary
                </label>
                <textarea
                  id="incident-handover-notes"
                  rows={6}
                  value={active.handoverNotes}
                  onChange={(e) => setIncidentNotes(active.id, e.target.value)}
                  className="w-full rounded border border-slate-700 bg-[#060c10] p-3 text-xs text-slate-100 focus:border-teal-400 focus:outline-none"
                />
              </section>
            </div>

            {/* Unified Chronological Incident Timeline */}
            <section className="rounded border border-slate-800 bg-[#0b1318] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Unified Chronological Timeline ({filteredTimeline.length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {(['All', 'Telemetry', 'Alert', 'Response', 'Lifecycle'] as const).map(
                    (kind) => (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => setTimelineFilter(kind)}
                        className={`rounded px-2 py-0.5 text-[11px] cursor-pointer ${
                          timelineFilter === kind
                            ? 'bg-teal-500/20 text-teal-200 border border-teal-500/40'
                            : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {kind}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div className="space-y-1.5 text-[11px]">
                {filteredTimeline.map((item) => (
                  <div
                    key={item.id}
                    className="rounded border border-slate-800/70 bg-[#070d11] px-3 py-2"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tabular text-slate-500">{item.timestamp}</span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-teal-300">
                        {item.kind}
                      </span>
                      <span className="font-medium text-slate-200">{item.actor}</span>
                      <span className="text-slate-300">— {item.summary}</span>
                    </div>
                    {item.detail && (
                      <div className="mt-0.5 text-slate-500">{item.detail}</div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
