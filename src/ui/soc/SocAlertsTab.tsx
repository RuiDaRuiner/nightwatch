import { useMemo, useState } from 'react';
import {
  CheckSquare,
  Square,
  Pin,
  AlertTriangle,
  ExternalLink,
  Search,
} from 'lucide-react';
import {
  AlertClassification,
  AlertSeverity,
  AlertStatus,
} from '../../game/soc/types';
import { useNightwatchStore } from '../../game/store';
import { alertStatusClass, severityBadgeClass } from './socStyles';

interface SocAlertsTabProps {
  selectedAlertId: string;
  onSelectAlert: (id: string) => void;
  onInspectAsset: (assetId: string) => void;
  onIncidentCreated: (incidentId: string) => void;
  onOpenEvidenceWorkspace: (alertId: string) => void;
}

const ALL_STATUSES: AlertStatus[] = [
  'New',
  'In Progress',
  'Monitoring',
  'Escalated',
  'Closed',
  'Reopened',
];

const CLASSIFICATIONS: AlertClassification[] = [
  'Unclassified',
  'True Positive',
  'Benign / Expected',
  'Misconfiguration',
  'False Positive',
];

export function SocAlertsTab({
  selectedAlertId,
  onSelectAlert,
  onInspectAsset,
  onIncidentCreated,
  onOpenEvidenceWorkspace,
}: SocAlertsTabProps) {
  const soc = useNightwatchStore((s) => s.soc);
  const playerFocus = useNightwatchStore((s) => s.player.needs.focus);
  const transitionAlert = useNightwatchStore((s) => s.transitionAlert);
  const classifyAlert = useNightwatchStore((s) => s.classifyAlert);
  const toggleGuidedStep = useNightwatchStore((s) => s.toggleGuidedStep);
  const togglePinEvidence = useNightwatchStore((s) => s.togglePinEvidence);
  const updateAlertNote = useNightwatchStore((s) => s.updateAlertNote);
  const openIncidentFromAlert = useNightwatchStore((s) => s.openIncidentFromAlert);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Open' | AlertStatus>('Open');
  const [severityFilter, setSeverityFilter] = useState<'All' | AlertSeverity>('All');

  const filteredAlerts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return soc.alerts.filter((al) => {
      if (statusFilter === 'Open' && al.status === 'Closed') return false;
      if (statusFilter !== 'All' && statusFilter !== 'Open' && al.status !== statusFilter) {
        return false;
      }
      if (severityFilter !== 'All' && al.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        al.id.toLowerCase().includes(q) ||
        al.title.toLowerCase().includes(q) ||
        al.assetId.toLowerCase().includes(q) ||
        al.userRef.toLowerCase().includes(q)
      );
    });
  }, [soc.alerts, query, statusFilter, severityFilter]);

  const activeAlert =
    soc.alerts.find((a) => a.id === selectedAlertId) ?? filteredAlerts[0] ?? soc.alerts[0];

  const relatedEvents = useMemo(() => {
    if (!activeAlert) return [];
    const idSet = new Set([
      ...activeAlert.relatedEventIds,
      ...activeAlert.pinnedEvidenceIds,
    ]);
    return soc.events.filter(
      (ev) => idSet.has(ev.id) || ev.correlationId === activeAlert.correlationId,
    );
  }, [activeAlert, soc.events]);

  const linkedAsset = activeAlert
    ? soc.assets.find((a) => a.id === activeAlert.assetId)
    : undefined;

  return (
    <div className="grid h-full grid-cols-1 overflow-hidden md:grid-cols-12">
      {/* Left Queue Pane */}
      <aside className="flex flex-col border-b border-teal-900/60 bg-[#070d11] md:col-span-4 md:border-b-0 md:border-r overflow-hidden">
        <div className="space-y-2 border-b border-slate-800 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ID, asset, user..."
              className="w-full rounded border border-slate-700 bg-[#050a0d] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-teal-400 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['Open', 'All', 'New', 'In Progress', 'Escalated', 'Closed'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded px-2 py-1 text-[11px] font-medium cursor-pointer ${
                    statusFilter === st
                      ? 'bg-teal-500/20 text-teal-200 border border-teal-500/40'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st}
                </button>
              ),
            )}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <span>Severity:</span>
            {(['All', 'Critical', 'High', 'Medium', 'Low'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`rounded px-1.5 py-0.5 cursor-pointer ${
                  severityFilter === sev
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 divide-y divide-slate-800/70 overflow-y-auto">
          {filteredAlerts.length === 0 ? (
            <div className="p-5 text-center text-xs text-slate-500">
              No alerts match the current filter.
            </div>
          ) : (
            filteredAlerts.map((alert) => {
              const selected = activeAlert?.id === alert.id;
              return (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => onSelectAlert(alert.id)}
                  className={`w-full px-3.5 py-3 text-left transition-colors cursor-pointer ${
                    selected ? 'bg-teal-950/45' : 'hover:bg-slate-900/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-xs font-semibold text-teal-300">
                      {alert.id}
                    </span>
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${severityBadgeClass(
                        alert.severity,
                      )}`}
                    >
                      {alert.severity}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-100 leading-snug">
                    {alert.title}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      {alert.assetId} · {alert.timestamp}
                    </span>
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] ${alertStatusClass(
                        alert.status,
                      )}`}
                    >
                      {alert.status}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Guided Investigation Workspace */}
      <main className="flex-1 overflow-y-auto bg-[#081014] p-5 md:col-span-8">
        {!activeAlert ? (
          <div className="text-sm text-slate-400">Select an alert to investigate.</div>
        ) : (
          <div className="space-y-5">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="font-mono-tabular font-semibold text-teal-300">
                    {activeAlert.id}
                  </span>
                  <span>·</span>
                  <span>{activeAlert.source}</span>
                  <span>·</span>
                  <span>User: {activeAlert.userRef}</span>
                  <span>·</span>
                  <span className="font-mono-tabular">
                    Confidence {activeAlert.confidence}%
                  </span>
                </div>
                <h2 className="mt-1.5 text-lg font-semibold text-slate-100">
                  {activeAlert.title}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenEvidenceWorkspace(activeAlert.id)}
                  className="rounded border border-teal-500/50 bg-teal-500/10 px-3 py-1.5 text-xs font-medium text-teal-200 hover:bg-teal-500/20 cursor-pointer"
                >
                  Evidence Workspace
                </button>
                <button
                  type="button"
                  onClick={() => onInspectAsset(activeAlert.assetId)}
                  className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-teal-400/60 cursor-pointer"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-teal-400" />
                  <span>Inspect {activeAlert.assetId}</span>
                </button>

                {activeAlert.incidentId ? (
                  <button
                    type="button"
                    onClick={() => onIncidentCreated(activeAlert.incidentId!)}
                    className="rounded border border-rose-500/50 bg-rose-950/50 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-900/50 cursor-pointer"
                  >
                    View {activeAlert.incidentId}
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="create-incident-btn"
                    onClick={() => {
                      const incId = openIncidentFromAlert(activeAlert.id);
                      if (incId) onIncidentCreated(incId);
                    }}
                    className="flex items-center gap-1.5 rounded border border-amber-500/60 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>Create Incident</span>
                  </button>
                )}
              </div>
            </div>

            {/* Detection Summary & Asset Baseline Hint */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded border border-slate-800 bg-[#0b1318] p-3.5 text-xs space-y-2">
                <div className="font-semibold text-slate-300">Detection Context</div>
                <p className="text-slate-200 leading-relaxed">{activeAlert.summary}</p>
                <div className="text-slate-400">
                  Rationale: <span className="text-slate-300">{activeAlert.detectionRationale}</span>
                </div>
                <div className="text-amber-300/90">
                  Impact: {activeAlert.businessImpact}
                </div>
              </div>

              <div className="rounded border border-slate-800 bg-[#0b1318] p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-300">
                    Asset Baseline ({activeAlert.assetId})
                  </span>
                  {linkedAsset && (
                    <span className="text-slate-400">
                      {linkedAsset.criticality} · {linkedAsset.operatingStatus}
                    </span>
                  )}
                </div>
                {linkedAsset ? (
                  <>
                    <p className="text-slate-200 leading-relaxed">
                      {linkedAsset.baselineNotes}
                    </p>
                    <div className="text-slate-400">
                      Owner: <span className="text-slate-200">{linkedAsset.owner}</span>
                    </div>
                  </>
                ) : (
                  <p className="text-slate-400">No asset record attached.</p>
                )}
              </div>
            </div>

            {/* Guided Investigation Checklist */}
            <section className="rounded border border-teal-900/60 bg-[#0a1317] p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-teal-300">
                  Guided Investigation Checklist
                </h3>
                <span className="font-mono-tabular text-xs text-slate-400">
                  {activeAlert.guidedSteps.filter((s) => s.completed).length}/
                  {activeAlert.guidedSteps.length} steps
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {activeAlert.guidedSteps.map((step) => (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => toggleGuidedStep(activeAlert.id, step.id)}
                    className="flex w-full items-start gap-2.5 rounded border border-slate-800/80 bg-[#070e12] p-2.5 text-left hover:border-slate-700 cursor-pointer"
                  >
                    {step.completed ? (
                      <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                    )}
                    <div>
                      <div
                        className={`text-xs font-medium ${
                          step.completed ? 'text-slate-400 line-through' : 'text-slate-100'
                        }`}
                      >
                        {step.label}
                      </div>
                      {playerFocus >= 40 && (
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          Hint: {step.hint}
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Correlated Telemetry & Evidence Pinning */}
            <section className="rounded border border-slate-800 bg-[#0b1318] p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Correlated Telemetry ({relatedEvents.length})
                </h3>
                <span className="text-[11px] text-slate-400">
                  Pinned evidence: {activeAlert.pinnedEvidenceIds.length}
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {relatedEvents.map((ev) => {
                  const pinned = activeAlert.pinnedEvidenceIds.includes(ev.id);
                  return (
                    <div
                      key={ev.id}
                      className="rounded border border-slate-800 bg-[#070d11] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular font-semibold text-teal-300">
                            {ev.id}
                          </span>
                          <span className="font-mono-tabular text-slate-400">
                            {ev.timestamp}
                          </span>
                          <span className="text-slate-500">·</span>
                          <span className="text-slate-300">{ev.source}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => togglePinEvidence(activeAlert.id, ev.id)}
                          className={`flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                            pinned
                              ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                              : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                          }`}
                        >
                          <Pin className="h-3 w-3" />
                          <span>{pinned ? 'Pinned' : 'Pin Evidence'}</span>
                        </button>
                      </div>
                      <p className="mt-1.5 text-slate-200">{ev.summary}</p>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono-tabular text-[11px] text-slate-400">
                        {Object.entries(ev.metadata).map(([k, v]) => (
                          <span key={k}>
                            {k}=<span className="text-slate-200">{v}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Classification, Lifecycle & Notes */}
            <section className="rounded border border-slate-800 bg-[#0b1318] p-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="alert-classification"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Finding Classification
                  </label>
                  <select
                    id="alert-classification"
                    value={activeAlert.classification}
                    onChange={(e) =>
                      classifyAlert(
                        activeAlert.id,
                        e.target.value as AlertClassification,
                      )
                    }
                    className="w-full rounded border border-slate-700 bg-[#060c10] px-3 py-2 text-xs text-slate-100 focus:border-teal-400 focus:outline-none"
                  >
                    {CLASSIFICATIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="mb-1.5 text-xs font-medium text-slate-300">
                    Lifecycle State ({activeAlert.status})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => transitionAlert(activeAlert.id, st)}
                        className={`rounded border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                          activeAlert.status === st
                            ? 'border-teal-400 bg-teal-500/20 text-teal-200'
                            : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="alert-notes"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Analyst Investigation Notes
                </label>
                <textarea
                  id="alert-notes"
                  rows={3}
                  value={activeAlert.analystNote}
                  onChange={(e) => updateAlertNote(activeAlert.id, e.target.value)}
                  placeholder="Document rationale, evidence references, and handover context..."
                  className="w-full rounded border border-slate-700 bg-[#060c10] p-2.5 text-xs text-slate-100 placeholder-slate-500 focus:border-teal-400 focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 text-xs font-medium text-slate-400">
                  Audit Timeline
                </div>
                <div className="space-y-1 text-[11px] text-slate-400">
                  {activeAlert.timeline.map((entry, idx) => (
                    <div key={idx} className="flex gap-2">
                      <span className="font-mono-tabular text-slate-500">
                        {entry.timestamp}
                      </span>
                      <span className="text-slate-300">{entry.actor}:</span>
                      <span>{entry.action}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
