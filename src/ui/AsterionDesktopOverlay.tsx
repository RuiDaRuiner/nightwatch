import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Building2,
  Calendar,
  FolderOpen,
  LifeBuoy,
  LogOut,
  Mail,
  Maximize2,
  MessageSquare,
  Minimize2,
  Minus,
  Shield,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getRankDef } from '../game/career/careerSimulation';
import { AwosAppId, SocCenterTabId } from '../game/desktop/types';
import { useNightwatchStore } from '../game/store';
import { formatCalendarDate, formatClockTime } from '../game/time/clock';
import { OfficeAudioEngine } from '../game/audio/audioEngine';
import {
  AsterionChatApp,
  AsterionMailApp,
  AsterionPortalApp,
  CalendarApp,
  FileExplorerApp,
  ServiceDeskApp,
} from './desktop/AwosCompanionApps';
import { SocCenterApp } from './desktop/SocCenterApp';

interface AsterionDesktopOverlayProps {
  audioEngine: OfficeAudioEngine;
}

interface AppMeta {
  id: AwosAppId;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: typeof Shield;
  accent: string;
}

const AWOS_APPS: AppMeta[] = [
  {
    id: 'soc_center',
    label: 'SOC Center',
    shortLabel: 'SOC Center',
    subtitle: 'Alerts, triage, logs & team',
    icon: Shield,
    accent: 'text-teal-300',
  },
  {
    id: 'mail',
    label: 'Asterion Mail',
    shortLabel: 'Mail',
    subtitle: 'Handovers & corporate email',
    icon: Mail,
    accent: 'text-sky-300',
  },
  {
    id: 'chat',
    label: 'Asterion Chat',
    shortLabel: 'Chat',
    subtitle: 'Team direct messages',
    icon: MessageSquare,
    accent: 'text-emerald-300',
  },
  {
    id: 'service_desk',
    label: 'Service Desk',
    shortLabel: 'Service Desk',
    subtitle: 'Change tickets & IT support',
    icon: LifeBuoy,
    accent: 'text-amber-300',
  },
  {
    id: 'files',
    label: 'File Explorer',
    shortLabel: 'Files',
    subtitle: 'Runbooks, handovers & PIRs',
    icon: FolderOpen,
    accent: 'text-slate-200',
  },
  {
    id: 'calendar',
    label: 'Calendar',
    shortLabel: 'Calendar',
    subtitle: 'Shifts & maintenance windows',
    icon: Calendar,
    accent: 'text-indigo-300',
  },
  {
    id: 'portal',
    label: 'Asterion Portal',
    shortLabel: 'Portal',
    subtitle: 'Posture, career & handover',
    icon: Building2,
    accent: 'text-teal-200',
  },
];

interface DesktopNotificationItem {
  id: string;
  source: 'SOC Center' | 'Asterion Mail' | 'Asterion Chat' | 'Operations';
  appId?: AwosAppId;
  alertId?: string;
  openJournal?: boolean;
  title: string;
  detail: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'critical';
  unread: boolean;
}

