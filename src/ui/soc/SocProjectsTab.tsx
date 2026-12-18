import { useState } from 'react';
import {
  Building,
  DollarSign,
  FolderKanban,
  Minus,
  Pause,
  Play,
  Plus,
  Rocket,
} from 'lucide-react';
import { getAvailableBudgetK } from '../../game/operations/operationsSimulation';
import { ProjectStatus } from '../../game/operations/types';
import { useNightwatchStore } from '../../game/store';
import { formatCalendarDate } from '../../game/time/clock';

function projectStatusBadgeClass(status: ProjectStatus): string {
  switch (status) {
    case 'Completed':
      return 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200';
    case 'Active':
      return 'border-teal-500/50 bg-teal-950/50 text-teal-200';
    case 'Paused':
      return 'border-amber-500/50 bg-amber-950/50 text-amber-200';
    default:
      return 'border-slate-700 bg-slate-900 text-slate-300';
  }
}

export function SocProjectsTab() {
  const operations = useNightwatchStore((s) => s.operations);
  const career = useNightwatchStore((s) => s.career);
  const npcs = useNightwatchStore((s) => s.npcs);
  const clock = useNightwatchStore((s) => s.clock);
  const activateProject = useNightwatchStore((s) => s.activateProject);
  const toggleProjectStatus = useNightwatchStore((s) => s.toggleProjectStatus);
  const rebalanceBudget = useNightwatchStore((s) => s.rebalanceBudget);

  const [leadSelections, setLeadSelections] = useState<Record<string, string>>({});

  const { budget, projects, expansions } = operations;
  const availableBudgetK = getAvailableBudgetK(budget);

  const reserves: Array<{
    field: 'toolingReserveK' | 'trainingReserveK' | 'incidentReadinessK';
    label: string;
    valueK: number;
    effectNote: string;
  }> = [
    {
      field: 'toolingReserveK',
      label: 'SIEM & Telemetry Tooling Reserve',
      valueK: budget.toolingReserveK,
      effectNote: 'Funds parser maintenance, log retention, and connector stability.',
    },
    {
      field: 'trainingReserveK',
      label: 'Analyst Training & Coaching Fund',
      valueK: budget.trainingReserveK,
      effectNote:
        budget.trainingReserveK >= 30
          ? 'Active bonus: >= $30k accelerates multi-shift project velocity by +15%.'
          : 'Increase to >= $30k to unlock +15% project delivery acceleration.',
    },
    {
      field: 'incidentReadinessK',
      label: 'Incident Readiness & Retainer',
      valueK: budget.incidentReadinessK,
      effectNote: 'Covers emergency forensic retainers and out-of-hours surge capacity.',
    },
  ];

  return (
    <div className="h-full overflow-y-auto p-5 space-y-6">
      {/* Quarterly Security Budget & Reserve Trade-offs */}
      <section className="rounded border border-slate-800 bg-[#0b1318] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <DollarSign className="h-4 w-4 text-amber-300" />
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Quarterly SOC Security Budget &amp; Reserve Allocation
              </h2>
              <p className="text-xs text-slate-400">
                Balance operational reserves against unassigned capital needed to fund multi-week security initiatives.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="rounded border border-slate-800 bg-[#070d11] px-3 py-2">
              <div className="text-slate-400">Quarterly Ceiling</div>
              <div className="font-mono-tabular text-base font-semibold text-slate-100">
                ${budget.quarterlyTotalK}k
              </div>
            </div>
            <div className="rounded border border-slate-800 bg-[#070d11] px-3 py-2">
              <div className="text-slate-400">Committed Projects</div>
              <div className="font-mono-tabular text-base font-semibold text-amber-300">
                ${budget.spentOnProjectsK}k
              </div>
            </div>
            <div className="rounded border border-teal-500/40 bg-teal-950/30 px-3 py-2">
              <div className="text-teal-200/80">Unassigned Available</div>
              <div
                data-testid="available-budget-value"
                className="font-mono-tabular text-base font-semibold text-teal-200"
              >
                ${availableBudgetK}k
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {reserves.map((res) => (
            <div
              key={res.field}
              className="rounded border border-slate-800 bg-[#070d11] p-3.5 text-xs space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-200">{res.label}</span>
                <span className="font-mono-tabular text-sm font-semibold text-amber-300">
                  ${res.valueK}k
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">{res.effectNote}</p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  aria-label={`Decrease ${res.label}`}
                  disabled={res.valueK < 5}
                  onClick={() => rebalanceBudget(res.field, -5)}
                  className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="h-3 w-3" />
                  <span>$5k</span>
                </button>
                <button
                  type="button"
                  aria-label={`Increase ${res.label}`}
                  disabled={availableBudgetK < 5}
                  onClick={() => rebalanceBudget(res.field, 5)}
                  className="flex items-center gap-1 rounded border border-teal-500/40 bg-teal-500/10 px-2.5 py-1 text-[11px] text-teal-200 hover:bg-teal-500/20 disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  <span>$5k</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Multi-Week Security Projects */}
      <section className="rounded border border-slate-800 bg-[#0b1318] p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <FolderKanban className="h-4 w-4 text-teal-300" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Multi-Shift Security Initiatives
            </h2>
            <p className="text-xs text-slate-400">
              Sponsor long-horizon engineering and identity hardening tracks led by senior SOC and IT Ops staff.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {projects.map((prj) => {
            const defaultLead =
              prj.leadNpcId ??
              leadSelections[prj.id] ??
              (prj.category === 'Infrastructure' ? 'npc_devon' : 'npc_elena');
            const leadNpc = prj.leadNpcId ? npcs.find((n) => n.id === prj.leadNpcId) : null;

            return (
              <div
                key={prj.id}
                data-testid={`project-card-${prj.id}`}
                className="rounded border border-slate-800 bg-[#070d11] p-4 flex flex-col justify-between gap-3 text-xs"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular text-teal-300 font-semibold">
                          {prj.id}
                        </span>
                        <span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-300">
                          {prj.category}
                        </span>
                      </div>
                      <h3 className="mt-1 text-sm font-semibold text-slate-100">{prj.title}</h3>
                    </div>

                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-medium ${projectStatusBadgeClass(prj.status)}`}
                    >
                      {prj.status}
                    </span>
                  </div>

                  <p className="text-slate-300 leading-relaxed">{prj.description}</p>

                  <div className="grid grid-cols-2 gap-2 rounded border border-slate-800/80 bg-[#0b1318] p-2.5">
                    <div>
                      <span className="text-slate-400">Budget Cost: </span>
                      <span className="font-mono-tabular font-semibold text-amber-300">
                        ${prj.costBudgetK}k
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Est. Horizon: </span>
                      <span className="font-mono-tabular font-semibold text-slate-200">
                        {prj.durationShifts} Shifts
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1 text-[11px]">
                    <div className="text-emerald-300">Outcome: {prj.measurableOutcome}</div>
                    <div className="text-amber-300/90">Trade-off: {prj.riskNote}</div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">
                        {leadNpc ? `Technical Lead: ${leadNpc.name}` : 'Awaiting Lead Assignment'}
                      </span>
                      <span className="font-mono-tabular text-teal-200">{prj.progress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
                      <div
                        className={`h-full transition-all ${
                          prj.status === 'Completed' ? 'bg-emerald-400' : 'bg-teal-400'
                        }`}
                        style={{ width: `${prj.progress}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                {prj.status === 'Proposed' && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3">
                    <select
                      aria-label={`Select lead for ${prj.title}`}
                      value={defaultLead}
                      onChange={(e) =>
                        setLeadSelections((prev) => ({ ...prev, [prj.id]: e.target.value }))
                      }
                      className="flex-1 rounded border border-slate-700 bg-[#0b1318] px-2.5 py-1.5 text-xs text-slate-200"
                    >
                      {npcs.map((n) => (
                        <option key={n.id} value={n.id}>
                          Lead: {n.name} ({n.role})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      data-testid={`activate-project-${prj.id}`}
                      disabled={availableBudgetK < prj.costBudgetK}
                      onClick={() => activateProject(prj.id, defaultLead)}
                      className="flex items-center gap-1.5 rounded bg-teal-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-teal-400 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Rocket className="h-3.5 w-3.5" />
                      <span>Fund &amp; Activate (${prj.costBudgetK}k)</span>
                    </button>
                  </div>
                )}

                {(prj.status === 'Active' || prj.status === 'Paused') && (
                  <div className="flex items-center justify-end border-t border-slate-800 pt-3">
                    <button
                      type="button"
                      onClick={() => toggleProjectStatus(prj.id)}
                      className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
                    >
                      {prj.status === 'Active' ? (
                        <>
                          <Pause className="h-3.5 w-3.5 text-amber-300" />
                          <span>Pause Initiative</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5 text-teal-300" />
                          <span>Resume Initiative</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Enterprise Expansion Milestones */}
      <section className="rounded border border-slate-800 bg-[#0b1318] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Building className="h-4 w-4 text-amber-300" />
            <h2 className="text-sm font-semibold text-slate-100">
              Enterprise Growth &amp; Organizational Changes
            </h2>
          </div>
          <span className="font-mono-tabular text-xs text-slate-400">
            Active Shift #{career.currentShiftIndex} · {formatCalendarDate(clock.day)}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {expansions.map((exp) => (
            <div
              key={exp.id}
              className={`rounded border p-3.5 text-xs space-y-1.5 ${
                exp.triggered
                  ? 'border-teal-500/40 bg-teal-950/20'
                  : 'border-slate-800 bg-[#070d11]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-100">{exp.title}</span>
                <span
                  className={`rounded border px-2 py-0.5 font-mono-tabular text-[10px] ${
                    exp.triggered
                      ? 'border-teal-500/40 bg-teal-950/50 text-teal-200'
                      : 'border-slate-700 bg-slate-900 text-slate-400'
                  }`}
                >
                  {exp.triggered ? 'Active in Production' : `Scheduled Shift #${exp.minShiftDay}`}
                </span>
              </div>
              <p className="text-slate-400 leading-relaxed">{exp.description}</p>
              <div className="text-[11px] text-slate-300 font-mono-tabular">
                +{exp.newEmployees} Staff · +{exp.newOffices} Offices ·{' '}
                {exp.newAsset ? `Onboards ${exp.newAsset.id}` : 'Capacity Growth'}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
