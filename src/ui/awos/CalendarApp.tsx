import { useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Circle, Clock, MapPin } from 'lucide-react';
import { CalendarEventKind } from '../../game/career/types';
import { useNightwatchStore } from '../../game/store';
import { formatCalendarDate, formatClockTime } from '../../game/time/clock';

export function CalendarApp() {
  const clock = useNightwatchStore((s) => s.clock);
  const career = useNightwatchStore((s) => s.career);
  const npcs = useNightwatchStore((s) => s.npcs);
  const toggleCalendarEntryComplete = useNightwatchStore(
    (s) => s.toggleCalendarEntryComplete,
  );

  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const [kindFilter, setKindFilter] = useState<'All' | CalendarEventKind>('All');

  const currentShiftIndex = Math.max(1, career.currentShiftIndex || 1);

  const filteredEntries = useMemo(() => {
    return career.calendar.filter((entry) => {
      if (kindFilter !== 'All' && entry.kind !== kindFilter) return false;
      if (viewMode === 'day') {
        const entryShift = entry.shiftIndex ?? entry.day;
        return entryShift === currentShiftIndex || entry.day === clock.day;
      }
      return true;
    });
  }, [career.calendar, kindFilter, viewMode, currentShiftIndex, clock.day]);

  const kindColor = (kind: CalendarEventKind) => {
    switch (kind) {
      case 'Assigned Shift':
        return 'border-teal-500/40 bg-teal-950/30 text-teal-200';
      case 'Maintenance Window':
        return 'border-amber-500/40 bg-amber-950/30 text-amber-200';
      case 'Briefing':
        return 'border-sky-500/40 bg-sky-950/30 text-sky-200';
      case 'Performance Review':
        return 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200';
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#0a1017] text-slate-200">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#0d141d] px-4 py-3">
        <div className="flex items-center gap-3">
          <CalendarDays className="h-4 w-4 text-teal-300" />
          <div>
            <div className="text-xs font-semibold text-slate-100">
              {formatCalendarDate(clock.day)} · Shift #{currentShiftIndex}
            </div>
            <div className="font-mono-tabular text-[11px] text-slate-400">
              Current Time {formatClockTime(clock.minuteOfDay)} · Overnight Coverage 22:00–06:00
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded border border-slate-700 bg-slate-900 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('day')}
              className={`rounded px-2.5 py-1 cursor-pointer ${
                viewMode === 'day'
                  ? 'bg-teal-500/20 text-teal-200 font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Day View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`rounded px-2.5 py-1 cursor-pointer ${
                viewMode === 'week'
                  ? 'bg-teal-500/20 text-teal-200 font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Week Schedule
            </button>
          </div>

          <select
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as 'All' | CalendarEventKind)}
            className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none"
          >
            <option value="All">All Event Types</option>
            <option value="Assigned Shift">Assigned Shifts</option>
            <option value="Maintenance Window">Maintenance Windows</option>
            <option value="Briefing">Briefings</option>
            <option value="Performance Review">Performance Reviews</option>
          </select>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {viewMode === 'day' && (
          <section className="rounded border border-slate-800 bg-[#0d141d] p-4">
            <div className="text-xs font-semibold text-slate-300 mb-3">
              Overnight Crew Coverage Roster
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {npcs.map((n) => (
                <div
                  key={n.id}
                  className="rounded border border-slate-800 bg-slate-900/70 p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-100">{n.name}</span>
                    <span
                      className={`text-[10px] font-medium ${
                        n.onDuty ? 'text-emerald-300' : 'text-slate-500'
                      }`}
                    >
                      {n.onDuty ? 'On Duty' : 'Off Shift'}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">{n.role}</div>
                  <div className="mt-1.5 font-mono-tabular text-[11px] text-teal-300">
                    {formatClockTime(n.shiftStartMinute)} – {formatClockTime(n.shiftEndMinute)}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-2.5">
          <div className="text-xs font-semibold text-slate-300">
            {viewMode === 'day' ? `Shift #${currentShiftIndex} Events & Windows` : 'Upcoming Multi-Shift Schedule'}
          </div>
          {filteredEntries.length === 0 ? (
            <div className="rounded border border-slate-800 bg-[#0d141d] p-6 text-center text-xs text-slate-500">
              No scheduled entries match this filter.
            </div>
          ) : (
            filteredEntries.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded border border-slate-800 bg-[#0d141d] p-3.5 text-xs"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded border px-2 py-0.5 text-[10px] font-medium ${kindColor(entry.kind)}`}>
                      {entry.kind}
                    </span>
                    <span className="font-mono-tabular text-[11px] text-slate-400">
                      {formatCalendarDate(entry.day)} (Shift #{entry.shiftIndex ?? entry.day})
                    </span>
                  </div>
                  <div
                    className={`text-sm font-semibold ${
                      entry.completed ? 'line-through text-slate-500' : 'text-slate-100'
                    }`}
                  >
                    {entry.title}
                  </div>
                  <p className="text-slate-400 leading-relaxed">{entry.notes}</p>
                  <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1 font-mono-tabular">
                      <Clock className="h-3 w-3" />
                      {formatClockTime(entry.startMinute)} – {formatClockTime(entry.endMinute)}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {entry.location}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleCalendarEntryComplete(entry.id)}
                  className={`flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium cursor-pointer shrink-0 ${
                    entry.completed
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                      : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {entry.completed ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Completed</span>
                    </>
                  ) : (
                    <>
                      <Circle className="h-3.5 w-3.5" />
                      <span>Mark Reviewed</span>
                    </>
                  )}
                </button>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