export function AsterionDesktopOverlay({ audioEngine }: AsterionDesktopOverlayProps) {
  const clock = useNightwatchStore((s) => s.clock);
  const player = useNightwatchStore((s) => s.player);
  const career = useNightwatchStore((s) => s.career);
  const soc = useNightwatchStore((s) => s.soc);
  const desktop = useNightwatchStore((s) => s.desktop);
  const events = useNightwatchStore((s) => s.events);
  const settings = useNightwatchStore((s) => s.settings);
  const feedbackBanner = useNightwatchStore((s) => s.feedbackBanner);

  const standUpFromWorkstation = useNightwatchStore((s) => s.standUpFromWorkstation);
  const setSpeedMultiplier = useNightwatchStore((s) => s.setSpeedMultiplier);
  const toggleClockPause = useNightwatchStore((s) => s.toggleClockPause);
  const updateAwosState = useNightwatchStore((s) => s.updateAwosState);
  const updateSettings = useNightwatchStore((s) => s.updateSettings);
  const setActiveModal = useNightwatchStore((s) => s.setActiveModal);
  const markAllCommsRead = useNightwatchStore((s) => s.markAllCommsRead);

  const [notifOpen, setNotifOpen] = useState(false);
  const [dismissedNotifIds, setDismissedNotifIds] = useState<string[]>([]);
  const [maximizedMap, setMaximizedMap] = useState<Partial<Record<AwosAppId, boolean>>>({
    soc_center: true,
  });

  const awos = desktop.awos;
  const focusedApp = awos.focusedWindowId;
  const startMenuOpen = awos.startMenuOpen;

  const unreadMail = career.messages.filter((m) => !m.read).length;
  const unreadChat = desktop.chatMessages.filter((m) => !m.read).length;
  const openAlertsCount = soc.alerts.filter((a) => a.status !== 'Closed').length;
  const openTicketsCount = desktop.tickets.filter((t) => t.status === 'Open').length;

  const appBadges: Partial<Record<AwosAppId, number>> = {
    soc_center: openAlertsCount,
    mail: unreadMail,
    chat: unreadChat,
    service_desk: openTicketsCount,
  };

  // Real derived notifications from live simulation state
  const notifications = useMemo<DesktopNotificationItem[]>(() => {
    const items: DesktopNotificationItem[] = [];

    soc.alerts
      .filter((a) => a.status !== 'Closed' && (a.severity === 'Critical' || a.severity === 'High'))
      .slice(0, 4)
      .forEach((a) => {
        items.push({
          id: `alert:${a.id}`,
          source: 'SOC Center',
          appId: 'soc_center',
          alertId: a.id,
          title: `${a.severity} Alert · ${a.id}`,
          detail: `${a.title} (${a.assetId})`,
          timestamp: a.timestamp,
          severity: a.severity === 'Critical' ? 'critical' : 'warning',
          unread: a.status === 'New',
        });
      });

    career.messages
      .filter((m) => !m.read)
      .slice(0, 4)
      .forEach((m) => {
        items.push({
          id: `mail:${m.id}`,
          source: 'Asterion Mail',
          appId: 'mail',
          title: m.senderName,
          detail: m.subject,
          timestamp: m.timestamp,
          severity: 'info',
          unread: true,
        });
      });

    desktop.chatMessages
      .filter((m) => !m.read)
      .slice(0, 4)
      .forEach((m) => {
        items.push({
          id: `chat:${m.id}`,
          source: 'Asterion Chat',
          appId: 'chat',
          title: m.senderName,
          detail: m.body,
          timestamp: m.timestamp,
          severity: m.isShift5AssistOffer ? 'warning' : 'info',
          unread: true,
        });
      });

    events.activeEvents.slice(0, 3).forEach((ev) => {
      items.push({
        id: `event:${ev.instanceId}`,
        source: 'Operations',
        openJournal: true,
        title: ev.title,
        detail: `${ev.category} · Stage ${ev.currentStageIndex}/${ev.totalStages}`,
        timestamp: ev.startedTime,
        severity: ev.isParanormal || ev.environmentalEffect === 'fire_alarm' ? 'warning' : 'info',
        unread: ev.awaitingPlayerChoice,
      });
    });

    desktop.authorizationLog.slice(0, 2).forEach((rec) => {
      items.push({
        id: `auth:${rec.id}`,
        source: 'SOC Center',
        appId: 'soc_center',
        title: `${rec.requestKind} ${rec.status}`,
        detail: `${rec.actionId} on ${rec.targetRef} · ${rec.reviewerName}`,
        timestamp: rec.timestamp,
        severity: rec.status === 'Approved' ? 'info' : 'warning',
        unread: false,
      });
    });

    return items.filter((item) => !dismissedNotifIds.includes(item.id));
  }, [soc.alerts, career.messages, desktop.chatMessages, desktop.authorizationLog, events.activeEvents, dismissedNotifIds]);

  const unreadNotifCount = notifications.filter((n) => n.unread).length;

  const openApp = (appId: AwosAppId) => {
    audioEngine.play('click');
    const nextOpen = awos.openWindowIds.includes(appId)
      ? awos.openWindowIds
      : [...awos.openWindowIds, appId];
    const nextMin = awos.minimizedWindowIds.filter((id) => id !== appId);
    updateAwosState({
      openWindowIds: nextOpen,
      minimizedWindowIds: nextMin,
      focusedWindowId: appId,
      startMenuOpen: false,
    });
    setNotifOpen(false);
  };

  const toggleMinimizeApp = (appId: AwosAppId) => {
    audioEngine.play('click');
    const isMin = awos.minimizedWindowIds.includes(appId);
    if (isMin) {
      updateAwosState({
        minimizedWindowIds: awos.minimizedWindowIds.filter((id) => id !== appId),
        focusedWindowId: appId,
        startMenuOpen: false,
      });
    } else if (focusedApp === appId) {
      const nextMin = [...awos.minimizedWindowIds, appId];
      const nextFocus =
        awos.openWindowIds.filter((id) => !nextMin.includes(id)).slice(-1)[0] ?? null;
      updateAwosState({
        minimizedWindowIds: nextMin,
        focusedWindowId: nextFocus,
      });
    } else {
      updateAwosState({
        focusedWindowId: appId,
        startMenuOpen: false,
      });
    }
  };

  const closeApp = (appId: AwosAppId) => {
    audioEngine.play('click');
    const nextOpen = awos.openWindowIds.filter((id) => id !== appId);
    const nextMin = awos.minimizedWindowIds.filter((id) => id !== appId);
    const nextFocus =
      focusedApp === appId
        ? nextOpen.filter((id) => !nextMin.includes(id)).slice(-1)[0] ?? null
        : focusedApp;
    updateAwosState({
      openWindowIds: nextOpen,
      minimizedWindowIds: nextMin,
      focusedWindowId: nextFocus,
    });
  };

  const jumpToAlert = (alertId: string) => {
    audioEngine.play('click');
    const nextOpen = awos.openWindowIds.includes('soc_center')
      ? awos.openWindowIds
      : [...awos.openWindowIds, 'soc_center' as AwosAppId];
    updateAwosState({
      openWindowIds: nextOpen,
      minimizedWindowIds: awos.minimizedWindowIds.filter((id) => id !== 'soc_center'),
      focusedWindowId: 'soc_center',
      selectedAlertId: alertId,
      activeSocTab: 'case_workspace',
      startMenuOpen: false,
    });
    setNotifOpen(false);
  };

  // Ensure SOC Center opens on first entry into AWOS if no window was open yet
  useEffect(() => {
    if (awos.openWindowIds.length === 0 && awos.focusedWindowId === null) {
      updateAwosState({
        openWindowIds: ['soc_center'],
        focusedWindowId: 'soc_center',
      });
    }
  }, [awos.openWindowIds.length, awos.focusedWindowId, updateAwosState]);

  // Escape closes Start Menu / Notification Center first, otherwise stands up cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (notifOpen) {
        setNotifOpen(false);
        return;
      }
      if (startMenuOpen) {
        updateAwosState({ startMenuOpen: false });
        return;
      }
      const activeModal = useNightwatchStore.getState().activeModal;
      if (activeModal !== 'none') return;
      audioEngine.play('stand');
      standUpFromWorkstation();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [notifOpen, startMenuOpen, updateAwosState, standUpFromWorkstation, audioEngine]);

  const activeMeta = focusedApp ? AWOS_APPS.find((a) => a.id === focusedApp) : null;
  const activeMaximized = focusedApp ? maximizedMap[focusedApp] !== false : true;
  const showActiveWindow =
    Boolean(focusedApp) &&
    awos.openWindowIds.includes(focusedApp!) &&
    !awos.minimizedWindowIds.includes(focusedApp!);

  const groupedNotifs = useMemo(() => {
    const order: DesktopNotificationItem['source'][] = [
      'SOC Center',
      'Operations',
      'Asterion Mail',
      'Asterion Chat',
    ];
    return order
      .map((source) => ({
        source,
        items: notifications.filter((n) => n.source === source),
      }))
      .filter((g) => g.items.length > 0);
  }, [notifications]);

  const rankTitle = getRankDef(career.rankId).title;

  return (
    <div
      data-testid="soc-workstation-ui"
      className="fixed inset-0 z-20 flex flex-col overflow-hidden bg-[#070d16] text-slate-100"
    >
      {/* Desktop Surface with subtle corporate Asterion geometry */}
      <div
        className="relative flex-1 min-h-0 overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 72% 28%, rgba(20, 184, 166, 0.11), transparent 52%), radial-gradient(ellipse at 18% 82%, rgba(56, 189, 248, 0.08), transparent 48%), linear-gradient(155deg, #0b1320 0%, #070d16 55%, #060a12 100%)',
        }}
        onClick={() => {
          if (startMenuOpen) updateAwosState({ startMenuOpen: false });
          if (notifOpen) setNotifOpen(false);
        }}
      >
        {/* Subtle Asterion Desktop Watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.20]"
        >
          <div className="flex flex-col items-center gap-3">
            <svg viewBox="0 0 80 80" className="h-28 w-28 text-teal-400/80">
              <polygon
                points="40,6 70,23 70,57 40,74 10,57 10,23"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M25 54L40 24L55 54M30 44H50"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="square"
              />
            </svg>
            <div className="font-display text-2xl tracking-[0.28em] text-slate-200">
              ASTERION TECHNOLOGIES
            </div>
            <div className="text-xs tracking-[0.22em] text-slate-300">
              WORKSTATION OPERATING SYSTEM
            </div>
          </div>
        </div>

        {/* Left Desktop Shortcuts */}
        <div className="relative z-10 flex h-full w-28 flex-col gap-1.5 p-3">
          {AWOS_APPS.map((app) => {
            const Icon = app.icon;
            const badge = appBadges[app.id] ?? 0;
            return (
              <button
                key={app.id}
                type="button"
                data-testid={`awos-shortcut-${app.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  openApp(app.id);
                }}
                className="group relative flex flex-col items-center gap-1 rounded px-2 py-2.5 text-center transition-colors hover:bg-slate-800/60 cursor-pointer"
              >
                <div className="relative flex h-10 w-10 items-center justify-center rounded border border-slate-700/70 bg-[#101927] transition-colors group-hover:border-teal-500/45 group-hover:bg-[#142235]">
                  <Icon className={`h-5 w-5 ${app.accent}`} />
                  {badge > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded bg-amber-500 px-1 font-mono-tabular text-[10px] font-bold text-slate-950">
                      {badge}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium leading-tight text-slate-200 drop-shadow-sm">
                  {app.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Focused Application Window */}
        {showActiveWindow && activeMeta && (
          <div
            data-testid={`awos-window-${activeMeta.id}`}
            onClick={(e) => e.stopPropagation()}
            className={`awos-window-enter absolute z-20 flex flex-col overflow-hidden border border-slate-700/80 bg-[#0b111b] shadow-2xl ${
              activeMaximized
                ? 'inset-3 rounded-md'
                : 'left-32 right-8 top-6 bottom-6 rounded-md'
            }`}
          >
            {/* Window Title Bar */}
            <header className="flex h-10 shrink-0 items-center justify-between border-b border-slate-800 bg-[#111a28] px-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <activeMeta.icon className={`h-4 w-4 shrink-0 ${activeMeta.accent}`} />
                <span className="truncate text-xs font-semibold text-slate-100">
                  {activeMeta.label}
                </span>
                <span className="hidden sm:inline text-[11px] text-slate-400">
                  · {activeMeta.subtitle}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Minimize window"
                  title="Minimize"
                  onClick={() => toggleMinimizeApp(activeMeta.id)}
                  className="flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={activeMaximized ? 'Restore window' : 'Maximize window'}
                  title={activeMaximized ? 'Restore' : 'Maximize'}
                  onClick={() => {
                    audioEngine.play('click');
                    setMaximizedMap((prev) => ({
                      ...prev,
                      [activeMeta.id]: !activeMaximized,
                    }));
                  }}
                  className="flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
                >
                  {activeMaximized ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Close window"
                  title="Close"
                  onClick={() => closeApp(activeMeta.id)}
                  className="flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </header>

            {/* App Content */}
            <div className="min-h-0 flex-1 overflow-hidden">
              {activeMeta.id === 'soc_center' && (
                <SocCenterApp
                  audioEngine={audioEngine}
                  activeTab={awos.activeSocTab}
                  onChangeTab={(tab: SocCenterTabId) => updateAwosState({ activeSocTab: tab })}
                  selectedAlertId={awos.selectedAlertId}
                  onSelectAlert={(alertId) => updateAwosState({ selectedAlertId: alertId })}
                  onOpenApp={openApp}
                />
              )}
              {activeMeta.id === 'mail' && (
                <AsterionMailApp
                  audioEngine={audioEngine}
                  onOpenApp={openApp}
                  onJumpToAlert={jumpToAlert}
                />
              )}
              {activeMeta.id === 'service_desk' && (
                <ServiceDeskApp
                  audioEngine={audioEngine}
                  onOpenApp={openApp}
                  onJumpToAlert={jumpToAlert}
                />
              )}
              {activeMeta.id === 'chat' && (
                <AsterionChatApp
                  audioEngine={audioEngine}
                  onOpenApp={openApp}
                  onJumpToAlert={jumpToAlert}
                />
              )}
              {activeMeta.id === 'files' && (
                <FileExplorerApp
                  audioEngine={audioEngine}
                  onOpenApp={openApp}
                  onJumpToAlert={jumpToAlert}
                />
              )}
              {activeMeta.id === 'calendar' && (
                <CalendarApp
                  audioEngine={audioEngine}
                  onOpenApp={openApp}
                  onJumpToAlert={jumpToAlert}
                />
              )}
              {activeMeta.id === 'portal' && (
                <AsterionPortalApp
                  audioEngine={audioEngine}
                  onOpenApp={openApp}
                  onJumpToAlert={jumpToAlert}
                />
              )}
            </div>
          </div>
        )}

        {/* Inline Feedback Toast */}
        {feedbackBanner && (
          <div
            role="status"
            className={`pointer-events-none fixed bottom-16 left-1/2 z-30 -translate-x-1/2 rounded border px-4 py-2 text-xs font-medium shadow-xl ${
              feedbackBanner.tone === 'positive'
                ? 'border-teal-500/45 bg-[#0c1d1c] text-teal-200'
                : feedbackBanner.tone === 'warning'
                  ? 'border-amber-500/50 bg-[#1e170b] text-amber-200'
                  : 'border-slate-700 bg-[#101826] text-slate-200'
            }`}
          >
            {feedbackBanner.text}
          </div>
        )}

        {/* Start Menu */}
        {startMenuOpen && (
          <div
            data-testid="awos-start-menu"
            onClick={(e) => e.stopPropagation()}
            className="awos-panel-enter absolute bottom-2 left-2 z-40 w-80 overflow-hidden rounded-md border border-slate-700/85 bg-[#0e1623] shadow-2xl"
          >
            <div className="border-b border-slate-800 bg-[#131e2f] px-4 py-3">
              <div className="text-xs font-semibold text-slate-100">{player.name}</div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                {rankTitle} · Asterion Technologies
              </div>
            </div>
            <div className="grid grid-cols-1 divide-y divide-slate-800/60 p-1.5">
              {AWOS_APPS.map((app) => {
                const Icon = app.icon;
                const badge = appBadges[app.id] ?? 0;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => openApp(app.id)}
                    className="flex items-center justify-between gap-3 rounded px-3 py-2 text-left transition-colors hover:bg-[#162336] cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className={`h-4 w-4 shrink-0 ${app.accent}`} />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-slate-100">
                          {app.label}
                        </div>
                        <div className="truncate text-[11px] text-slate-400">{app.subtitle}</div>
                      </div>
                    </div>
                    {badge > 0 && (
                      <span className="font-mono-tabular text-[11px] font-semibold text-amber-300">
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between border-t border-slate-800 bg-[#0b111b] px-3 py-2">
              <button
                type="button"
                onClick={() => {
                  updateAwosState({ startMenuOpen: false });
                  setActiveModal('settings');
                }}
                className="text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Workstation Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.play('stand');
                  standUpFromWorkstation();
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Stand Up</span>
              </button>
            </div>
          </div>
        )}

        {/* Notification Center */}
        {notifOpen && (
          <aside
            data-testid="awos-notification-center"
            onClick={(e) => e.stopPropagation()}
            className="awos-panel-enter absolute bottom-2 right-2 top-2 z-40 flex w-80 sm:w-96 flex-col overflow-hidden rounded-md border border-slate-700/85 bg-[#0d1420] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 bg-[#121c2c] px-4 py-3">
              <div>
                <h2 className="text-xs font-semibold text-slate-100">Notification Center</h2>
                <p className="text-[11px] text-slate-400">
                  {unreadNotifCount} unread · {notifications.length} active
                </p>
              </div>
              <div className="flex items-center gap-2">
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.play('click');
                      markAllCommsRead();
                      setDismissedNotifIds(notifications.map((n) => n.id));
                    }}
                    className="text-[11px] font-medium text-teal-300 hover:underline cursor-pointer"
                  >
                    Clear all
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Close notifications"
                  onClick={() => setNotifOpen(false)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="awos-scroll flex-1 overflow-y-auto p-3 space-y-4">
              {groupedNotifs.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-slate-400 py-10">
                  <Bell className="mb-2 h-6 w-6 text-slate-600" />
                  <p className="text-xs font-medium text-slate-300">All clear</p>
                  <p className="mt-1 text-xs">
                    Incoming alerts, messages, and workplace updates will appear here.
                  </p>
                </div>
              ) : (
                groupedNotifs.map((group) => (
                  <div key={group.source} className="space-y-1.5">
                    <div className="px-1 text-[11px] font-semibold text-slate-400">
                      {group.source}
                    </div>
                    {group.items.map((item) => (
                      <div
                        key={item.id}
                        className="group rounded border border-slate-800 bg-[#111a28] p-3 transition-colors hover:border-slate-700"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (item.alertId) jumpToAlert(item.alertId);
                              else if (item.appId) openApp(item.appId);
                              else if (item.openJournal) {
                                setNotifOpen(false);
                                setActiveModal('journal');
                              }
                            }}
                            className="min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-2 text-xs">
                              <span
                                className={`font-semibold ${
                                  item.severity === 'critical'
                                    ? 'text-rose-400'
                                    : item.severity === 'warning'
                                      ? 'text-amber-300'
                                      : 'text-slate-100'
                                }`}
                              >
                                {item.title}
                              </span>
                              {item.unread && (
                                <span className="text-[10px] font-medium text-teal-400">
                                  Unread
                                </span>
                              )}
                            </div>
                            <p className="mt-1 line-clamp-2 text-xs text-slate-300">
                              {item.detail}
                            </p>
                            <div className="mt-1.5 font-mono-tabular text-[10px] text-slate-400">
                              {item.timestamp}
                            </div>
                          </button>
                          <button
                            type="button"
                            aria-label={`Dismiss ${item.title}`}
                            onClick={() =>
                              setDismissedNotifIds((prev) =>
                                prev.includes(item.id) ? prev : [...prev, item.id],
                              )
                            }
                            className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-slate-200 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Taskbar */}
      <footer className="relative z-30 flex h-12 shrink-0 items-center justify-between gap-3 border-t border-slate-800 bg-[#0b121e] px-2.5">
        {/* Left: Start Button + Open Apps */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            data-testid="awos-start-button"
            onClick={(e) => {
              e.stopPropagation();
              audioEngine.play('click');
              setNotifOpen(false);
              updateAwosState({ startMenuOpen: !startMenuOpen });
            }}
            className={`flex h-8 shrink-0 items-center gap-2 rounded px-3 text-xs font-semibold transition-colors cursor-pointer ${
              startMenuOpen
                ? 'bg-teal-500/20 text-teal-200 border border-teal-500/45'
                : 'bg-[#131d2d] text-slate-100 border border-slate-700/75 hover:bg-[#1a283d]'
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-teal-400" aria-hidden="true">
              <path
                d="M5 19L12 5L19 19M8 14H16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="square"
              />
            </svg>
            <span className="hidden sm:inline">Asterion</span>
          </button>

          <div className="h-5 w-px bg-slate-800 mx-0.5 shrink-0" />

          {awos.openWindowIds.map((appId) => {
            const meta = AWOS_APPS.find((a) => a.id === appId);
            if (!meta) return null;
            const Icon = meta.icon;
            const isFocused = focusedApp === appId && !awos.minimizedWindowIds.includes(appId);
            const isMin = awos.minimizedWindowIds.includes(appId);
            const badge = appBadges[appId] ?? 0;
            return (
              <button
                key={appId}
                type="button"
                onClick={() => toggleMinimizeApp(appId)}
                className={`relative flex h-8 shrink-0 items-center gap-2 rounded px-2.5 text-xs transition-colors cursor-pointer ${
                  isFocused
                    ? 'bg-[#162438] text-slate-100 border border-teal-500/35'
                    : isMin
                      ? 'bg-[#0e1522] text-slate-400 border border-slate-800 hover:text-slate-200'
                      : 'bg-[#111a28] text-slate-300 border border-slate-800 hover:bg-[#162234]'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${meta.accent}`} />
                <span className="hidden md:inline max-w-[110px] truncate">{meta.shortLabel}</span>
                {badge > 0 && (
                  <span className="font-mono-tabular text-[10px] font-semibold text-amber-300">
                    {badge}
                  </span>
                )}
                {isFocused && (
                  <span className="absolute inset-x-2 bottom-0 h-[2px] bg-teal-400" />
                )}
              </button>
            );
          })}
        </div>

        {/* Right: Clock Speed, Tray, Notification Bell, Stand Up */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden lg:flex items-center gap-1 rounded border border-slate-800 bg-[#0e1623] p-0.5">
            <button
              type="button"
              onClick={() => toggleClockPause()}
              className={`rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                clock.paused
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {clock.paused ? 'Paused' : 'Hold'}
            </button>
            {([1, 2, 5] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setSpeedMultiplier(spd)}
                className={`rounded px-1.5 py-0.5 font-mono-tabular text-[11px] cursor-pointer ${
                  !clock.paused && clock.speedMultiplier === spd
                    ? 'bg-teal-500/20 text-teal-300'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-label={settings.audio.muted ? 'Unmute Audio' : 'Mute Audio'}
            onClick={() =>
              updateSettings((prev) => ({
                ...prev,
                audio: { ...prev.audio, muted: !prev.audio.muted },
              }))
            }
            className="flex h-8 w-8 items-center justify-center rounded border border-transparent text-slate-300 hover:border-slate-700 hover:bg-[#141f30] cursor-pointer"
          >
            {settings.audio.muted ? (
              <VolumeX className="h-4 w-4 text-rose-400" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            data-testid="awos-notif-button"
            aria-label="Notification Center"
            onClick={(e) => {
              e.stopPropagation();
              audioEngine.play('click');
              updateAwosState({ startMenuOpen: false });
              setNotifOpen((prev) => !prev);
            }}
            className={`relative flex h-8 w-8 items-center justify-center rounded border transition-colors cursor-pointer ${
              notifOpen
                ? 'border-teal-500/45 bg-teal-500/15 text-teal-200'
                : 'border-transparent text-slate-300 hover:border-slate-700 hover:bg-[#141f30]'
            }`}
          >
            <Bell className="h-4 w-4" />
            {unreadNotifCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded bg-amber-500 px-1 font-mono-tabular text-[10px] font-bold text-slate-950">
                {unreadNotifCount}
              </span>
            )}
          </button>

          <div className="hidden sm:flex flex-col items-end leading-tight px-1">
            <span className="font-mono-tabular text-xs font-semibold text-slate-100">
              {formatClockTime(clock.minuteOfDay)}
            </span>
            <span className="text-[10px] text-slate-400">
              {formatCalendarDate(clock.day)}
            </span>
          </div>

          <button
            type="button"
            data-testid="stand-up-button"
            onClick={() => {
              audioEngine.play('stand');
              standUpFromWorkstation();
            }}
            className="flex h-8 shrink-0 items-center gap-1.5 rounded border border-amber-500/40 bg-amber-500/15 px-3 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Stand Up</span>
            <span className="hidden md:inline font-mono-tabular text-[10px] text-amber-300/80">
              [Esc]
            </span>
          </button>
        </div>
      </footer>
    </div>
  );
}
