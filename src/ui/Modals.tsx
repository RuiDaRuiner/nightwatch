import { useEffect, useState } from 'react';
import { X, Download, Upload, Trash2 } from 'lucide-react';
import { OfficeAudioEngine } from '../game/audio/audioEngine';
import { formatNpcActivityLabel } from '../game/npc/npcSimulation';
import { useNightwatchStore } from '../game/store';
import { formatCalendarDate, formatClockTime } from '../game/time/clock';
import { formatWeatherLabel } from '../game/weather/weatherSimulation';
import { SaveSlotMetadata } from '../game/types';
import {
  deleteSaveSlot,
  listSaveSlots,
  loadGameFromSlot,
  parseImportedSave,
  saveGameToSlot,
  serializeSaveForExport,
} from '../persistence/saveSystem';

interface ModalProps {
  audioEngine: OfficeAudioEngine;
}

export function PauseModal({ audioEngine }: ModalProps) {
  const phase = useNightwatchStore((s) => s.phase);
  const activeModal = useNightwatchStore((s) => s.activeModal);
  const setPhase = useNightwatchStore((s) => s.setPhase);
  const setActiveModal = useNightwatchStore((s) => s.setActiveModal);

  if (phase !== 'paused' || activeModal !== 'none') return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#04060a]/80 p-4">
      <div className="w-full max-w-sm rounded border border-slate-700 bg-[#0b1018] p-6 shadow-2xl">
        <h2 className="font-display text-2xl font-bold tracking-wide text-slate-100">
          Shift Paused
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Simulation clock and office routines are suspended.
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => {
              audioEngine.play('click');
              setPhase('playing');
            }}
            className="w-full rounded bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            Resume Shift
          </button>
          <button
            type="button"
            onClick={() => {
              audioEngine.play('click');
              setActiveModal('saves');
            }}
            className="w-full rounded border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            Save / Load Shift
          </button>
          <button
            type="button"
            onClick={() => {
              audioEngine.play('click');
              setActiveModal('settings');
            }}
            className="w-full rounded border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            Graphics & Audio Settings
          </button>
          <button
            type="button"
            onClick={() => {
              audioEngine.play('click');
              setPhase('title');
            }}
            className="w-full rounded border border-slate-800 bg-[#090d14] px-4 py-2 text-sm font-medium text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            Return to Title Screen
          </button>
        </div>
      </div>
    </div>
  );
}

