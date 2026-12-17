import { useMemo, useState } from 'react';
import { Pin, Search } from 'lucide-react';
import { TelemetrySource } from '../../game/soc/types';
import { useNightwatchStore } from '../../game/store';

const SOURCES: Array<'All' | TelemetrySource> = [
  'All',
  'Identity Gateway',
  'Endpoint EDR',
  'DNS Resolver',
  'Email Security',
  'Cloud Audit',
  'Backup Monitor',
];

export function SocEventsTab() {
  const events = useNightwatchStore((s) => s.soc.events);
  const alerts = useNightwatchStore((s) => s.soc.alerts);
  const togglePinEvidence = useNightwatchStore((s) => s.togglePinEvidence);

  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'All' | TelemetrySource>('All');
  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id ?? '');
  const [pinTargetAlertId, setPinTargetAlertId] = useState<string>(
    alerts.find((a) => a.status !== 'Closed')?.id ?? alerts[0]?.id ?? '',
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((ev) => {
      if (sourceFilter !== 'All' && ev.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        ev.id.toLowerCase().includes(q) ||
        ev.assetId.toLowerCase().includes(q) ||
        ev.userRef.toLowerCase().includes(q) ||
        ev.summary.toLowerCase().includes(q)
      );
    });
  }, [events, query, sourceFilter]);

  const activeEvent = events.find((e) => e.id === selectedEventId) ?? filtered[0];
  const targetAlert = alerts.find((a) => a.id === pinTargetAlertId);
  const isPinnedToTarget =
    !!activeEvent && !!targetAlert && targetAlert.pinnedEvidenceIds.includes(activeEvent.id);

  return (
    <div className="grid h-full grid-cols-1 overflow-hidden md:grid-cols-12">
      <div className="flex flex-col border-b border-teal-900/60 bg-[#070d11] md:col-span-7 md:border-b-0 md:border-r overflow-hidden">
        <div className="space-y-2 border-b border-slate-800 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter live telemetry by event ID, asset, user, or text..."
              className="w-full rounded border border-slate-700 bg-[#050a0d] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-teal-400 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {SOURCES.map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setSourceFilter(src)}
                className={`rounded px-2 py-1 text-[11px] cursor-pointer ${
                  sourceFilter === src
                    ? 'bg-teal-500/20 text-teal-200 border border-teal-500/40'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                {src}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 divide-y divide-slate-800/70 overflow-y-auto">
          {filtered.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => setSelectedEventId(ev.id)}
              className={`w-full px-3.5 py-2.5 text-left text-xs cursor-pointer ${
                activeEvent?.id === ev.id ? 'bg-teal-950/45' : 'hover:bg-slate-900/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-slate-400">
                <div className="flex items-center gap-2">
                  <span className="font-mono-tabular font-semibold text-teal-300">
                    {ev.id}
                  </span>
                  <span>{ev.source}</span>
                  <span>·</span>
                  <span className="text-slate-300">{ev.assetId}</span>
                </div>
                <span className="font-mono-tabular">{ev.timestamp}</span>
              </div>
              <div className="mt-1 text-slate-200">{ev.summary}</div>
            </button>
          ))}
        </div>
      </div>

      <aside className="overflow-y-auto bg-[#081014] p-5 md:col-span-5">
        {activeEvent ? (
          <div className="space-y-4 text-xs">
            <div className="border-b border-slate-800 pb-3">
              <div className="font-mono-tabular text-sm font-semibold text-teal-300">
                {activeEvent.id}
              </div>
              <div className="mt-1 text-slate-400">
                {activeEvent.timestamp} · {activeEvent.source} · {activeEvent.category}
              </div>
            </div>

            <p className="text-sm text-slate-100 leading-relaxed">{activeEvent.summary}</p>

            <div className="rounded border border-slate-800 bg-[#0b1318] p-3 space-y-1.5">
              <div className="font-semibold text-slate-300">Structured Metadata</div>
              <div className="flex justify-between border-b border-slate-800/70 py-1">
                <span className="text-slate-400">Asset</span>
                <span className="font-mono-tabular text-slate-200">{activeEvent.assetId}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800/70 py-1">
                <span className="text-slate-400">User</span>
                <span className="font-mono-tabular text-slate-200">{activeEvent.userRef}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800/70 py-1">
                <span className="text-slate-400">Correlation ID</span>
                <span className="font-mono-tabular text-slate-200">
                  {activeEvent.correlationId}
                </span>
              </div>
              {Object.entries(activeEvent.metadata).map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between border-b border-slate-800/70 py-1 last:border-b-0"
                >
                  <span className="text-slate-400">{k}</span>
                  <span className="font-mono-tabular text-slate-200">{v}</span>
                </div>
              ))}
            </div>

            {alerts.length > 0 && (
              <div className="rounded border border-slate-800 bg-[#0b1318] p-3 space-y-2">
                <label
                  htmlFor="pin-target-alert"
                  className="block font-medium text-slate-300"
                >
                  Attach Evidence to Alert
                </label>
                <div className="flex gap-2">
                  <select
                    id="pin-target-alert"
                    value={pinTargetAlertId}
                    onChange={(e) => setPinTargetAlertId(e.target.value)}
                    className="flex-1 rounded border border-slate-700 bg-[#060c10] px-2.5 py-1.5 text-xs text-slate-100"
                  >
                    {alerts.map((al) => (
                      <option key={al.id} value={al.id}>
                        {al.id} ({al.status})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      targetAlert && togglePinEvidence(targetAlert.id, activeEvent.id)
                    }
                    className={`flex items-center gap-1 rounded border px-3 py-1.5 font-medium cursor-pointer ${
                      isPinnedToTarget
                        ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                        : 'border-teal-500/50 bg-teal-500/15 text-teal-200 hover:bg-teal-500/25'
                    }`}
                  >
                    <Pin className="h-3.5 w-3.5" />
                    <span>{isPinnedToTarget ? 'Unpin' : 'Pin'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-xs text-slate-400">Select an event to inspect metadata.</div>
        )}
      </aside>
    </div>
  );
}
