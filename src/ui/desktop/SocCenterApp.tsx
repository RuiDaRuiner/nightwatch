import { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FileCheck2,
  Lock,
  Search,
  Server,
  ShieldAlert,
  UserCheck,
  Users,
  ArrowUpRight,
} from 'lucide-react';
import {
  canUseShift5SupervisedAssist,
  resolveActionAuthority,
  resolveToolAuthority,
} from '../../game/desktop/authority';
import { AwosAppId, SocCenterTabId } from '../../game/desktop/types';
import { formatNpcActivityLabel, inferRelationshipTier } from '../../game/npc/npcSimulation';
import { DEFENSIVE_ACTIONS } from '../../game/soc/responseCatalog';
import { AlertClassification, AlertStatus, DefensiveResponseId } from '../../game/soc/types';
import { useNightwatchStore } from '../../game/store';
import { OfficeAudioEngine } from '../../game/audio/audioEngine';

interface SocCenterAppProps {
  audioEngine: OfficeAudioEngine;
  activeTab: SocCenterTabId;
  onChangeTab: (tab: SocCenterTabId) => void;
  selectedAlertId: string;
  onSelectAlert: (alertId: string) => void;
  onOpenApp: (appId: AwosAppId) => void;
}

const ALERT_STATUSES: AlertStatus[] = [
  'New',
  'In Progress',
  'Monitoring',
  'Escalated',
  'Closed',
];

const CLASSIFICATIONS: AlertClassification[] = [
  'Unclassified',
  'True Positive',
  'Benign / Expected',
  'Misconfiguration',
  'False Positive',
];

function severityColor(sev: string): string {
  switch (sev) {
    case 'Critical':
      return 'text-rose-400';
    case 'High':
      return 'text-amber-300';
    case 'Medium':
      return 'text-sky-300';
    default:
      return 'text-slate-400';
  }
}

