import { useState } from 'react';
import {
  Bug,
  CheckCircle2,
  Cloud,
  Compass,
  Cpu,
  FileCheck2,
  Radar,
  Search,
  ShieldAlert,
  Sliders,
} from 'lucide-react';
import { resolveToolAuthority } from '../../game/desktop/authority';
import { DetectionRuleStatus } from '../../game/specializations/types';
import { useNightwatchStore } from '../../game/store';

type SpecSubTab =
  | 'hunting'
  | 'forensics'
  | 'detections'
  | 'intel'
  | 'cloud'
  | 'vulns'
  | 'grc';

export function SocSpecializationsTab({
  onOpenAlert,
  onInspectAsset,
}: {
  onOpenAlert: (alertId: string) => void;
  onInspectAsset: (assetId: string) => void;
}) {
  const specializations = useNightwatchStore((s) => s.specializations);
  const career = useNightwatchStore((s) => s.career);
  const soc = useNightwatchStore((s) => s.soc);
  const runThreatHunt = useNightwatchStore((s) => s.runThreatHunt);
  const analyzeForensics = useNightwatchStore((s) => s.analyzeForensics);
  const setDetectionRuleStatus = useNightwatchStore((s) => s.setDetectionRuleStatus);
  const tuneDetectionRule = useNightwatchStore((s) => s.tuneDetectionRule);
  const blockIntelIoc = useNightwatchStore((s) => s.blockIntelIoc);
  const remediateCloudFinding = useNightwatchStore((s) => s.remediateCloudFinding);
  const handleVulnerability = useNightwatchStore((s) => s.handleVulnerability);
  const attestGrcControl = useNightwatchStore((s) => s.attestGrcControl);

  const [subTab, setSubTab] = useState<SpecSubTab>('hunting');
  const [huntKeywords, setHuntKeywords] = useState<Record<string, string>>({});
  const huntAuthority = resolveToolAuthority(career.rankId, 'threat_hunt');
  const ruleTuningAuthority = resolveToolAuthority(career.rankId, 'rule_tuning');

  const subTabs: Array<{ id: SpecSubTab; label: string; count?: number }> = [
    {
      id: 'hunting',
      label: 'Threat Hunting',
      count: specializations.hunts.filter((h) => h.status === 'Ready').length || undefined,
    },
    {
      id: 'forensics',
      label: 'Digital Forensics',
      count: specializations.forensics.filter((f) => f.status === 'Queued').length || undefined,
    },
    { id: 'detections', label: 'Detection Rules' },
    {
      id: 'intel',
      label: 'Threat Intel',
      count: specializations.intelIndicators.filter((i) => !i.blockedInSoc).length || undefined,
    },
    {
      id: 'cloud',
      label: 'Cloud SecOps',
      count: specializations.cloudFindings.filter((c) => c.status === 'Open').length || undefined,
    },
    {
      id: 'vulns',
      label: 'Vulnerabilities',
      count: specializations.vulnerabilities.filter((v) => v.status === 'Open').length || undefined,
    },
    {
      id: 'grc',
      label: 'GRC & Audits',
      count:
        specializations.grcControls.filter((g) => g.status === 'Pending Review').length ||
        undefined,
    },
  ];

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Specialist Overview Strip + Discipline Sub-Nav */}
      <div className="border-b border-slate-800 bg-[#091317] px-5 py-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Compass className="h-4 w-4 text-teal-300" />
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Specialist Operations Workbench
              </h2>
              <p className="text-xs text-slate-400">
                Active Focus:{' '}
                <span className="text-amber-300 font-medium">
                  {career.specialization === 'None' ? 'Generalist Track' : career.specialization}
                </span>{' '}
                · Specialist Points{' '}
                <span className="font-mono-tabular text-teal-300">
                  {specializations.specialistPoints}
                </span>{' '}
                · Completed Findings{' '}
                <span className="font-mono-tabular text-emerald-300">
                  {specializations.completedModulesCount}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {subTabs.map((t) => {
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`spec-subtab-${t.id}`}
                  onClick={() => setSubTab(t.id)}
                  className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-teal-500/20 text-teal-200 border border-teal-500/40'
                      : 'border border-slate-800 bg-[#070d11] text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <span>{t.label}</span>
                  {typeof t.count === 'number' && (
                    <span className="font-mono-tabular text-[11px] text-amber-300">
                      {t.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Discipline Panel */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {/* 1. Threat Hunting */}
        {subTab === 'hunting' && (
          <div className="space-y-3">
            {huntAuthority === 'locked' && (
              <div className="rounded border border-amber-500/40 bg-amber-950/25 px-3 py-2 text-xs text-amber-200">
                Autonomous Threat Hunting unlocks at Senior SOC Analyst rank. You can review hypothesis briefs while advancing through lower tiers.
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {specializations.hunts.map((hunt) => {
              const kw = huntKeywords[hunt.id] ?? hunt.keywordQuery;
              const matchedEvents = soc.events.filter((e) => hunt.matchedEventIds.includes(e.id));
              return (
                <section
                  key={hunt.id}
                  data-testid={`hunt-card-${hunt.id}`}
                  className="rounded border border-slate-800 bg-[#0b1318] p-4 space-y-3 text-xs flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono-tabular text-teal-300 font-semibold">
                          {hunt.id} · {hunt.categoryFilter}
                        </span>
                        <h3 className="mt-0.5 text-sm font-semibold text-slate-100">
                          {hunt.title}
                        </h3>
                      </div>
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-medium ${
                          hunt.status === 'Investigated'
                            ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                            : 'border-amber-500/40 bg-amber-950/40 text-amber-200'
                        }`}
                      >
                        {hunt.status}
                      </span>
                    </div>

                    <p className="text-slate-300 leading-relaxed">{hunt.hypothesis}</p>
                    <div className="text-[11px] font-mono-tabular text-amber-300">
                      {hunt.mitreTechnique}
                    </div>

                    <div className="rounded border border-slate-800 bg-[#070d11] p-3 space-y-2">
                      <div className="text-slate-300">{hunt.findingsSummary}</div>
                      {matchedEvents.length > 0 && (
                        <div className="space-y-1 border-t border-slate-800 pt-2">
                          {matchedEvents.slice(0, 3).map((ev) => (
                            <div
                              key={ev.id}
                              className="flex items-center justify-between gap-2 text-[11px] text-slate-400"
                            >
                              <span className="truncate">
                                <span className="font-mono-tabular text-teal-300">{ev.id}</span> ·{' '}
                                {ev.summary}
                              </span>
                              <button
                                type="button"
                                onClick={() => onInspectAsset(ev.assetId)}
                                className="font-mono-tabular text-amber-300 hover:underline shrink-0 cursor-pointer"
                              >
                                {ev.assetId}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 border-t border-slate-800 pt-3">
                    <input
                      type="text"
                      aria-label={`Search keyword for ${hunt.id}`}
                      value={kw}
                      onChange={(e) =>
                        setHuntKeywords((prev) => ({ ...prev, [hunt.id]: e.target.value }))
                      }
                      placeholder="Telemetry query term..."
                      className="flex-1 rounded border border-slate-700 bg-[#070d11] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-200 focus:border-teal-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      data-testid={`run-hunt-${hunt.id}`}
                      disabled={huntAuthority === 'locked'}
                      onClick={() => runThreatHunt(hunt.id, kw)}
                      className="flex items-center gap-1.5 rounded bg-teal-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-teal-400 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                    >
                      <Search className="h-3.5 w-3.5" />
                      <span>{huntAuthority === 'locked' ? 'Senior Rank' : 'Run Hunt'}</span>
                    </button>
                  </div>
                </section>
              );
            })}
            </div>
          </div>
        )}

        {/* 2. Digital Forensics */}
        {subTab === 'forensics' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {specializations.forensics.map((item) => (
              <section
                key={item.id}
                data-testid={`forensic-card-${item.id}`}
                className="rounded border border-slate-800 bg-[#0b1318] p-4 space-y-3 text-xs flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono-tabular text-teal-300 font-semibold">
                        {item.id} · {item.artifactType}
                      </span>
                      <h3 className="mt-0.5 text-sm font-semibold text-slate-100">
                        <button
                          type="button"
                          onClick={() => onInspectAsset(item.assetId)}
                          className="hover:text-teal-300 cursor-pointer"
                        >
                          {item.assetId}
                        </button>
                      </h3>
                    </div>
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-medium ${
                        item.status === 'Analyzed'
                          ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                          : 'border-amber-500/40 bg-amber-950/40 text-amber-200'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-400 font-mono-tabular">
                    Captured {item.capturedAt} · SHA-256 {item.hashSha256Short} · Chain:{' '}
                    {item.integrityStatus}
                  </div>
                  <p className="text-slate-300">{item.recommendedFollowUp}</p>

                  {item.extractedClues.length > 0 && (
                    <div className="rounded border border-emerald-500/30 bg-emerald-950/20 p-3 space-y-1">
                      <div className="font-semibold text-emerald-200">Extracted Forensic Clues</div>
                      {item.extractedClues.map((clue, idx) => (
                        <div key={idx} className="text-[11px] text-slate-200">
                          • {clue}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-3">
                  {item.relatedAlertId ? (
                    <button
                      type="button"
                      onClick={() => onOpenAlert(item.relatedAlertId!)}
                      className="font-mono-tabular text-teal-300 hover:underline cursor-pointer"
                    >
                      Open Linked {item.relatedAlertId}
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500">Evidence Vault Custody</span>
                  )}

                  <button
                    type="button"
                    data-testid={`analyze-forensic-${item.id}`}
                    disabled={item.status === 'Analyzed'}
                    onClick={() => analyzeForensics(item.id)}
                    className="flex items-center gap-1.5 rounded bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Cpu className="h-3.5 w-3.5" />
                    <span>{item.status === 'Analyzed' ? 'Analyzed' : 'Extract Artifacts'}</span>
                  </button>
                </div>
              </section>
            ))}
          </div>
        )}

        {/* 3. Detection Engineering */}
        {subTab === 'detections' && (
          <div className="space-y-3">
            {ruleTuningAuthority === 'locked' && (
              <div className="rounded border border-amber-500/40 bg-amber-950/25 px-3 py-2 text-xs text-amber-200">
                SIEM Detection Rule status changes &amp; threshold tuning unlock at SOC Analyst rank.
              </div>
            )}
            {specializations.detectionRules.map((rule) => (
              <section
                key={rule.id}
                data-testid={`rule-card-${rule.id}`}
                className="rounded border border-slate-800 bg-[#0b1318] p-4 text-xs flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tabular font-semibold text-teal-300">{rule.id}</span>
                    <h3 className="text-sm font-semibold text-slate-100">{rule.name}</h3>
                    <span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono-tabular text-[10px] text-slate-300">
                      {rule.source} · {rule.mitreTechnique}
                    </span>
                  </div>
                  <div className="rounded border border-slate-800 bg-[#070d11] px-2.5 py-1.5 font-mono-tabular text-[11px] text-slate-300">
                    {rule.logicSummary}
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono-tabular text-slate-400">
                    <span>
                      Precision:{' '}
                      <span className="text-emerald-300">{rule.precisionScore}%</span>
                    </span>
                    <span>
                      False Positives:{' '}
                      <span
                        className={
                          rule.falsePositiveRate >= 25 ? 'text-rose-300' : 'text-teal-300'
                        }
                      >
                        {rule.falsePositiveRate}%
                      </span>
                    </span>
                    <span>Weekly Hits: {rule.weeklyHits}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Rule status for ${rule.id}`}
                    value={rule.status}
                    disabled={ruleTuningAuthority === 'locked'}
                    onChange={(e) =>
                      setDetectionRuleStatus(rule.id, e.target.value as DetectionRuleStatus)
                    }
                    className="rounded border border-slate-700 bg-[#070d11] px-2.5 py-1.5 text-xs text-slate-200 disabled:opacity-45"
                  >
                    <option value="Active">Active</option>
                    <option value="Testing">Testing</option>
                    <option value="Suppressed">Suppressed</option>
                  </select>

                  <button
                    type="button"
                    data-testid={`tune-rule-${rule.id}`}
                    disabled={rule.tuned || ruleTuningAuthority === 'locked'}
                    onClick={() => tuneDetectionRule(rule.id)}
                    className="flex items-center gap-1.5 rounded border border-teal-500/50 bg-teal-500/15 px-3 py-1.5 text-xs font-medium text-teal-200 hover:bg-teal-500/25 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Sliders className="h-3.5 w-3.5" />
                    <span>
                      {rule.tuned
                        ? 'Precision Tuned'
                        : ruleTuningAuthority === 'locked'
                          ? 'Analyst Rank'
                          : 'Tune Thresholds'}
                    </span>
                  </button>
                </div>
              </section>
            ))}
          </div>
        )}

        {/* 4. Threat Intelligence */}
        {subTab === 'intel' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {specializations.intelIndicators.map((ioc) => (
              <section
                key={ioc.id}
                data-testid={`ioc-card-${ioc.id}`}
                className="rounded border border-slate-800 bg-[#0b1318] p-4 space-y-3 text-xs flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono-tabular text-amber-300 font-semibold">
                        {ioc.id} · {ioc.indicatorType}
                      </span>
                      <h3 className="mt-0.5 font-mono-tabular text-sm font-semibold text-slate-100">
                        {ioc.indicator}
                      </h3>
                    </div>
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-medium ${
                        ioc.blockedInSoc
                          ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                          : 'border-rose-500/40 bg-rose-950/40 text-rose-200'
                      }`}
                    >
                      {ioc.blockedInSoc ? 'Blocked at Perimeter' : `${ioc.confidence} Confidence`}
                    </span>
                  </div>

                  <div className="text-[11px] text-teal-300 font-medium">
                    Cluster: {ioc.threatCluster} · First Seen {ioc.firstSeen}
                  </div>
                  <p className="text-slate-300 leading-relaxed">{ioc.summary}</p>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="text-slate-400">Targeted Assets:</span>
                    {ioc.correlatedAssetIds.map((aid) => (
                      <button
                        key={aid}
                        type="button"
                        onClick={() => onInspectAsset(aid)}
                        className="rounded border border-slate-700 bg-[#070d11] px-2 py-0.5 font-mono-tabular text-teal-300 hover:border-teal-500 cursor-pointer"
                      >
                        {aid}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end border-t border-slate-800 pt-3">
                  <button
                    type="button"
                    data-testid={`block-ioc-${ioc.id}`}
                    disabled={ioc.blockedInSoc}
                    onClick={() => blockIntelIoc(ioc.id)}
                    className="flex items-center gap-1.5 rounded bg-rose-500/20 border border-rose-500/50 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Radar className="h-3.5 w-3.5" />
                    <span>{ioc.blockedInSoc ? 'Blocked in SOC' : 'Enrich & Block IOC'}</span>
                  </button>
                </div>
              </section>
            ))}
          </div>
        )}

        {/* 5. Cloud Security Operations */}
        {subTab === 'cloud' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {specializations.cloudFindings.map((cl) => (
              <section
                key={cl.id}
                data-testid={`cloud-card-${cl.id}`}
                className="rounded border border-slate-800 bg-[#0b1318] p-4 space-y-3 text-xs flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono-tabular text-teal-300 font-semibold">
                        {cl.id} · {cl.providerScope}
                      </span>
                      <h3 className="mt-0.5 text-sm font-semibold text-slate-100">{cl.title}</h3>
                    </div>
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-medium ${
                        cl.status === 'Remediated'
                          ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                          : 'border-amber-500/40 bg-amber-950/40 text-amber-200'
                      }`}
                    >
                      {cl.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Workload:{' '}
                    <button
                      type="button"
                      onClick={() => onInspectAsset(cl.assetId)}
                      className="font-mono-tabular text-teal-300 hover:underline cursor-pointer"
                    >
                      {cl.assetId}
                    </button>{' '}
                    · Severity {cl.severity}
                  </div>
                  <p className="rounded border border-slate-800 bg-[#070d11] p-2.5 text-slate-300">
                    {cl.remediationTradeOff}
                  </p>
                </div>

                <div className="flex justify-end border-t border-slate-800 pt-3">
                  <button
                    type="button"
                    data-testid={`remediate-cloud-${cl.id}`}
                    disabled={cl.status === 'Remediated'}
                    onClick={() => remediateCloudFinding(cl.id)}
                    className="flex items-center gap-1.5 rounded bg-teal-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-teal-400 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Cloud className="h-3.5 w-3.5" />
                    <span>
                      {cl.status === 'Remediated'
                        ? 'Hardened'
                        : `Harden Control (+${cl.postureGain} Posture)`}
                    </span>
                  </button>
                </div>
              </section>
            ))}
          </div>
        )}

        {/* 6. Vulnerability Management */}
        {subTab === 'vulns' && (
          <div className="space-y-3">
            {specializations.vulnerabilities.map((v) => (
              <section
                key={v.id}
                data-testid={`vuln-card-${v.id}`}
                className="rounded border border-slate-800 bg-[#0b1318] p-4 text-xs flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tabular font-semibold text-rose-300">{v.cve}</span>
                    <span className="rounded border border-amber-500/40 bg-amber-950/40 px-2 py-0.5 font-mono-tabular text-[10px] text-amber-200">
                      CVSS {v.cvss.toFixed(1)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onInspectAsset(v.assetId)}
                      className="font-mono-tabular text-teal-300 hover:underline cursor-pointer"
                    >
                      {v.assetId}
                    </button>
                    <span className="text-slate-300 font-medium">{v.packageOrService}</span>
                  </div>
                  <p className="text-slate-300">{v.exposureNote}</p>
                  <p className="text-[11px] text-amber-300/90">Trade-off: {v.disruptionRiskNote}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {v.status === 'Open' ? (
                    <>
                      <button
                        type="button"
                        data-testid={`mitigate-vuln-${v.id}`}
                        onClick={() => handleVulnerability(v.id, 'mitigate')}
                        className="flex items-center gap-1.5 rounded border border-teal-500/50 bg-teal-500/15 px-3 py-1.5 text-xs font-medium text-teal-200 hover:bg-teal-500/25 cursor-pointer"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        <span>Virtual Patch (0 Downtime)</span>
                      </button>
                      <button
                        type="button"
                        data-testid={`patch-vuln-${v.id}`}
                        onClick={() => handleVulnerability(v.id, 'patch')}
                        className="flex items-center gap-1.5 rounded bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
                      >
                        <Bug className="h-3.5 w-3.5" />
                        <span>Schedule Full Patch</span>
                      </button>
                    </>
                  ) : (
                    <span className="flex items-center gap-1.5 rounded border border-emerald-500/40 bg-emerald-950/40 px-3 py-1.5 font-medium text-emerald-200">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{v.status}</span>
                    </span>
                  )}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* 7. GRC & Audits */}
        {subTab === 'grc' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {specializations.grcControls.map((ctrl) => (
              <section
                key={ctrl.id}
                data-testid={`grc-card-${ctrl.id}`}
                className="rounded border border-slate-800 bg-[#0b1318] p-4 space-y-3 text-xs flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono-tabular text-amber-300 font-semibold">
                        {ctrl.id} · {ctrl.framework}
                      </span>
                      <h3 className="mt-0.5 text-sm font-semibold text-slate-100">
                        {ctrl.controlName}
                      </h3>
                    </div>
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-medium ${
                        ctrl.status === 'Attested'
                          ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                          : 'border-amber-500/40 bg-amber-950/40 text-amber-200'
                      }`}
                    >
                      {ctrl.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">Control Owner: {ctrl.ownerDept}</div>
                  <p className="text-slate-300 leading-relaxed">{ctrl.requirementSummary}</p>
                  <div className="rounded border border-slate-800 bg-[#070d11] p-2.5 text-[11px] text-slate-400">
                    {ctrl.evidenceNote}
                  </div>
                </div>

                <div className="flex justify-end border-t border-slate-800 pt-3">
                  <button
                    type="button"
                    data-testid={`attest-grc-${ctrl.id}`}
                    disabled={ctrl.status === 'Attested'}
                    onClick={() => attestGrcControl(ctrl.id)}
                    className="flex items-center gap-1.5 rounded bg-teal-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-teal-400 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <FileCheck2 className="h-3.5 w-3.5" />
                    <span>
                      {ctrl.status === 'Attested' ? 'Control Attested' : 'Attest Control Evidence'}
                    </span>
                  </button>
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
