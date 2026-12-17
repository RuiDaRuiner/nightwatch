import { ArrowRight, ShieldAlert, Server, Activity } from 'lucide-react';
import { formatNpcActivityLabel } from '../../game/npc/npcSimulation';
import { useNightwatchStore } from '../../game/store';
import { SocTabId, alertStatusClass, severityBadgeClass } from './socStyles';

interface SocOverviewTabProps {
  onOpenAlert: (alertId: string) => void;
  onNavigateTab: (tab: SocTabId) => void;
}

export function SocOverviewTab({ onOpenAlert, onNavigateTab }: SocOverviewTabProps) {
  const soc = useNightwatchStore((s) => s.soc);
  const npcs = useNightwatchStore((s) => s.npcs);
  const player = useNightwatchStore((s) => s.player);
  const career = useNightwatchStore((s) => s.career);

  const openAlerts = soc.alerts.filter((a) => a.status !== 'Closed');
  const criticalOrHigh = openAlerts.filter(
    (a) => a.severity === 'Critical' || a.severity === 'High',
  );
  const activeIncidents = soc.incidents.filter((i) => i.status !== 'Closed');
  const elevatedAssets = soc.assets.filter((a) => a.riskState !== 'Normal');
  const onDutyNpcs = npcs.filter((n) => n.onDuty && n.activity !== 'off_duty');
  const unreadMessages = career.messages.filter((m) => !m.read);

  return (
    <div className="h-full overflow-y-auto p-5 space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded border border-slate-800 bg-[#0b1318] p-4">
          <div className="text-xs text-slate-400">Open Alerts</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono-tabular text-2xl font-semibold text-slate-100">
              {openAlerts.length}
            </span>
            <span className="text-xs text-amber-300">
              {criticalOrHigh.length} High / Crit
            </span>
          </div>
        </div>

        <div className="rounded border border-slate-800 bg-[#0b1318] p-4">
          <div className="text-xs text-slate-400">Active Incidents</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono-tabular text-2xl font-semibold text-slate-100">
              {activeIncidents.length}
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('incidents')}
              className="text-xs text-teal-300 hover:underline cursor-pointer"
            >
              View Incidents
            </button>
          </div>
        </div>

        <div className="rounded border border-slate-800 bg-[#0b1318] p-4">
          <div className="text-xs text-slate-400">Telemetry Events Logged</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono-tabular text-2xl font-semibold text-slate-100">
              {soc.events.length}
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('events')}
              className="text-xs text-teal-300 hover:underline cursor-pointer"
            >
              Live Feed
            </button>
          </div>
        </div>

        <div className="rounded border border-slate-800 bg-[#0b1318] p-4">
          <div className="text-xs text-slate-400">Monitored Assets</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono-tabular text-2xl font-semibold text-slate-100">
              {soc.assets.length}
            </span>
            <span className="text-xs text-slate-400">
              {soc.isolatedAssetIds.length > 0
                ? `${soc.isolatedAssetIds.length} isolated · ${elevatedAssets.length} flagged`
                : `${elevatedAssets.length} flagged`}
            </span>
          </div>
        </div>
      </div>

      {/* Main Two-Column Overview */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Priority Triage Queue */}
        <section className="rounded border border-slate-800 bg-[#091015] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              <span>Priority Triage Queue</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('alerts')}
              className="flex items-center gap-1 text-xs font-medium text-teal-300 hover:text-teal-200 cursor-pointer"
            >
              <span>Open Full Queue</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-800/70">
            {openAlerts.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                All active alerts are closed. Monitor the Live Event Feed for incoming activity.
              </div>
            ) : (
              openAlerts.slice(0, 5).map((alert) => (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => onOpenAlert(alert.id)}
                  className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-slate-900/50 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono-tabular font-semibold text-teal-300">
                        {alert.id}
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-400">{alert.assetId}</span>
                      <span className="text-slate-500">·</span>
                      <span className="font-mono-tabular text-slate-400">
                        {alert.timestamp}
                      </span>
                    </div>
                    <div className="mt-1 truncate text-sm font-medium text-slate-100">
                      {alert.title}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-medium ${severityBadgeClass(
                        alert.severity,
                      )}`}
                    >
                      {alert.severity}
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-medium ${alertStatusClass(
                        alert.status,
                      )}`}
                    >
                      {alert.status}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>

        {/* Right Column: Live Telemetry Pulse & Shift Context */}
        <div className="space-y-5 lg:col-span-5">
          <section className="rounded border border-slate-800 bg-[#091015]">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Activity className="h-4 w-4 text-teal-400" />
                <span>Recent Telemetry</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('events')}
                className="text-xs text-teal-300 hover:underline cursor-pointer"
              >
                Inspect All
              </button>
            </div>
            <div className="divide-y divide-slate-800/70">
              {soc.events.slice(0, 4).map((ev) => (
                <div key={ev.id} className="px-4 py-2.5 text-xs">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="font-mono-tabular text-teal-300">{ev.id}</span>
                    <span className="font-mono-tabular">{ev.timestamp}</span>
                  </div>
                  <div className="mt-1 text-slate-200">{ev.summary}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {ev.source} · {ev.assetId} · {ev.userRef}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded border border-slate-800 bg-[#091015] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Server className="h-4 w-4 text-slate-400" />
              <span>Shift Floor Context</span>
            </div>
            <div className="mt-2.5 space-y-2 text-xs text-slate-300">
              <div className="flex items-center justify-between gap-2">
                <span>
                  <span className="text-slate-100 font-medium">{player.name}</span> · {player.roleTitle}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateTab('career')}
                  className="text-teal-300 hover:underline cursor-pointer"
                >
                  Career
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-[#060b0e] px-2.5 py-2">
                <span>
                  Inbox:{' '}
                  <span className={unreadMessages.length > 0 ? 'text-amber-300 font-semibold' : 'text-slate-300'}>
                    {unreadMessages.length} unread message{unreadMessages.length === 1 ? '' : 's'}
                  </span>{' '}
                  · Posture {career.company.securityPosture}/100
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateTab('messages')}
                  className="text-teal-300 hover:underline cursor-pointer"
                >
                  Open Inbox
                </button>
              </div>
              {onDutyNpcs.map((colleague) => (
                <div key={colleague.id} className="flex items-center justify-between gap-2">
                  <span>
                    <span className="text-slate-100 font-medium">{colleague.name}</span> ({colleague.role})
                  </span>
                  <span className="text-teal-300">{formatNpcActivityLabel(colleague)}</span>
                </div>
              ))}
              {onDutyNpcs[0] && (
                <p className="rounded border border-slate-800 bg-[#060b0e] p-2.5 text-slate-400">
                  Latest Floor Note ({onDutyNpcs[0].name}): &ldquo;{onDutyNpcs[0].lastRemark}&rdquo;
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
