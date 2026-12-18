import {
  Volume2,
  VolumeX,
  Pause,
  Save,
  Settings,
  Users,
  Archive,
  BookOpen,
  ScrollText,
} from 'lucide-react';
import { getCameraZone } from '../game/content/officeLayout';
import { getNeedWarnings } from '../game/needs/needs';
import { useNightwatchStore } from '../game/store';
import {
  formatCalendarDate,
  formatClockTime,
  getShiftType,
  hasReachedShiftEnd,
} from '../game/time/clock';
import { formatWeatherLabel } from '../game/weather/weatherSimulation';
import { OfficeAudioEngine } from '../game/audio/audioEngine';

interface OfficeHudProps {
  audioEngine: OfficeAudioEngine;
}

function NeedBar({
  label,
  value,
  inverted = false,
  reducedMotion = false,
}: {
  label: string;
  value: number;
  inverted?: boolean;
  reducedMotion?: boolean;
}) {
  const rounded = Math.round(value);
  const isCritical = inverted ? rounded >= 75 : rounded <= 25;
  const isWarn = inverted ? rounded >= 55 : rounded <= 45;

  const barColor = isCritical
    ? 'bg-rose-500'
    : isWarn
      ? 'bg-amber-400'
      : 'bg-teal-400';

  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-16 text-slate-300 shrink-0">{label}</span>
      <div className="h-1.5 w-24 overflow-hidden rounded-sm bg-slate-800">
        <div
          className={`h-full ${reducedMotion ? '' : 'transition-all duration-300'} ${barColor}`}
          style={{ width: `${Math.max(4, Math.min(100, rounded))}%` }}
        />
      </div>
      <span className="w-7 text-right font-mono-tabular text-[11px] text-slate-400">
        {rounded}
      </span>
    </div>
  );
}

