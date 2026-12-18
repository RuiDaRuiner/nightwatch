import { useEffect, useState } from 'react';
import { useNightwatchStore } from '../game/store';
import {
  listSaveSlots,
  loadVeteranLegacyMeta,
  VeteranLegacyMeta,
} from '../persistence/saveSystem';
import { OfficeAudioEngine } from '../game/audio/audioEngine';

interface TitleScreenProps {
  audioEngine: OfficeAudioEngine;
}

export function TitleScreen({ audioEngine }: TitleScreenProps) {
  const startNewCareer = useNightwatchStore((s) => s.startNewCareer);
  const launchNewGamePlus = useNightwatchStore((s) => s.launchNewGamePlus);
  const loadAutosave = useNightwatchStore((s) => s.loadAutosave);
  const setActiveModal = useNightwatchStore((s) => s.setActiveModal);

  const [playerName, setPlayerName] = useState('Alex Mercer');
  const [hasSavedShift, setHasSavedShift] = useState(false);
  const [veteranMeta, setVeteranMeta] = useState<VeteranLegacyMeta | null>(null);

  useEffect(() => {
    let active = true;
    setVeteranMeta(loadVeteranLegacyMeta());
    listSaveSlots()
      .then((slots) => {
        if (active) setHasSavedShift(slots.length > 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleStart = () => {
    audioEngine.unlock();
    audioEngine.play('click');
    startNewCareer(playerName);
  };

  const handleContinue = async () => {
    audioEngine.unlock();
    audioEngine.play('click');
    const ok = await loadAutosave();
    if (!ok) {
      setActiveModal('saves');
    }
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-r from-[#060b14]/94 via-[#070d18]/66 to-transparent p-10 md:p-14">
      <div className="max-w-lg my-auto">
        {/* Custom Inline SVG Title Lockup */}
        <div className="mb-6 flex items-center gap-4">
          <svg
            viewBox="0 0 48 48"
            className="h-12 w-12 shrink-0 text-teal-400"
            aria-hidden="true"
          >
            <rect
              x="4"
              y="4"
              width="40"
              height="40"
              rx="5"
              fill="#0b1320"
              stroke="currentColor"
              strokeWidth="1.75"
            />
            <path
              d="M13 33V15L24 27L35 15V33"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="2.4"
              strokeLinecap="square"
            />
            <rect x="20" y="34" width="8" height="2.75" fill="currentColor" />
          </svg>
          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-teal-300/90 uppercase">
              Asterion Technologies · Security Operations
            </p>
            <h1 className="font-display text-5xl md:text-6xl font-bold tracking-wider text-slate-100 leading-none">
              NIGHTWATCH
            </h1>
          </div>
        </div>

        <p className="mb-7 max-w-md text-sm leading-relaxed text-slate-300">
          Step onto the fourth-floor operations floor. Manage your shift routine, check in with
          colleagues, and take your seat at the workstation to defend Asterion Technologies.
        </p>

        <div className="mb-6 max-w-xs">
          <label
            htmlFor="analyst-name-input"
            className="mb-1.5 block text-xs font-medium text-slate-300"
          >
            Analyst Name
          </label>
          <input
            id="analyst-name-input"
            type="text"
            maxLength={28}
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            className="w-full rounded border border-slate-700/90 bg-[#0b1320] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 transition-colors focus:border-teal-400 focus:outline-none"
            placeholder="Enter your name"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={handleStart}
            className="rounded bg-teal-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-teal-400 focus-visible:outline-2 focus-visible:outline-teal-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Begin Shift
          </button>

          {hasSavedShift && (
            <button
              type="button"
              onClick={handleContinue}
              className="rounded border border-slate-600 bg-[#101723] px-5 py-2.5 text-sm font-medium text-slate-100 transition-colors hover:border-slate-400 hover:bg-[#162030] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Continue Saved Shift
            </button>
          )}

          {veteranMeta && (
            <button
              type="button"
              onClick={() => {
                audioEngine.unlock();
                audioEngine.play('click');
                launchNewGamePlus(playerName);
              }}
              className="rounded border border-teal-500/50 bg-teal-950/50 px-5 py-2.5 text-sm font-semibold text-teal-200 transition-colors hover:bg-teal-900/60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Game+ (Cycle #{veteranMeta.ngPlusCycle + 1})
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              audioEngine.unlock();
              audioEngine.play('click');
              setActiveModal('settings');
            }}
            className="rounded border border-slate-700/80 bg-[#0c111a]/90 px-4 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Settings
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.unlock();
              audioEngine.play('click');
              setActiveModal('manual');
            }}
            className="rounded border border-slate-700/80 bg-[#0c111a]/90 px-4 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Field Manual
          </button>
        </div>
      </div>

      <div className="text-xs text-slate-400 tracking-wide">
        WASD / Arrows Move &nbsp;·&nbsp; Shift Brisk Walk &nbsp;·&nbsp; E Interact &nbsp;·&nbsp; Esc Pause
      </div>
    </div>
  );
}
