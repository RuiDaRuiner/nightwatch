import { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardList, MessageSquarePlus, Search } from 'lucide-react';
import { ServiceDeskCategory, ServiceDeskStatus } from '../../game/desktop/types';
import { useNightwatchStore } from '../../game/store';

export function ServiceDeskApp() {
  const tickets = useNightwatchStore((s) => s.desktop.tickets);
  const addServiceDeskComment = useNightwatchStore((s) => s.addServiceDeskComment);
  const updateServiceDeskTicketStatus = useNightwatchStore(
    (s) => s.updateServiceDeskTicketStatus,
  );
  const openAwosApp = useNightwatchStore((s) => s.openAwosApp);

  const [categoryFilter, setCategoryFilter] = useState<'All' | ServiceDeskCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | ServiceDeskStatus>('All');
  const [search, setSearch] = useState('');
  const [selectedTicketId, setSelectedTicketId] = useState<string>(tickets[0]?.id ?? '');
  const [noteInput, setNoteInput] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.requesterName.toLowerCase().includes(q) ||
        (t.assetId ?? '').toLowerCase().includes(q) ||
        (t.userRef ?? '').toLowerCase().includes(q)
      );
    });
  }, [tickets, categoryFilter, statusFilter, search]);

  const selected = filtered.find((t) => t.id === selectedTicketId) ?? filtered[0];

  const statusTone = (status: ServiceDeskStatus) => {
    switch (status) {
      case 'Open':
        return 'text-amber-300 border-amber-500/40 bg-amber-950/40';
      case 'Verified':
        return 'text-teal-200 border-teal-500/40 bg-teal-950/40';
      case 'Resolved':
        return 'text-emerald-200 border-emerald-500/40 bg-emerald-950/40';
      case 'Closed':
        return 'text-slate-400 border-slate-700 bg-slate-900/60';
    }
  };

  return (
    <div className="flex h-full overflow-hidden text-slate-200">
      {/* Left Queue Column */}
      <div className="flex w-80 shrink-0 flex-col border-r border-slate-800 bg-[#0d141d]">
        <div className="space-y-2 border-b border-slate-800 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search #CHG, #IT, #SD, asset..."
              className="w-full rounded border border-slate-800 bg-slate-900 py-1.5 pl-8 pr-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-slate-600 focus:outline-none"
            />
          </div>
          <div className="flex gap-1.5">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | ServiceDeskCategory)}
              className="flex-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 focus:outline-none"
            >
              <option value="All">All Categories</option>
              <option value="Change Window">Change Window</option>
              <option value="Employee Support">Employee Support</option>
              <option value="Facility">Facility</option>
              <option value="Access & Identity">Access & Identity</option>
              <option value="Hardware & IT">Hardware & IT</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | ServiceDeskStatus)}
              className="w-28 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 focus:outline-none"
            >
              <option value="All">All Status</option>
              <option value="Open">Open</option>
              <option value="Verified">Verified</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70">
          {filtered.map((t) => {
            const active = selected?.id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTicketId(t.id)}
                className={`w-full p-3 text-left transition-colors cursor-pointer ${
                  active ? 'bg-slate-800/80' : 'hover:bg-slate-900/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-xs font-semibold text-teal-300">
                    #{t.id}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${statusTone(
                      t.status,
                    )}`}
                  >
                    {t.status}
                  </span>
                </div>
                <div className="mt-1 text-xs font-medium text-slate-100 line-clamp-2">
                  {t.title}
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                  <span>{t.category}</span>
                  <span className="font-mono-tabular text-slate-500">
                    D{t.createdDay} {t.createdTimestamp}
                  </span>
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="p-6 text-center text-xs text-slate-500">
              No matching tickets found.
            </div>
          )}
        </div>
      </div>

      {/* Right Ticket Detail Pane */}
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-[#0a1017] p-5">
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular text-sm font-semibold text-teal-300">
                    #{selected.id}
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 text-[11px] font-medium ${statusTone(
                      selected.status,
                    )}`}
                  >
                    {selected.status}
                  </span>
                  <span className="text-xs text-slate-400">
                    {selected.category} · Priority: {selected.priority ?? 'Medium'}
                  </span>
                </div>
                <h2 className="mt-1 text-base font-semibold text-slate-100">{selected.title}</h2>
                <div className="mt-1 text-xs text-slate-400">
                  Requester: <span className="text-slate-200">{selected.requesterName}</span> (
                  {selected.requesterDepartment}) · Assigned:{' '}
                  <span className="text-slate-200">{selected.assignedTeam ?? 'IT & SOC Desk'}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selected.relatedAlertId && (
                  <button
                    type="button"
                    onClick={() =>
                      openAwosApp('soc_center', {
                        socTab: 'case_workspace',
                        alertId: selected.relatedAlertId,
                      })
                    }
                    className="rounded border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                  >
                    Open {selected.relatedAlertId} in SOC Center
                  </button>
                )}
                {selected.status === 'Open' && (
                  <button
                    type="button"
                    onClick={() =>
                      updateServiceDeskTicketStatus(
                        selected.id,
                        'Verified',
                        'Verified ticket context on Night Watch desk.',
                      )
                    }
                    className="flex items-center gap-1 rounded border border-teal-500/40 bg-teal-500/15 px-3 py-1.5 text-xs font-semibold text-teal-200 hover:bg-teal-500/25 cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Mark Verified</span>
                  </button>
                )}
                {(selected.status === 'Open' || selected.status === 'Verified') && (
                  <button
                    type="button"
                    onClick={() =>
                      updateServiceDeskTicketStatus(
                        selected.id,
                        'Resolved',
                        noteInput.trim() || 'Resolved after verification.',
                      )
                    }
                    className="rounded border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                  >
                    Mark Resolved
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded border border-slate-800 bg-[#0d141d] p-3">
                <div className="text-[11px] text-slate-400">Linked Asset</div>
                <div className="mt-1 font-mono-tabular text-slate-100">
                  {selected.assetId ?? 'N/A (Facility / General)'}
                </div>
              </div>
              <div className="rounded border border-slate-800 bg-[#0d141d] p-3">
                <div className="text-[11px] text-slate-400">Account / Principal</div>
                <div className="mt-1 font-mono-tabular text-slate-100">
                  {selected.userRef ?? '—'}
                </div>
              </div>
              <div className="rounded border border-slate-800 bg-[#0d141d] p-3">
                <div className="text-[11px] text-slate-400">Shift & Created</div>
                <div className="mt-1 font-mono-tabular text-slate-100">
                  Shift #{selected.shiftIndex} · D{selected.createdDay} {selected.createdTimestamp}
                </div>
              </div>
            </div>

            <div className="rounded border border-slate-800 bg-[#0d141d] p-4">
              <div className="text-xs font-semibold text-slate-300 mb-1.5">Ticket Summary</div>
              <p className="text-sm leading-relaxed text-slate-200">{selected.summary}</p>
              {selected.resolutionNote && (
                <div className="mt-3 border-t border-slate-800 pt-2.5 text-xs text-emerald-300">
                  Resolution Note: {selected.resolutionNote}
                </div>
              )}
            </div>

            {/* Activity & Work Notes */}
            <div className="rounded border border-slate-800 bg-[#0d141d] p-4 space-y-3">
              <div className="text-xs font-semibold text-slate-300">Activity & Work Notes</div>
              <div className="space-y-2">
                {(selected.comments ?? []).length === 0 ? (
                  <div className="text-xs text-slate-500">No work notes logged yet.</div>
                ) : (
                  (selected.comments ?? []).map((c) => (
                    <div
                      key={c.id}
                      className="rounded border border-slate-800/80 bg-slate-900/70 p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-medium text-slate-200">{c.author}</span>
                        <span className="font-mono-tabular">{c.timestamp}</span>
                      </div>
                      <div className="mt-1 text-slate-300">{c.body}</div>
                    </div>
                  ))
                )}
              </div>

              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && noteInput.trim()) {
                      addServiceDeskComment(selected.id, noteInput);
                      setNoteInput('');
                    }
                  }}
                  placeholder="Add verification or handover note to ticket..."
                  className="flex-1 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!noteInput.trim()}
                  onClick={() => {
                    addServiceDeskComment(selected.id, noteInput);
                    setNoteInput('');
                  }}
                  className="flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  <span>Add Note</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-slate-500">
            <ClipboardList className="mb-2 h-8 w-8 opacity-40" />
            <div className="text-xs">Select a Service Desk ticket to inspect details.</div>
          </div>
        )}
      </div>
    </div>
  );
}