export function SocCenterApp({
  audioEngine,
  activeTab,
  onChangeTab,
  selectedAlertId,
  onSelectAlert,
  onOpenApp,
}: SocCenterAppProps) {
  const soc = useNightwatchStore((s) => s.soc);
  const career = useNightwatchStore((s) => s.career);
  const desktop = useNightwatchStore((s) => s.desktop);
  const npcs = useNightwatchStore((s) => s.npcs);

  const transitionAlert = useNightwatchStore((s) => s.transitionAlert);
  const classifyAlert = useNightwatchStore((s) => s.classifyAlert);
  const toggleGuidedStep = useNightwatchStore((s) => s.toggleGuidedStep);
  const togglePinEvidence = useNightwatchStore((s) => s.togglePinEvidence);
  const updateAlertNote = useNightwatchStore((s) => s.updateAlertNote);
  const openIncidentFromAlert = useNightwatchStore((s) => s.openIncidentFromAlert);
  const requestActionWithAuthority = useNightwatchStore((s) => s.requestActionWithAuthority);
  const requestRollbackWithAuthority = useNightwatchStore((s) => s.requestRollbackWithAuthority);
  const generateReportForIncident = useNightwatchStore((s) => s.generateReportForIncident);
  const acceptMarcusShift5Assist = useNightwatchStore((s) => s.acceptMarcusShift5Assist);
  const delegateAlert = useNightwatchStore((s) => s.delegateAlert);

  const [queueFilter, setQueueFilter] = useState<'active' | 'all'>('active');
  const [logSearch, setLogSearch] = useState('');
  const [logCategory, setLogCategory] = useState<string>('All');
  const [rollbackReason, setRollbackReason] = useState(
    'False positive confirmed against approved Service Desk change record.',
  );

  const activeAlert =
    soc.alerts.find((a) => a.id === selectedAlertId) ?? soc.alerts[0] ?? null;

  const linkedIncident = activeAlert?.incidentId
    ? soc.incidents.find((i) => i.id === activeAlert.incidentId) ?? null
    : null;

  const linkedAsset = activeAlert
    ? soc.assets.find((a) => a.id === activeAlert.assetId) ?? null
    : null;

  const relatedTickets = useMemo(() => {
    if (!activeAlert) return [];
    return desktop.tickets.filter(
      (t) =>
        t.relatedAlertId === activeAlert.id ||
        t.assetId === activeAlert.assetId ||
        (activeAlert.userRef && t.userRef === activeAlert.userRef),
    );
  }, [desktop.tickets, activeAlert]);

  const alertEvents = useMemo(() => {
    if (!activeAlert) return [];
    const setIds = new Set(activeAlert.relatedEventIds);
    return soc.events.filter((e) => setIds.has(e.id));
  }, [soc.events, activeAlert]);

  const visibleAlerts = useMemo(() => {
    const list =
      queueFilter === 'active'
        ? soc.alerts.filter((a) => a.status !== 'Closed')
        : soc.alerts;
    const rank: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };
    return [...list].sort(
      (a, b) => (rank[a.severity] ?? 9) - (rank[b.severity] ?? 9) || b.createdSimMinute - a.createdSimMinute,
    );
  }, [soc.alerts, queueFilter]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return soc.events
      .filter((e) => logCategory === 'All' || e.category === logCategory)
      .filter(
        (e) =>
          !q ||
          e.summary.toLowerCase().includes(q) ||
          e.assetId.toLowerCase().includes(q) ||
          e.source.toLowerCase().includes(q) ||
          e.userRef.toLowerCase().includes(q),
      )
      .slice(0, 80);
  }, [soc.events, logSearch, logCategory]);

  const canShift5Assist = activeAlert
    ? canUseShift5SupervisedAssist(
        career.rankId,
        Math.max(1, career.currentShiftIndex || 1),
        activeAlert,
        desktop,
      )
    : false;

  const canDelegate = resolveToolAuthority(career.rankId, 'delegation') === 'independent';

  const tabs: Array<{ id: SocCenterTabId; label: string; count?: number }> = [
    {
      id: 'shift_queue',
      label: 'Shift Queue',
      count: soc.alerts.filter((a) => a.status !== 'Closed').length,
    },
    { id: 'case_workspace', label: 'Case Workspace' },
    { id: 'network_logs', label: 'Network & Logs' },
    { id: 'desk_team', label: 'Desk & Team' },
  ];

  const handleTriggerAction = (actionId: DefensiveResponseId) => {
    if (!activeAlert) return;
    audioEngine.play('click');
    let incId = linkedIncident?.id ?? null;
    if (!incId) {
      incId = openIncidentFromAlert(activeAlert.id);
    }
    if (!incId) return;
    const def = DEFENSIVE_ACTIONS.find((a) => a.id === actionId);
    const targetRef =
      def?.targetKind === 'user'
        ? activeAlert.userRef
        : def?.targetKind === 'incident'
          ? incId
          : activeAlert.assetId;
    requestActionWithAuthority(incId, actionId, targetRef, activeAlert.id);
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0b111b] text-slate-200">
      {/* 4-Tab Primary Bar */}
      <div className="flex items-center justify-between gap-4 border-b border-slate-800 bg-[#0d1420] px-4">
        <nav className="flex items-center gap-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  audioEngine.play('click');
                  onChangeTab(tab.id);
                }}
                className={`relative px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'text-teal-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="ml-1.5 font-mono-tabular text-[11px] text-slate-400">
                    {tab.count}
                  </span>
                )}
                {active && (
                  <span className="absolute inset-x-2 bottom-0 h-[2px] bg-teal-400" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden sm:flex items-center gap-3 text-[11px] text-slate-400 font-mono-tabular">
          <span>{soc.incidents.filter((i) => i.status !== 'Closed').length} active incident(s)</span>
          <span aria-hidden="true">·</span>
          <span>Shift #{Math.max(1, career.currentShiftIndex || 1)}</span>
        </div>
      </div>

      {/* TAB 1: SHIFT QUEUE */}
      {activeTab === 'shift_queue' && (
        <div className="flex min-h-0 flex-1 flex-col p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-200">
              Incoming Alerts — Click any row to investigate
            </div>
            <div className="flex items-center gap-1 text-[11px]">
              <button
                type="button"
                onClick={() => setQueueFilter('active')}
                className={`rounded px-2.5 py-1 cursor-pointer ${
                  queueFilter === 'active'
                    ? 'bg-teal-500/15 text-teal-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => setQueueFilter('all')}
                className={`rounded px-2.5 py-1 cursor-pointer ${
                  queueFilter === 'all'
                    ? 'bg-teal-500/15 text-teal-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                All ({soc.alerts.length})
              </button>
            </div>
          </div>

          <div className="awos-scroll flex-1 overflow-y-auto rounded border border-slate-800 bg-[#0e1623]">
            {visibleAlerts.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center text-center text-slate-400">
                <CheckCircle2 className="mb-2 h-6 w-6 text-teal-500/70" />
                <p className="text-xs font-medium text-slate-200">Queue is clear</p>
                <p className="mt-1 text-xs">
                  New telemetry alerts will arrive automatically as the shift progresses.
                </p>
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-slate-800 bg-[#111b2a] text-[11px] font-medium text-slate-400">
                  <tr>
                    <th className="px-3.5 py-2.5">Alert</th>
                    <th className="px-3 py-2.5">Severity</th>
                    <th className="px-3 py-2.5">Asset</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Verdict</th>
                    <th className="px-3.5 py-2.5 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {visibleAlerts.map((alert) => {
                    const selected = activeAlert?.id === alert.id;
                    return (
                      <tr
                        key={alert.id}
                        onClick={() => {
                          audioEngine.play('click');
                          onSelectAlert(alert.id);
                          onChangeTab('case_workspace');
                        }}
                        className={`cursor-pointer transition-colors ${
                          selected ? 'bg-[#162538]' : 'hover:bg-[#131f30]'
                        }`}
                      >
                        <td className="px-3.5 py-2.5">
                          <div className="font-mono-tabular text-[11px] text-teal-300">
                            {alert.id}
                            {alert.incidentId && (
                              <span className="ml-2 text-amber-300">· {alert.incidentId}</span>
                            )}
                          </div>
                          <div className="mt-0.5 font-medium text-slate-100">
                            {alert.title}
                          </div>
                        </td>
                        <td className={`px-3 py-2.5 font-semibold ${severityColor(alert.severity)}`}>
                          {alert.severity}
                        </td>
                        <td className="px-3 py-2.5 font-mono-tabular text-slate-300">
                          {alert.assetId}
                        </td>
                        <td className="px-3 py-2.5 text-slate-300">{alert.status}</td>
                        <td className="px-3 py-2.5 text-slate-400">{alert.classification}</td>
                        <td className="px-3.5 py-2.5 text-right font-mono-tabular text-slate-400">
                          {alert.timestamp}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CASE WORKSPACE */}
      {activeTab === 'case_workspace' && (
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1.25fr_0.95fr]">
          {!activeAlert ? (
            <div className="col-span-2 flex items-center justify-center p-6 text-xs text-slate-400">
              Select an alert from Shift Queue to open its Case Workspace.
            </div>
          ) : (
            <>
              {/* Left Investigation Column */}
              <div className="awos-scroll overflow-y-auto border-r border-slate-800 p-5 space-y-5">
                <div className="border-b border-slate-800 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-mono-tabular text-xs">
                      <span className="text-teal-300">{activeAlert.id}</span>
                      <span className={severityColor(activeAlert.severity)}>
                        {activeAlert.severity}
                      </span>
                      <span className="text-slate-400">· Confidence {activeAlert.confidence}%</span>
                    </div>
                    <span className="font-mono-tabular text-[11px] text-slate-400">
                      {activeAlert.timestamp}
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-base font-semibold text-slate-100">
                    {activeAlert.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {activeAlert.summary}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-slate-400">
                    <span>
                      Asset: <strong className="font-mono-tabular text-slate-200">{activeAlert.assetId}</strong>
                    </span>
                    <span>
                      User: <strong className="font-mono-tabular text-slate-200">{activeAlert.userRef}</strong>
                    </span>
                    <span>Source: {activeAlert.source}</span>
                  </div>
                </div>

                {/* Status & Classification Controls */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-400">
                      Workflow Status
                    </label>
                    <select
                      value={activeAlert.status}
                      onChange={(e) => {
                        audioEngine.play('click');
                        transitionAlert(activeAlert.id, e.target.value as AlertStatus);
                      }}
                      className="w-full rounded border border-slate-700 bg-[#0d1522] px-2.5 py-1.5 text-xs text-slate-100 focus:border-teal-400 focus:outline-none"
                    >
                      {ALERT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-400">
                      Triage Classification
                    </label>
                    <select
                      value={activeAlert.classification}
                      onChange={(e) => {
                        audioEngine.play('click');
                        classifyAlert(activeAlert.id, e.target.value as AlertClassification);
                      }}
                      className="w-full rounded border border-slate-700 bg-[#0d1522] px-2.5 py-1.5 text-xs text-slate-100 focus:border-teal-400 focus:outline-none"
                    >
                      {CLASSIFICATIONS.map((cl) => (
                        <option key={cl} value={cl}>
                          {cl}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Shift 5 Supervised Assist Banner */}
                {canShift5Assist && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-amber-500/35 bg-amber-950/25 p-3">
                    <div className="text-xs text-amber-200">
                      Marcus Vance offered a supervised verification pass on this Shift #5 alert.
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.play('click');
                        acceptMarcusShift5Assist(activeAlert.id);
                      }}
                      className="inline-flex items-center gap-1 rounded bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>Assign Check</span>
                    </button>
                  </div>
                )}

                {/* Guided Investigation Steps */}
                {activeAlert.guidedSteps.length > 0 && (
                  <div>
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                      <ClipboardCheck className="h-3.5 w-3.5 text-teal-400" />
                      <span>Investigation Checklist</span>
                    </div>
                    <div className="space-y-1.5">
                      {activeAlert.guidedSteps.map((step) => (
                        <label
                          key={step.id}
                          className="flex items-start gap-2.5 rounded border border-slate-800 bg-[#0e1623] px-3 py-2 cursor-pointer hover:border-slate-700"
                        >
                          <input
                            type="checkbox"
                            checked={step.completed}
                            onChange={() => {
                              audioEngine.play('click');
                              toggleGuidedStep(activeAlert.id, step.id);
                            }}
                            className="mt-0.5 accent-teal-400"
                          />
                          <div className="text-xs">
                            <div className={step.completed ? 'text-slate-400 line-through' : 'text-slate-100'}>
                              {step.label}
                            </div>
                            <div className="text-[11px] text-slate-400">{step.hint}</div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Correlated Telemetry Evidence */}
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-200">
                    <span className="flex items-center gap-1.5">
                      <Database className="h-3.5 w-3.5 text-teal-400" />
                      <span>Correlated Evidence</span>
                    </span>
                    <span className="font-mono-tabular text-[11px] text-slate-400">
                      {activeAlert.pinnedEvidenceIds.length} pinned
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {alertEvents.length === 0 ? (
                      <div className="rounded border border-slate-800 bg-[#0e1623] px-3 py-3 text-xs text-slate-400">
                        No correlated telemetry events attached yet.
                      </div>
                    ) : (
                      alertEvents.map((ev) => {
                        const pinned = activeAlert.pinnedEvidenceIds.includes(ev.id);
                        return (
                          <div
                            key={ev.id}
                            className={`flex items-start justify-between gap-3 rounded border px-3 py-2 text-xs ${
                              pinned
                                ? 'border-teal-500/45 bg-teal-950/20'
                                : 'border-slate-800 bg-[#0e1623]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-mono-tabular text-[11px] text-slate-400">
                                {ev.timestamp} · {ev.source} · {ev.category}
                              </div>
                              <div className="mt-0.5 text-slate-200">{ev.summary}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                audioEngine.play('click');
                                togglePinEvidence(activeAlert.id, ev.id);
                              }}
                              className={`shrink-0 rounded px-2 py-1 text-[11px] font-medium cursor-pointer ${
                                pinned
                                  ? 'bg-teal-500/20 text-teal-200'
                                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                              }`}
                            >
                              {pinned ? 'Pinned' : 'Pin'}
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Analyst Notes */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                    Case Notes
                  </label>
                  <textarea
                    rows={3}
                    value={activeAlert.analystNote}
                    onChange={(e) => updateAlertNote(activeAlert.id, e.target.value)}
                    placeholder="Document your findings, ticket checks, and rationale..."
                    className="w-full rounded border border-slate-700 bg-[#0a1019] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-teal-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Right Context & Defensive Response Column */}
              <div className="awos-scroll overflow-y-auto bg-[#0c131f] p-5 space-y-5">
                {/* Asset Baseline Context */}
                {linkedAsset && (
                  <div className="rounded border border-slate-800 bg-[#0f1826] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                        <Server className="h-3.5 w-3.5 text-teal-400" />
                        <span>{linkedAsset.hostname}</span>
                      </span>
                      <span className="text-[11px] text-amber-300">{linkedAsset.criticality}</span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                      {linkedAsset.baselineNotes}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-400">
                      <span>Owner: {linkedAsset.owner}</span>
                      <span>Status: {linkedAsset.operatingStatus}</span>
                      <span>{linkedAsset.exposure}</span>
                    </div>
                  </div>
                )}

                {/* Related Service Desk Tickets */}
                <div className="rounded border border-slate-800 bg-[#0f1826] p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-100">
                      Service Desk Context
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenApp('service_desk')}
                      className="inline-flex items-center gap-1 text-[11px] text-teal-300 hover:underline cursor-pointer"
                    >
                      <span>Open App</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </div>
                  {relatedTickets.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No matching change or support tickets found for this asset/user.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {relatedTickets.map((t) => (
                        <div key={t.id} className="rounded border border-slate-800 bg-[#0b111b] p-2.5 text-xs">
                          <div className="flex items-center justify-between font-mono-tabular text-[11px]">
                            <span className="text-teal-300">{t.id}</span>
                            <span className={t.status === 'Verified' ? 'text-teal-300' : 'text-amber-300'}>
                              {t.status}
                            </span>
                          </div>
                          <div className="mt-0.5 text-slate-200">{t.title}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Defensive Response Actions */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                      <ShieldAlert className="h-3.5 w-3.5 text-teal-400" />
                      <span>Response Actions</span>
                    </span>
                    {linkedIncident && (
                      <span className="font-mono-tabular text-[11px] text-amber-300">
                        {linkedIncident.id} · {linkedIncident.status}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    {DEFENSIVE_ACTIONS.slice(0, 7).map((def) => {
                      const auth = resolveActionAuthority(career.rankId, def.id);
                      const isLocked = auth === 'locked';
                      const needsSenior = auth === 'senior_auth';
                      return (
                        <div
                          key={def.id}
                          className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-[#0f1826] px-3 py-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-slate-100">{def.label}</div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {def.category} · {needsSenior ? 'Senior Sign-Off' : isLocked ? 'Locked for Rank' : 'Authorized'}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => handleTriggerAction(def.id)}
                            className={`shrink-0 inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                              isLocked
                                ? 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                                : needsSenior
                                  ? 'border border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 cursor-pointer'
                                  : 'border border-teal-500/40 bg-teal-500/15 text-teal-200 hover:bg-teal-500/25 cursor-pointer'
                            }`}
                          >
                            {isLocked && <Lock className="h-3 w-3" />}
                            <span>{needsSenior ? 'Request' : 'Run'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Executed Actions / Rollback / PIR */}
                {linkedIncident && (
                  <div className="rounded border border-slate-800 bg-[#0f1826] p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-100">
                        Incident Record ({linkedIncident.id})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.play('chime');
                          generateReportForIncident(linkedIncident.id);
                        }}
                        className="inline-flex items-center gap-1 rounded border border-teal-500/40 bg-teal-500/15 px-2.5 py-1 text-[11px] font-medium text-teal-200 hover:bg-teal-500/25 cursor-pointer"
                      >
                        <FileCheck2 className="h-3 w-3" />
                        <span>{linkedIncident.report ? 'Regenerate PIR' : 'Generate PIR'}</span>
                      </button>
                    </div>
                    {linkedIncident.executedActions.length > 0 && (
                      <div className="space-y-1.5">
                        <input
                          type="text"
                          value={rollbackReason}
                          onChange={(e) => setRollbackReason(e.target.value)}
                          placeholder="Rollback rationale..."
                          className="w-full rounded border border-slate-700 bg-[#0a1019] px-2.5 py-1 text-[11px] text-slate-200"
                        />
                        {linkedIncident.executedActions.map((act) => (
                          <div
                            key={act.id}
                            className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-[#0b111b] px-2.5 py-1.5 text-[11px]"
                          >
                            <span className="truncate text-slate-300">
                              {act.label} ({act.status})
                            </span>
                            {act.reversible && act.status === 'Applied' && (
                              <button
                                type="button"
                                onClick={() => {
                                  audioEngine.play('click');
                                  requestRollbackWithAuthority(
                                    linkedIncident.id,
                                    act.id,
                                    rollbackReason,
                                  );
                                }}
                                className="shrink-0 text-amber-300 hover:underline cursor-pointer"
                              >
                                Rollback
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 3: NETWORK & LOGS */}
      {activeTab === 'network_logs' && (
        <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Filter telemetry by asset, source, user, or event text..."
                className="w-full rounded border border-slate-700 bg-[#0d1522] pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-teal-400 focus:outline-none"
              />
            </div>
            <select
              value={logCategory}
              onChange={(e) => setLogCategory(e.target.value)}
              className="rounded border border-slate-700 bg-[#0d1522] px-2.5 py-1.5 text-xs text-slate-200 focus:border-teal-400 focus:outline-none"
            >
              {['All', 'Authentication', 'Process', 'DNS', 'Email', 'CloudAPI', 'DataAccess', 'System'].map(
                (cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ),
              )}
            </select>
          </div>

          <div className="awos-scroll flex-1 overflow-y-auto rounded border border-slate-800 bg-[#080e17] font-mono-tabular text-[11px]">
            {filteredLogs.length === 0 ? (
              <div className="p-6 text-center text-slate-400">
                No telemetry events match your current filter.
              </div>
            ) : (
              <div className="divide-y divide-slate-800/60">
                {filteredLogs.map((ev) => (
                  <div key={ev.id} className="grid grid-cols-[54px_110px_110px_1fr] gap-3 px-3 py-2 hover:bg-[#0f1826]">
                    <span className="text-slate-400">{ev.timestamp}</span>
                    <span className="truncate text-teal-300">{ev.category}</span>
                    <span className="truncate text-slate-300">{ev.assetId}</span>
                    <span className="text-slate-200">{ev.summary}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-teal-400" />
              <span>{soc.assets.length} monitored assets</span>
            </span>
            <span>{soc.isolatedAssetIds.length} isolated</span>
            <span>{soc.blockedIndicators.length} blocked indicators</span>
          </div>
        </div>
      )}

      {/* TAB 4: DESK & TEAM */}
      {activeTab === 'desk_team' && (
        <div className="awos-scroll flex-1 overflow-y-auto p-5 space-y-5">
          <div>
            <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-slate-100">
              <Users className="h-3.5 w-3.5 text-teal-400" />
              <span>Shift Colleagues</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {npcs.map((npc) => {
                const tier = npc.relationshipTier ?? inferRelationshipTier(npc.trust);
                return (
                  <div
                    key={npc.id}
                    className="rounded border border-slate-800 bg-[#0e1623] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-100">{npc.name}</span>
                      <span className={`text-[11px] ${npc.onDuty ? 'text-teal-300' : 'text-slate-500'}`}>
                        {npc.onDuty ? 'On Duty' : 'Off Duty'}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {npc.role} · {npc.department}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                      <span>{npc.onDuty ? formatNpcActivityLabel(npc) : 'Next shift scheduled'}</span>
                      <span className="capitalize">
                        {tier} · Trust {npc.trust}
                      </span>
                    </div>
                    {canDelegate && npc.onDuty && activeAlert && activeAlert.status !== 'Closed' && (
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.play('click');
                          delegateAlert(activeAlert.id, npc.id);
                        }}
                        className="mt-2.5 rounded border border-teal-500/40 bg-teal-500/10 px-2.5 py-1 text-[11px] font-medium text-teal-200 hover:bg-teal-500/20 cursor-pointer"
                      >
                        Delegate {activeAlert.id}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold text-slate-100">
              Senior Authorization &amp; Rollback Log ({desktop.authorizationLog.length})
            </div>
            {desktop.authorizationLog.length === 0 ? (
              <div className="rounded border border-slate-800 bg-[#0e1623] p-4 text-xs text-slate-400">
                No senior sign-off or rollback requests recorded yet this career.
              </div>
            ) : (
              <div className="divide-y divide-slate-800/70 rounded border border-slate-800 bg-[#0e1623]">
                {desktop.authorizationLog.slice(0, 15).map((rec) => (
                  <div key={rec.id} className="px-4 py-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-tabular text-[11px] text-teal-300">
                        {rec.id} · {rec.requestKind}: {rec.actionId} ({rec.targetRef})
                      </span>
                      <span
                        className={`text-[11px] font-medium ${
                          rec.status === 'Approved' ? 'text-teal-300' : 'text-amber-300'
                        }`}
                      >
                        {rec.status}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-400">
                      Reviewer: {rec.reviewerName} · Day {rec.day} {rec.timestamp} — {rec.reason}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
