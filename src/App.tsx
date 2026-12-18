import { Suspense, lazy, useEffect, useMemo } from 'react';
import { OfficeViewport } from './components/OfficeViewport';
import { OfficeAudioEngine } from './game/audio/audioEngine';
import { useNightwatchStore } from './game/store';
import {
  ArchiveModal,
  EventJournalModal,
  FieldManualModal,
  PauseModal,
  SaveLoadModal,
  SettingsModal,
  ShiftRosterModal,
  WhiteboardModal,
} from './ui/Modals';
import { OfficeHud } from './ui/OfficeHud';
import { TitleScreen } from './ui/TitleScreen';

const AsterionDesktopOverlay = lazy(() =>
  import('./ui/AsterionDesktopOverlay').then((m) => ({
    default: m.AsterionDesktopOverlay,
  })),
);

export default function App() {
  const phase = useNightwatchStore((s) => s.phase);
  const playMode = useNightwatchStore((s) => s.playMode);
  const settings = useNightwatchStore((s) => s.settings);
  const seed = useNightwatchStore((s) => s.seed);
  const audioMood = useNightwatchStore((s) => s.audioSnapshot.mood);
  const startNewCareer = useNightwatchStore((s) => s.startNewCareer);

  const audioEngine = useMemo(() => new OfficeAudioEngine(settings.audio), []);

  // Sync audio settings & restored mood cleanly
  useEffect(() => {
    audioEngine.applySettings(settings.audio);
  }, [audioEngine, settings.audio]);

  useEffect(() => {
    audioEngine.restoreMood(audioMood);
  }, [audioEngine, seed, audioMood]);

  useEffect(() => {
    return () => {
      audioEngine.dispose();
    };
  }, [audioEngine]);

  // Mirror state machine & accessibility preferences cleanly
  useEffect(() => {
    document.body.dataset.state = phase;
    document.body.dataset.mode = playMode;
    document.documentElement.classList.toggle('ui-text-large', settings.uiTextScale === 'large');
    document.documentElement.classList.toggle('ui-high-contrast', settings.highContrastHud);
    document.documentElement.classList.toggle(
      'ui-reduced-motion',
      settings.graphics.reducedMotion,
    );
  }, [
    phase,
    playMode,
    settings.uiTextScale,
    settings.highContrastHud,
    settings.graphics.reducedMotion,
  ]);

  // Support ?autostart=1 for automated inspection & instant desktop launch
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && useNightwatchStore.getState().phase === 'title') {
      startNewCareer();
    }
  }, [startNewCareer]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#060910] select-none">
      {/* Persistent isolated 3D WebGL Canvas */}
      <OfficeViewport audioEngine={audioEngine} />

      {/* Optional subtle CRT scanline texture */}
      {settings.graphics.crtScanlines && (
        <div
          aria-hidden="true"
          className="crt-scanlines pointer-events-none fixed inset-0 z-10 opacity-30"
        />
      )}

      {/* Game Shell States */}
      {phase === 'title' && <TitleScreen audioEngine={audioEngine} />}

      {phase === 'playing' && playMode === 'office' && (
        <OfficeHud audioEngine={audioEngine} />
      )}

      {phase === 'playing' && playMode === 'soc' && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#070d16] text-xs font-mono-tabular text-teal-300">
              Starting Asterion Workstation OS...
            </div>
          }
        >
          <AsterionDesktopOverlay audioEngine={audioEngine} />
        </Suspense>
      )}

      {/* Modals */}
      <PauseModal audioEngine={audioEngine} />
      <SettingsModal audioEngine={audioEngine} />
      <SaveLoadModal audioEngine={audioEngine} />
      <WhiteboardModal />
      <ShiftRosterModal />
      <ArchiveModal />
      <EventJournalModal audioEngine={audioEngine} />
      <FieldManualModal />
    </div>
  );
}
