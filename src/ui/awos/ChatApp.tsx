import { useMemo, useState } from 'react';
import { Hash, MessageSquare, Send, ShieldCheck, UserCheck } from 'lucide-react';
import { inferChatChannelForMessage } from '../../game/desktop/desktopSimulation';
import { ChatChannelId } from '../../game/desktop/types';
import { formatClockTime } from '../../game/time/clock';
import { useNightwatchStore } from '../../game/store';

interface ChannelDef {
  id: ChatChannelId;
  label: string;
  kind: 'channel' | 'dm';
  npcId?: string;
  topic: string;
}

const CHANNELS: readonly ChannelDef[] = [
  {
    id: 'dm_marcus',
    label: 'Marcus Vance',
    kind: 'dm',
    npcId: 'npc_marcus',
    topic: 'Senior SOC Analyst · Desk #02',
  },
  {
    id: 'dm_elena',
    label: 'Elena Park',
    kind: 'dm',
    npcId: 'npc_elena',
    topic: 'Incident Response Lead · Lead Desk #03',
  },
  {
    id: 'dm_devon',
    label: 'Devon Reyes',
    kind: 'dm',
    npcId: 'npc_devon',
    topic: 'IT Systems Engineer · Server Vault',
  },
  {
    id: 'dm_priya',
    label: 'Priya Nair',
    kind: 'dm',
    npcId: 'npc_priya',
    topic: 'Day Shift SOC Analyst · 06:05 Relief',
  },
  {
    id: 'chan_nightwatch',
    label: '#night-watch-floor',
    kind: 'channel',
    topic: 'Overnight SOC floor coordination & casual check-ins',
  },
  {
    id: 'chan_itops',
    label: '#it-ops-handoff',
    kind: 'channel',
    topic: 'Change windows (#CHG, #IT) & infrastructure health',
  },
];

