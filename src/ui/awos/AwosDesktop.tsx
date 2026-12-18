import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  CalendarDays,
  CheckCheck,
  FolderOpen,
  Globe,
  Layers,
  LogOut,
  Mail,
  MessageSquare,
  Save,
  Settings,
  Shield,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { OfficeAudioEngine } from '../../game/audio/audioEngine';
import { getRankDef } from '../../game/career/careerSimulation';
import { AwosAppId } from '../../game/desktop/types';
import { useNightwatchStore } from '../../game/store';
import {
  formatCalendarDate,
  formatClockTime,
  getShiftType,
  hasReachedShiftEnd,
} from '../../game/time/clock';
import { AWOS_APPS, getAwosAppDef } from './appRegistry';
import { AwosWindow } from './AwosWindow';
import { CalendarApp } from './CalendarApp';
import { ChatApp } from './ChatApp';
import { FileExplorerApp } from './FileExplorerApp';
import { MailApp } from './MailApp';
import { PortalApp } from './PortalApp';
import { ServiceDeskApp } from './ServiceDeskApp';
import { SocCenterApp } from './SocCenterApp';

function renderAppIcon(appId: AwosAppId, className = 'h-4 w-4') {
  switch (appId) {
    case 'soc_center':
      return <Shield className={className} />;
    case 'mail':
      return <Mail className={className} />;
    case 'service_desk':
      return <Ticket className={className} />;
    case 'chat':
      return <MessageSquare className={className} />;
    case 'files':
      return <FolderOpen className={className} />;
    case 'calendar':
      return <CalendarDays className={className} />;
    case 'portal':
      return <Globe className={className} />;
  }
}