export function SettingsModal({ audioEngine }: ModalProps) {
  const activeModal = useNightwatchStore((s) => s.activeModal);
  const settings = useNightwatchStore((s) => s.settings);
  const updateSettings = useNightwatchStore((s) => s.updateSettings);
  const setActiveModal = useNightwatchStore((s) => s.setActiveModal);

  if (activeModal !== 'settings') return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060a]/85 p-4">
      <div className="w-full max-w-lg rounded border border-slate-700 bg-[#0b1018] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="font-display text-2xl font-bold tracking-wide text-slate-100">
            Graphics & Audio Settings
          </h2>
          <button
            type="button"
            aria-label="Close Settings"
            onClick={() => {
              audioEngine.play('click');
              setActiveModal('none');
            }}
            className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-5 text-sm">
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Display & Performance
            </h3>

            <div className="flex items-center justify-between">
              <span className="text-slate-300">Render Scale</span>
              <div className="flex gap-1">
                {([0.5, 0.75, 1] as const).map((scale) => (
                  <button
                    key={scale}
                    type="button"
                    onClick={() =>
                      updateSettings((p) => ({
                        ...p,
                        graphics: { ...p.graphics, renderScale: scale },
                      }))
                    }
                    className={`rounded px-2.5 py-1 text-xs font-mono-tabular cursor-pointer ${
                      settings.graphics.renderScale === scale
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {Math.round(scale * 100)}%
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-300">Frame Rate Cap</span>
              <div className="flex gap-1">
                {([30, 60, 0] as const).map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    onClick={() =>
                      updateSettings((p) => ({
                        ...p,
                        graphics: { ...p.graphics, fpsCap: cap },
                      }))
                    }
                    className={`rounded px-2.5 py-1 text-xs font-mono-tabular cursor-pointer ${
                      settings.graphics.fpsCap === cap
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {cap === 0 ? 'Uncapped' : `${cap} FPS`}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300">Retro Pixelation Filter</span>
              <input
                type="checkbox"
                checked={settings.graphics.retroPixelation}
                onChange={(e) =>
                  updateSettings((p) => ({
                    ...p,
                    graphics: { ...p.graphics, retroPixelation: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-amber-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300">CRT Scanline Overlay</span>
              <input
                type="checkbox"
                checked={settings.graphics.crtScanlines}
                onChange={(e) =>
                  updateSettings((p) => ({
                    ...p,
                    graphics: { ...p.graphics, crtScanlines: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-amber-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300">Dynamic Shadows</span>
              <input
                type="checkbox"
                checked={settings.graphics.shadowsEnabled}
                onChange={(e) =>
                  updateSettings((p) => ({
                    ...p,
                    graphics: { ...p.graphics, shadowsEnabled: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-amber-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300">Reduced Motion & Flicker</span>
              <input
                type="checkbox"
                checked={settings.graphics.reducedMotion}
                onChange={(e) =>
                  updateSettings((p) => ({
                    ...p,
                    graphics: { ...p.graphics, reducedMotion: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-amber-500"
              />
            </label>
          </div>

          <div className="space-y-3 border-t border-slate-800 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Audio & Reminders
            </h3>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300">Mute All Audio</span>
              <input
                type="checkbox"
                checked={settings.audio.muted}
                onChange={(e) =>
                  updateSettings((p) => ({
                    ...p,
                    audio: { ...p.audio, muted: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-amber-500"
              />
            </label>

            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-300">Master Volume</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.audio.masterVolume}
                onChange={(e) =>
                  updateSettings((p) => ({
                    ...p,
                    audio: { ...p.audio, masterVolume: Number(e.target.value) },
                  }))
                }
                className="w-40 accent-amber-500"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-300">Office Ambience</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.audio.ambienceVolume}
                onChange={(e) =>
                  updateSettings((p) => ({
                    ...p,
                    audio: { ...p.audio, ambienceVolume: Number(e.target.value) },
                  }))
                }
                className="w-40 accent-amber-500"
              />
            </div>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300">Show Need Reminders</span>
              <input
                type="checkbox"
                checked={settings.needReminders}
                onChange={(e) =>
                  updateSettings((p) => ({
                    ...p,
                    needReminders: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-amber-500"
              />
            </label>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => setActiveModal('none')}
            className="rounded bg-amber-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export function SaveLoadModal({ audioEngine }: ModalProps) {
  const activeModal = useNightwatchStore((s) => s.activeModal);
  const setActiveModal = useNightwatchStore((s) => s.setActiveModal);
  const buildSaveSnapshot = useNightwatchStore((s) => s.buildSaveSnapshot);
  const applyLoadedSave = useNightwatchStore((s) => s.applyLoadedSave);
  const showFeedback = useNightwatchStore((s) => s.showFeedback);

  const [slots, setSlots] = useState<SaveSlotMetadata[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const refresh = async () => {
    const list = await listSaveSlots();
    setSlots(list);
  };

  useEffect(() => {
    if (activeModal === 'saves') {
      setErrorMsg(null);
      setConfirmDeleteId(null);
      void refresh();
    }
  }, [activeModal]);

  if (activeModal !== 'saves') return null;

  const fixedSlots = [
    { id: 'slot_1', label: 'Shift Slot 1' },
    { id: 'slot_2', label: 'Shift Slot 2' },
    { id: 'slot_3', label: 'Shift Slot 3' },
  ];

  const handleSave = async (slotId: string, label: string) => {
    audioEngine.play('click');
    const snap = buildSaveSnapshot(slotId, label);
    await saveGameToSlot(snap);
    await refresh();
    showFeedback(`Saved progress to ${label}.`, 'positive');
  };

  const handleLoad = async (slotId: string) => {
    audioEngine.play('click');
    const loaded = await loadGameFromSlot(slotId);
    if (!loaded) {
      setErrorMsg('Could not read save slot.');
      return;
    }
    applyLoadedSave(loaded);
  };

  const handleExport = async (slotId: string) => {
    const loaded = await loadGameFromSlot(slotId);
    if (!loaded) return;
    const blob = new Blob([serializeSaveForExport(loaded)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nightwatch-${slotId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedSave(text);
      imported.slotId = 'slot_1';
      await saveGameToSlot(imported);
      await refresh();
      showFeedback('Imported save file into Shift Slot 1.', 'positive');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid save JSON file.');
    }
  };

  const autosaveMeta = slots.find((s) => s.slotId === 'autosave');

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060a]/85 p-4">
      <div className="w-full max-w-xl rounded border border-slate-700 bg-[#0b1018] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="font-display text-2xl font-bold tracking-wide text-slate-100">
            Local Shift Saves (IndexedDB)
          </h2>
          <button
            type="button"
            aria-label="Close Saves"
            onClick={() => setActiveModal('none')}
            className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="mt-3 rounded border border-rose-500/40 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        <div className="mt-4 space-y-3">
          {autosaveMeta && (
            <div className="flex items-center justify-between rounded border border-slate-700/80 bg-[#0f1622] px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-emerald-300">Autosave</div>
                <div className="text-xs text-slate-400">
                  {autosaveMeta.playerName} · {formatCalendarDate(autosaveMeta.day)} ·{' '}
                  <span className="font-mono-tabular">
                    {formatClockTime(autosaveMeta.minuteOfDay)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleLoad('autosave')}
                className="rounded border border-emerald-500/50 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
              >
                Load
              </button>
            </div>
          )}

          {fixedSlots.map((slot) => {
            const meta = slots.find((s) => s.slotId === slot.id);
            return (
              <div
                key={slot.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded border border-slate-800 bg-[#0d131d] px-4 py-3"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-100">{slot.label}</div>
                  <div className="text-xs text-slate-400">
                    {meta
                      ? `${meta.playerName} · ${formatCalendarDate(meta.day)} · ${formatClockTime(meta.minuteOfDay)}`
                      : 'Empty slot'}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSave(slot.id, slot.label)}
                    className="rounded bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
                  >
                    Save
                  </button>
                  {meta && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleLoad(slot.id)}
                        className="rounded border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        title="Export Save JSON"
                        aria-label={`Export ${slot.label}`}
                        onClick={() => handleExport(slot.id)}
                        className="rounded border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                      {confirmDeleteId === slot.id ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteSaveSlot(slot.id);
                            setConfirmDeleteId(null);
                            await refresh();
                          }}
                          className="rounded bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white cursor-pointer"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          title="Delete Save"
                          aria-label={`Delete ${slot.label}`}
                          onClick={() => setConfirmDeleteId(slot.id)}
                          className="rounded border border-slate-700 p-1.5 text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
          <label className="flex items-center gap-2 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer">
            <Upload className="h-3.5 w-3.5" />
            <span>Import Save JSON</span>
            <input
              type="file"
              accept="application/json"
              onChange={handleImport}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={() => setActiveModal('none')}
            className="rounded bg-slate-800 px-4 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function WhiteboardModal() {
  const activeModal = useNightwatchStore((s) => s.activeModal);
  const setActiveModal = useNightwatchStore((s) => s.setActiveModal);

  if (activeModal !== 'whiteboard') return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060a]/80 p-4">
      <div className="w-full max-w-md rounded border border-slate-600 bg-[#0d141e] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="font-display text-xl font-bold tracking-wide text-slate-100">
            SOC Floor Shift Briefing Board
          </h2>
          <button
            type="button"
            aria-label="Close Briefing Board"
            onClick={() => setActiveModal('none')}
            className="rounded p-1.5 text-slate-400 hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
          <li>1. Workstation #01 is assigned to you for tonight&apos;s shift.</li>
          <li>2. Marcus Vance (Desk #02) and Elena Park (Lead Desk #03) cover evening-to-night handover.</li>
          <li>3. Pantry coffee, herbal tea kettle, chilled water, and snacks are stocked east of the corridor.</li>
          <li>4. West Wing houses the Briefing Room, Lobby Security Desk, and Server Vault racks.</li>
          <li>5. Scheduled VPN failover window (#CHG-219) runs until 01:30 UTC — verify before escalating.</li>
        </ul>
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => setActiveModal('none')}
            className="rounded bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            Close [Esc]
          </button>
        </div>
      </div>
    </div>
  );
}

export function ShiftRosterModal() {
  const activeModal = useNightwatchStore((s) => s.activeModal);
  const setActiveModal = useNightwatchStore((s) => s.setActiveModal);
  const npcs = useNightwatchStore((s) => s.npcs);
  const clock = useNightwatchStore((s) => s.clock);
  const weather = useNightwatchStore((s) => s.weather);

  if (activeModal !== 'roster') return null;

  const weatherLabel = formatWeatherLabel(weather.condition, clock.minuteOfDay);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060a]/85 p-4">
      <div
        data-testid="shift-roster-modal"
        className="w-full max-w-2xl rounded border border-slate-700 bg-[#0b1018] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-slate-100">
              Asterion Operations Roster & Facility Status
            </h2>
            <p className="text-xs text-slate-400">
              {formatCalendarDate(clock.day)} · {formatClockTime(clock.minuteOfDay)} · Exterior: {weatherLabel} ({weather.temperatureC}°C)
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Roster"
            onClick={() => setActiveModal('none')}
            className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 divide-y divide-slate-800 rounded border border-slate-800 bg-[#090e15]">
          {npcs.map((npc) => (
            <div
              key={npc.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
            >
              <div>
                <div className="font-semibold text-slate-100">
                  {npc.name}{' '}
                  <span className="font-normal text-slate-400">· {npc.role}</span>
                </div>
                <div className="mt-0.5 text-slate-400">
                  Shift{' '}
                  <span className="font-mono-tabular text-slate-300">
                    {formatClockTime(npc.shiftStartMinute)}–{formatClockTime(npc.shiftEndMinute)}
                  </span>{' '}
                  · {npc.department} · Trust{' '}
                  <span className="font-mono-tabular text-amber-300">{npc.trust}</span>
                </div>
              </div>

              <div className="text-right">
                <div
                  className={`font-medium ${
                    npc.onDuty ? 'text-emerald-300' : 'text-slate-500'
                  }`}
                >
                  {npc.onDuty ? formatNpcActivityLabel(npc) : 'Off Duty'}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">{npc.deskLabel}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded border border-slate-800 bg-[#090e15] px-4 py-3 text-xs text-slate-300">
          <div className="font-semibold text-slate-200">West Wing & Access Notes</div>
          <p className="mt-1 text-slate-400">
            Lobby card reader active for scheduled shift arrivals and departures. Server &amp; Evidence Vault racks operating at 19.4°C; Devon Reyes scheduled at 22:05 for #CHG-219 failover checks.
          </p>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => setActiveModal('none')}
            className="rounded bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            Close [Esc]
          </button>
        </div>
      </div>
    </div>
  );
}
