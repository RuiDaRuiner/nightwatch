import { useState } from 'react';
import { CheckCheck, Mail, MailOpen, Send } from 'lucide-react';
import { MessageCategory } from '../../game/career/types';
import { useNightwatchStore } from '../../game/store';
import { formatCalendarDate } from '../../game/time/clock';

interface SocMessagesTabProps {
  onOpenAlert: (alertId: string) => void;
}

function categoryBadgeClass(category: MessageCategory): string {
  switch (category) {
    case 'Incident':
      return 'text-rose-200 border-rose-500/40 bg-rose-950/40';
    case 'Stakeholder':
      return 'text-amber-200 border-amber-500/40 bg-amber-950/40';
    case 'Handover':
      return 'text-teal-200 border-teal-500/40 bg-teal-950/40';
    case 'Review':
      return 'text-emerald-200 border-emerald-500/40 bg-emerald-950/40';
    default:
      return 'text-sky-200 border-sky-500/40 bg-sky-950/40';
  }
}

export function SocMessagesTab({ onOpenAlert }: SocMessagesTabProps) {
  const career = useNightwatchStore((s) => s.career);
  const markMessageRead = useNightwatchStore((s) => s.markMessageRead);
  const replyToMessage = useNightwatchStore((s) => s.replyToMessage);

  const [selectedId, setSelectedId] = useState<string>(career.messages[0]?.id ?? '');
  const active =
    career.messages.find((m) => m.id === selectedId) ?? career.messages[0];

  const handleSelect = (msgId: string, wasRead: boolean) => {
    setSelectedId(msgId);
    if (!wasRead) {
      markMessageRead(msgId);
    }
  };

  if (career.messages.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center">
        <Mail className="h-8 w-8 text-slate-600" />
        <h3 className="mt-3 text-sm font-semibold text-slate-200">Inbox Empty</h3>
        <p className="mt-1 max-w-md text-xs text-slate-400">
          Colleague handovers, stakeholder inquiries, and leadership updates will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="grid h-full grid-cols-1 overflow-hidden md:grid-cols-12">
      {/* Message List */}
      <aside className="divide-y divide-slate-800/70 border-b border-teal-900/60 bg-[#070d11] md:col-span-4 md:border-b-0 md:border-r overflow-y-auto">
        {career.messages.map((msg) => {
          const isSelected = active?.id === msg.id;
          return (
            <button
              key={msg.id}
              type="button"
              onClick={() => handleSelect(msg.id, msg.read)}
              className={`w-full px-4 py-3 text-left cursor-pointer ${
                isSelected ? 'bg-teal-950/45' : 'hover:bg-slate-900/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs">
                  {msg.read ? (
                    <MailOpen className="h-3.5 w-3.5 text-slate-500" />
                  ) : (
                    <Mail className="h-3.5 w-3.5 text-amber-300" />
                  )}
                  <span
                    className={`font-medium ${
                      msg.read ? 'text-slate-300' : 'text-amber-200 font-semibold'
                    }`}
                  >
                    {msg.senderName}
                  </span>
                </div>
                <span className="font-mono-tabular text-[11px] text-slate-400">
                  D{msg.day} · {msg.timestamp}
                </span>
              </div>
              <div
                className={`mt-1 truncate text-xs ${
                  msg.read ? 'text-slate-300' : 'text-slate-100 font-semibold'
                }`}
              >
                {msg.subject}
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span
                  className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${categoryBadgeClass(
                    msg.category,
                  )}`}
                >
                  {msg.category}
                </span>
                {msg.repliedChoiceId && (
                  <span className="flex items-center gap-1 text-[10px] text-emerald-300">
                    <CheckCheck className="h-3 w-3" />
                    Replied
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </aside>

      {/* Message Detail */}
      <main className="overflow-y-auto bg-[#081014] p-5 md:col-span-8">
        {active && (
          <div className="space-y-5">
            <div className="border-b border-slate-800 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono-tabular text-teal-300">{active.id}</span>
                  <span
                    className={`rounded border px-2 py-0.5 text-[10px] font-medium ${categoryBadgeClass(
                      active.category,
                    )}`}
                  >
                    {active.category}
                  </span>
                </div>
                <span className="font-mono-tabular text-xs text-slate-400">
                  {formatCalendarDate(active.day)} · {active.timestamp}
                </span>
              </div>

              <h2 className="mt-2 text-lg font-semibold text-slate-100">{active.subject}</h2>
              <div className="mt-1 text-xs text-slate-400">
                From <span className="text-slate-200 font-medium">{active.senderName}</span> (
                {active.senderRole} · {active.senderDepartment})
              </div>
            </div>

            <div className="rounded border border-slate-800 bg-[#0b1318] p-4 text-sm leading-relaxed text-slate-200">
              {active.body}
            </div>

            {active.relatedAlertId && (
              <div className="flex items-center justify-between rounded border border-teal-800/50 bg-teal-950/25 px-4 py-2.5 text-xs">
                <span className="text-slate-300">
                  Referenced Alert:{' '}
                  <span className="font-mono-tabular font-semibold text-teal-300">
                    {active.relatedAlertId}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onOpenAlert(active.relatedAlertId!)}
                  className="rounded border border-teal-500/50 bg-teal-500/15 px-3 py-1 text-xs font-medium text-teal-200 hover:bg-teal-500/25 cursor-pointer"
                >
                  Open Alert
                </button>
              </div>
            )}

            {/* Interactive Reply Options */}
            {active.replyOptions.length > 0 && (
              <section className="space-y-3 border-t border-slate-800 pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  {active.repliedChoiceId ? 'Sent Response' : 'Choose Operational Response'}
                </h3>

                {active.repliedChoiceId ? (
                  (() => {
                    const chosen = active.replyOptions.find(
                      (o) => o.id === active.repliedChoiceId,
                    );
                    return chosen ? (
                      <div className="rounded border border-emerald-500/40 bg-emerald-950/25 p-4 text-xs space-y-1.5">
                        <div className="font-semibold text-emerald-200">{chosen.label}</div>
                        <p className="text-slate-200 leading-relaxed">&ldquo;{chosen.replyBody}&rdquo;</p>
                        <div className="text-[11px] text-emerald-300/90 pt-1">
                          Outcome: {chosen.consequenceSummary}
                        </div>
                      </div>
                    ) : null;
                  })()
                ) : (
                  <div className="space-y-2">
                    {active.replyOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => replyToMessage(active.id, opt.id)}
                        className="w-full rounded border border-slate-700 bg-[#0b1318] p-3.5 text-left transition-colors hover:border-amber-400/60 hover:bg-slate-900/70 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-100">{opt.label}</span>
                          <span className="flex items-center gap-1 text-[11px] text-teal-300 shrink-0">
                            <Send className="h-3 w-3" />
                            Send
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">&ldquo;{opt.replyBody}&rdquo;</p>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