export function ChatApp() {
  const npcs = useNightwatchStore((s) => s.npcs);
  const chatMessages = useNightwatchStore((s) => s.desktop.chatMessages);
  const sendDesktopChatMessage = useNightwatchStore((s) => s.sendDesktopChatMessage);
  const markDesktopChatRead = useNightwatchStore((s) => s.markDesktopChatRead);
  const acceptMarcusShift5Assist = useNightwatchStore((s) => s.acceptMarcusShift5Assist);
  const openAwosApp = useNightwatchStore((s) => s.openAwosApp);

  const [activeChannel, setActiveChannel] = useState<ChatChannelId>('dm_marcus');
  const [draftBody, setDraftBody] = useState('');

  const channelDef = CHANNELS.find((c) => c.id === activeChannel) ?? CHANNELS[0];
  const channelNpc = channelDef.npcId
    ? npcs.find((n) => n.id === channelDef.npcId)
    : undefined;

  const channelMessages = useMemo(
    () =>
      chatMessages
        .filter((m) => inferChatChannelForMessage(m) === activeChannel)
        .slice()
        .reverse(),
    [chatMessages, activeChannel],
  );

  const selectChannel = (ch: ChatChannelId) => {
    setActiveChannel(ch);
    for (const m of chatMessages) {
      if (!m.read && inferChatChannelForMessage(m) === ch) {
        markDesktopChatRead(m.id);
      }
    }
  };

  const quickPrompts =
    activeChannel === 'dm_devon' || activeChannel === 'chan_itops'
      ? ['Confirming #CHG-219 window', 'Status on #IT-8841?']
      : ['Quick queue check-in', 'Need evidence review tip'];

  return (
    <div className="flex h-full overflow-hidden text-slate-200">
      {/* Channels & DMs Sidebar */}
      <aside className="flex w-60 shrink-0 flex-col border-r border-slate-800 bg-[#0d141d] p-2.5 overflow-y-auto">
        <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Direct Messages
        </div>
        <div className="mt-1 space-y-0.5">
          {CHANNELS.filter((c) => c.kind === 'dm').map((ch) => {
            const npc = npcs.find((n) => n.id === ch.npcId);
            const unread = chatMessages.filter(
              (m) => !m.read && inferChatChannelForMessage(m) === ch.id,
            ).length;
            const active = activeChannel === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => selectChannel(ch.id)}
                className={`flex w-full items-center justify-between rounded px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-800 text-slate-100 font-medium'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        npc?.onDuty ? 'bg-emerald-400' : 'bg-slate-600'
                      }`}
                    />
                    <span className="truncate">{ch.label}</span>
                  </div>
                  <div className="ml-3.5 truncate text-[10px] text-slate-500">
                    {npc?.onDuty
                      ? 'On Duty'
                      : `Off Duty (${formatClockTime(npc?.shiftStartMinute ?? 0)})`}
                  </div>
                </div>
                {unread > 0 && (
                  <span className="ml-2 font-mono-tabular rounded bg-teal-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-teal-200">
                    {unread}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4 px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Floor Channels
        </div>
        <div className="mt-1 space-y-0.5">
          {CHANNELS.filter((c) => c.kind === 'channel').map((ch) => {
            const unread = chatMessages.filter(
              (m) => !m.read && inferChatChannelForMessage(m) === ch.id,
            ).length;
            const active = activeChannel === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => selectChannel(ch.id)}
                className={`flex w-full items-center justify-between rounded px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-800 text-slate-100 font-medium'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Hash className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  <span className="truncate">{ch.label.slice(1)}</span>
                </span>
                {unread > 0 && (
                  <span className="font-mono-tabular rounded bg-teal-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-teal-200">
                    {unread}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Active Conversation Stream */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#0a1017]">
        <header className="flex items-center justify-between border-b border-slate-800 bg-[#0d141d] px-4 py-2.5">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <span>{channelDef.label}</span>
              {channelNpc && (
                <span className="text-[11px] font-normal text-slate-400">
                  · {channelNpc.onDuty ? 'On Duty' : 'Off Duty'} · Trust {channelNpc.trust}/100
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-500">{channelDef.topic}</div>
          </div>
          {channelNpc?.romanceOptIn === 'open' && (
            <span className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-200">
              Off-Shift Plans ({channelNpc.romanceStage === 'dating' ? 'Dating' : 'Mutual'})
            </span>
          )}
        </header>

        <div className="flex-1 overflow-y-auto space-y-3 p-4">
          {channelMessages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-slate-500">
              <MessageSquare className="mb-2 h-7 w-7 opacity-40" />
              <div className="text-xs">No messages yet in {channelDef.label}. Say hello below.</div>
            </div>
          ) : (
            channelMessages.map((msg) => {
              const isPlayer = msg.senderKind === 'player';
              return (
                <div
                  key={msg.id}
                  className={`rounded border p-3 text-xs ${
                    isPlayer
                      ? 'ml-8 border-teal-700/40 bg-teal-950/20'
                      : 'mr-8 border-slate-800 bg-[#0f1722]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`font-semibold ${
                        isPlayer ? 'text-teal-300' : 'text-slate-100'
                      }`}
                    >
                      {msg.senderName}
                    </span>
                    <span className="font-mono-tabular text-slate-500">
                      Day {msg.day} · {msg.timestamp}
                    </span>
                  </div>
                  <p className="mt-1.5 leading-relaxed text-slate-200">{msg.body}</p>

                  {(msg.relatedAlertId || msg.relatedTicketId || msg.isShift5AssistOffer) && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {msg.relatedAlertId && (
                        <button
                          type="button"
                          onClick={() =>
                            openAwosApp('soc_center', {
                              socTab: 'case_workspace',
                              alertId: msg.relatedAlertId,
                            })
                          }
                          className="rounded border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                        >
                          Open {msg.relatedAlertId}
                        </button>
                      )}
                      {msg.relatedTicketId && (
                        <button
                          type="button"
                          onClick={() => openAwosApp('service_desk')}
                          className="rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-700 cursor-pointer"
                        >
                          View #{msg.relatedTicketId}
                        </button>
                      )}
                      {msg.isShift5AssistOffer && msg.relatedAlertId && !msg.assistAccepted && (
                        <button
                          type="button"
                          onClick={() => acceptMarcusShift5Assist(msg.relatedAlertId!)}
                          className="flex items-center gap-1 rounded border border-emerald-500/50 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/30 cursor-pointer"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Accept Marcus Supervised Check</span>
                        </button>
                      )}
                      {msg.isShift5AssistOffer && msg.assistAccepted && (
                        <span className="flex items-center gap-1 text-[11px] text-emerald-300">
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>Assist Accepted</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Quick Prompts + Composer */}
        <div className="border-t border-slate-800 bg-[#0d141d] p-3 space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {quickPrompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => sendDesktopChatMessage(activeChannel, p)}
                className="rounded border border-slate-700/80 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 hover:border-teal-500/40 hover:text-teal-200 cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && draftBody.trim()) {
                  sendDesktopChatMessage(activeChannel, draftBody);
                  setDraftBody('');
                }
              }}
              placeholder={`Message ${channelDef.label}...`}
              className="flex-1 rounded border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
            />
            <button
              type="button"
              disabled={!draftBody.trim()}
              onClick={() => {
                sendDesktopChatMessage(activeChannel, draftBody);
                setDraftBody('');
              }}
              className="flex items-center gap-1.5 rounded border border-teal-500/50 bg-teal-500/20 px-3.5 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-500/30 disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Send</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
