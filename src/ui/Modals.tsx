import { useEffect, useState } from 'react';
import { X, Download, Upload, Trash2, BookOpen, Archive, ScrollText } from 'lucide-react';
import {
  NPC_STORY_BEATS,
} from '../game/atmosphere/atmosphereSimulation';
import { OfficeAudioEngine } from '../game/audio/audioEngine';
import { DynamicEventCategory } from '../game/events/types';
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
      <div className="awos-window-enter w-full max-w-sm rounded border border-slate-700/80 bg-[#0b121e] p-6 shadow-2xl">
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
            className="w-full rounded bg-teal-500 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-teal-400 cursor-pointer"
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
            Graphics, Audio &amp; Accessibility
          </button>
          <button
            type="button"
            onClick={() => {
              audioEngine.play('click');
              setActiveModal('manual');
            }}
            className="w-full rounded border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            Operations Field Manual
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
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded border border-slate-700 bg-[#0b1018] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="font-display text-2xl font-bold tracking-wide text-slate-100">
            Graphics, Audio &amp; Accessibility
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
              <span className="text-slate-300">Reduced Motion &amp; Flicker</span>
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

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300">Camera Motion &amp; Head-Bob</span>
              <input
                type="checkbox"
                checked={settings.graphics.cameraShake}
                disabled={settings.graphics.reducedMotion}
                onChange={(e) =>
                  updateSettings((p) => ({
                    ...p,
                    graphics: { ...p.graphics, cameraShake: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-amber-500 disabled:opacity-50"
              />
            </label>
          </div>

          <div className="space-y-3 border-t border-slate-800 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Adaptive Audio &amp; World Events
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
              <span className="text-slate-300">Music &amp; Adaptive Score</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.audio.musicVolume}
                onChange={(e) =>
                  updateSettings((p) => ({
                    ...p,
                    audio: { ...p.audio, musicVolume: Number(e.target.value) },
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

            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-300">Sound Effects Volume</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.audio.sfxVolume}
                onChange={(e) =>
                  updateSettings((p) => ({
                    ...p,
                    audio: { ...p.audio, sfxVolume: Number(e.target.value) },
                  }))
                }
                className="w-40 accent-amber-500"
              />
            </div>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300">Adaptive Audio Director</span>
              <input
                type="checkbox"
                checked={settings.audio.adaptiveAudioEnabled}
                onChange={(e) =>
                  updateSettings((p) => ({
                    ...p,
                    audio: { ...p.audio, adaptiveAudioEnabled: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-amber-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300">Environmental Spatial Audio</span>
              <input
                type="checkbox"
                checked={settings.audio.environmentalAudioEnabled}
                onChange={(e) =>
                  updateSettings((p) => ({
                    ...p,
                    audio: { ...p.audio, environmentalAudioEnabled: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-amber-500"
              />
            </label>

            <div className="rounded border border-slate-800 bg-[#090e15] p-3 space-y-2.5">
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <div className="text-slate-200 font-medium">Rare Paranormal Events</div>
                  <div className="text-[11px] text-slate-400">
                    Optional mystery &amp; horror encounters. Disabling keeps all normal office, NPC, environmental, and SOC events active.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.audio.paranormalEventsEnabled}
                  onChange={(e) =>
                    updateSettings((p) => ({
                      ...p,
                      audio: { ...p.audio, paranormalEventsEnabled: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 shrink-0 accent-amber-500"
                />
              </label>

              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-slate-300">Horror Audio Intensity</span>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    disabled={!settings.audio.paranormalEventsEnabled}
                    value={settings.audio.horrorIntensity}
                    onChange={(e) =>
                      updateSettings((p) => ({
                        ...p,
                        audio: { ...p.audio, horrorIntensity: Number(e.target.value) },
                      }))
                    }
                    className="w-32 accent-amber-500 disabled:opacity-40"
                  />
                  <span className="w-9 text-right font-mono-tabular text-xs text-slate-400">
                    {Math.round(settings.audio.horrorIntensity * 100)}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-800 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Accessibility &amp; Comfort
            </h3>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300">High-Contrast HUD Borders</span>
              <input
                type="checkbox"
                checked={settings.highContrastHud}
                onChange={(e) =>
                  updateSettings((p) => ({
                    ...p,
                    highContrastHud: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-amber-500"
              />
            </label>

            <div className="flex items-center justify-between">
              <span className="text-slate-300">UI Text Scale</span>
              <div className="flex gap-1">
                {(['normal', 'large'] as const).map((scale) => (
                  <button
                    key={scale}
                    type="button"
                    onClick={() =>
                      updateSettings((p) => ({
                        ...p,
                        uiTextScale: scale,
                      }))
                    }
                    className={`rounded px-2.5 py-1 text-xs capitalize cursor-pointer ${
                      settings.uiTextScale === scale
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {scale}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300">Ambient Audio &amp; Weather Captions</span>
              <input
                type="checkbox"
                checked={settings.ambientAudioCaptions}
                onChange={(e) =>
                  updateSettings((p) => ({
                    ...p,
                    ambientAudioCaptions: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-amber-500"
              />
            </label>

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
  const career = useNightwatchStore((s) => s.career);
  const operations = useNightwatchStore((s) => s.operations);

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
          {npcs.map((npc) => {
            const opsProfile = operations.teamProfiles.find((p) => p.npcId === npc.id);
            return (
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
                    {opsProfile && (
                      <>
                        {' '}
                        · Load{' '}
                        <span className="font-mono-tabular text-slate-200">
                          {opsProfile.workload}%
                        </span>{' '}
                        · Morale{' '}
                        <span className="font-mono-tabular text-emerald-300">
                          {opsProfile.morale}%
                        </span>
                      </>
                    )}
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
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded border border-slate-800 bg-[#090e15] px-4 py-3 text-xs text-slate-300">
            <div className="font-semibold text-slate-200">West Wing & Access Notes</div>
            <p className="mt-1 text-slate-400">
              Lobby card reader active for shift arrivals. Server &amp; Evidence Vault racks at 19.4°C; Devon scheduled at 22:05 for #CHG-219.
            </p>
          </div>
          <div className="rounded border border-slate-800 bg-[#090e15] px-4 py-3 text-xs text-slate-300">
            <div className="font-semibold text-slate-200">Department Trust & Posture</div>
            <p className="mt-1 text-slate-400">
              Posture <span className="font-mono-tabular text-teal-300">{career.company.securityPosture}/100</span> · SOC{' '}
              <span className="font-mono-tabular text-slate-200">{career.reputation.socColleagues}</span> · IT Ops{' '}
              <span className="font-mono-tabular text-slate-200">{career.reputation.itOperations}</span> · Business{' '}
              <span className="font-mono-tabular text-slate-200">{career.reputation.businessUnits}</span>
            </p>
          </div>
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

export function ArchiveModal() {
  const activeModal = useNightwatchStore((s) => s.activeModal);
  const setActiveModal = useNightwatchStore((s) => s.setActiveModal);
  const atmosphere = useNightwatchStore((s) => s.atmosphere);
  const npcs = useNightwatchStore((s) => s.npcs);
  const toggleOptionalMystery = useNightwatchStore((s) => s.toggleOptionalMystery);

  if (activeModal !== 'archive') return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060a]/85 p-4">
      <div
        data-testid="archive-modal"
        className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded border border-slate-700 bg-[#0b1018] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <Archive className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="font-display text-2xl font-bold tracking-wide text-slate-100">
                Operations Archive, Night Log &amp; Colleague Stories
              </h2>
              <p className="text-xs text-slate-400">
                East Wing Archive Lounge records, overnight facility cues, and optional historical notes.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Archive"
            onClick={() => setActiveModal('none')}
            className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Night Atmosphere Event Log */}
          <div className="rounded border border-slate-800 bg-[#090e15] p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Overnight Atmosphere Log ({atmosphere.eventLog.length} logged)
            </h3>
            <div className="mt-2.5 space-y-2 max-h-56 overflow-y-auto pr-1">
              {atmosphere.eventLog.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No overnight ambient events logged yet. Listen across the shift as HVAC cycles and harbor weather unfold.
                </p>
              ) : (
                atmosphere.eventLog.map((entry) => (
                  <div key={`${entry.id}-${entry.day}-${entry.timestamp}`} className="rounded border border-slate-800/80 bg-[#0c121b] p-2.5 text-xs">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-mono-tabular text-amber-300">
                        Day {entry.day} · {entry.timestamp}
                      </span>
                      <span>{entry.category}</span>
                    </div>
                    <div className="mt-0.5 font-semibold text-slate-100">{entry.title}</div>
                    <p className="mt-0.5 text-slate-400 leading-relaxed">{entry.description}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* NPC Stories Journal */}
          <div className="rounded border border-slate-800 bg-[#090e15] p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
              Colleague Stories ({atmosphere.completedStoryIds.length}/{NPC_STORY_BEATS.length} Heard)
            </h3>
            <div className="mt-2.5 space-y-2 max-h-56 overflow-y-auto pr-1">
              {NPC_STORY_BEATS.map((beat) => {
                const npc = npcs.find((n) => n.id === beat.npcId);
                const heard = atmosphere.completedStoryIds.includes(beat.id);
                const eligible = (npc?.trust ?? 0) >= beat.minTrust;
                return (
                  <div
                    key={beat.id}
                    className={`rounded border p-2.5 text-xs ${
                      heard
                        ? 'border-emerald-500/35 bg-emerald-950/20'
                        : 'border-slate-800/80 bg-[#0c121b]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-100">
                        {npc?.name ?? beat.npcId} — {beat.title}
                      </span>
                      <span className="text-[11px] font-mono-tabular text-slate-400">
                        {heard ? 'Recorded' : eligible ? 'Ready in Talk' : `Trust ${beat.minTrust}+`}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-400">
                      {heard ? beat.storyText : `Check in with ${npc?.name ?? 'colleague'} in person to hear this story.`}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Optional Mystery Thread */}
        <div className="mt-4 rounded border border-slate-800 bg-[#090e15] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                Optional Mystery Thread — Meridian-04 Legacy Audit
              </h3>
              <p className="text-[11px] text-slate-400">
                Strictly optional lore thread spanning the Archive Lounge, Server Vault Terminal, and Executive Suite Console.
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={atmosphere.optionalMysteryEnabled}
                onChange={(e) => toggleOptionalMystery(e.target.checked)}
                className="h-4 w-4 accent-sky-400"
              />
              <span>Enable Optional Mystery</span>
            </label>
          </div>

          {atmosphere.optionalMysteryEnabled ? (
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {atmosphere.mysteryClues.map((clue) => (
                <div
                  key={clue.id}
                  className={`rounded border p-3 text-xs ${
                    clue.discovered
                      ? 'border-sky-500/40 bg-sky-950/20'
                      : 'border-slate-800 bg-[#0c121b]'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono-tabular text-[11px]">
                    <span className="text-sky-300 font-semibold">{clue.code}</span>
                    <span className="text-slate-400">{clue.discovered ? `Day ${clue.discoveredDay}` : 'Undiscovered'}</span>
                  </div>
                  <div className="mt-1 font-semibold text-slate-100">
                    {clue.discovered ? clue.title : clue.sourceLabel}
                  </div>
                  <p className="mt-1 text-slate-400 leading-relaxed">
                    {clue.discovered
                      ? clue.summary
                      : `Inspect the ${clue.sourceLabel} during a shift to uncover this optional ledger note.`}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-500">
              Optional mystery clues are hidden. Re-enable anytime if you want to explore the 1994 Meridian-04 archive records.
            </p>
          )}

          {atmosphere.mysteryResolved && (
            <div className="mt-3 rounded border border-emerald-500/40 bg-emerald-950/25 px-3 py-2 text-xs text-emerald-200">
              Meridian-04 Legacy Audit Complete: All three archive records correlated with zero security impact to Asterion production.
            </div>
          )}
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

export function FieldManualModal() {
  const activeModal = useNightwatchStore((s) => s.activeModal);
  const setActiveModal = useNightwatchStore((s) => s.setActiveModal);

  if (activeModal !== 'manual') return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060a]/85 p-4">
      <div
        data-testid="field-manual-modal"
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded border border-slate-700 bg-[#0b1018] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-2xl font-bold tracking-wide text-slate-100">
              NIGHTWATCH Operations Field Manual
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close Field Manual"
            onClick={() => setActiveModal('none')}
            className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs leading-relaxed text-slate-300">
          <section className="rounded border border-slate-800 bg-[#090e15] p-3.5">
            <h3 className="font-semibold uppercase tracking-wider text-amber-300">
              1. Office Navigation &amp; Controls
            </h3>
            <p className="mt-1 text-slate-300">
              Use <span className="font-mono-tabular text-slate-100">WASD</span> or Arrow keys to walk across all seven office areas (SOC Floor, North Corridor, Pantry, Server Vault, Briefing &amp; Lobby Wing, Executive Suite, and Operations Archive Lounge). Hold <span className="font-mono-tabular text-slate-100">Shift</span> to walk briskly, press <span className="font-mono-tabular text-slate-100">E</span> to interact with stations or colleagues, <span className="font-mono-tabular text-slate-100">1–3</span> for dialogue replies, <span className="font-mono-tabular text-slate-100">M</span> to mute audio, and <span className="font-mono-tabular text-slate-100">Esc</span> to stand up or pause.
            </p>
          </section>

          <section className="rounded border border-slate-800 bg-[#090e15] p-3.5">
            <h3 className="font-semibold uppercase tracking-wider text-emerald-300">
              2. Daily Rhythm &amp; Needs
            </h3>
            <p className="mt-1 text-slate-300">
              Balance Energy, Focus, Thirst, Hunger, Bladder, and Stress at the East Pantry (coffee, herbal tea, water dispenser, snack cooler), North Corridor Restroom, and SOC Lounge Sofa. Over-reliance on coffee adds diminishing focus returns and mild jitter stress — herbal tea and short sofa breaks keep late-night shifts steady.
            </p>
          </section>

          <section className="rounded border border-slate-800 bg-[#090e15] p-3.5">
            <h3 className="font-semibold uppercase tracking-wider text-sky-300">
              3. Defensive SOC Workflow &amp; Career Progression
            </h3>
            <p className="mt-1 text-slate-300">
              Sit at Workstation #01 to inspect raw telemetry events, pin forensic evidence, record investigation hypotheses, correlate multi-stage threats into Incidents, and check Asset Registry criticality &amp; change tickets (like #CHG-219) before isolating shared infrastructure. Complete shift handovers, performance evaluations, specialist tracks, projects, and executive governance charters to rise from Junior SOC Analyst to Director of Cybersecurity.
            </p>
          </section>

          <section className="rounded border border-slate-800 bg-[#090e15] p-3.5">
            <h3 className="font-semibold uppercase tracking-wider text-slate-200">
              4. Dynamic World Events, Adaptive Audio &amp; Portable Saves
            </h3>
            <p className="mt-1 text-slate-300">
              All simulation, adaptive sound synthesis, and IndexedDB persistence run 100% locally in your browser with automatic v1–v10 save schema migration and JSON export/import. Check the Event Journal anytime to track multi-stage office events, facility faults, and optional mysteries. Visit Settings to customize Adaptive Audio, Spatial Sound, Paranormal Events, or Accessibility options.
            </p>
          </section>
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

function formatRequiredActionHint(hint?: string): string | null {
  if (!hint) return null;
  if (hint === 'talk_any') return 'Talk to any on-duty colleague on the floor';
  if (hint === 'soc_work') return 'Sit at SOC Workstation #01 to inspect telemetry';
  if (hint.startsWith('room:')) {
    const room = hint.slice(5).replace(/_/g, ' ');
    return `Walk to the ${room}`;
  }
  if (hint.startsWith('interact:')) {
    const obj = hint.slice(9).replace(/_/g, ' ');
    return `Inspect the ${obj}`;
  }
  return hint;
}

const JOURNAL_FILTERS: Array<{ id: 'All' | DynamicEventCategory; label: string }> = [
  { id: 'All', label: 'All Events' },
  { id: 'DailyOffice', label: 'Daily Office' },
  { id: 'Environmental', label: 'Environmental' },
  { id: 'NPC', label: 'Colleagues' },
  { id: 'SOC', label: 'SOC Ops' },
  { id: 'MysteryParanormal', label: 'Mystery' },
];

export function EventJournalModal({ audioEngine }: ModalProps) {
  const activeModal = useNightwatchStore((s) => s.activeModal);
  const setActiveModal = useNightwatchStore((s) => s.setActiveModal);
  const events = useNightwatchStore((s) => s.events);
  const audioSnapshot = useNightwatchStore((s) => s.audioSnapshot);
  const resolveEventChoice = useNightwatchStore((s) => s.resolveEventChoice);
  const [filter, setFilter] = useState<'All' | DynamicEventCategory>('All');

  if (activeModal !== 'journal') return null;

  const filteredJournal =
    filter === 'All'
      ? events.journal
      : events.journal.filter((entry) => entry.category === filter);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060a]/85 p-4">
      <div
        data-testid="event-journal-modal"
        className="w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded border border-slate-700 bg-[#0b1018] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <ScrollText className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="font-display text-2xl font-bold tracking-wide text-slate-100">
                Operations Event Journal &amp; Director Log
              </h2>
              <p className="text-xs text-slate-400">
                Active Chains: <span className="font-mono-tabular text-amber-300">{events.activeEvents.length}</span> · Recorded History:{' '}
                <span className="font-mono-tabular text-slate-200">{events.journal.length}</span> · Adaptive Audio Mood:{' '}
                <span className="font-mono-tabular text-sky-300">{audioSnapshot.mood}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Event Journal"
            onClick={() => {
              audioEngine.play('click');
              setActiveModal('none');
            }}
            className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Active Multi-Stage Event Chains */}
        <div className="mt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
            Active Event Chains ({events.activeEvents.length}/2)
          </h3>

          {events.activeEvents.length === 0 ? (
            <div className="mt-2 rounded border border-slate-800 bg-[#090e15] px-4 py-3 text-xs text-slate-400">
              No active dynamic event chains right now. The Event Director continuously evaluates office occupancy, weather, workload, and shift conditions.
            </div>
          ) : (
            <div className="mt-2 space-y-3">
              {events.activeEvents.map((ev) => {
                const actionHint = formatRequiredActionHint(ev.requiredActionHint);
                return (
                  <div
                    key={ev.instanceId}
                    className="rounded border border-amber-500/35 bg-[#0e1520] p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-sm text-slate-100">{ev.title}</span>
                        <span className="ml-2 font-mono-tabular text-[11px] text-slate-400">
                          {ev.category} · {ev.rarity} · Day {ev.startedDay} {ev.startedTime}
                        </span>
                      </div>
                      <span className="rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 font-mono-tabular text-[11px] text-amber-300">
                        {ev.discoveryStatus} · Stage {ev.currentStageIndex}/{ev.totalStages} ({ev.investigationProgress}%)
                      </span>
                    </div>

                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
                      <div
                        className="h-full bg-amber-400 transition-all duration-300"
                        style={{ width: `${Math.max(8, ev.investigationProgress)}%` }}
                      />
                    </div>

                    {actionHint && (
                      <div className="mt-2.5 rounded border border-sky-500/30 bg-sky-950/25 px-3 py-1.5 text-sky-200">
                        Next Step Hint: {actionHint}
                      </div>
                    )}

                    <div className="mt-2.5 space-y-1 text-slate-300">
                      {ev.revealedNotes.map((note, idx) => (
                        <div key={idx} className="leading-relaxed">
                          • {note}
                        </div>
                      ))}
                    </div>

                    {ev.npcReactions.length > 0 && (
                      <div className="mt-2.5 border-t border-slate-800 pt-2 space-y-1 text-[11px] text-slate-400">
                        {ev.npcReactions.map((r, idx) => (
                          <div key={idx}>
                            <span className="text-emerald-300 font-medium">{r.npcName}:</span> &ldquo;{r.reaction}&rdquo;
                          </div>
                        ))}
                      </div>
                    )}

                    {ev.awaitingPlayerChoice && ev.pendingChoices.length > 0 && (
                      <div className="mt-3 border-t border-slate-800 pt-3">
                        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                          Action / Resolution Decision
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {ev.pendingChoices.map((choice) => (
                            <button
                              key={choice.id}
                              type="button"
                              onClick={() => {
                                audioEngine.play('click');
                                resolveEventChoice(ev.instanceId, choice.id);
                              }}
                              className="rounded border border-emerald-500/50 bg-emerald-500/15 px-3 py-1.5 text-left text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                            >
                              {choice.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recorded Event History */}
        <div className="mt-5 border-t border-slate-800 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Event History &amp; Discovered Explanations
            </h3>
            <div className="flex flex-wrap gap-1">
              {JOURNAL_FILTERS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded px-2.5 py-1 text-[11px] cursor-pointer ${
                    filter === tab.id
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {filteredJournal.length === 0 ? (
              <p className="text-xs text-slate-500">
                No recorded events in this category yet.
              </p>
            ) : (
              filteredJournal.map((entry) => {
                const isClosed =
                  entry.discoveryStatus === 'Resolved' || entry.discoveryStatus === 'Unexplained';
                return (
                  <div
                    key={entry.instanceId}
                    className="rounded border border-slate-800 bg-[#090e15] p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-slate-100">{entry.title}</span>
                        <span className="ml-2 font-mono-tabular text-[11px] text-slate-400">
                          {entry.category} · {entry.rarity}
                        </span>
                      </div>
                      <span
                        className={`font-mono-tabular text-[11px] ${
                          entry.discoveryStatus === 'Resolved'
                            ? 'text-emerald-300'
                            : entry.discoveryStatus === 'Unexplained'
                              ? 'text-sky-300'
                              : 'text-amber-300'
                        }`}
                      >
                        Day {entry.day} {entry.timestamp} · {entry.discoveryStatus} ({entry.investigationProgress}%)
                      </span>
                    </div>

                    <div className="mt-1.5 space-y-0.5 text-slate-400">
                      {entry.revealedNotes.map((note, idx) => (
                        <div key={idx}>• {note}</div>
                      ))}
                    </div>

                    {entry.consequences.length > 0 && (
                      <div className="mt-2 text-[11px] text-amber-200/90">
                        Outcome: {entry.consequences.join(' · ')}
                      </div>
                    )}

                    {isClosed && entry.discoveredExplanation && (
                      <div className="mt-2 rounded border border-emerald-500/30 bg-emerald-950/20 px-2.5 py-1.5 text-[11px] text-emerald-200">
                        Explanation: {entry.discoveredExplanation}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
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
