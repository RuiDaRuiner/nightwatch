import { Award, Briefcase, CheckCircle2, Compass, TrendingUp } from 'lucide-react';
import {
  CAREER_RANKS,
  CAREER_SPECIALIZATIONS,
  getAveragePerformance,
  getNextRankDef,
  getRankDef,
} from '../../game/career/careerSimulation';
import { useNightwatchStore } from '../../game/store';

function DimensionBar({ label, value }: { label: string; value: number }) {
  const color =
    value >= 75 ? 'bg-emerald-400' : value >= 58 ? 'bg-teal-400' : 'bg-amber-400';
  return (
    <div className="space-y-1 text-xs">
      <div className="flex items-center justify-between">
        <span className="text-slate-300">{label}</span>
        <span className="font-mono-tabular font-semibold text-slate-100">{value}/100</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
        <div className={`h-full ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export function SocCareerTab() {
  const career = useNightwatchStore((s) => s.career);
  const soc = useNightwatchStore((s) => s.soc);
  const player = useNightwatchStore((s) => s.player);
  const specializations = useNightwatchStore((s) => s.specializations);
  const runPerformanceEvaluation = useNightwatchStore((s) => s.runPerformanceEvaluation);
  const selectSpecialization = useNightwatchStore((s) => s.selectSpecialization);

  const rank = getRankDef(career.rankId);
  const nextRank = getNextRankDef(career.rankId);
  const avgScore = getAveragePerformance(career.dimensions);
  const pirCount = soc.incidents.filter((i) => Boolean(i.report)).length;
  const canSpecialize = rank.order >= 2;

  return (
    <div className="h-full overflow-y-auto p-5 space-y-6">
      {/* Career Header + Promotion Progress */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded border border-slate-800 bg-[#0b1318] p-5 lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-amber-300">
                <Briefcase className="h-3.5 w-3.5" />
                <span>Career Profile · {player.name}</span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-wide text-slate-100">
                {rank.title}
              </h2>
              <p className="mt-1 text-xs text-slate-400">{rank.responsibilities}</p>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-slate-400">Specialty Track</div>
              <div className="text-xs font-semibold text-teal-300">
                {career.specialization === 'None' ? 'Generalist Track' : career.specialization}
              </div>
              <div className="mt-0.5 font-mono-tabular text-[11px] text-amber-300">
                {specializations.specialistPoints} Specialist Pts ·{' '}
                {specializations.completedModulesCount} Modules
              </div>
            </div>
          </div>

          {nextRank ? (
            <div className="rounded border border-slate-800 bg-[#070d11] p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-200">
                  Next Promotion: {nextRank.title}
                </span>
                <span className="font-mono-tabular text-teal-300">
                  Competency Avg {avgScore}/{nextRank.minAvgScore}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] text-slate-400">
                <div>
                  Review Score:{' '}
                  <span className="font-mono-tabular text-slate-200">{nextRank.minAvgScore}+</span>
                </div>
                <div>
                  Shifts:{' '}
                  <span className="font-mono-tabular text-slate-200">
                    {player.shiftsCompleted}/{nextRank.minShifts}
                  </span>
                </div>
                <div>
                  PIR Reports:{' '}
                  <span className="font-mono-tabular text-slate-200">
                    {pirCount}/{nextRank.minPirReports}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded border border-emerald-500/40 bg-emerald-950/25 p-3 text-xs text-emerald-200">
              Highest Asterion Security Leadership tier reached: {rank.title}.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="text-xs text-slate-400">
              Evaluations assess triage judgment, evidence, response restraint, and documentation.
            </div>
            <button
              type="button"
              data-testid="run-evaluation-btn"
              onClick={runPerformanceEvaluation}
              className="flex items-center gap-1.5 rounded bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
            >
              <TrendingUp className="h-3.5 w-3.5" />
              <span>Request Performance Review</span>
            </button>
          </div>
        </section>

        {/* Multi-Dimensional Performance Bars */}
        <section className="rounded border border-slate-800 bg-[#0b1318] p-5 lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Award className="h-4 w-4 text-teal-300" />
              <span>Operational Dimensions</span>
            </div>
            <span className="font-mono-tabular text-xs text-amber-300">Avg {avgScore}/100</span>
          </div>
          <div className="space-y-2.5">
            <DimensionBar label="Triage Judgment" value={career.dimensions.triageJudgment} />
            <DimensionBar label="Evidence Handling" value={career.dimensions.evidenceHandling} />
            <DimensionBar
              label="Response Appropriateness"
              value={career.dimensions.responseAppropriateness}
            />
            <DimensionBar label="Documentation & PIR" value={career.dimensions.documentation} />
            <DimensionBar label="Team Collaboration" value={career.dimensions.collaboration} />
            <DimensionBar label="Business Awareness" value={career.dimensions.businessAwareness} />
          </div>
        </section>
      </div>

      {/* Specializations */}
      <section className="rounded border border-slate-800 bg-[#0b1318] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Compass className="h-4 w-4 text-amber-300" />
            <span>Operational Specialization Track</span>
          </div>
          <span className="text-xs text-slate-400">
            {canSpecialize
              ? 'Select a focus track to guide skill growth'
              : 'Unlocks upon promotion to SOC Analyst'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {CAREER_SPECIALIZATIONS.map((spec) => {
            const active = career.specialization === spec.id;
            return (
              <button
                key={spec.id}
                type="button"
                disabled={!canSpecialize}
                onClick={() => selectSpecialization(spec.id)}
                className={`rounded border p-3.5 text-left transition-colors ${
                  active
                    ? 'border-teal-400 bg-teal-950/35'
                    : canSpecialize
                      ? 'border-slate-800 bg-[#070d11] hover:border-amber-400/50 cursor-pointer'
                      : 'border-slate-800/60 bg-[#070d11]/60 opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-100">{spec.id}</span>
                  {active && <CheckCircle2 className="h-3.5 w-3.5 text-teal-300" />}
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">{spec.summary}</p>
                <div className="mt-2 text-[10px] font-medium text-amber-300">
                  {spec.focusBonusLabel}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Career Ladder + Evaluation History */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded border border-slate-800 bg-[#0b1318] p-5 lg:col-span-7 space-y-3">
          <h3 className="text-sm font-semibold text-slate-100 border-b border-slate-800 pb-2.5">
            Performance Evaluation Log
          </h3>
          {career.reviews.length === 0 ? (
            <p className="text-xs text-slate-400 py-3">
              No performance reviews logged yet. Click &ldquo;Request Performance Review&rdquo;
              after handling alerts, PIR reports, or shift handovers.
            </p>
          ) : (
            <div className="space-y-3">
              {career.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded border border-slate-800 bg-[#070d11] p-4 text-xs space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-tabular font-semibold text-teal-300">
                      {rev.id} · {rev.dateLabel}
                    </span>
                    <span className="rounded border border-amber-500/40 bg-amber-950/40 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
                      {rev.verdict} · {rev.overallScore}/100
                    </span>
                  </div>
                  <div className="text-slate-400">Reviewer: {rev.reviewer}</div>
                  <p className="text-slate-200">{rev.summary}</p>
                  {rev.strengths.length > 0 && (
                    <div className="text-[11px] text-emerald-300">
                      Strengths: {rev.strengths.join('; ')}
                    </div>
                  )}
                  {rev.growthAreas.length > 0 && (
                    <div className="text-[11px] text-amber-300/90">
                      Growth Areas: {rev.growthAreas.join('; ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded border border-slate-800 bg-[#0b1318] p-5 lg:col-span-5 space-y-2.5">
          <h3 className="text-sm font-semibold text-slate-100 border-b border-slate-800 pb-2.5">
            Asterion SOC Progression Path
          </h3>
          <div className="space-y-2">
            {CAREER_RANKS.map((r) => {
              const current = r.id === career.rankId;
              const unlocked = r.order <= rank.order;
              return (
                <div
                  key={r.id}
                  className={`rounded border px-3 py-2 text-xs ${
                    current
                      ? 'border-teal-400 bg-teal-950/35'
                      : unlocked
                        ? 'border-slate-700 bg-[#070d11]'
                        : 'border-slate-800/70 bg-[#070d11]/50 opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-100">{r.title}</span>
                    <span className="font-mono-tabular text-[11px] text-slate-400">
                      {current ? 'Current' : unlocked ? 'Achieved' : `${r.minAvgScore}+ Score`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
