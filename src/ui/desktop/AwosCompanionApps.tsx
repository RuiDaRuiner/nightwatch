import { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  FileText,
  Folder,
  Inbox,
  LifeBuoy,
  MailOpen,
  MessageSquare,
  Send,
  ShieldCheck,
  UserCheck,
  ArrowUpRight,
} from 'lucide-react';
import {
  getAveragePerformance,
  getNextRankDef,
  getRankDef,
} from '../../game/career/careerSimulation';
import {
  AwosAppId,
  ServiceDeskStatus,
  VirtualFolderPath,
} from '../../game/desktop/types';
import {
  formatNpcActivityLabel,
  inferRelationshipTier,
} from '../../game/npc/npcSimulation';
import { useNightwatchStore } from '../../game/store';
import {
  formatCalendarDate,
  formatClockTime,
  hasReachedShiftEnd,
} from '../../game/time/clock';
import { OfficeAudioEngine } from '../../game/audio/audioEngine';

interface CompanionAppProps {
  audioEngine: OfficeAudioEngine;
  onOpenApp: (appId: AwosAppId) => void;
  onJumpToAlert: (alertId: string) => void;
}

/* ───────────────────────── ASTERION MAIL ───────────────────────── */
export function AsterionMailApp({
  audioEngine,
  onJumpToAlert,
}: CompanionAppProps) {
  const messages = useNightwatchStore((s) => s.career.messages);
  const markMessageRead = useNightwatchStore((s) => s.markMessageRead);
  const replyToMessage = useNightwatchStore((s) => s.replyToMessage);

  const [selectedId, setSelectedId] = useState<string>(messages[0]?.id ?? '');
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const filtered = useMemo(() => {
    const list = filter === 'unread' ? messages.filter((m) => !m.read) : messages;
    return list;
  }, [messages, filter]);

  const activeMessage =
    messages.find((m) => m.id === selectedId) ?? filtered[0] ?? messages[0];

  const handleSelect = (id: string) => {
    audioEngine.play('click');
    setSelectedId(id);
    const target = messages.find((m) => m.id === id);
    if (target && !target.read) markMessageRead(id);
  };

  const unreadCount = messages.filter((m) => !m.read).length;

  return (
    <div className="flex h-full min-h-0 bg-[#0b111b] text-slate-200">
      {/* Inbox List */}
      <aside className="flex w-72 shrink-0 flex-col border-r border-slate-800 bg-[#0d1420]">
        <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
            <Inbox className="h-3.5 w-3.5 text-teal-400" />
            <span>Inbox</span>
            {unreadCount > 0 && (
              <span className="font-mono-tabular text-[11px] text-teal-300">
                ({unreadCount})
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 text-[11px]">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded px-2 py-0.5 cursor-pointer transition-colors ${
                filter === 'all'
                  ? 'bg-teal-500/15 text-teal-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`rounded px-2 py-0.5 cursor-pointer transition-colors ${
                filter === 'unread'
                  ? 'bg-teal-500/15 text-teal-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Unread
            </button>
          </div>
        </div>

        <div className="awos-scroll flex-1 overflow-y-auto divide-y divide-slate-800/70">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-slate-400">
              {filter === 'unread' ? 'All messages are caught up.' : 'No messages yet this shift.'}
            </div>
          ) : (
            filtered.map((msg) => {
              const selected = activeMessage?.id === msg.id;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => handleSelect(msg.id)}
                  className={`w-full px-3.5 py-3 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#152234] text-slate-100'
                      : 'hover:bg-[#111b2a] text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`truncate text-xs ${
                        !msg.read ? 'font-semibold text-white' : 'font-medium text-slate-300'
                      }`}
                    >
                      {msg.senderName}
                    </span>
                    <span className="shrink-0 font-mono-tabular text-[11px] text-slate-400">
                      {msg.timestamp}
                    </span>
                  </div>
                  <div
                    className={`mt-1 truncate text-xs ${
                      !msg.read ? 'text-teal-200' : 'text-slate-300'
                    }`}
                  >
                    {msg.subject}
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="truncate">{msg.category}</span>
                    {!msg.read && (
                      <span className="font-medium text-teal-400">New</span>
                    )}
                    {msg.repliedChoiceId && (
                      <span className="text-slate-400">Replied</span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Reader Pane */}
      <section className="awos-scroll flex-1 overflow-y-auto p-6">
        {!activeMessage ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
            <MailOpen className="mb-2 h-7 w-7 text-slate-600" />
            <p className="text-sm font-medium text-slate-300">Select a message to read</p>
            <p className="mt-1 text-xs">
              Handovers, stakeholder notes, and shift guidance arrive here.
            </p>
          </div>
        ) : (
          <div className="mx-auto max-w-2xl">
            <div className="border-b border-slate-800 pb-4">
              <div className="flex items-start justify-between gap-4">
                <h2 className="text-base font-semibold text-slate-100 leading-snug">
                  {activeMessage.subject}
                </h2>
                <span className="shrink-0 font-mono-tabular text-[11px] text-slate-400">
                  Day {activeMessage.day} · {activeMessage.timestamp}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                <span className="font-medium text-slate-200">{activeMessage.senderName}</span>
                <span aria-hidden="true">·</span>
                <span>{activeMessage.senderRole}</span>
                <span aria-hidden="true">·</span>
                <span>{activeMessage.senderDepartment}</span>
                <span aria-hidden="true">·</span>
                <span className="text-teal-300">{activeMessage.category}</span>
              </div>
              {activeMessage.relatedAlertId && (
                <button
                  type="button"
                  onClick={() => onJumpToAlert(activeMessage.relatedAlertId!)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded border border-teal-500/35 bg-teal-500/10 px-2.5 py-1 text-xs font-medium text-teal-200 hover:bg-teal-500/20 cursor-pointer"
                >
                  <span>Open Linked Alert {activeMessage.relatedAlertId}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="py-5 text-sm leading-relaxed text-slate-200 whitespace-pre-line">
              {activeMessage.body}
            </div>

            {activeMessage.replyOptions.length > 0 && (
              <div className="mt-2 border-t border-slate-800 pt-4">
                <div className="mb-2.5 text-xs font-semibold text-slate-300">
                  {activeMessage.repliedChoiceId ? 'Sent Reply' : 'Quick Reply Options'}
                </div>
                {activeMessage.repliedChoiceId ? (
                  <div className="rounded border border-slate-700/80 bg-[#111a28] p-3.5 text-xs text-slate-300">
                    <div className="flex items-center gap-1.5 font-medium text-teal-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Reply recorded</span>
                    </div>
                    <p className="mt-1.5 text-slate-200">
                      {
                        activeMessage.replyOptions.find(
                          (o) => o.id === activeMessage.repliedChoiceId,
                        )?.replyBody
                      }
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {activeMessage.replyOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          audioEngine.play('dialogue');
                          replyToMessage(activeMessage.id, opt.id);
                        }}
                        className="w-full rounded border border-slate-700/80 bg-[#111a28] px-3.5 py-2.5 text-left transition-colors hover:border-teal-500/50 hover:bg-[#162336] cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-100">
                          <span>{opt.label}</span>
                          <Send className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                        </div>
                        <p className="mt-1 text-xs text-slate-400">{opt.replyBody}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

/* ───────────────────────── SERVICE DESK ───────────────────────── */
export function ServiceDeskApp({
  audioEngine,
  onJumpToAlert,
}: CompanionAppProps) {
  const tickets = useNightwatchStore((s) => s.desktop.tickets);
  const updateTicketStatus = useNightwatchStore((s) => s.updateServiceDeskTicketStatus);

  const [statusFilter, setStatusFilter] = useState<'All' | ServiceDeskStatus>('All');
  const [selectedId, setSelectedId] = useState<string>(tickets[0]?.id ?? '');

  const visibleTickets = useMemo(() => {
    if (statusFilter === 'All') return tickets;
    return tickets.filter((t) => t.status === statusFilter);
  }, [tickets, statusFilter]);

  const activeTicket =
    tickets.find((t) => t.id === selectedId) ?? visibleTickets[0] ?? tickets[0];

  const statusTone = (status: ServiceDeskStatus) => {
    switch (status) {
      case 'Verified':
        return 'text-teal-300';
      case 'Resolved':
      case 'Closed':
        return 'text-slate-400';
      default:
        return 'text-amber-300';
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0b111b] text-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#0d1420] px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
          <LifeBuoy className="h-3.5 w-3.5 text-teal-400" />
          <span>IT Change &amp; Support Queue</span>
          <span className="font-mono-tabular text-slate-400">({tickets.length})</span>
        </div>
        <div className="flex items-center gap-1 text-[11px]">
          {(['All', 'Open', 'Verified', 'Resolved', 'Closed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                audioEngine.play('click');
                setStatusFilter(st);
              }}
              className={`rounded px-2.5 py-1 cursor-pointer transition-colors ${
                statusFilter === st
                  ? 'bg-teal-500/15 text-teal-300'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <aside className="awos-scroll w-80 shrink-0 overflow-y-auto border-r border-slate-800 divide-y divide-slate-800/70">
          {visibleTickets.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-slate-400">
              No tickets match the selected status.
            </div>
          ) : (
            visibleTickets.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  audioEngine.play('click');
                  setSelectedId(t.id);
                }}
                className={`w-full px-3.5 py-3 text-left transition-colors cursor-pointer ${
                  activeTicket?.id === t.id
                    ? 'bg-[#152234]'
                    : 'hover:bg-[#111b2a]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono-tabular text-slate-300">{t.id}</span>
                  <span className={`font-medium ${statusTone(t.status)}`}>{t.status}</span>
                </div>
                <div className="mt-1 text-xs font-medium text-slate-100 leading-snug">
                  {t.title}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {t.category} · {t.requesterDepartment}
                </div>
              </button>
            ))
          )}
        </aside>

        <section className="awos-scroll flex-1 overflow-y-auto p-6">
          {!activeTicket ? (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              Select a ticket to inspect authorization details and change scope.
            </div>
          ) : (
            <div className="mx-auto max-w-2xl space-y-5">
              <div className="border-b border-slate-800 pb-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono-tabular text-xs text-teal-300">
                    {activeTicket.id}
                  </span>
                  <span className={`text-xs font-semibold ${statusTone(activeTicket.status)}`}>
                    {activeTicket.status}
                  </span>
                </div>
                <h2 className="mt-1.5 text-base font-semibold text-slate-100">
                  {activeTicket.title}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                  <span>{activeTicket.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>Requester: {activeTicket.requesterName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeTicket.requesterDepartment}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    Day {activeTicket.createdDay} {activeTicket.createdTimestamp}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded border border-slate-800 bg-[#0e1623] p-3">
                  <div className="text-[11px] text-slate-400">Target Asset</div>
                  <div className="mt-1 font-mono-tabular text-xs text-slate-100">
                    {activeTicket.assetId ?? 'N/A'}
                  </div>
                </div>
                <div className="rounded border border-slate-800 bg-[#0e1623] p-3">
                  <div className="text-[11px] text-slate-400">User Account</div>
                  <div className="mt-1 font-mono-tabular text-xs text-slate-100">
                    {activeTicket.userRef ?? 'N/A'}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-semibold text-slate-300">Summary</div>
                <p className="text-sm leading-relaxed text-slate-200">{activeTicket.summary}</p>
              </div>

              {activeTicket.resolutionNote && (
                <div className="rounded border border-slate-800 bg-[#0e1623] p-3.5">
                  <div className="text-[11px] font-medium text-teal-300">Latest Update</div>
                  <p className="mt-1 text-xs text-slate-300">{activeTicket.resolutionNote}</p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-4">
                {activeTicket.status === 'Open' && (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.play('click');
                      updateTicketStatus(
                        activeTicket.id,
                        'Verified',
                        'Verified by night-shift SOC against change window details.',
                      );
                    }}
                    className="rounded border border-teal-500/45 bg-teal-500/15 px-3 py-1.5 text-xs font-medium text-teal-200 hover:bg-teal-500/25 cursor-pointer"
                  >
                    Mark Verified
                  </button>
                )}
                {activeTicket.status !== 'Resolved' && activeTicket.status !== 'Closed' && (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.play('click');
                      updateTicketStatus(
                        activeTicket.id,
                        'Resolved',
                        'Confirmed benign / resolved during shift triage.',
                      );
                    }}
                    className="rounded border border-slate-700 bg-[#142031] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#1c2b42] cursor-pointer"
                  >
                    Resolve Ticket
                  </button>
                )}
                {activeTicket.relatedAlertId && (
                  <button
                    type="button"
                    onClick={() => onJumpToAlert(activeTicket.relatedAlertId!)}
                    className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-[#0f1826] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-teal-500/45 hover:text-teal-200 cursor-pointer"
                  >
                    <span>Inspect Alert {activeTicket.relatedAlertId}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/* ───────────────────────── ASTERION CHAT ───────────────────────── */
export function AsterionChatApp({
  audioEngine,
  onJumpToAlert,
}: CompanionAppProps) {
  const npcs = useNightwatchStore((s) => s.npcs);
  const chatMessages = useNightwatchStore((s) => s.desktop.chatMessages);
  const markDesktopChatRead = useNightwatchStore((s) => s.markDesktopChatRead);
  const acceptMarcusShift5Assist = useNightwatchStore((s) => s.acceptMarcusShift5Assist);

  const [selectedNpcId, setSelectedNpcId] = useState<string>(npcs[0]?.id ?? 'npc_marcus');

  const activeNpc = npcs.find((n) => n.id === selectedNpcId) ?? npcs[0];
  const thread = useMemo(
    () =>
      chatMessages
        .filter((m) => m.npcId === activeNpc?.id)
        .sort((a, b) => a.simMinute - b.simMinute || a.id.localeCompare(b.id)),
    [chatMessages, activeNpc?.id],
  );

  const selectNpc = (npcId: string) => {
    audioEngine.play('click');
    setSelectedNpcId(npcId);
    chatMessages
      .filter((m) => m.npcId === npcId && !m.read)
      .forEach((m) => markDesktopChatRead(m.id));
  };

  return (
    <div className="flex h-full min-h-0 bg-[#0b111b] text-slate-200">
      {/* Contacts */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-800 bg-[#0d1420]">
        <div className="border-b border-slate-800 px-3.5 py-2.5 text-xs font-semibold text-slate-100">
          Direct Messages
        </div>
        <div className="awos-scroll flex-1 overflow-y-auto divide-y divide-slate-800/60">
          {npcs.map((npc) => {
            const unread = chatMessages.filter((m) => m.npcId === npc.id && !m.read).length;
            const selected = activeNpc?.id === npc.id;
            const tier = npc.relationshipTier ?? inferRelationshipTier(npc.trust);
            return (
              <button
                key={npc.id}
                type="button"
                onClick={() => selectNpc(npc.id)}
                className={`w-full px-3.5 py-3 text-left transition-colors cursor-pointer ${
                  selected ? 'bg-[#152234]' : 'hover:bg-[#111b2a]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-100">{npc.name}</span>
                  {unread > 0 && (
                    <span className="font-mono-tabular text-[11px] font-semibold text-teal-300">
                      {unread} new
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  {npc.role}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  <span className={npc.onDuty ? 'text-teal-300' : 'text-slate-500'}>
                    {npc.onDuty ? formatNpcActivityLabel(npc) : 'Off Duty'}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span className="capitalize">{tier}</span>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Thread */}
      <section className="flex min-w-0 flex-1 flex-col">
        {activeNpc && (
          <div className="flex items-center justify-between border-b border-slate-800 bg-[#0d1420] px-5 py-2.5">
            <div>
              <div className="text-xs font-semibold text-slate-100">{activeNpc.name}</div>
              <div className="text-[11px] text-slate-400">
                {activeNpc.role} · {activeNpc.onDuty ? formatNpcActivityLabel(activeNpc) : 'Off Duty'} · Trust {activeNpc.trust}
              </div>
            </div>
          </div>
        )}

        <div className="awos-scroll flex-1 overflow-y-auto p-5 space-y-3">
          {thread.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
              <MessageSquare className="mb-2 h-6 w-6 text-slate-600" />
              <p className="text-xs font-medium text-slate-300">No messages yet</p>
              <p className="mt-1 max-w-xs text-xs">
                Senior authorization reviews, quick check-ins, and Shift #5 verification offers appear here.
              </p>
            </div>
          ) : (
            thread.map((msg) => {
              const isPlayer = msg.senderKind === 'player';
              const isSystem = msg.senderKind === 'system';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isPlayer ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded border px-3.5 py-2.5 text-xs leading-relaxed ${
                      isPlayer
                        ? 'border-teal-500/35 bg-teal-950/50 text-teal-100'
                        : isSystem
                          ? 'border-slate-700/80 bg-[#0f1724] text-slate-300'
                          : 'border-slate-800 bg-[#121c2c] text-slate-200'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-4 text-[11px] text-slate-400">
                      <span className="font-medium text-slate-300">{msg.senderName}</span>
                      <span className="font-mono-tabular">{msg.timestamp}</span>
                    </div>
                    <p>{msg.body}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {msg.relatedAlertId && (
                        <button
                          type="button"
                          onClick={() => onJumpToAlert(msg.relatedAlertId!)}
                          className="inline-flex items-center gap-1 rounded border border-teal-500/35 bg-teal-500/10 px-2 py-0.5 text-[11px] text-teal-200 hover:bg-teal-500/20 cursor-pointer"
                        >
                          <span>View {msg.relatedAlertId}</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      )}
                      {msg.isShift5AssistOffer && !msg.assistAccepted && msg.relatedAlertId && (
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.play('click');
                            acceptMarcusShift5Assist(msg.relatedAlertId!);
                          }}
                          className="inline-flex items-center gap-1 rounded bg-amber-500 px-2.5 py-0.5 text-[11px] font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
                        >
                          <UserCheck className="h-3 w-3" />
                          <span>Accept Supervised Check</span>
                        </button>
                      )}
                      {msg.isShift5AssistOffer && msg.assistAccepted && (
                        <span className="text-[11px] text-teal-300">
                          Supervised verification assigned to Marcus
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}

/* ───────────────────────── FILE EXPLORER ───────────────────────── */
const FOLDERS: VirtualFolderPath[] = [
  '/Runbooks',
  '/Handovers',
  '/Incident-Reports',
  '/Archive-Notes',
];

export function FileExplorerApp({ audioEngine }: CompanionAppProps) {
  const files = useNightwatchStore((s) => s.desktop.files);
  const [activeFolder, setActiveFolder] = useState<VirtualFolderPath>('/Runbooks');
  const [selectedFileId, setSelectedFileId] = useState<string>('');

  const folderFiles = useMemo(
    () => files.filter((f) => f.folder === activeFolder),
    [files, activeFolder],
  );
  const activeFile =
    folderFiles.find((f) => f.id === selectedFileId) ?? folderFiles[0] ?? null;

  return (
    <div className="flex h-full min-h-0 bg-[#0b111b] text-slate-200">
      <aside className="flex w-52 shrink-0 flex-col border-r border-slate-800 bg-[#0d1420] p-2.5">
        <div className="px-2 pb-2 text-[11px] font-semibold text-slate-400">
          AWOS Repository
        </div>
        <div className="space-y-0.5">
          {FOLDERS.map((folder) => {
            const count = files.filter((f) => f.folder === folder).length;
            const active = activeFolder === folder;
            return (
              <button
                key={folder}
                type="button"
                onClick={() => {
                  audioEngine.play('click');
                  setActiveFolder(folder);
                  setSelectedFileId('');
                }}
                className={`flex w-full items-center justify-between rounded px-2.5 py-2 text-xs transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-500/15 text-teal-200'
                    : 'text-slate-300 hover:bg-slate-800/70'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <Folder className="h-3.5 w-3.5 shrink-0 text-teal-400" />
                  <span className="truncate">{folder.slice(1)}</span>
                </span>
                <span className="font-mono-tabular text-[11px] text-slate-400">{count}</span>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="awos-scroll w-64 shrink-0 overflow-y-auto border-r border-slate-800 divide-y divide-slate-800/70">
        {folderFiles.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-slate-400">
            Folder is empty. Reports and handovers appear automatically as shifts conclude.
          </div>
        ) : (
          folderFiles.map((file) => (
            <button
              key={file.id}
              type="button"
              onClick={() => {
                audioEngine.play('click');
                setSelectedFileId(file.id);
              }}
              className={`w-full px-3.5 py-3 text-left transition-colors cursor-pointer ${
                activeFile?.id === file.id ? 'bg-[#152234]' : 'hover:bg-[#111b2a]'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-medium text-slate-100">
                <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{file.filename}</span>
              </div>
              <div className="mt-1 truncate text-[11px] text-slate-400">
                Day {file.createdDay} · {file.author}
              </div>
            </button>
          ))
        )}
      </div>

      <section className="awos-scroll flex-1 overflow-y-auto p-6">
        {!activeFile ? (
          <div className="flex h-full items-center justify-center text-xs text-slate-400">
            Select a document to preview.
          </div>
        ) : (
          <div className="mx-auto max-w-2xl">
            <div className="border-b border-slate-800 pb-3">
              <div className="font-mono-tabular text-[11px] text-teal-300">
                {activeFile.folder}/{activeFile.filename}
              </div>
              <h2 className="mt-1 text-base font-semibold text-slate-100">
                {activeFile.title}
              </h2>
              <div className="mt-1 text-xs text-slate-400">
                Author: {activeFile.author} · Day {activeFile.createdDay} · {activeFile.createdTimestamp}
              </div>
            </div>
            <pre className="mt-4 whitespace-pre-wrap font-mono-tabular text-xs leading-relaxed text-slate-200">
              {activeFile.content}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}

/* ───────────────────────── CALENDAR ───────────────────────── */
export function CalendarApp(_props: CompanionAppProps) {
  const calendar = useNightwatchStore((s) => s.career.calendar);
  const currentDay = useNightwatchStore((s) => s.clock.day);

  const grouped = useMemo(() => {
    const map = new Map<number, typeof calendar>();
    for (const entry of calendar) {
      const list = map.get(entry.day) ?? [];
      list.push(entry);
      map.set(entry.day, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [calendar]);

  return (
    <div className="awos-scroll h-full overflow-y-auto bg-[#0b111b] p-5 text-slate-200">
      <div className="mx-auto max-w-3xl">
        <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <CalendarIcon className="h-4 w-4 text-teal-400" />
            <span>Shift Schedule &amp; Maintenance Windows</span>
          </div>
          <span className="text-xs text-slate-400">Today: {formatCalendarDate(currentDay)}</span>
        </div>

        <div className="space-y-4">
          {grouped.map(([day, entries]) => (
            <div key={day}>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-300">
                <span>{formatCalendarDate(day)}</span>
                {day === currentDay && (
                  <span className="text-teal-300 font-medium">· Active Day</span>
                )}
              </div>
              <div className="divide-y divide-slate-800/80 rounded border border-slate-800 bg-[#0e1623]">
                {entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-start justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-100">
                          {entry.title}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          · {entry.kind}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">{entry.notes}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono-tabular text-xs text-teal-300">
                        {formatClockTime(entry.startMinute)}–{formatClockTime(entry.endMinute)}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">{entry.location}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── ASTERION PORTAL ───────────────────────── */
export function AsterionPortalApp({ audioEngine, onOpenApp }: CompanionAppProps) {
  const player = useNightwatchStore((s) => s.player);
  const career = useNightwatchStore((s) => s.career);
  const clock = useNightwatchStore((s) => s.clock);
  const soc = useNightwatchStore((s) => s.soc);
  const completeShiftHandover = useNightwatchStore((s) => s.completeShiftHandover);
  const runPerformanceEvaluation = useNightwatchStore((s) => s.runPerformanceEvaluation);

  const [handoverNote, setHandoverNote] = useState(
    'Routine night watch completed. Active alerts reviewed and documented for the incoming morning team.',
  );

  const rank = getRankDef(career.rankId);
  const nextRank = getNextRankDef(career.rankId);
  const avgScore = Math.round(getAveragePerformance(career.dimensions));
  const progress = nextRank
    ? {
        percent: Math.round(
          Math.max(
            0,
            Math.min(
              100,
              (player.shiftsCompleted / Math.max(1, nextRank.minShifts)) * 55 +
                (avgScore / Math.max(1, nextRank.minAvgScore)) * 45,
            ),
          ),
        ),
        shiftLabel: `target shift ${nextRank.minShifts}–${nextRank.guaranteedCeilingShift}, avg ${avgScore}/${nextRank.minAvgScore}`,
      }
    : { percent: 100, shiftLabel: 'Top tier reached' };
  const shiftIndex = Math.max(1, career.currentShiftIndex || 1);
  const archetype = career.shiftArchetypeHistory?.[0] ?? 'Routine Operations';
  const shiftEndDue = hasReachedShiftEnd(
    clock,
    career.currentShiftStartDay || 1,
    career.currentShiftStartTotalMinutes || 0,
  );
  const openAlerts = soc.alerts.filter((a) => a.status !== 'Closed').length;
  const openIncidents = soc.incidents.filter((i) => i.status !== 'Closed').length;

  return (
    <div className="awos-scroll h-full overflow-y-auto bg-[#0b111b] p-6 text-slate-200">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-teal-300 font-medium">
              <ShieldCheck className="h-4 w-4" />
              <span>Asterion Technologies · Internal Portal</span>
            </div>
            <h2 className="mt-1 font-display text-3xl font-bold tracking-wide text-slate-100">
              {player.name}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {rank.title} · Shift #{shiftIndex} ({archetype}) · {career.company.employeeCount.toLocaleString()} employees · {career.company.regionalOffices} offices
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                audioEngine.play('click');
                onOpenApp('soc_center');
              }}
              className="rounded border border-slate-700 bg-[#131e2f] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#1a283e] cursor-pointer"
            >
              Open SOC Center
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.play('click');
                runPerformanceEvaluation();
              }}
              className="rounded border border-teal-500/40 bg-teal-500/15 px-3 py-1.5 text-xs font-medium text-teal-200 hover:bg-teal-500/25 cursor-pointer"
            >
              Request Review
            </button>
          </div>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded border border-slate-800 bg-[#0e1623] p-3.5">
            <div className="text-[11px] text-slate-400">Security Posture</div>
            <div className="mt-1 font-mono-tabular text-2xl font-semibold text-teal-300">
              {career.company.securityPosture}
            </div>
          </div>
          <div className="rounded border border-slate-800 bg-[#0e1623] p-3.5">
            <div className="text-[11px] text-slate-400">Stakeholder Trust</div>
            <div className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-100">
              {career.company.stakeholderConfidence}
            </div>
          </div>
          <div className="rounded border border-slate-800 bg-[#0e1623] p-3.5">
            <div className="text-[11px] text-slate-400">Open Alerts</div>
            <div className="mt-1 font-mono-tabular text-2xl font-semibold text-amber-300">
              {openAlerts}
            </div>
          </div>
          <div className="rounded border border-slate-800 bg-[#0e1623] p-3.5">
            <div className="text-[11px] text-slate-400">Active Incidents</div>
            <div className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-100">
              {openIncidents}
            </div>
          </div>
        </div>

        {/* Career Progression */}
        <div className="rounded border border-slate-800 bg-[#0e1623] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-slate-100">
                Career Track · {rank.title}
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                {nextRank
                  ? `Next milestone: ${nextRank.title} (${progress.shiftLabel})`
                  : 'Senior night-watch leadership tier reached.'}
              </div>
            </div>
            <span className="font-mono-tabular text-xs text-teal-300">
              {player.shiftsCompleted} shift{player.shiftsCompleted === 1 ? '' : 's'} logged
            </span>
          </div>
          {nextRank && (
            <div className="mt-3 h-1.5 overflow-hidden rounded-sm bg-slate-800">
              <div
                className="h-full bg-teal-400 transition-transform duration-300 origin-left"
                style={{
                  transform: `scaleX(${Math.max(0.06, Math.min(1, progress.percent / 100))})`,
                }}
              />
            </div>
          )}
        </div>

        {/* Shift Handover */}
        <div className="rounded border border-slate-800 bg-[#0e1623] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-100">
              Shift #{shiftIndex} Handover &amp; Clock-Out
            </div>
            <span className={`text-xs ${shiftEndDue ? 'font-medium text-amber-300' : 'text-slate-400'}`}>
              {shiftEndDue ? '06:00+ Handover Ready' : 'Early Handover Available'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Summarizes open alerts and incidents for Priya Nair and advances to the next 22:00 night watch.
          </p>
          <textarea
            rows={3}
            value={handoverNote}
            onChange={(e) => setHandoverNote(e.target.value)}
            className="mt-3 w-full rounded border border-slate-700 bg-[#0a1019] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-teal-400 focus:outline-none"
            placeholder="Write a concise handover note..."
          />
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => {
                audioEngine.play('chime');
                completeShiftHandover(handoverNote);
              }}
              className={`rounded px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                shiftEndDue
                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  : 'border border-teal-500/45 bg-teal-500/15 text-teal-200 hover:bg-teal-500/25'
              }`}
            >
              Submit Handover &amp; Advance Shift
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