export function OfficeHud({ audioEngine }: OfficeHudProps) {
  const clock = useNightwatchStore((s) => s.clock);
  const weather = useNightwatchStore((s) => s.weather);
  const player = useNightwatchStore((s) => s.player);
  const npcs = useNightwatchStore((s) => s.npcs);
  const career = useNightwatchStore((s) => s.career);
  const atmosphere = useNightwatchStore((s) => s.atmosphere);
  const events = useNightwatchStore((s) => s.events);
  const audioSnapshot = useNightwatchStore((s) => s.audioSnapshot);
  const settings = useNightwatchStore((s) => s.settings);
  const activePrompt = useNightwatchStore((s) => s.activePrompt);
  const activeDialogue = useNightwatchStore((s) => s.activeDialogue);
  const feedbackBanner = useNightwatchStore((s) => s.feedbackBanner);
  const transitionOverlayText = useNightwatchStore((s) => s.transitionOverlayText);

  const setSpeedMultiplier = useNightwatchStore((s) => s.setSpeedMultiplier);
  const toggleClockPause = useNightwatchStore((s) => s.toggleClockPause);
  const setPhase = useNightwatchStore((s) => s.setPhase);
  const setActiveModal = useNightwatchStore((s) => s.setActiveModal);
  const updateSettings = useNightwatchStore((s) => s.updateSettings);
  const triggerActiveInteraction = useNightwatchStore((s) => s.triggerActiveInteraction);
  const selectDialogueChoice = useNightwatchStore((s) => s.selectDialogueChoice);
  const dismissDialogue = useNightwatchStore((s) => s.dismissDialogue);

  const roomLabel = getCameraZone(player.currentRoom).label;
  const shift = getShiftType(clock.minuteOfDay);
  const shiftIndex = Math.max(1, career.currentShiftIndex || 1);
  const shiftEndDue = hasReachedShiftEnd(
    clock,
    career.currentShiftStartDay || 1,
    career.currentShiftStartTotalMinutes || 0,
  );
  const weatherLabel = formatWeatherLabel(weather.condition, clock.minuteOfDay);
  const onDutyCount = npcs.filter((n) => n.onDuty && n.activity !== 'off_duty').length;
  const unreadMessagesCount = career.messages.filter((m) => !m.read).length;
  const warnings = settings.needReminders ? getNeedWarnings(player.needs) : [];
  const activeDynamicCount = events.activeEvents.length;
  const eff = events.activeEffects;
  const activeFacilityAlerts: string[] = [];
  if (eff.powerOutageUntilMin > clock.totalMinutes) activeFacilityAlerts.push('Power Outage');
  if (eff.fireAlarmUntilMin > clock.totalMinutes) activeFacilityAlerts.push('Fire Alarm');
  if (eff.hvacMalfunctionUntilMin > clock.totalMinutes) activeFacilityAlerts.push('HVAC Fault');
  if (eff.networkInstabilityUntilMin > clock.totalMinutes) activeFacilityAlerts.push('Network Unstable');

  const archetype = career.shiftArchetypeHistory?.[0];
  const panelSurface = settings.highContrastHud
    ? 'border-amber-300/80 bg-[#05080f]/98'
    : 'border-slate-700/75 bg-[#0b121e]/92';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 md:p-5">
      {/* Top Row: Left Clock/Location/Weather + Right Utility Controls */}
      <div className="flex items-start justify-between gap-4">
        <div className={`pointer-events-auto rounded border px-3.5 py-2.5 shadow-lg ${panelSurface}`}>
          <div className="flex items-baseline gap-3">
            <span className="font-mono-tabular text-2xl font-semibold tracking-tight text-slate-100">
              {formatClockTime(clock.minuteOfDay)}
            </span>
            <span className="text-xs font-medium text-slate-300">
              {formatCalendarDate(clock.day)} · Shift #{shiftIndex} ({shift})
              {archetype ? ` · ${archetype}` : ''}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-slate-200">{roomLabel}</span>
            <span aria-hidden="true">·</span>
            <span>
              {weatherLabel}, {weather.temperatureC}°C
            </span>
            <span aria-hidden="true">·</span>
            <span>{onDutyCount} Colleagues On Floor</span>
            {shiftEndDue && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-amber-300">
                  Handover Due (06:00+)
                </span>
              </>
            )}
            {unreadMessagesCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-300 font-medium">
                  {unreadMessagesCount} Unread Msg{unreadMessagesCount > 1 ? 's' : ''}
                </span>
              </>
            )}
          </div>
          {activeFacilityAlerts.length > 0 && (
            <div className="mt-1 text-[11px] font-medium text-amber-300">
              Facility Alert: {activeFacilityAlerts.join(' · ')}
            </div>
          )}
          {settings.ambientAudioCaptions && (
            <div className="mt-1 text-[11px] font-mono-tabular text-sky-300">
              [Audio: {audioSnapshot.mood}
              {audioSnapshot.duckingActive ? ' · Ducked' : ''}]
              {atmosphere.lastAudioCaption ? ` ${atmosphere.lastAudioCaption}` : ''}
            </div>
          )}
          <div className="mt-2 flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                toggleClockPause();
              }}
              className={`rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                clock.paused
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {clock.paused ? 'Resume' : 'Hold Clock'}
            </button>
            {([1, 2, 5] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setSpeedMultiplier(spd);
                }}
                className={`rounded px-2 py-0.5 font-mono-tabular text-[11px] transition-colors cursor-pointer ${
                  clock.speedMultiplier === spd && !clock.paused
                    ? 'bg-teal-500/20 text-teal-200 border border-teal-400/50'
                    : 'bg-slate-800/90 text-slate-400 hover:bg-slate-700/80 hover:text-slate-200'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>

        {/* Top-Right Compact Utility Controls */}
        <div className={`pointer-events-auto flex flex-wrap items-center gap-1 rounded border p-1.5 shadow-lg ${panelSurface}`}>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Floor Roster"
            title="Staff Roster & Building Log"
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.play('click');
              setActiveModal('roster');
            }}
            className="flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <Users className="h-3.5 w-3.5" />
            <span>Roster</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Event Journal"
            title="Operations Event Journal & Director Log"
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.play('click');
              setActiveModal('journal');
            }}
            className="flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <ScrollText className="h-3.5 w-3.5 text-amber-300" />
            <span>Journal</span>
            {activeDynamicCount > 0 && (
              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-amber-300 border border-amber-500/40">
                {activeDynamicCount}
              </span>
            )}
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Archive and Night Log"
            title="Archive, Night Log & Colleague Stories"
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.play('archive');
              setActiveModal('archive');
            }}
            className="flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <Archive className="h-3.5 w-3.5" />
            <span>Archive</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Save and Load"
            title="Save and Load"
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.play('click');
              setActiveModal('saves');
            }}
            className="flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Saves</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Settings"
            title="Settings"
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.play('click');
              setActiveModal('settings');
            }}
            className="flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Settings</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Operations Field Manual"
            title="Field Manual"
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.play('click');
              setActiveModal('manual');
            }}
            className="rounded p-1.5 text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <BookOpen className="h-4 w-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label={settings.audio.muted ? 'Unmute Audio' : 'Mute Audio'}
            title="Mute / Unmute [M]"
            onClick={(e) => {
              e.currentTarget.blur();
              updateSettings((prev) => ({
                ...prev,
                audio: { ...prev.audio, muted: !prev.audio.muted },
              }));
            }}
            className="rounded p-1.5 text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            {settings.audio.muted ? (
              <VolumeX className="h-4 w-4 text-rose-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-slate-200" />
            )}
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause Game"
            title="Pause [Esc / P]"
            onClick={(e) => {
              e.currentTarget.blur();
              setPhase('paused');
            }}
            className="rounded p-1.5 text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Transient Feedback Banner anchored at bottom-center above prompt so HUD cards and center floor stay clear */}
      {feedbackBanner && (
        <div
          role="status"
          className={`awos-panel-enter fixed bottom-24 left-1/2 z-20 max-w-md -translate-x-1/2 rounded border px-4 py-2 text-center text-xs font-medium shadow-lg ${
            feedbackBanner.tone === 'positive'
              ? 'border-teal-400/45 bg-[#0a161b]/95 text-teal-100'
              : feedbackBanner.tone === 'warning'
                ? 'border-amber-400/50 bg-[#18130a]/95 text-amber-100'
                : 'border-slate-600/80 bg-[#0b121e]/95 text-slate-200'
          }`}
        >
          {feedbackBanner.text}
        </div>
      )}

      {/* Middle Interactive Dialogue */}
      <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-2">

        {activeDialogue && (
          <div
            data-testid="npc-dialogue-box"
            className="pointer-events-auto w-full rounded border border-slate-600 bg-[#0b1018]/96 p-4 shadow-xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-teal-300">
                {activeDialogue.speaker}{' '}
                <span className="text-slate-400 font-normal">
                  · {activeDialogue.role}
                  {activeDialogue.relationshipTier ? ` · ${activeDialogue.relationshipTier}` : ''} · Trust {activeDialogue.trust}
                </span>
              </div>
              <button
                type="button"
                onClick={dismissDialogue}
                className="rounded px-2 py-0.5 text-xs text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                Close [E]
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              &ldquo;{activeDialogue.text}&rdquo;
            </p>
            {activeDialogue.choices.length > 0 && (
              <div className="mt-3 flex flex-col gap-1.5 border-t border-slate-800 pt-3">
                {activeDialogue.choices.map((choice, idx) => (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      audioEngine.play('dialogue');
                      selectDialogueChoice(choice.id);
                    }}
                    className="flex items-center gap-2.5 rounded border border-slate-700/80 bg-[#0f1726]/95 px-3 py-1.5 text-left text-xs text-slate-200 transition-colors hover:border-teal-400/55 hover:bg-[#162235] cursor-pointer"
                  >
                    <span className="font-mono-tabular text-[11px] font-semibold text-teal-300">
                      [{idx + 1}]
                    </span>
                    <span>{choice.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Row: Left Needs Panel + Center Interaction Prompt */}
      <div className="flex items-end justify-between gap-4">
        <div className={`pointer-events-auto rounded border px-3.5 py-2.5 shadow-lg ${panelSurface}`}>
          <div className="mb-1.5 flex items-center justify-between gap-3 text-xs font-medium text-slate-200">
            <span>{player.name}</span>
            <span className="text-[11px] text-slate-400">{player.roleTitle}</span>
          </div>
          <div className="space-y-1">
            <NeedBar label="Energy" value={player.needs.energy} reducedMotion={settings.graphics.reducedMotion} />
            <NeedBar label="Focus" value={player.needs.focus} reducedMotion={settings.graphics.reducedMotion} />
            <NeedBar label="Thirst" value={player.needs.thirst} inverted reducedMotion={settings.graphics.reducedMotion} />
            <NeedBar label="Hunger" value={player.needs.hunger} inverted reducedMotion={settings.graphics.reducedMotion} />
            <NeedBar label="Bladder" value={player.needs.bladder} inverted reducedMotion={settings.graphics.reducedMotion} />
            <NeedBar label="Stress" value={player.needs.stress} inverted reducedMotion={settings.graphics.reducedMotion} />
          </div>
          {warnings.length > 0 && (
            <p className="mt-2 text-[11px] text-amber-300">{warnings[0]}</p>
          )}
        </div>

        {/* Center-Bottom Contextual Interaction Prompt */}
        <div className="mx-auto mb-1">
          {activePrompt && (
            <button
              type="button"
              data-testid="interaction-prompt"
              onClick={(e) => {
                e.currentTarget.blur();
                audioEngine.unlock();
                const res = triggerActiveInteraction();
                if (res.sound) audioEngine.play(res.sound);
              }}
              className="awos-panel-enter pointer-events-auto flex items-center gap-3 rounded border border-teal-400/55 bg-[#0b1320]/95 px-4 py-2.5 text-left shadow-lg transition-colors hover:border-teal-300 hover:bg-[#121f33] cursor-pointer"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded border border-teal-400/60 bg-teal-500/18 font-mono-tabular text-xs font-semibold text-teal-200">
                E
              </span>
              <div>
                <div className="text-xs font-semibold text-slate-100">
                  {activePrompt.label}
                </div>
                <div className="text-[11px] text-slate-400">{activePrompt.sublabel}</div>
              </div>
            </button>
          )}
        </div>

        <div className="hidden md:block text-right text-[11px] text-slate-400 bg-[#0b1018]/85 border border-slate-800 rounded px-3 py-1.5">
          WASD Move · Shift Brisk · E Interact · Esc Pause
        </div>
      </div>

      {/* Closed-door Privacy / Rest Fade Transition */}
      {transitionOverlayText && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#05070c]/95">
          <div className="rounded border border-slate-700 bg-[#0b1018] px-6 py-4 text-sm font-medium text-slate-200">
            {transitionOverlayText}
          </div>
        </div>
      )}
    </div>
  );
}
