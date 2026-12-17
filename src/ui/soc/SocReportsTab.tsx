import { useState } from 'react';
import { Award, CheckCircle2, Download, FileText, RefreshCw } from 'lucide-react';
import { formatReportAsMarkdown } from '../../game/soc/responseCatalog';
import { useNightwatchStore } from '../../game/store';
import { incidentStatusClass, severityBadgeClass } from './socStyles';

interface SocReportsTabProps {
  selectedIncidentId: string;
  onSelectIncident: (id: string) => void;
  onOpenIncident: (id: string) => void;
}

function downloadBlob(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function SocReportsTab({
  selectedIncidentId,
  onSelectIncident,
  onOpenIncident,
}: SocReportsTabProps) {
  const soc = useNightwatchStore((s) => s.soc);
  const generateReportForIncident = useNightwatchStore((s) => s.generateReportForIncident);

  const [rootCauseInput, setRootCauseInput] = useState('');
  const [lessonsInput, setLessonsInput] = useState('');

  const active =
    soc.incidents.find((i) => i.id === selectedIncidentId) ?? soc.incidents[0];

  if (soc.incidents.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center">
        <FileText className="h-8 w-8 text-slate-600" />
        <h3 className="mt-3 text-sm font-semibold text-slate-200">
          No Incident Reports Available
        </h3>
        <p className="mt-1 max-w-md text-xs text-slate-400">
          Escalate an alert into an Incident and investigate or respond to generate structured
          Executive Summaries and Post-Incident Reviews.
        </p>
      </div>
    );
  }

  return (
    <div className="grid h-full grid-cols-1 overflow-hidden md:grid-cols-12">
      <aside className="divide-y divide-slate-800/70 border-b border-teal-900/60 bg-[#070d11] md:col-span-4 md:border-b-0 md:border-r overflow-y-auto">
        {soc.incidents.map((inc) => (
          <button
            key={inc.id}
            type="button"
            onClick={() => onSelectIncident(inc.id)}
            className={`w-full px-4 py-3 text-left cursor-pointer ${
              active?.id === inc.id ? 'bg-teal-950/45' : 'hover:bg-slate-900/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-tabular text-xs font-semibold text-teal-300">
                {inc.id}
              </span>
              <span
                className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${incidentStatusClass(
                  inc.status,
                )}`}
              >
                {inc.status}
              </span>
            </div>
            <div className="mt-1 text-xs font-medium text-slate-100">{inc.title}</div>
            <div className="mt-1 text-[11px] font-mono-tabular text-slate-400">
              {inc.report
                ? `PIR Ready · ${inc.report.evaluation.verdict} (${inc.report.evaluation.score}/100)`
                : 'PIR Not Yet Generated'}
            </div>
          </button>
        ))}
      </aside>

      <main className="overflow-y-auto bg-[#081014] p-5 md:col-span-8">
        {active && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="font-mono-tabular font-semibold text-teal-300">
                    {active.id}
                  </span>
                  <span>·</span>
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] ${severityBadgeClass(
                      active.severity,
                    )}`}
                  >
                    {active.severity}
                  </span>
                </div>
                <h2 className="mt-1 text-lg font-semibold text-slate-100">
                  Post-Incident Review &amp; Executive Report
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenIncident(active.id)}
                  className="rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:border-teal-400 cursor-pointer"
                >
                  View Incident
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadBlob(
                      `${active.id}-pir-report.md`,
                      formatReportAsMarkdown(soc, active),
                      'text/markdown',
                    )
                  }
                  className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:border-teal-400 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Markdown</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadBlob(
                      `${active.id}-pir-report.json`,
                      JSON.stringify(active, null, 2),
                      'application/json',
                    )
                  }
                  className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:border-teal-400 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>JSON</span>
                </button>
              </div>
            </div>

            {/* Optional overrides & Generate/Refresh PIR */}
            <section className="rounded border border-teal-900/60 bg-[#0a1317] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-teal-300">
                  Compile / Update Post-Incident Review
                </div>
                <button
                  type="button"
                  data-testid="generate-pir-btn"
                  onClick={() =>
                    generateReportForIncident(active.id, {
                      rootCause: rootCauseInput,
                      lessonsLearned: lessonsInput,
                    })
                  }
                  className="flex items-center gap-1.5 rounded border border-teal-500/60 bg-teal-500/15 px-3 py-1.5 text-xs font-semibold text-teal-200 hover:bg-teal-500/25 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{active.report ? 'Regenerate PIR' : 'Generate PIR'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="pir-root-cause"
                    className="mb-1 block text-[11px] text-slate-400"
                  >
                    Custom Root Cause Summary (optional)
                  </label>
                  <input
                    id="pir-root-cause"
                    type="text"
                    value={rootCauseInput}
                    onChange={(e) => setRootCauseInput(e.target.value)}
                    placeholder="Leave blank to auto-derive from pinned evidence & hypotheses..."
                    className="w-full rounded border border-slate-700 bg-[#050a0d] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pir-lessons"
                    className="mb-1 block text-[11px] text-slate-400"
                  >
                    Custom Lessons Learned (optional)
                  </label>
                  <input
                    id="pir-lessons"
                    type="text"
                    value={lessonsInput}
                    onChange={(e) => setLessonsInput(e.target.value)}
                    placeholder="Leave blank to auto-derive from response debrief..."
                    className="w-full rounded border border-slate-700 bg-[#050a0d] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500"
                  />
                </div>
              </div>
            </section>

            {active.report ? (
              <div className="space-y-4 text-xs">
                {/* Judgment & Debrief Evaluation */}
                <section className="rounded border border-amber-500/40 bg-[#0c1418] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-amber-200">
                      <Award className="h-4 w-4 text-amber-400" />
                      <span>
                        Analyst Judgment Debrief: {active.report.evaluation.verdict}
                      </span>
                    </div>
                    <span className="font-mono-tabular rounded border border-amber-500/50 bg-amber-950/50 px-2.5 py-1 text-xs font-semibold text-amber-200">
                      Score {active.report.evaluation.score}/100
                    </span>
                  </div>

                  <p className="text-slate-200 leading-relaxed">
                    {active.report.evaluation.judgmentNote}
                  </p>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="rounded border border-emerald-900/50 bg-[#07110f] p-3">
                      <div className="font-semibold text-emerald-300">Strengths</div>
                      <ul className="mt-1.5 space-y-1 text-slate-300">
                        {active.report.evaluation.strengths.map((s, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded border border-slate-800 bg-[#070d11] p-3">
                      <div className="font-semibold text-amber-300">
                        Follow-Up Improvements
                      </div>
                      {active.report.evaluation.improvements.length === 0 ? (
                        <p className="mt-1.5 text-slate-400">
                          Clean execution — no critical gaps identified.
                        </p>
                      ) : (
                        <ul className="mt-1.5 space-y-1 text-slate-300">
                          {active.report.evaluation.improvements.map((imp, idx) => (
                            <li key={idx}>· {imp}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </section>

                {/* Structured Report Sections */}
                <section className="rounded border border-slate-800 bg-[#0b1318] p-4 space-y-3">
                  <div>
                    <div className="font-semibold text-slate-300">Executive Summary</div>
                    <p className="mt-1 text-slate-200 leading-relaxed">
                      {active.report.executiveSummary}
                    </p>
                  </div>
                  <div className="border-t border-slate-800/80 pt-3">
                    <div className="font-semibold text-slate-300">Technical Root Cause</div>
                    <p className="mt-1 text-slate-200 leading-relaxed">
                      {active.report.rootCause}
                    </p>
                  </div>
                  <div className="border-t border-slate-800/80 pt-3">
                    <div className="font-semibold text-slate-300">
                      Containment &amp; Defensive Actions
                    </div>
                    <p className="mt-1 text-slate-200 leading-relaxed">
                      {active.report.containmentSummary}
                    </p>
                  </div>
                  <div className="border-t border-slate-800/80 pt-3">
                    <div className="font-semibold text-slate-300">
                      Business Impact &amp; Blast Radius
                    </div>
                    <p className="mt-1 text-slate-200 leading-relaxed">
                      {active.report.businessImpactSummary}
                    </p>
                  </div>
                  <div className="border-t border-slate-800/80 pt-3">
                    <div className="font-semibold text-slate-300">
                      Lessons Learned &amp; Hardening Actions
                    </div>
                    <p className="mt-1 text-slate-200 leading-relaxed">
                      {active.report.lessonsLearned}
                    </p>
                    <ul className="mt-2 space-y-1 text-teal-200">
                      {active.report.followUpActions.map((act, idx) => (
                        <li key={idx}>· {act}</li>
                      ))}
                    </ul>
                  </div>
                </section>
              </div>
            ) : (
              <div className="rounded border border-slate-800 bg-[#0b1318] p-5 text-xs text-slate-400">
                Click &ldquo;Generate PIR&rdquo; above to compile the structured Executive
                Summary, containment audit, blast radius, and debrief evaluation for{' '}
                {active.id}.
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
