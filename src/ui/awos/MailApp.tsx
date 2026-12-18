import { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  FileText,
  Inbox,
  Mail,
  PenSquare,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { useNightwatchStore } from '../../game/store';

type MailFolder = 'inbox' | 'sent' | 'drafts' | 'archived';

export function MailApp() {
  const messages = useNightwatchStore((s) => s.career.messages);
  const sentEmails = useNightwatchStore((s) => s.desktop.sentEmails ?? []);
  const mailDrafts = useNightwatchStore((s) => s.desktop.mailDrafts ?? []);
  const archivedMailIds = useNightwatchStore((s) => s.desktop.archivedMailIds ?? []);

  const markMessageRead = useNightwatchStore((s) => s.markMessageRead);
  const replyToMessage = useNightwatchStore((s) => s.replyToMessage);
  const sendDesktopEmail = useNightwatchStore((s) => s.sendDesktopEmail);
  const saveDesktopMailDraft = useNightwatchStore((s) => s.saveDesktopMailDraft);
  const deleteDesktopMailDraft = useNightwatchStore((s) => s.deleteDesktopMailDraft);
  const toggleArchiveMail = useNightwatchStore((s) => s.toggleArchiveMail);
  const openAwosApp = useNightwatchStore((s) => s.openAwosApp);

  const [folder, setFolder] = useState<MailFolder>('inbox');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(messages[0]?.id ?? '');
  const [composing, setComposing] = useState(false);
  const [draftId, setDraftId] = useState<string | undefined>(undefined);
  const [toField, setToField] = useState('');
  const [subjectField, setSubjectField] = useState('');
  const [bodyField, setBodyField] = useState('');
  const [relatedAlertField, setRelatedAlertField] = useState<string | undefined>(undefined);

  const q = search.trim().toLowerCase();

  const inboxItems = useMemo(
    () =>
      messages.filter((m) => {
        if (archivedMailIds.includes(m.id)) return false;
        if (!q) return true;
        return (
          m.subject.toLowerCase().includes(q) ||
          m.senderName.toLowerCase().includes(q) ||
          m.body.toLowerCase().includes(q)
        );
      }),
    [messages, archivedMailIds, q],
  );

  const archivedItems = useMemo(
    () =>
      messages.filter((m) => {
        if (!archivedMailIds.includes(m.id)) return false;
        if (!q) return true;
        return (
          m.subject.toLowerCase().includes(q) ||
          m.senderName.toLowerCase().includes(q)
        );
      }),
    [messages, archivedMailIds, q],
  );

  const filteredSent = useMemo(
    () =>
      sentEmails.filter((e) =>
        !q
          ? true
          : e.subject.toLowerCase().includes(q) ||
            e.to.toLowerCase().includes(q) ||
            e.body.toLowerCase().includes(q),
      ),
    [sentEmails, q],
  );

  const unreadInboxCount = messages.filter(
    (m) => !m.read && !archivedMailIds.includes(m.id),
  ).length;

  const selectedMessage =
    folder === 'inbox'
      ? inboxItems.find((m) => m.id === selectedId) ?? inboxItems[0]
      : folder === 'archived'
        ? archivedItems.find((m) => m.id === selectedId) ?? archivedItems[0]
        : undefined;

  const selectedSent =
    folder === 'sent'
      ? filteredSent.find((e) => e.id === selectedId) ?? filteredSent[0]
      : undefined;

  const startCompose = (preset?: {
    to?: string;
    subject?: string;
    body?: string;
    draftId?: string;
    relatedAlertId?: string;
  }) => {
    setComposing(true);
    setDraftId(preset?.draftId);
    setToField(preset?.to ?? 'elena.park@asterion.local');
    setSubjectField(preset?.subject ?? '');
    setBodyField(preset?.body ?? '');
    setRelatedAlertField(preset?.relatedAlertId);
  };

  return (
    <div className="flex h-full overflow-hidden text-slate-200">
      {/* Left Folders Sidebar */}
      <aside className="flex w-44 shrink-0 flex-col border-r border-slate-800 bg-[#0d141d] p-2.5">
        <button
          type="button"
          onClick={() => startCompose()}
          className="mb-3 flex items-center justify-center gap-1.5 rounded border border-teal-500/40 bg-teal-500/15 px-3 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-500/25 cursor-pointer whitespace-nowrap"
        >
          <PenSquare className="h-3.5 w-3.5" />
          <span>Compose Mail</span>
        </button>

        <nav className="space-y-1 text-xs">
          {(
            [
              { id: 'inbox', label: 'Inbox', icon: Inbox, count: unreadInboxCount },
              { id: 'sent', label: 'Sent', icon: Send, count: sentEmails.length },
              { id: 'drafts', label: 'Drafts', icon: FileText, count: mailDrafts.length },
              { id: 'archived', label: 'Archived', icon: Archive, count: archivedItems.length },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = !composing && folder === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setComposing(false);
                  setFolder(item.id);
                }}
                className={`flex w-full items-center justify-between rounded px-2.5 py-2 text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-800/90 text-slate-100 font-medium'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </span>
                {item.count > 0 && (
                  <span className="font-mono-tabular text-[11px] text-slate-400">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-slate-800 pt-2.5 text-[11px] text-slate-500">
          <div className="font-medium text-slate-400">Asterion Mail</div>
          <div>nightwatch@asterion.local</div>
        </div>
      </aside>

      {/* Message List Column */}
      <div className="flex w-72 shrink-0 flex-col border-r border-slate-800 bg-[#0b1118]">
        <div className="border-b border-slate-800 p-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter mail..."
              className="w-full rounded border border-slate-800 bg-slate-900/90 py-1.5 pl-8 pr-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-slate-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70">
          {(folder === 'inbox' || folder === 'archived') &&
            (folder === 'inbox' ? inboxItems : archivedItems).map((msg) => {
              const isSelected = !composing && selectedMessage?.id === msg.id;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => {
                    setComposing(false);
                    setSelectedId(msg.id);
                    if (!msg.read) markMessageRead(msg.id);
                  }}
                  className={`w-full p-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-800/80'
                      : 'hover:bg-slate-900/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`truncate ${
                        !msg.read ? 'font-semibold text-teal-300' : 'text-slate-400'
                      }`}
                    >
                      {msg.senderName}
                    </span>
                    <span className="font-mono-tabular shrink-0 text-slate-500">
                      D{msg.day} {msg.timestamp}
                    </span>
                  </div>
                  <div
                    className={`mt-1 truncate text-xs ${
                      !msg.read ? 'font-semibold text-slate-100' : 'text-slate-300'
                    }`}
                  >
                    {msg.subject}
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{msg.category}</span>
                    {msg.replyOptions.length > 0 && !msg.repliedChoiceId && (
                      <span className="text-amber-300">Reply needed</span>
                    )}
                  </div>
                </button>
              );
            })}

          {folder === 'sent' &&
            filteredSent.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => {
                  setComposing(false);
                  setSelectedId(e.id);
                }}
                className={`w-full p-3 text-left cursor-pointer ${
                  !composing && selectedSent?.id === e.id
                    ? 'bg-slate-800/80'
                    : 'hover:bg-slate-900/70'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="truncate">To: {e.to}</span>
                  <span className="font-mono-tabular shrink-0 text-slate-500">
                    D{e.day} {e.timestamp}
                  </span>
                </div>
                <div className="mt-1 truncate text-xs font-medium text-slate-200">
                  {e.subject}
                </div>
              </button>
            ))}

          {folder === 'drafts' &&
            mailDrafts.map((d) => (
              <div
                key={d.id}
                className="flex items-start justify-between gap-2 p-3 hover:bg-slate-900/70"
              >
                <button
                  type="button"
                  onClick={() =>
                    startCompose({
                      to: d.to,
                      subject: d.subject,
                      body: d.body,
                      draftId: d.id,
                    })
                  }
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <div className="truncate text-xs font-medium text-amber-200">
                    {d.subject || '(Untitled Draft)'}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-slate-400">
                    To: {d.to || '—'} · Saved {d.updatedAt}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => deleteDesktopMailDraft(d.id)}
                  className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-300 cursor-pointer"
                  title="Delete draft"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}

          {((folder === 'inbox' && inboxItems.length === 0) ||
            (folder === 'archived' && archivedItems.length === 0) ||
            (folder === 'sent' && filteredSent.length === 0) ||
            (folder === 'drafts' && mailDrafts.length === 0)) && (
            <div className="p-6 text-center text-xs text-slate-500">
              No messages in this folder.
            </div>
          )}
        </div>
      </div>

      {/* Right Reading / Compose Pane */}
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-[#0a1017] p-5">
        {composing ? (
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <h3 className="text-sm font-semibold text-slate-100">New Corporate Email</h3>
              <button
                type="button"
                onClick={() => setComposing(false)}
                className="rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">To</label>
              <input
                type="text"
                value={toField}
                onChange={(e) => setToField(e.target.value)}
                placeholder="recipient@asterion.local"
                className="w-full rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Subject</label>
              <input
                type="text"
                value={subjectField}
                onChange={(e) => setSubjectField(e.target.value)}
                placeholder="Subject line"
                className="w-full rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Message</label>
              <textarea
                rows={9}
                value={bodyField}
                onChange={(e) => setBodyField(e.target.value)}
                placeholder="Write a concise update or stakeholder notice..."
                className="w-full rounded border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={!toField.trim() || !subjectField.trim() || !bodyField.trim()}
                onClick={() => {
                  sendDesktopEmail(toField, subjectField, bodyField, draftId, relatedAlertField);
                  setComposing(false);
                  setFolder('sent');
                }}
                className="rounded border border-teal-500/50 bg-teal-500/20 px-4 py-1.5 text-xs font-semibold text-teal-200 hover:bg-teal-500/30 disabled:opacity-40 cursor-pointer"
              >
                Send Email
              </button>
              <button
                type="button"
                onClick={() => {
                  saveDesktopMailDraft(toField, subjectField, bodyField, draftId);
                  setComposing(false);
                  setFolder('drafts');
                }}
                className="rounded border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                Save Draft
              </button>
            </div>
          </div>
        ) : selectedMessage ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="text-[11px] font-medium text-teal-300">
                  {selectedMessage.category}
                </div>
                <h2 className="mt-0.5 text-base font-semibold text-slate-100">
                  {selectedMessage.subject}
                </h2>
                <div className="mt-1 text-xs text-slate-400">
                  From <span className="text-slate-200 font-medium">{selectedMessage.senderName}</span> ·{' '}
                  {selectedMessage.senderRole} ({selectedMessage.senderDepartment})
                </div>
                <div className="mt-0.5 font-mono-tabular text-[11px] text-slate-500">
                  Day {selectedMessage.day} · {selectedMessage.timestamp}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedMessage.relatedAlertId && (
                  <button
                    type="button"
                    onClick={() =>
                      openAwosApp('soc_center', {
                        socTab: 'case_workspace',
                        alertId: selectedMessage.relatedAlertId,
                      })
                    }
                    className="rounded border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                  >
                    Inspect {selectedMessage.relatedAlertId}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    startCompose({
                      to: `${selectedMessage.senderName.toLowerCase().replace(/\s+/g, '.')}@asterion.local`,
                      subject: `Re: ${selectedMessage.subject}`,
                      relatedAlertId: selectedMessage.relatedAlertId,
                    })
                  }
                  className="rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  Reply
                </button>
                <button
                  type="button"
                  onClick={() => toggleArchiveMail(selectedMessage.id)}
                  className="flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  {archivedMailIds.includes(selectedMessage.id) ? (
                    <>
                      <ArchiveRestore className="h-3.5 w-3.5" />
                      <span>Restore</span>
                    </>
                  ) : (
                    <>
                      <Archive className="h-3.5 w-3.5" />
                      <span>Archive</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="whitespace-pre-line text-sm leading-relaxed text-slate-200">
              {selectedMessage.body}
            </div>

            {selectedMessage.replyOptions.length > 0 && (
              <div className="rounded border border-slate-800 bg-[#0d141d] p-4 space-y-2.5">
                <div className="text-xs font-semibold text-slate-300">
                  {selectedMessage.repliedChoiceId
                    ? 'Decision Reply Recorded'
                    : 'Choose Official Response'}
                </div>
                {selectedMessage.repliedChoiceId ? (
                  <div className="text-xs text-emerald-300">
                    {
                      selectedMessage.replyOptions.find(
                        (o) => o.id === selectedMessage.repliedChoiceId,
                      )?.replyBody
                    }
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedMessage.replyOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => replyToMessage(selectedMessage.id, opt.id)}
                        className="w-full rounded border border-slate-700 bg-slate-900/90 p-3 text-left transition-colors hover:border-teal-500/50 hover:bg-slate-800/80 cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-teal-200">{opt.label}</div>
                        <div className="mt-1 text-[11px] text-slate-400">{opt.replyBody}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : selectedSent ? (
          <div className="space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <div className="text-[11px] text-teal-300">Sent Mail</div>
              <h2 className="mt-0.5 text-base font-semibold text-slate-100">
                {selectedSent.subject}
              </h2>
              <div className="mt-1 text-xs text-slate-400">
                To: <span className="text-slate-200">{selectedSent.to}</span> · Day {selectedSent.day}{' '}
                {selectedSent.timestamp}
              </div>
            </div>
            <div className="whitespace-pre-line text-sm leading-relaxed text-slate-200">
              {selectedSent.body}
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-slate-500">
            <Mail className="mb-2 h-8 w-8 opacity-40" />
            <div className="text-xs">Select a message to read or compose a new email.</div>
          </div>
        )}
      </div>
    </div>
  );
}