export function AwosDesktop({ audioEngine }: { audioEngine: OfficeAudioEngine }) {
  const clock = useNightwatchStore((s) => s.clock);
  const player = useNightwatchStore((s) => s.player);
  const career = useNightwatchStore((s) => s.career);
  const soc = useNightwatchStore((s) => s.soc);
  const desktop = useNightwatchStore((s) => s.desktop);

  const standUpFromWorkstation = useNightwatchStore((s) => s.standUpFromWorkstation);
  const setSpeedMultiplier = useNightwatchStore((s) => s.setSpeedMultiplier);
  const toggleClockPause = useNightwatchStore((s) => s.toggleClockPause);
  const setActiveModal = useNightwatchStore((s) => s.setActiveModal);

  const openAwosApp = useNightwatchStore((s) => s.openAwosApp);
  const closeAwosApp = useNightwatchStore((s) => s.closeAwosApp);
  const minimizeAwosApp = useNightwatchStore((s) => s.minimizeAwosApp);
  const focusAwosApp = useNightwatchStore((s) => s.focusAwosApp);
  const toggleMaximizeAwosApp = useNightwatchStore((s) => s.toggleMaximizeAwosApp);
  const updateAwosWindowBounds = useNightwatchStore((s) => s.updateAwosWindowBounds);
  const cycleAwosWindowFocus = useNightwatchStore((s) => s.cycleAwosWindowFocus);
  const updateAwosState = useNightwatchStore((s) => s.updateAwosState);
  const dismissDesktopNotification = useNightwatchStore((s) => s.dismissDesktopNotification);
  const markAllDesktopNotificationsRead = useNightwatchStore(
    (s) => s.markAllDesktopNotificationsRead,
  );

  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const [workspaceSize, setWorkspaceSize] = useState({ width: 1200, height: 680 });

  useEffect(() => {
    const el = workspaceRef.current;
    if (!el) return;
    const measure = () => {
      setWorkspaceSize({
        width: el.clientWidth || window.innerWidth,
        height: el.clientHeight || Math.max(400, window.innerHeight - 44),
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const awos = desktop.awos;
  const shiftIndex = Math.max(1, career.currentShiftIndex || 1);
  const rank = getRankDef(career.rankId);
  const shiftEndDue = hasReachedShiftEnd(
    clock,
    career.currentShiftStartDay || 1,
    career.currentShiftStartTotalMinutes || 0,
  );

  const archivedIds = new Set(desktop.archivedMailIds ?? []);
  const unreadMail = career.messages.filter((m) => !m.read && !archivedIds.has(m.id)).length;
  const unreadChat = desktop.chatMessages.filter((m) => !m.read).length;
  const openTickets = desktop.tickets.filter(
    (t) => t.status === 'Open' || t.status === 'Verified',
  ).length;
  const openAlerts = soc.alerts.filter((a) => a.status !== 'Closed').length;
  const unreadPortal = (desktop.portalAnnouncements ?? []).filter((a) => !a.read).length;
  const notifications = desktop.notifications ?? [];
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const appBadgeCounts: Partial<Record<AwosAppId, number>> = {
    soc_center: openAlerts || undefined,
    mail: unreadMail || undefined,
    service_desk: openTickets || undefined,
    chat: unreadChat || undefined,
    portal: unreadPortal || undefined,
  };

  // Compute deterministic z-order: focusedWindowId highest, then openWindowIds order
  const zOrderMap = useMemo(() => {
    const order = awos.openWindowIds.filter((id) => id !== awos.focusedWindowId);
    if (awos.focusedWindowId && awos.openWindowIds.includes(awos.focusedWindowId)) {
      order.push(awos.focusedWindowId);
    }
    const map: Partial<Record<AwosAppId, number>> = {};
    order.forEach((id, idx) => {
      map[id] = 10 + idx;
    });
    return map;
  }, [awos.openWindowIds, awos.focusedWindowId]);

  const handleStandUp = () => {
    audioEngine.play('stand');
    standUpFromWorkstation();
  };

  const renderAppContent = (appId: AwosAppId) => {
    switch (appId) {
      case 'soc_center':
        return <SocCenterApp audioEngine={audioEngine} />;
      case 'mail':
        return <MailApp />;
      case 'service_desk':
        return <ServiceDeskApp />;
      case 'chat':
        return <ChatApp />;
      case 'files':
        return <FileExplorerApp />;
      case 'calendar':
        return <CalendarApp />;
      case 'portal':
        return <PortalApp />;
    }
  };

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden bg-[#0c1219] text-slate-200 select-none"
      onClick={() => {
        if (awos.startMenuOpen || awos.notificationCenterOpen || awos.switcherOpen) {
          updateAwosState({
            startMenuOpen: false,
            notificationCenterOpen: false,
            switcherOpen: false,
          });
        }
      }}
    >
      {/* Desktop Canvas */}
      <div
        ref={workspaceRef}
        className="relative min-h-0 flex-1 overflow-hidden bg-gradient-to-br from-[#0d141d] via-[#0b1118] to-[#0e1721]"
      >
        {/* Subtle Corporate Wallpaper Grid & Crest */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]"
        >
          <defs>
            <pattern id="awos-grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path
                d="M 48 0 L 0 0 0 48"
                fill="none"
                stroke="#94a3b8"
                strokeWidth="0.75"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#awos-grid)" />
        </svg>

        <div className="pointer-events-none absolute bottom-6 right-8 hidden md:block text-right opacity-20">
          <div className="font-display text-2xl font-bold tracking-[0.22em] text-slate-300">
            ASTERION
          </div>
          <div className="font-mono-tabular text-[11px] tracking-widest text-slate-400">
            WORKSTATION OS · NODE-01
          </div>
        </div>

        {/* Desktop Shortcuts Grid */}
        <div
          aria-label="Desktop Shortcuts"
          className="relative z-[1] grid w-fit grid-flow-col grid-rows-7 gap-1.5 p-3"
        >
          {AWOS_APPS.map((app) => {
            const badge = appBadgeCounts[app.id];
            const isOpen = awos.openWindowIds.includes(app.id);
            return (
              <button
                key={app.id}
                type="button"
                data-testid={`desktop-shortcut-${app.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  audioEngine.play('click');
                  openAwosApp(app.id);
                }}
                className="group relative flex w-24 flex-col items-center gap-1.5 rounded border border-transparent p-2 text-center transition-colors hover:border-slate-700/80 hover:bg-slate-800/45 cursor-pointer"
              >
                <div className="relative flex h-11 w-11 items-center justify-center rounded border border-slate-700/80 bg-[#121c27] text-teal-300 shadow-sm group-hover:border-teal-500/50">
                  {renderAppIcon(app.id, 'h-5 w-5')}
                  {typeof badge === 'number' && badge > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 rounded bg-amber-500 px-1.5 py-0.2 font-mono-tabular text-[10px] font-bold text-slate-950">
                      {badge}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium leading-tight text-slate-200 drop-shadow">
                  {app.shortLabel}
                </span>
                {isOpen && (
                  <span className="h-0.5 w-4 rounded bg-teal-400/80" />
                )}
              </button>
            );
          })}
        </div>

        {/* Open Application Windows (minimized windows stay mounted to preserve internal state) */}
        {awos.openWindowIds.map((appId) => {
          const def = getAwosAppDef(appId);
          const bounds = awos.windowBounds[appId] ?? def.defaultBounds;
          const isMinimized = awos.minimizedWindowIds.includes(appId);
          const isFocused = awos.focusedWindowId === appId && !isMinimized;
          return (
            <AwosWindow
              key={appId}
              appId={appId}
              title={def.title}
              subtitle={def.subtitle}
              icon={renderAppIcon(appId, 'h-3.5 w-3.5')}
              isFocused={isFocused}
              isMinimized={isMinimized}
              zIndex={zOrderMap[appId] ?? 10}
              bounds={bounds}
              workspaceSize={workspaceSize}
              onFocus={() => focusAwosApp(appId)}
              onMinimize={() => minimizeAwosApp(appId)}
              onToggleMaximize={() => toggleMaximizeAwosApp(appId)}
              onClose={() => closeAwosApp(appId)}
              onUpdateBounds={(next) => updateAwosWindowBounds(appId, next)}
            >
              {renderAppContent(appId)}
            </AwosWindow>
          );
        })}

        {/* Alt+Tab Switcher Overlay */}
        {awos.switcherOpen && awos.openWindowIds.length > 0 && (
          <div
            data-testid="awos-switcher-overlay"
            onClick={(e) => e.stopPropagation()}
            className="absolute left-1/2 top-1/2 z-[60] -translate-x-1/2 -translate-y-1/2 rounded border border-slate-600 bg-[#0d151f]/95 p-3 shadow-2xl min-w-[320px] max-w-[90vw]"
          >
            <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
              <span>Switch Application Window</span>
              <span className="font-mono-tabular">Alt+Tab</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {awos.openWindowIds.map((appId) => {
                const def = getAwosAppDef(appId);
                const focused = awos.focusedWindowId === appId;
                return (
                  <button
                    key={appId}
                    type="button"
                    onClick={() => {
                      focusAwosApp(appId);
                      updateAwosState({ switcherOpen: false });
                    }}
                    className={`flex items-center gap-2 rounded border px-3 py-2 text-xs cursor-pointer ${
                      focused
                        ? 'border-teal-400 bg-teal-950/50 text-teal-200'
                        : 'border-slate-700 bg-[#111a24] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {renderAppIcon(appId, 'h-4 w-4')}
                    <span>{def.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Start Menu */}
        {awos.startMenuOpen && (
          <div
            data-testid="awos-start-menu"
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-2 left-2 z-[70] w-80 max-w-[calc(100vw-16px)] rounded border border-slate-700 bg-[#0f1722] shadow-2xl overflow-hidden"
          >
            <div className="border-b border-slate-800 bg-[#131d2b] px-4 py-3">
              <div className="text-xs font-semibold text-slate-100">{player.name}</div>
              <div className="text-[11px] text-slate-400">
                {rank.title} · Shift #{shiftIndex} ({getShiftType(clock.minuteOfDay)})
              </div>
            </div>

            <div className="p-2 space-y-0.5">
              {AWOS_APPS.map((app) => {
                const badge = appBadgeCounts[app.id];
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      audioEngine.play('click');
                      openAwosApp(app.id);
                    }}
                    className="flex w-full items-center justify-between rounded px-3 py-2 text-xs text-slate-200 hover:bg-slate-800/80 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="text-teal-300">{renderAppIcon(app.id, 'h-4 w-4')}</span>
                      <span>{app.title}</span>
                    </span>
                    {typeof badge === 'number' && badge > 0 && (
                      <span className="font-mono-tabular text-[11px] font-semibold text-amber-300">
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-1 border-t border-slate-800 bg-[#0b1118] p-2 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  updateAwosState({ startMenuOpen: false });
                  setActiveModal('manual');
                }}
                className="flex items-center gap-1.5 rounded px-2.5 py-1.5 text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Field Manual</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  updateAwosState({ startMenuOpen: false });
                  setActiveModal('roster');
                }}
                className="flex items-center gap-1.5 rounded px-2.5 py-1.5 text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                <Users className="h-3.5 w-3.5" />
                <span>Shift Roster</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  updateAwosState({ startMenuOpen: false });
                  setActiveModal('saves');
                }}
                className="flex items-center gap-1.5 rounded px-2.5 py-1.5 text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save / Load</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  updateAwosState({ startMenuOpen: false });
                  setActiveModal('settings');
                }}
                className="flex items-center gap-1.5 rounded px-2.5 py-1.5 text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>Settings</span>
              </button>
            </div>
          </div>
        )}

        {/* Notification Center Drawer */}
        {awos.notificationCenterOpen && (
          <aside
            data-testid="awos-notification-center"
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-2 right-2 z-[70] flex max-h-[75vh] w-96 max-w-[calc(100vw-16px)] flex-col rounded border border-slate-700 bg-[#0f1722] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-slate-800 bg-[#131d2b] px-4 py-2.5">
              <div className="text-xs font-semibold text-slate-100">
                Notification Center ({unreadNotifs} unread)
              </div>
              <button
                type="button"
                onClick={markAllDesktopNotificationsRead}
                className="flex items-center gap-1 text-[11px] text-teal-300 hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Mark all read</span>
              </button>
            </div>

            <div className="flex-1 divide-y divide-slate-800/70 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No workstation notifications.
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`flex items-start justify-between gap-2 px-4 py-3 text-xs ${
                      notif.read ? 'bg-[#0b1118]' : 'bg-[#101c28]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        openAwosApp(notif.appId, {
                          alertId: notif.relatedAlertId,
                          incidentId: notif.relatedIncidentId,
                          socTab: notif.relatedIncidentId
                            ? 'case_workspace'
                            : notif.relatedAlertId
                              ? 'shift_queue'
                              : undefined,
                        });
                        dismissDesktopNotification(notif.id);
                      }}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-100">{notif.title}</span>
                        <span className="font-mono-tabular text-[10px] text-slate-500">
                          {notif.timestamp}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                        {notif.body}
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label="Dismiss notification"
                      onClick={() => dismissDesktopNotification(notif.id)}
                      className="rounded p-1 text-slate-500 hover:text-slate-200 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </aside>
        )}
      </div>

      {/* AWOS Taskbar */}
      <footer
        onClick={(e) => e.stopPropagation()}
        className="flex h-11 shrink-0 items-center justify-between gap-2 border-t border-slate-800 bg-[#0a1017] px-2.5 text-xs"
      >
        {/* Left: Start + Open Windows */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            data-testid="awos-start-button"
            onClick={() =>
              updateAwosState({
                startMenuOpen: !awos.startMenuOpen,
                notificationCenterOpen: false,
                switcherOpen: false,
              })
            }
            className={`flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              awos.startMenuOpen
                ? 'border-teal-400 bg-teal-500/20 text-teal-200'
                : 'border-slate-700 bg-[#121b26] text-slate-100 hover:border-slate-600'
            }`}
          >
            <Shield className="h-3.5 w-3.5 text-teal-300" />
            <span>AWOS</span>
          </button>

          <div className="h-5 w-px bg-slate-800 shrink-0" />

          {awos.openWindowIds.map((appId) => {
            const def = getAwosAppDef(appId);
            const minimized = awos.minimizedWindowIds.includes(appId);
            const focused = awos.focusedWindowId === appId && !minimized;
            const badge = appBadgeCounts[appId];
            return (
              <button
                key={appId}
                type="button"
                data-testid={`taskbar-app-${appId}`}
                onClick={() => {
                  audioEngine.play('click');
                  if (focused) {
                    minimizeAwosApp(appId);
                  } else {
                    focusAwosApp(appId);
                  }
                }}
                className={`flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs cursor-pointer whitespace-nowrap shrink-0 ${
                  focused
                    ? 'border-teal-500/50 bg-teal-500/15 text-teal-100'
                    : minimized
                      ? 'border-slate-800 bg-[#0d141c] text-slate-400 hover:text-slate-200'
                      : 'border-slate-700 bg-[#111923] text-slate-200 hover:border-slate-600'
                }`}
              >
                {renderAppIcon(appId, 'h-3.5 w-3.5')}
                <span>{def.shortLabel}</span>
                {typeof badge === 'number' && badge > 0 && (
                  <span className="font-mono-tabular text-[10px] text-amber-300">{badge}</span>
                )}
              </button>
            );
          })}

          {awos.openWindowIds.length > 1 && (
            <button
              type="button"
              title="Switch Window (Alt+Tab)"
              onClick={() => cycleAwosWindowFocus()}
              className="hidden sm:flex items-center gap-1 rounded border border-slate-800 bg-[#0e161f] px-2 py-1 text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Layers className="h-3 w-3" />
              <span>Switch</span>
            </button>
          )}
        </div>

        {/* Right: System Tray (Focus/Energy, Clock/Speed, Notifications, Stand Up) */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden xl:flex items-center gap-2 rounded border border-slate-800 bg-[#0d141c] px-2.5 py-1 font-mono-tabular text-[11px] text-slate-400">
            <span>Focus {Math.round(player.needs.focus)}%</span>
            <span>·</span>
            <span>Energy {Math.round(player.needs.energy)}%</span>
          </div>

          <div className="flex items-center gap-1 rounded border border-slate-800 bg-[#0d141c] px-2 py-1">
            <button
              type="button"
              onClick={toggleClockPause}
              className={`rounded px-1.5 py-0.5 text-[11px] cursor-pointer whitespace-nowrap ${
                clock.paused
                  ? 'bg-amber-500 font-semibold text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {clock.paused ? 'Resume' : 'Hold'}
            </button>
            {([1, 2, 5] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setSpeedMultiplier(spd)}
                className={`rounded px-1.5 py-0.5 font-mono-tabular text-[11px] cursor-pointer ${
                  clock.speedMultiplier === spd && !clock.paused
                    ? 'border border-teal-500/40 bg-teal-500/20 text-teal-200'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <div className="hidden md:flex flex-col items-end leading-tight font-mono-tabular">
            <span className="text-[11px] font-semibold text-amber-300">
              {formatClockTime(clock.minuteOfDay)}
              {shiftEndDue ? ' · Handover Due' : ''}
            </span>
            <span className="text-[10px] text-slate-400">
              {formatCalendarDate(clock.day)} · Shift #{shiftIndex}
            </span>
          </div>

          <button
            type="button"
            data-testid="awos-notifications-button"
            aria-label="Notification Center"
            onClick={() =>
              updateAwosState({
                notificationCenterOpen: !awos.notificationCenterOpen,
                startMenuOpen: false,
                switcherOpen: false,
              })
            }
            className={`relative flex items-center justify-center rounded border px-2 py-1.5 cursor-pointer ${
              awos.notificationCenterOpen
                ? 'border-teal-400 bg-teal-500/20 text-teal-200'
                : 'border-slate-800 bg-[#0d141c] text-slate-300 hover:border-slate-600'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            {unreadNotifs > 0 && (
              <span className="ml-1 font-mono-tabular text-[10px] font-semibold text-amber-300">
                {unreadNotifs}
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="stand-up-button"
            onClick={handleStandUp}
            className="flex items-center gap-1.5 rounded border border-amber-500/50 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Stand Up [Esc]</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
