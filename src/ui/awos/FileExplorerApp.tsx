import { useMemo, useState } from 'react';
import { FilePlus2, FileText, Folder, Search } from 'lucide-react';
import { VirtualFolderPath } from '../../game/desktop/types';
import { useNightwatchStore } from '../../game/store';

const FOLDERS: readonly VirtualFolderPath[] = [
  '/Runbooks',
  '/Incident-Reports',
  '/Handovers',
  '/Archive-Notes',
];

export function FileExplorerApp() {
  const files = useNightwatchStore((s) => s.desktop.files);
  const createArchiveNoteFile = useNightwatchStore((s) => s.createArchiveNoteFile);

  const [activeFolder, setActiveFolder] = useState<'ALL' | VirtualFolderPath>('/Runbooks');
  const [search, setSearch] = useState('');
  const [selectedFileId, setSelectedFileId] = useState<string>(files[0]?.id ?? '');
  const [creatingNote, setCreatingNote] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');

  const visibleFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return files.filter((f) => {
      if (activeFolder !== 'ALL' && f.folder !== activeFolder) return false;
      if (!q) return true;
      return (
        f.filename.toLowerCase().includes(q) ||
        f.title.toLowerCase().includes(q) ||
        f.content.toLowerCase().includes(q)
      );
    });
  }, [files, activeFolder, search]);

  const selected = visibleFiles.find((f) => f.id === selectedFileId) ?? visibleFiles[0];

  return (
    <div className="flex h-full overflow-hidden text-slate-200">
      {/* Folders Sidebar */}
      <aside className="flex w-48 shrink-0 flex-col border-r border-slate-800 bg-[#0d141d] p-2.5">
        <button
          type="button"
          onClick={() => {
            setCreatingNote(true);
            setActiveFolder('/Archive-Notes');
          }}
          className="mb-3 flex items-center justify-center gap-1.5 rounded border border-teal-500/40 bg-teal-500/15 px-3 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-500/25 cursor-pointer"
        >
          <FilePlus2 className="h-3.5 w-3.5" />
          <span>New Desk Note</span>
        </button>

        <div className="space-y-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setCreatingNote(false);
              setActiveFolder('ALL');
            }}
            className={`flex w-full items-center justify-between rounded px-2.5 py-2 text-left cursor-pointer ${
              activeFolder === 'ALL'
                ? 'bg-slate-800 text-slate-100 font-medium'
                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
            }`}
          >
            <span>All Documents</span>
            <span className="font-mono-tabular text-[11px] text-slate-500">{files.length}</span>
          </button>

          {FOLDERS.map((folder) => {
            const count = files.filter((f) => f.folder === folder).length;
            const active = activeFolder === folder;
            return (
              <button
                key={folder}
                type="button"
                onClick={() => {
                  setCreatingNote(false);
                  setActiveFolder(folder);
                }}
                className={`flex w-full items-center justify-between rounded px-2.5 py-2 text-left cursor-pointer ${
                  active
                    ? 'bg-slate-800 text-slate-100 font-medium'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Folder className="h-3.5 w-3.5 shrink-0 text-amber-300/80" />
                  <span className="truncate">{folder.slice(1)}</span>
                </span>
                <span className="font-mono-tabular text-[11px] text-slate-500">{count}</span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* File List */}
      <div className="flex w-72 shrink-0 flex-col border-r border-slate-800 bg-[#0b1118]">
        <div className="border-b border-slate-800 p-2.5 space-y-2">
          <div className="font-mono-tabular text-[11px] text-slate-400 truncate">
            AWOS://Asterion-Docs{activeFolder === 'ALL' ? '' : activeFolder}
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search documents..."
              className="w-full rounded border border-slate-800 bg-slate-900 py-1.5 pl-8 pr-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-slate-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70">
          {visibleFiles.map((file) => {
            const active = !creatingNote && selected?.id === file.id;
            return (
              <button
                key={file.id}
                type="button"
                onClick={() => {
                  setCreatingNote(false);
                  setSelectedFileId(file.id);
                }}
                className={`w-full p-3 text-left transition-colors cursor-pointer ${
                  active ? 'bg-slate-800/80' : 'hover:bg-slate-900/60'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-medium text-teal-300">
                  <FileText className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate font-mono-tabular">{file.filename}</span>
                </div>
                <div className="mt-1 truncate text-xs text-slate-200">{file.title}</div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  {file.folder} · D{file.createdDay} {file.createdTimestamp}
                </div>
              </button>
            );
          })}
          {visibleFiles.length === 0 && (
            <div className="p-6 text-center text-xs text-slate-500">
              No files match this view.
            </div>
          )}
        </div>
      </div>

      {/* Preview / New Note Pane */}
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-[#0a1017] p-5">
        {creatingNote ? (
          <div className="max-w-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <h3 className="text-sm font-semibold text-slate-100">
                Save Desk Note to /Archive-Notes
              </h3>
              <button
                type="button"
                onClick={() => setCreatingNote(false)}
                className="rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Document Title</label>
              <input
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="e.g., VPN Gateway Baseline Observations"
                className="w-full rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Notes</label>
              <textarea
                rows={10}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Record shift observations, asset dependencies, or personal investigation notes..."
                className="w-full rounded border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <button
              type="button"
              disabled={!noteTitle.trim() || !noteBody.trim()}
              onClick={() => {
                createArchiveNoteFile(noteTitle, noteBody);
                setNoteTitle('');
                setNoteBody('');
                setCreatingNote(false);
              }}
              className="rounded border border-teal-500/50 bg-teal-500/20 px-4 py-1.5 text-xs font-semibold text-teal-200 hover:bg-teal-500/30 disabled:opacity-40 cursor-pointer"
            >
              Save to /Archive-Notes
            </button>
          </div>
        ) : selected ? (
          <div className="space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <div className="font-mono-tabular text-[11px] text-teal-300">
                {selected.folder}/{selected.filename}
              </div>
              <h2 className="mt-1 text-base font-semibold text-slate-100">{selected.title}</h2>
              <div className="mt-1 text-xs text-slate-400">
                Author: <span className="text-slate-200">{selected.author}</span> · Day{' '}
                {selected.createdDay} {selected.createdTimestamp}
                {selected.shiftIndex ? ` · Shift #${selected.shiftIndex}` : ''}
              </div>
            </div>
            <pre className="whitespace-pre-wrap rounded border border-slate-800 bg-[#0d141d] p-4 font-sans text-sm leading-relaxed text-slate-200">
              {selected.content}
            </pre>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-slate-500">
            <FileText className="mb-2 h-8 w-8 opacity-40" />
            <div className="text-xs">Select a file to read its contents.</div>
          </div>
        )}
      </div>
    </div>
  );
}
