import { useState } from 'react';
import { Award, CheckCircle2, Send, Sparkles, Users } from 'lucide-react';
import { resolveToolAuthority } from '../../game/desktop/authority';
import { formatNpcActivityLabel } from '../../game/npc/npcSimulation';
import { useNightwatchStore } from '../../game/store';
import { formatClockTime } from '../../game/time/clock';
import { alertStatusClass, severityBadgeClass } from './socStyles';

function MetricBar({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: 'teal' | 'amber' | 'rose' | 'emerald';
}) {
  const barClass =
    tone === 'rose'
      ? 'bg-rose-400'
      : tone === 'amber'
        ? 'bg-amber-400'
        : tone === 'emerald'
          ? 'bg-emerald-400'
          : 'bg-teal-400';

  return (
    <div className="space-y-1 text-xs">
      <div className="flex items-center justify-between">
        <span className="text-slate-400">{label}</span>
        <span className="font-mono-tabular font-semibold text-slate-200">{value}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
        <div className={`h-full transition-all ${barClass}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export function SocTeamTab({
  onOpenAlert,
}: {
  onOpenAlert: (alertId: string) => void;
}) {
  const npcs = useNightwatchStore((s) => s.npcs);
  const soc = useNightwatchStore((s) => s.soc);
  const career = useNightwatchStore((s) => s.career);
  const operations = useNightwatchStore((s) => s.operations);
  const delegateAlert = useNightwatchStore((s) => s.delegateAlert);
  const mentorNpc = useNightwatchStore((s) => s.mentorNpc);

  const delegationAuthority = resolveToolAuthority(career.rankId, 'delegation');
  const openAlerts = soc.alerts.filter((a) => a.status !== 'Closed');
  const [selectedAlertsByNpc, setSelectedAlertsByNpc] = useState<Record<string, string>>({});

  const avgMorale = Math.round(
    operations.teamProfiles.reduce((acc, p) => acc + p.morale, 0) /
      Math.max(1, operations.teamProfiles.length),
  );
  const avgWorkload = Math.round(
    operations.teamProfiles.reduce((acc, p) => acc + p.workload, 0) /
      Math.max(1, operations.teamProfiles.length),
  );
  const activeDelegations = operations.teamProfiles.filter((p) => Boolean(p.assignedAlertId)).length;

  return (
    <div className="h-full overflow-y-auto p-5 space-y-5">
      {/* Header Summary */}
      <section className="rounded border border-slate-800 bg-[#0b1318] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded border border-teal-500/40 bg-teal-500/10 p-2 text-teal-300">
            <Users className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              SOC Team Delegation, Workload &amp; Coaching
            </h2>
            <p className="text-xs text-slate-400">
              Delegate alert triage to balance queue load, watch burnout thresholds, and mentor analysts between surges.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="rounded border border-slate-800 bg-[#070d11] px-3 py-2">
            <div className="text-slate-400">Active Delegations</div>
            <div className="font-mono-tabular text-base font-semibold text-teal-300">
              {activeDelegations}
            </div>
          </div>
          <div className="rounded border border-slate-800 bg-[#070d11] px-3 py-2">
            <div className="text-slate-400">Team Avg Workload</div>
            <div className="font-mono-tabular text-base font-semibold text-amber-300">
              {avgWorkload}%
            </div>
          </div>
          <div className="rounded border border-slate-800 bg-[#070d11] px-3 py-2">
            <div className="text-slate-400">Team Avg Morale</div>
            <div className="font-mono-tabular text-base font-semibold text-emerald-300">
              {avgMorale}%
            </div>
          </div>
        </div>
      </section>

      {/* Team Member Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {operations.teamProfiles.map((profile) => {
          const npc = npcs.find((n) => n.id === profile.npcId);
          if (!npc) return null;

          const assignedAlert = profile.assignedAlertId
            ? soc.alerts.find((a) => a.id === profile.assignedAlertId)
            : null;
          const activeProjects = operations.projects.filter(
            (p) => p.status === 'Active' && p.leadNpcId === npc.id,
          );
          const candidateAlertId = selectedAlertsByNpc[npc.id] ?? openAlerts[0]?.id ?? '';
          const workloadTone: 'rose' | 'amber' | 'teal' =
            profile.workload >= 80 ? 'rose' : profile.workload >= 60 ? 'amber' : 'teal';
          const moraleTone: 'rose' | 'amber' | 'emerald' =
            profile.morale < 50 ? 'rose' : profile.morale < 65 ? 'amber' : 'emerald';

          return (
            <section
              key={npc.id}
              data-testid={`team-card-${npc.id}`}
              className="rounded border border-slate-800 bg-[#0b1318] p-4 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                {/* Identity & Schedule */}
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-100">{npc.name}</h3>
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-medium ${
                          npc.onDuty
                            ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                            : 'border-slate-700 bg-slate-900 text-slate-400'
                        }`}
                      >
                        {npc.onDuty ? formatNpcActivityLabel(npc) : 'Off Duty'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {npc.role} · {npc.department} · Shift{' '}
                      <span className="font-mono-tabular text-slate-300">
                        {formatClockTime(npc.shiftStartMinute)}–
                        {formatClockTime(npc.shiftEndMinute)}
                      </span>
                    </p>
                  </div>

                  <div className="text-right text-xs">
                    <div className="font-mono-tabular text-amber-300 font-semibold">
                      Trust {npc.trust}
                    </div>
                    <div className="font-mono-tabular text-[11px] text-teal-300">
                      Skill {profile.skillLevel}/100
                    </div>
                  </div>
                </div>

                {/* Strengths & Trade-off */}
                <div className="rounded border border-slate-800/90 bg-[#070d11] p-3 text-xs space-y-1">
                  <div className="text-slate-200 font-medium">{profile.strengths}</div>
                  <div className="text-slate-400">{profile.tradeOffNote}</div>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <MetricBar label="Workload" value={profile.workload} tone={workloadTone} />
                  <MetricBar label="Morale" value={profile.morale} tone={moraleTone} />
                </div>

                {/* Current Assignment / Project Load */}
                {assignedAlert ? (
                  <div className="rounded border border-teal-500/40 bg-teal-950/25 p-3 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenAlert(assignedAlert.id)}
                        className="font-mono-tabular font-semibold text-teal-200 hover:underline cursor-pointer"
                      >
                        Investigating {assignedAlert.id}
                      </button>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] ${severityBadgeClass(assignedAlert.severity)}`}
                        >
                          {assignedAlert.severity}
                        </span>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] ${alertStatusClass(assignedAlert.status)}`}
                        >
                          {assignedAlert.status}
                        </span>
                      </div>
                    </div>
                    <div className="text-slate-300">{assignedAlert.title}</div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>Triage &amp; Evidence Progress</span>
                        <span className="font-mono-tabular text-teal-200">
                          {profile.assignmentProgress}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
                        <div
                          className="h-full bg-teal-400 transition-all"
                          style={{ width: `${profile.assignmentProgress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded border border-slate-800 bg-[#070d11] px-3 py-2 text-xs text-slate-400">
                    <span className="text-slate-500">Status: </span>
                    {profile.assignmentNote}
                  </div>
                )}

                {activeProjects.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-amber-200">
                    <Award className="h-3.5 w-3.5 text-amber-300" />
                    <span>Leading:</span>
                    {activeProjects.map((p) => (
                      <span
                        key={p.id}
                        className="rounded border border-amber-500/30 bg-amber-950/30 px-2 py-0.5 font-mono-tabular"
                      >
                        {p.id} ({p.progress}%)
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Delegation & Coaching Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
                <div className="flex flex-1 min-w-[210px] items-center gap-2">
                  <select
                    aria-label={`Select alert to delegate to ${npc.name}`}
                    value={candidateAlertId}
                    onChange={(e) =>
                      setSelectedAlertsByNpc((prev) => ({ ...prev, [npc.id]: e.target.value }))
                    }
                    disabled={
                      delegationAuthority === 'locked' ||
                      Boolean(profile.assignedAlertId) ||
                      openAlerts.length === 0
                    }
                    className="w-full rounded border border-slate-700 bg-[#070d11] px-2.5 py-1.5 text-xs text-slate-200 focus:border-teal-500 focus:outline-none disabled:opacity-50"
                  >
                    {openAlerts.length === 0 ? (
                      <option value="">No open alerts available</option>
                    ) : (
                      openAlerts.map((al) => (
                        <option key={al.id} value={al.id}>
                          {al.id} · {al.severity} · {al.title.slice(0, 34)}
                        </option>
                      ))
                    )}
                  </select>
                  <button
                    type="button"
                    data-testid={`delegate-btn-${npc.id}`}
                    title={
                      delegationAuthority === 'locked'
                        ? 'Alert delegation unlocks at SOC Analyst rank'
                        : undefined
                    }
                    disabled={
                      delegationAuthority === 'locked' ||
                      Boolean(profile.assignedAlertId) ||
                      !candidateAlertId ||
                      profile.workload >= 90
                    }
                    onClick={() => delegateAlert(candidateAlertId, npc.id)}
                    className="flex items-center gap-1.5 rounded border border-teal-500/50 bg-teal-500/15 px-3 py-1.5 text-xs font-medium text-teal-200 hover:bg-teal-500/25 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{delegationAuthority === 'locked' ? 'Analyst Rank' : 'Delegate'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  data-testid={`mentor-btn-${npc.id}`}
                  disabled={profile.mentoredToday}
                  onClick={() => mentorNpc(npc.id)}
                  className="flex items-center gap-1.5 rounded border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/20 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
                >
                  {profile.mentoredToday ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                      <span>Coached Today</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Mentor (-8 Load / +3 Skill)</span>
                    </>
                  )}
                </button>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
