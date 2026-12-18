import { Building2, History, Users } from 'lucide-react';
import { formatNpcActivityLabel } from '../../game/npc/npcSimulation';
import { useNightwatchStore } from '../../game/store';
import { formatClockTime } from '../../game/time/clock';

function ReputationRow({ label, value }: { label: string; value: number }) {
  const bar =
    value >= 70 ? 'bg-emerald-400' : value >= 50 ? 'bg-teal-400' : 'bg-amber-400';
  return (
    <div className="space-y-1 text-xs">
      <div className="flex items-center justify-between">
        <span className="text-slate-300">{label}</span>
        <span className="font-mono-tabular font-semibold text-slate-100">{value}/100</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
        <div className={`h-full ${bar}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export function SocCompanyTab() {
  const career = useNightwatchStore((s) => s.career);
  const npcs = useNightwatchStore((s) => s.npcs);
  const operations = useNightwatchStore((s) => s.operations);

  const { company, reputation, consequenceLog } = career;
  const activeProjects = operations.projects.filter((p) => p.status === 'Active');
  const completedProjects = operations.projects.filter((p) => p.status === 'Completed');
  const nextExpansion = operations.expansions.find((e) => !e.triggered);

  return (
    <div className="h-full overflow-y-auto p-5 space-y-6">
      {/* Company Health & Departmental Reputation */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded border border-slate-800 bg-[#0b1318] p-5 lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Building2 className="h-4 w-4 text-teal-300" />
            <h2 className="text-sm font-semibold text-slate-100">
              {company.name} — Enterprise State
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded border border-slate-800 bg-[#070d11] p-3">
              <div className="text-slate-400">Security Posture</div>
              <div className="mt-1 font-mono-tabular text-xl font-semibold text-teal-300">
                {company.securityPosture}/100
              </div>
            </div>
            <div className="rounded border border-slate-800 bg-[#070d11] p-3">
              <div className="text-slate-400">Stakeholder Confidence</div>
              <div className="mt-1 font-mono-tabular text-xl font-semibold text-emerald-300">
                {company.stakeholderConfidence}/100
              </div>
            </div>
            <div className="rounded border border-slate-800 bg-[#070d11] p-3">
              <div className="text-slate-400">Operational Disruption</div>
              <div className="mt-1 font-mono-tabular text-xl font-semibold text-amber-300">
                {company.operationalDisruption}%
              </div>
            </div>
            <div className="rounded border border-slate-800 bg-[#070d11] p-3">
              <div className="text-slate-400">Enterprise Scale</div>
              <div className="mt-1 text-sm font-semibold text-slate-100">
                {company.employeeCount} Staff · {company.regionalOffices} Offices
              </div>
            </div>
          </div>

          <div className="rounded border border-slate-800 bg-[#070d11] p-3 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-slate-400">Active Company Initiative</div>
                <div className="mt-0.5 font-medium text-slate-100">{company.activeInitiative}</div>
              </div>
              <div className="text-right">
                <div className="text-slate-400">Alert Noise</div>
                <div
                  className={`mt-0.5 font-mono-tabular font-semibold ${
                    company.alertNoiseLevel === 'Low' ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {company.alertNoiseLevel}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2 text-[11px] text-slate-400">
              <span>
                Security Projects:{' '}
                <span className="font-mono-tabular text-teal-300">
                  {activeProjects.length} Active
                </span>{' '}
                ·{' '}
                <span className="font-mono-tabular text-emerald-300">
                  {completedProjects.length} Completed
                </span>
              </span>
              <span>
                {nextExpansion
                  ? `Next Expansion: Shift #${nextExpansion.minShiftDay} (${nextExpansion.title})`
                  : 'All Scheduled Expansions Onboarded'}
              </span>
            </div>
          </div>
        </section>

        <section className="rounded border border-slate-800 bg-[#0b1318] p-5 lg:col-span-6 space-y-3">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-sm font-semibold text-slate-100">
              Organizational Reputation &amp; Trust
            </h2>
            <p className="text-xs text-slate-400">
              Affected by response restraint, stakeholder notice, and handover discipline.
            </p>
          </div>
          <div className="space-y-2.5">
            <ReputationRow label="SOC Colleagues" value={reputation.socColleagues} />
            <ReputationRow label="IT Operations" value={reputation.itOperations} />
            <ReputationRow label="Engineering" value={reputation.engineering} />
            <ReputationRow label="Business Units (Finance / HR)" value={reputation.businessUnits} />
            <ReputationRow label="Security & Executive Leadership" value={reputation.leadership} />
          </div>
        </section>
      </div>

      {/* Persistent Team Roster + Traceable Consequence History */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded border border-slate-800 bg-[#0b1318] p-5 lg:col-span-5 space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
            <Users className="h-4 w-4 text-amber-300" />
            <h3 className="text-sm font-semibold text-slate-100">Persistent Team Identities</h3>
          </div>
          <div className="space-y-2.5">
            {npcs.map((npc) => {
              const opsProfile = operations.teamProfiles.find((p) => p.npcId === npc.id);
              return (
                <div
                  key={npc.id}
                  className="rounded border border-slate-800 bg-[#070d11] p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-100">{npc.name}</span>
                    <div className="flex items-center gap-2 font-mono-tabular">
                      {opsProfile && (
                        <span className="text-[11px] text-slate-400">
                          Load {opsProfile.workload}% · Morale {opsProfile.morale}%
                        </span>
                      )}
                      <span className="text-amber-300">Trust {npc.trust}</span>
                    </div>
                  </div>
                  <div className="text-slate-400">
                    {npc.role} · {npc.department}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      Shift {formatClockTime(npc.shiftStartMinute)}–
                      {formatClockTime(npc.shiftEndMinute)}
                    </span>
                    <span className={npc.onDuty ? 'text-teal-300' : 'text-slate-500'}>
                      {npc.onDuty ? formatNpcActivityLabel(npc) : 'Off Duty'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded border border-slate-800 bg-[#0b1318] p-5 lg:col-span-7 space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
            <History className="h-4 w-4 text-teal-300" />
            <h3 className="text-sm font-semibold text-slate-100">
              Traceable Decision &amp; Consequence Log
            </h3>
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {consequenceLog.map((item) => (
              <div
                key={item.id}
                className="rounded border border-slate-800 bg-[#070d11] p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-teal-300">
                    Day {item.day} · {item.timestamp} · {item.category}
                  </span>
                  <span className="font-mono-tabular text-[10px] text-slate-500">{item.id}</span>
                </div>
                <div className="font-medium text-slate-100">{item.summary}</div>
                <div className="text-[11px] text-slate-400">{item.impactNote}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
