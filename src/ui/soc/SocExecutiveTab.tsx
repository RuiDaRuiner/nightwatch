import { useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Infinity as InfinityIcon,
  Layers,
  RotateCcw,
  Shield,
  Sliders,
} from 'lucide-react';
import { getRankDef } from '../../game/career/careerSimulation';
import {
  GovernancePostureChoice,
  ShiftCoverageStrategy,
} from '../../game/endgame/types';
import { useNightwatchStore } from '../../game/store';

export function SocExecutiveTab() {
  const endgame = useNightwatchStore((s) => s.endgame);
  const career = useNightwatchStore((s) => s.career);
  const soc = useNightwatchStore((s) => s.soc);
  const specializations = useNightwatchStore((s) => s.specializations);
  const setSocManagementPolicy = useNightwatchStore((s) => s.setSocManagementPolicy);
  const adoptEnterpriseStrategy = useNightwatchStore((s) => s.adoptEnterpriseStrategy);
  const issueGovernanceBriefing = useNightwatchStore((s) => s.issueGovernanceBriefing);
  const toggleEndlessOperations = useNightwatchStore((s) => s.toggleEndlessOperations);
  const triggerEndlessWaveNow = useNightwatchStore((s) => s.triggerEndlessWaveNow);
  const launchNewGamePlus = useNightwatchStore((s) => s.launchNewGamePlus);

  const [incidentRef, setIncidentRef] = useState<string>(
    soc.incidents[0]?.id ?? 'Enterprise Readiness',
  );
  const [postureChoice, setPostureChoice] = useState<GovernancePostureChoice>(
    'Targeted Engineering Containment',
  );
  const [govSummary, setGovSummary] = useState<string>('');
  const [confirmNgPlus, setConfirmNgPlus] = useState<boolean>(false);

  const rank = getRankDef(career.rankId);
  const { managementPolicy, strategies, governanceBriefings, endlessModeEnabled, endlessWaveCount, ngPlusCycle } =
    endgame;

  const coverageOptions: Array<{
    id: ShiftCoverageStrategy;
    note: string;
  }> = [
    {
      id: 'Balanced Watch',
      note: 'Reduces team workload pressure (-4% shift shift) and boosts morale (+3%).',
    },
    {
      id: 'Surge Containment',
      note: 'Prioritizes rapid incident containment across active shifts (+6% workload load).',
    },
    {
      id: 'Proactive Hunting',
      note: 'Allocates dedicated overnight hunting cycles across endpoints and cloud APIs.',
    },
  ];

  const handleIssueBriefing = () => {
    issueGovernanceBriefing(incidentRef, postureChoice, govSummary);
    setGovSummary('');
  };

  return (
    <div className="h-full overflow-y-auto p-5 space-y-6">
      {/* Executive Command Summary */}
      <section className="rounded border border-slate-800 bg-[#0b1318] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded border border-amber-500/40 bg-amber-500/10 p-2 text-amber-300">
            <Crown className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Security Leadership, Enterprise Strategy &amp; Endgame Command
            </h2>
            <p className="text-xs text-slate-400">
              Current Authority: <span className="text-teal-300 font-medium">{rank.title}</span> ·
              Leadership Trust{' '}
              <span className="font-mono-tabular text-amber-300">
                {career.reputation.leadership}/100
              </span>
              {ngPlusCycle > 0 && (
                <span className="ml-2 font-mono-tabular text-emerald-300">
                  · Veteran Cycle NG+{ngPlusCycle}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="rounded border border-slate-800 bg-[#070d11] px-3 py-2">
            <div className="text-slate-400">Adopted Charters</div>
            <div className="font-mono-tabular text-base font-semibold text-teal-300">
              {strategies.filter((s) => s.status === 'Adopted').length}/{strategies.length}
            </div>
          </div>
          <div className="rounded border border-slate-800 bg-[#070d11] px-3 py-2">
            <div className="text-slate-400">Endless Waves</div>
            <div className="font-mono-tabular text-base font-semibold text-amber-300">
              {endlessWaveCount}
            </div>
          </div>
        </div>
      </section>

      {/* SOC Management Policy + Major Incident Governance */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded border border-slate-800 bg-[#0b1318] p-5 lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Sliders className="h-4 w-4 text-teal-300" />
            <h3 className="text-sm font-semibold text-slate-100">
              SOC Management &amp; Staffing Directives
            </h3>
          </div>

          <div className="space-y-2 text-xs">
            <div className="text-slate-300 font-medium">Shift Coverage Strategy</div>
            <div className="space-y-2">
              {coverageOptions.map((opt) => {
                const active = managementPolicy.coverageStrategy === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`coverage-btn-${opt.id}`}
                    onClick={() => setSocManagementPolicy({ coverageStrategy: opt.id })}
                    className={`w-full rounded border p-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-teal-400 bg-teal-950/30'
                        : 'border-slate-800 bg-[#070d11] hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-100">{opt.id}</span>
                      {active && <CheckCircle2 className="h-3.5 w-3.5 text-teal-300" />}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{opt.note}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs pt-1">
            <div className="rounded border border-slate-800 bg-[#070d11] p-3 space-y-2">
              <div className="text-slate-300 font-medium">Escalation SLA Target</div>
              <div className="flex gap-1.5">
                {([15, 30, 45] as const).map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => setSocManagementPolicy({ slaTargetMinutes: min })}
                    className={`rounded px-2.5 py-1 font-mono-tabular text-[11px] cursor-pointer ${
                      managementPolicy.slaTargetMinutes === min
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {min}m
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded border border-slate-800 bg-[#070d11] p-3 space-y-2">
              <div className="text-slate-300 font-medium">Auto-Deduplication Rule</div>
              <button
                type="button"
                onClick={() =>
                  setSocManagementPolicy({
                    autoDedupEnabled: !managementPolicy.autoDedupEnabled,
                  })
                }
                className={`w-full rounded border px-3 py-1.5 text-[11px] font-medium cursor-pointer ${
                  managementPolicy.autoDedupEnabled
                    ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                {managementPolicy.autoDedupEnabled
                  ? 'Enabled (Noise Suppressed)'
                  : 'Disabled (Manual Queue)'}
              </button>
            </div>
          </div>
        </section>

        {/* Major Incident Governance */}
        <section className="rounded border border-slate-800 bg-[#0b1318] p-5 lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Shield className="h-4 w-4 text-amber-300" />
            <h3 className="text-sm font-semibold text-slate-100">
              Major Incident Governance &amp; Board Briefings
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="text-slate-400">Incident / Watch Scope</span>
                <select
                  value={incidentRef}
                  onChange={(e) => setIncidentRef(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-[#070d11] px-2.5 py-1.5 text-xs text-slate-200"
                >
                  <option value="Enterprise Readiness">Enterprise Readiness Review</option>
                  {soc.incidents.map((inc) => (
                    <option key={inc.id} value={inc.id}>
                      {inc.id} · {inc.severity} · {inc.title.slice(0, 28)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-slate-400">Executive Posture</span>
                <select
                  value={postureChoice}
                  onChange={(e) => setPostureChoice(e.target.value as GovernancePostureChoice)}
                  className="w-full rounded border border-slate-700 bg-[#070d11] px-2.5 py-1.5 text-xs text-slate-200"
                >
                  <option value="Targeted Engineering Containment">
                    Targeted Engineering Containment
                  </option>
                  <option value="Executive War Room & Client Advisory">
                    Executive War Room &amp; Client Advisory
                  </option>
                  <option value="Regulatory & Audit Evidence Hold">
                    Regulatory &amp; Audit Evidence Hold
                  </option>
                </select>
              </label>
            </div>

            <textarea
              rows={2}
              value={govSummary}
              onChange={(e) => setGovSummary(e.target.value)}
              placeholder="Executive directive rationale (stakeholder impact, containment bounds, legal/audit alignment)..."
              className="w-full rounded border border-slate-700 bg-[#070d11] px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:border-teal-500 focus:outline-none"
            />

            <div className="flex justify-end">
              <button
                type="button"
                data-testid="issue-governance-btn"
                onClick={handleIssueBriefing}
                className="rounded bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                Issue Governance Directive
              </button>
            </div>

            {governanceBriefings.length > 0 && (
              <div className="space-y-2 border-t border-slate-800 pt-3 max-h-40 overflow-y-auto">
                {governanceBriefings.map((g) => (
                  <div
                    key={g.id}
                    className="rounded border border-slate-800 bg-[#070d11] p-2.5 text-[11px] space-y-0.5"
                  >
                    <div className="flex items-center justify-between font-mono-tabular text-teal-300">
                      <span>
                        {g.id} · Day {g.day} · {g.postureChoice}
                      </span>
                      <span className="text-slate-500">{g.incidentRef}</span>
                    </div>
                    <div className="text-slate-200">{g.executiveSummary}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Enterprise Security Strategy Charters */}
      <section className="rounded border border-slate-800 bg-[#0b1318] p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Layers className="h-4 w-4 text-teal-300" />
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Enterprise Security Strategy</h3>
            <p className="text-xs text-slate-400">
              Ratify organization-wide security charters once Leadership trust meets governance thresholds.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {strategies.map((strat) => {
            const eligible = career.reputation.leadership >= strat.minLeadershipRep;
            return (
              <div
                key={strat.id}
                data-testid={`strategy-card-${strat.id}`}
                className="rounded border border-slate-800 bg-[#070d11] p-4 text-xs flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular font-semibold text-teal-300">
                      {strat.id} · {strat.pillar}
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-medium ${
                        strat.status === 'Adopted'
                          ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200'
                          : 'border-slate-700 bg-slate-900 text-slate-300'
                      }`}
                    >
                      {strat.status}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-100">{strat.title}</h4>
                  <p className="text-slate-400 leading-relaxed">{strat.description}</p>
                  <div className="text-[11px] text-emerald-300">{strat.operationalBenefit}</div>
                </div>

                <div className="border-t border-slate-800 pt-3 flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-[11px] text-slate-400">
                    Req Leadership {strat.minLeadershipRep}+
                  </span>
                  <button
                    type="button"
                    data-testid={`adopt-strategy-${strat.id}`}
                    disabled={strat.status === 'Adopted' || !eligible}
                    onClick={() => adoptEnterpriseStrategy(strat.id)}
                    className="rounded bg-teal-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-teal-400 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {strat.status === 'Adopted' ? 'Ratified' : 'Adopt Charter'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Endgame Modes: Endless Operations & New Game Plus */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded border border-slate-800 bg-[#0b1318] p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <InfinityIcon className="h-4 w-4 text-teal-300" />
              <h3 className="text-sm font-semibold text-slate-100">Endless Operations Mode</h3>
            </div>
            <span
              className={`rounded border px-2 py-0.5 text-[10px] font-medium ${
                endlessModeEnabled
                  ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              {endlessModeEnabled ? 'Active' : 'Standby'}
            </span>
          </div>
          <p className="text-slate-400 leading-relaxed">
            Keeps Asterion SOC operations running indefinitely across multi-week shifts with procedural cloud, identity, and endpoint attack waves scaled to your watch cadence.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              data-testid="toggle-endless-btn"
              onClick={() => toggleEndlessOperations(!endlessModeEnabled)}
              className={`rounded px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                endlessModeEnabled
                  ? 'border border-amber-500/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                  : 'bg-teal-500 text-slate-950 hover:bg-teal-400'
              }`}
            >
              {endlessModeEnabled ? 'Pause Endless Mode' : 'Enable Endless Operations'}
            </button>
            <button
              type="button"
              data-testid="trigger-endless-wave-btn"
              onClick={triggerEndlessWaveNow}
              className="rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              Dispatch Next Incident Wave
            </button>
          </div>
        </section>

        <section className="rounded border border-amber-500/30 bg-[#0b1318] p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <RotateCcw className="h-4 w-4 text-amber-300" />
              <h3 className="text-sm font-semibold text-slate-100">
                New Game+ (Veteran Enterprise Watch)
              </h3>
            </div>
            <span className="font-mono-tabular text-[11px] text-amber-300">
              Cycle NG+{ngPlusCycle + 1}
            </span>
          </div>
          <p className="text-slate-400 leading-relaxed">
            Begin a fresh Day 1 tour carrying over your chosen specialization ({career.specialization}), half of your{' '}
            <span className="font-mono-tabular text-teal-300">
              {specializations.specialistPoints} Specialist Pts
            </span>
            , higher starting baseline skills, and +$20k budget — against a larger, faster-paced Asterion enterprise.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {!confirmNgPlus ? (
              <button
                type="button"
                data-testid="prepare-ngplus-btn"
                onClick={() => setConfirmNgPlus(true)}
                className="rounded bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                Start New Game+ (Cycle #{ngPlusCycle + 1})
              </button>
            ) : (
              <>
                <button
                  type="button"
                  data-testid="confirm-ngplus-btn"
                  onClick={() => launchNewGamePlus()}
                  className="rounded bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer"
                >
                  Confirm &amp; Launch NG+{ngPlusCycle + 1}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmNgPlus(false)}
                  className="rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
