import { useState } from 'react';
import { CalendarDays, CheckCircle2, ClipboardCheck, Clock } from 'lucide-react';
import { useNightwatchStore } from '../../game/store';
import { formatCalendarDate, formatClockTime, getShiftType } from '../../game/time/clock';

export function SocCalendarTab() {
  const clock = useNightwatchStore((s) => s.clock);
  const soc = useNightwatchStore((s) => s.soc);
  const player = useNightwatchStore((s) => s.player);
  const career = useNightwatchStore((s) => s.career);
  const completeShiftHandover = useNightwatchStore((s) => s.completeShiftHandover);

  const [handoverDraft, setHandoverDraft] = useState(
    'Verified #CHG-219 VPN maintenance context; documented open queue items and active incident status for morning crew.',
  );

  const openAlertsCount = soc.alerts.filter((a) => a.status !== 'Closed').length;
  const openIncidentsCount = soc.incidents.filter((i) => i.status !== 'Closed').length;

  const handleSubmitHandover = () => {
    completeShiftHandover(handoverDraft);
  };

  return (
    <div className="h-full overflow-y-auto p-5 space-y-6">
      {/* Shift Status & Handover Action */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded border border-slate-800 bg-[#0b1318] p-5 lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-teal-300" />
              <h2 className="text-sm font-semibold text-slate-100">
                End-of-Shift Handover (Shift #{clock.day})
              </h2>
            </div>
            <span className="font-mono-tabular text-xs text-amber-300">
              {formatCalendarDate(clock.day)} · {formatClockTime(clock.minuteOfDay)} ({getShiftType(clock.minuteOfDay)})
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="rounded border border-slate-800 bg-[#070d11] p-3">
              <div className="text-slate-400">Open Alerts</div>
              <div className="mt-1 font-mono-tabular text-lg font-semibold text-slate-100">
                {openAlertsCount}
              </div>
            </div>
            <div className="rounded border border-slate-800 bg-[#070d11] p-3">
              <div className="text-slate-400">Active Incidents</div>
              <div className="mt-1 font-mono-tabular text-lg font-semibold text-slate-100">
                {openIncidentsCount}
              </div>
            </div>
            <div className="rounded border border-slate-800 bg-[#070d11] p-3">
              <div className="text-slate-400">Shifts Completed</div>
              <div className="mt-1 font-mono-tabular text-lg font-semibold text-emerald-300">
                {player.shiftsCompleted}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="handover-note-input"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Handover Briefing for Incoming Crew (Priya Nair · Day Shift)
            </label>
            <textarea
              id="handover-note-input"
              rows={3}
              value={handoverDraft}
              onChange={(e) => setHandoverDraft(e.target.value)}
              placeholder="Summarize triaged alerts, ongoing monitoring, and incident actions..."
              className="w-full rounded border border-slate-700 bg-[#070d11] p-3 text-xs text-slate-100 focus:border-teal-400 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Submitting handover concludes this shift, logs your notes for morning crew, restores
              rest between shifts, and advances to Shift #{clock.day + 1} (22:00).
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              data-testid="complete-handover-btn"
              onClick={handleSubmitHandover}
              className="rounded bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
            >
              Submit Shift Handover &amp; Begin Next Shift
            </button>
          </div>
        </section>

        {/* Handover History */}
        <section className="rounded border border-slate-800 bg-[#0b1318] p-5 lg:col-span-5 space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Clock className="h-4 w-4 text-amber-300" />
            <h2 className="text-sm font-semibold text-slate-100">Submitted Handovers</h2>
          </div>

          {career.handovers.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">
              No shift handovers submitted yet. Complete your first shift handover to build
              continuity across days.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {career.handovers.map((h) => (
                <div
                  key={h.id}
                  className="rounded border border-slate-800 bg-[#070d11] p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular font-semibold text-teal-300">
                      {h.id} · Day {h.day} ({h.timestamp})
                    </span>
                    <span className="rounded border border-emerald-500/40 bg-emerald-950/40 px-1.5 py-0.5 text-[10px] text-emerald-200">
                      {h.qualityVerdict}
                    </span>
                  </div>
                  <p className="text-slate-300">{h.summaryNote}</p>
                  <div className="text-[11px] text-slate-500">
                    Open Alerts: {h.openAlertsCount} · Active Incidents: {h.openIncidentsCount}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Multi-Day Shift Calendar */}
      <section className="rounded border border-slate-800 bg-[#0b1318]">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <CalendarDays className="h-4 w-4 text-teal-300" />
            <span>Asterion Security Operations Calendar</span>
          </div>
          <span className="text-xs text-slate-400">Current: {formatCalendarDate(clock.day)}</span>
        </div>

        <div className="divide-y divide-slate-800/70">
          {career.calendar.map((entry) => {
            const isToday = entry.day === clock.day;
            return (
              <div
                key={entry.id}
                className={`flex flex-wrap items-start justify-between gap-3 px-5 py-3.5 text-xs ${
                  isToday ? 'bg-teal-950/20' : ''
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular font-semibold text-amber-300">
                      {formatCalendarDate(entry.day)}
                    </span>
                    <span className="font-mono-tabular text-slate-400">
                      {formatClockTime(entry.startMinute)}–{formatClockTime(entry.endMinute)}
                    </span>
                    <span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-300">
                      {entry.kind}
                    </span>
                    {isToday && (
                      <span className="rounded border border-teal-500/40 bg-teal-950/50 px-1.5 py-0.5 text-[10px] text-teal-200">
                        Active Day
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-medium text-slate-100">{entry.title}</div>
                  <div className="text-slate-400">{entry.notes}</div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-slate-300">{entry.location}</div>
                  {entry.completed && (
                    <div className="mt-1 flex items-center justify-end gap-1 text-[11px] text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Completed</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
