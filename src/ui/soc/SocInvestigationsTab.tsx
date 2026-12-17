import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  GitMerge,
  Lightbulb,
  Link2,
  Pin,
  Plus,
  Search,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { computeBlastRadius } from '../../game/soc/responseCatalog';
import { USER_ACTIVITY_BASELINES } from '../../game/soc/seedData';
import { findCorrelatedAlerts } from '../../game/soc/socSimulation';
import { HypothesisStatus } from '../../game/soc/types';
import { useNightwatchStore } from '../../game/store';
import { hypothesisStatusClass, severityBadgeClass } from './socStyles';

interface SocInvestigationsTabProps {
  selectedAlertId: string;
  onSelectAlert: (id: string) => void;
  onOpenIncident: (incidentId: string) => void;
  onInspectAsset: (assetId: string) => void;
}

export function SocInvestigationsTab({
  selectedAlertId,
  onSelectAlert,
  onOpenIncident,
  onInspectAsset,
}: SocInvestigationsTabProps) {
  const soc = useNightwatchStore((s) => s.soc);
  const addAlertHypothesis = useNightwatchStore((s) => s.addAlertHypothesis);
  const setHypothesisStatus = useNightwatchStore((s) => s.setHypothesisStatus);
  const togglePinEvidence = useNightwatchStore((s) => s.togglePinEvidence);
  const openIncidentFromAlert = useNightwatchStore((s) => s.openIncidentFromAlert);
  const correlateAlertToIncident = useNightwatchStore((s) => s.correlateAlertToIncident);

  const [pivotMode, setPivotMode] = useState<'alert' | 'user' | 'asset' | 'correlation'>('alert');
  const [entityQuery, setEntityQuery] = useState('');
  const [hypStatement, setHypStatement] = useState('');
  const [hypNote, setHypNote] = useState('');
  const [mergeTargetIncId, setMergeTargetIncId] = useState<string>(soc.incidents[0]?.id ?? '');

  const activeAlert =
    soc.alerts.find((a) => a.id === selectedAlertId) ?? soc.alerts[0];

  const userProfile = useMemo(() => {
    if (!activeAlert) return undefined;
    return USER_ACTIVITY_BASELINES.find((u) => u.userRef === activeAlert.userRef);
  }, [activeAlert]);

  const correlatedAlerts = useMemo(() => {
    if (!activeAlert) return [];
    return findCorrelatedAlerts(soc, activeAlert);
  }, [soc, activeAlert]);

  const blast = useMemo(() => {
    if (!activeAlert) return null;
    return computeBlastRadius(soc.assets, [activeAlert.assetId]);
  }, [soc.assets, activeAlert]);

  const scopedEvents = useMemo(() => {
    if (!activeAlert) return [];
    const q = entityQuery.trim().toLowerCase();
    return soc.events.filter((ev) => {
      if (pivotMode === 'alert') {
        const matchAlert =
          activeAlert.relatedEventIds.includes(ev.id) ||
          activeAlert.pinnedEvidenceIds.includes(ev.id) ||
          ev.correlationId === activeAlert.correlationId;
        if (!matchAlert) return false;
      } else if (pivotMode === 'user') {
        if (ev.userRef !== activeAlert.userRef) return false;
      } else if (pivotMode === 'asset') {
        if (ev.assetId !== activeAlert.assetId) return false;
      } else if (pivotMode === 'correlation') {
        if (ev.correlationId !== activeAlert.correlationId) return false;
      }
      if (!q) return true;
      return (
        ev.id.toLowerCase().includes(q) ||
        ev.summary.toLowerCase().includes(q) ||
        ev.assetId.toLowerCase().includes(q) ||
        ev.userRef.toLowerCase().includes(q)
      );
    });
  }, [soc.events, activeAlert, pivotMode, entityQuery]);

  const handleAddHypothesis = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAlert || !hypStatement.trim()) return;
    addAlertHypothesis(
      activeAlert.id,
      hypStatement,
      hypNote,
      activeAlert.pinnedEvidenceIds,
    );
    setHypStatement('');
    setHypNote('');
  };

  return (
    <div className="grid h-full grid-cols-1 overflow-hidden md:grid-cols-12">
      {/* Left Alert & Case Selector */}
      <aside className="flex flex-col border-b border-teal-900/60 bg-[#070d11] md:col-span-4 md:border-b-0 md:border-r overflow-hidden">
        <div className="border-b border-slate-800 px-4 py-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-teal-300">
            Evidence Cases
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Pivot across user baselines, host activity, hypotheses, and correlated alerts.
          </p>
        </div>

        <div className="flex-1 divide-y divide-slate-800/70 overflow-y-auto">
          {soc.alerts.map((al) => {
            const selected = activeAlert?.id === al.id;
            return (
              <button
                key={al.id}
                type="button"
                onClick={() => onSelectAlert(al.id)}
                className={`w-full px-3.5 py-3 text-left transition-colors cursor-pointer ${
                  selected ? 'bg-teal-950/45' : 'hover:bg-slate-900/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-xs font-semibold text-teal-300">
                    {al.id}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${severityBadgeClass(
                      al.severity,
                    )}`}
                  >
                    {al.severity}
                  </span>
                </div>
                <div className="mt-1 text-xs font-medium text-slate-100 leading-snug">
                  {al.title}
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 font-mono-tabular">
                  <span>
                    {al.assetId} · {al.userRef}
                  </span>
                  <span>
                    {al.pinnedEvidenceIds.length} pinned · {al.hypotheses.length} hyp
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Evidence Workspace */}
      <main className="flex-1 overflow-y-auto bg-[#081014] p-5 md:col-span-8">
        {!activeAlert ? (
          <div className="text-xs text-slate-400">Select an alert case to investigate.</div>
        ) : (
          <div className="space-y-5">
            {/* Case Header & Quick Escalate/Correlate */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="font-mono-tabular font-semibold text-teal-300">
                    {activeAlert.id}
                  </span>
                  <span>·</span>
                  <span className="font-mono-tabular">{activeAlert.correlationId}</span>
                  <span>·</span>
                  <span>{activeAlert.classification}</span>
                </div>
                <h2 className="mt-1 text-base font-semibold text-slate-100">
                  {activeAlert.title}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeAlert.incidentId ? (
                  <button
                    type="button"
                    onClick={() => onOpenIncident(activeAlert.incidentId!)}
                    className="rounded border border-rose-500/50 bg-rose-950/50 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-900/50 cursor-pointer"
                  >
                    Open {activeAlert.incidentId}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const incId = openIncidentFromAlert(activeAlert.id);
                        if (incId) onOpenIncident(incId);
                      }}
                      className="rounded border border-amber-500/60 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                    >
                      Escalate to New Incident
                    </button>
                    {soc.incidents.length > 0 && (
                      <div className="flex items-center gap-1">
                        <select
                          aria-label="Merge into existing incident"
                          value={mergeTargetIncId || soc.incidents[0]?.id || ''}
                          onChange={(e) => setMergeTargetIncId(e.target.value)}
                          className="rounded border border-slate-700 bg-[#050a0d] px-2 py-1.5 text-xs text-slate-200"
                        >
                          {soc.incidents.map((inc) => (
                            <option key={inc.id} value={inc.id}>
                              {inc.id} ({inc.status})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            const target = mergeTargetIncId || soc.incidents[0]?.id;
                            if (target) {
                              correlateAlertToIncident(activeAlert.id, target);
                              onOpenIncident(target);
                            }
                          }}
                          className="flex items-center gap-1 rounded border border-teal-500/50 bg-teal-500/15 px-2.5 py-1.5 text-xs font-medium text-teal-200 hover:bg-teal-500/25 cursor-pointer"
                        >
                          <GitMerge className="h-3.5 w-3.5" />
                          <span>Link</span>
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* User Activity Baseline & Asset Blast Radius Preview */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded border border-slate-800 bg-[#0b1318] p-3.5 text-xs space-y-2">
                <div className="flex items-center gap-2 font-semibold text-teal-300">
                  <UserCheck className="h-4 w-4" />
                  <span>User Baseline: {activeAlert.userRef}</span>
                </div>
                {userProfile ? (
                  <>
                    <div className="text-slate-200">
                      {userProfile.displayName} · {userProfile.role} ({userProfile.department})
                    </div>
                    <div className="text-slate-400">
                      Normal Hours: <span className="text-slate-200">{userProfile.normalHours}</span>
                    </div>
                    <div className="text-slate-400">
                      Usual Hosts:{' '}
                      <span className="font-mono-tabular text-teal-200">
                        {userProfile.usualAssets.join(', ')}
                      </span>
                    </div>
                    <p className="rounded border border-slate-800 bg-[#070d11] p-2 text-slate-300">
                      {userProfile.notes}
                    </p>
                  </>
                ) : (
                  <p className="text-slate-400">
                    External or ephemeral principal — compare host activity carefully.
                  </p>
                )}
              </div>

              <div className="rounded border border-slate-800 bg-[#0b1318] p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-200">
                    Asset Context &amp; Blast Radius ({activeAlert.assetId})
                  </span>
                  <button
                    type="button"
                    onClick={() => onInspectAsset(activeAlert.assetId)}
                    className="text-[11px] text-teal-300 hover:underline cursor-pointer"
                  >
                    Registry
                  </button>
                </div>
                {blast && (
                  <>
                    <div className="text-amber-200">
                      Potential Disruption: {blast.businessImpactLevel}
                    </div>
                    <p className="text-slate-300 leading-relaxed">{blast.impactSummary}</p>
                    {blast.downstreamDependents.length > 0 && (
                      <div className="text-[11px] text-slate-400">
                        Dependent Systems:{' '}
                        <span className="font-mono-tabular text-slate-200">
                          {blast.downstreamDependents.map((d) => d.id).join(', ')}
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Correlated Alerts Discovery */}
            <section className="rounded border border-slate-800 bg-[#0a1217] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  <Link2 className="h-3.5 w-3.5 text-teal-400" />
                  <span>Correlated Alerts ({correlatedAlerts.length})</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  Shared user, asset, or correlation ID
                </span>
              </div>
              {correlatedAlerts.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  No sibling alerts share {activeAlert.correlationId}, {activeAlert.userRef}, or{' '}
                  {activeAlert.assetId} yet.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {correlatedAlerts.map((other) => (
                    <div
                      key={other.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-800 bg-[#070d11] px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-mono-tabular font-semibold text-teal-300">
                          {other.id}
                        </span>{' '}
                        <span className="text-slate-200">— {other.title}</span>
                        <div className="mt-0.5 text-[11px] text-slate-400 font-mono-tabular">
                          {other.assetId} · {other.userRef} · {other.correlationId}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectAlert(other.id)}
                          className="rounded border border-slate-700 px-2.5 py-1 text-[11px] text-slate-200 hover:border-teal-400 cursor-pointer"
                        >
                          Inspect
                        </button>
                        {activeAlert.incidentId && !other.incidentId && (
                          <button
                            type="button"
                            onClick={() =>
                              correlateAlertToIncident(other.id, activeAlert.incidentId!)
                            }
                            className="rounded border border-teal-500/50 bg-teal-500/15 px-2.5 py-1 text-[11px] font-medium text-teal-200 hover:bg-teal-500/25 cursor-pointer"
                          >
                            Merge into {activeAlert.incidentId}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Working Hypotheses */}
            <section className="rounded border border-teal-900/60 bg-[#0a1317] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-300">
                  <Lightbulb className="h-3.5 w-3.5" />
                  <span>Investigation Hypotheses ({activeAlert.hypotheses.length})</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  Chain of Evidence: {activeAlert.pinnedEvidenceIds.length} pinned
                </span>
              </div>

              <form onSubmit={handleAddHypothesis} className="grid grid-cols-1 gap-2 md:grid-cols-12">
                <input
                  type="text"
                  value={hypStatement}
                  onChange={(e) => setHypStatement(e.target.value)}
                  placeholder="Formulate working hypothesis (e.g., Compromised MFA session queried customer_accounts)..."
                  className="rounded border border-slate-700 bg-[#050a0d] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 md:col-span-7 focus:border-teal-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={hypNote}
                  onChange={(e) => setHypNote(e.target.value)}
                  placeholder="Confidence / verification note..."
                  className="rounded border border-slate-700 bg-[#050a0d] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 md:col-span-3 focus:border-teal-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex items-center justify-center gap-1 rounded border border-teal-500/60 bg-teal-500/15 px-3 py-1.5 text-xs font-semibold text-teal-200 hover:bg-teal-500/25 md:col-span-2 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Log</span>
                </button>
              </form>

              {activeAlert.hypotheses.length > 0 && (
                <div className="space-y-2">
                  {activeAlert.hypotheses.map((hyp) => (
                    <div
                      key={hyp.id}
                      className="flex flex-wrap items-start justify-between gap-3 rounded border border-slate-800 bg-[#070d11] p-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular font-semibold text-teal-300">
                            {hyp.id}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${hypothesisStatusClass(
                              hyp.status,
                            )}`}
                          >
                            {hyp.status}
                          </span>
                          <span className="font-mono-tabular text-[11px] text-slate-500">
                            {hyp.updatedAt}
                          </span>
                        </div>
                        <p className="text-slate-100">{hyp.statement}</p>
                        {hyp.confidenceNote && (
                          <div className="text-[11px] text-slate-400">
                            Note: {hyp.confidenceNote}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {(['Open', 'Supported', 'Refuted'] as HypothesisStatus[]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setHypothesisStatus(activeAlert.id, hyp.id, st)}
                            className={`flex items-center gap-1 rounded border px-2 py-1 text-[11px] cursor-pointer ${
                              hyp.status === st
                                ? 'border-teal-400 bg-teal-500/20 text-teal-200'
                                : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {st === 'Supported' && <CheckCircle2 className="h-3 w-3" />}
                            {st === 'Refuted' && <XCircle className="h-3 w-3" />}
                            <span>{st}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Entity-Pivoted Telemetry Explorer */}
            <section className="rounded border border-slate-800 bg-[#0b1318] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Entity Evidence Explorer ({scopedEvents.length})
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      ['alert', 'Case Events'],
                      ['user', `User: ${activeAlert.userRef}`],
                      ['asset', `Asset: ${activeAlert.assetId}`],
                      ['correlation', 'Correlation Chain'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPivotMode(mode)}
                      className={`rounded px-2 py-1 text-[11px] cursor-pointer ${
                        pivotMode === mode
                          ? 'bg-teal-500/20 text-teal-200 border border-teal-500/40'
                          : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={entityQuery}
                  onChange={(e) => setEntityQuery(e.target.value)}
                  placeholder="Filter evidence events by ID, host, or summary..."
                  className="w-full rounded border border-slate-700 bg-[#050a0d] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-teal-400 focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                {scopedEvents.length === 0 ? (
                  <div className="text-xs text-slate-500">
                    No events match this entity pivot filter.
                  </div>
                ) : (
                  scopedEvents.map((ev) => {
                    const pinned = activeAlert.pinnedEvidenceIds.includes(ev.id);
                    return (
                      <div
                        key={ev.id}
                        className="rounded border border-slate-800 bg-[#070d11] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-slate-400">
                            <span className="font-mono-tabular font-semibold text-teal-300">
                              {ev.id}
                            </span>
                            <span className="font-mono-tabular">{ev.timestamp}</span>
                            <span>·</span>
                            <span className="text-slate-300">{ev.source}</span>
                            <span>·</span>
                            <span className="font-mono-tabular text-slate-300">{ev.assetId}</span>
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
                            <span>{pinned ? 'Pinned' : 'Pin'}</span>
                          </button>
                        </div>
                        <p className="mt-1.5 text-slate-200">{ev.summary}</p>
                        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 font-mono-tabular text-[11px] text-slate-400">
                          {Object.entries(ev.metadata).map(([k, v]) => (
                            <span key={k}>
                              {k}=<span className="text-slate-200">{v}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
