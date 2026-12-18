import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { OfficeAudioEngine } from '../game/audio/audioEngine';
import { useNightwatchStore } from '../game/store';
import {
  formatCalendarDate,
  formatClockTime,
  getShiftType,
  hasReachedShiftEnd,
} from '../game/time/clock';
import { SocAlertsTab } from './soc/SocAlertsTab';
import { SocAssetsTab } from './soc/SocAssetsTab';
import { SocCalendarTab } from './soc/SocCalendarTab';
import { SocCareerTab } from './soc/SocCareerTab';
import { SocCompanyTab } from './soc/SocCompanyTab';
import { SocEventsTab } from './soc/SocEventsTab';
import { SocExecutiveTab } from './soc/SocExecutiveTab';
import { SocIncidentsTab } from './soc/SocIncidentsTab';
import { SocInvestigationsTab } from './soc/SocInvestigationsTab';
import { SocMessagesTab } from './soc/SocMessagesTab';
import { SocOverviewTab } from './soc/SocOverviewTab';
import { SocProjectsTab } from './soc/SocProjectsTab';
import { SocReportsTab } from './soc/SocReportsTab';
import { SocSpecializationsTab } from './soc/SocSpecializationsTab';
import { SocTeamTab } from './soc/SocTeamTab';
import { SocTabId } from './soc/socStyles';

interface SocWorkstationOverlayProps {
  audioEngine: OfficeAudioEngine;
}

export function SocWorkstationOverlay({ audioEngine }: SocWorkstationOverlayProps) {
  const clock = useNightwatchStore((s) => s.clock);
  const player = useNightwatchStore((s) => s.player);
  const soc = useNightwatchStore((s) => s.soc);
  const career = useNightwatchStore((s) => s.career);
  const operations = useNightwatchStore((s) => s.operations);
  const specializations = useNightwatchStore((s) => s.specializations);
  const standUpFromWorkstation = useNightwatchStore((s) => s.standUpFromWorkstation);
  const setSpeedMultiplier = useNightwatchStore((s) => s.setSpeedMultiplier);
  const toggleClockPause = useNightwatchStore((s) => s.toggleClockPause);

  const [activeTab, setActiveTab] = useState<SocTabId>('overview');
  const [selectedAlertId, setSelectedAlertId] = useState<string>(soc.alerts[0]?.id ?? '');
  const [selectedAssetId, setSelectedAssetId] = useState<string>(soc.assets[0]?.id ?? '');
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>(
    soc.incidents[0]?.id ?? '',
  );

  const shiftIndex = Math.max(1, career.currentShiftIndex || 1);
  const shiftEndDue = hasReachedShiftEnd(
    clock,
    career.currentShiftStartDay || 1,
    career.currentShiftStartTotalMinutes || 0,
  );
  const openAlertsCount = soc.alerts.filter((a) => a.status !== 'Closed').length;
  const openIncidentsCount = soc.incidents.filter((i) => i.status !== 'Closed').length;
  const reportsCount = soc.incidents.filter((i) => Boolean(i.report)).length;
  const unreadMessagesCount = career.messages.filter((m) => !m.read).length;
  const totalHypothesesCount = soc.alerts.reduce(
    (sum, a) => sum + (a.hypotheses?.length ?? 0),
    0,
  );
  const activeProjectsCount = operations.projects.filter((p) => p.status === 'Active').length;
  const activeDelegationsCount = operations.teamProfiles.filter((t) => Boolean(t.assignedAlertId)).length;
  const pendingSpecCount =
    specializations.forensics.filter((f) => f.status === 'Queued').length +
    specializations.cloudFindings.filter((c) => c.status === 'Open').length +
    specializations.vulnerabilities.filter((v) => v.status === 'Open').length;

  const handleStandUp = () => {
    audioEngine.play('stand');
    standUpFromWorkstation();
  };

  const tabs: Array<{ id: SocTabId; label: string; count?: number }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'alerts', label: 'Alerts', count: openAlertsCount },
    {
      id: 'investigations',
      label: 'Investigations',
      count: totalHypothesesCount > 0 ? totalHypothesesCount : undefined,
    },
    { id: 'incidents', label: 'Incidents', count: openIncidentsCount },
    { id: 'reports', label: 'Reports', count: reportsCount > 0 ? reportsCount : undefined },
    { id: 'events', label: 'Live Events', count: soc.events.length },
    { id: 'assets', label: 'Assets', count: soc.assets.length },
    {
      id: 'messages',
      label: 'Messages',
      count: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
    },
    { id: 'calendar', label: 'Shifts' },
    {
      id: 'team',
      label: 'Team',
      count: activeDelegationsCount > 0 ? activeDelegationsCount : undefined,
    },
    {
      id: 'projects',
      label: 'Projects',
      count: activeProjectsCount > 0 ? activeProjectsCount : undefined,
    },
    {
      id: 'specializations',
      label: 'Specializations',
      count: pendingSpecCount > 0 ? pendingSpecCount : undefined,
    },
    { id: 'career', label: 'Career' },
    { id: 'executive', label: 'Leadership' },
    { id: 'company', label: 'Company' },
  ];

  return (
    <div
      data-testid="soc-workstation-ui"
      className="fixed inset-0 z-20 flex items-center justify-center bg-[#04070b]/86 p-3 md:p-6"
    >
      <div className="flex h-full max-h-[840px] w-full max-w-[1320px] flex-col overflow-hidden rounded border border-teal-800/70 bg-[#081014] shadow-2xl">
        {/* Workstation Terminal Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-teal-900/80 bg-[#0b171b] px-5 py-3">
          <div className="flex items-center gap-4">
            <span className="font-display text-xl font-bold tracking-wider text-teal-300">
              NIGHTWATCH SOC
            </span>
            <span className="hidden sm:inline text-xs text-slate-400">
              Asterion Technologies · Workstation #01
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Synced Clock + Speed Controls */}
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span className="font-mono-tabular text-sm font-semibold text-amber-300">
                {formatClockTime(clock.minuteOfDay)}
              </span>
              <span className="text-slate-400">
                {formatCalendarDate(clock.day)} · Shift #{shiftIndex} ({getShiftType(clock.minuteOfDay)})
              </span>
              {shiftEndDue && (
                <span className="text-[11px] font-semibold text-amber-300">
                  Handover Due
                </span>
              )}
              <div className="ml-1 flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggleClockPause}
                  className={`rounded px-2 py-0.5 text-[11px] cursor-pointer ${
                    clock.paused
                      ? 'bg-amber-500 text-slate-950 font-semibold'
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
                        ? 'bg-teal-500/20 text-teal-200 border border-teal-500/40'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>

            <div className="hidden lg:block text-xs text-slate-400 font-mono-tabular">
              Focus {Math.round(player.needs.focus)}% · Energy {Math.round(player.needs.energy)}%
            </div>

            <button
              type="button"
              data-testid="stand-up-button"
              onClick={handleStandUp}
              className="flex items-center gap-1.5 rounded border border-amber-500/50 bg-amber-500/15 px-3.5 py-1.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Stand Up [Esc]</span>
            </button>
          </div>
        </header>

        {/* Primary SOC Navigation Strip */}
        <nav
          aria-label="SOC Sections"
          className="flex items-center gap-1 overflow-x-auto border-b border-teal-900/60 bg-[#091317] px-4 py-1.5"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            const isHandoverDueTab = tab.id === 'calendar' && shiftEndDue;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  audioEngine.play('click');
                  setActiveTab(tab.id);
                }}
                className={`flex items-center gap-2 rounded px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-500/20 text-teal-200 border border-teal-500/40'
                    : isHandoverDueTab
                      ? 'border border-amber-500/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                }`}
              >
                <span>{tab.label}</span>
                {isHandoverDueTab && (
                  <span className="font-mono-tabular text-[10px] font-semibold text-amber-300">
                    Due
                  </span>
                )}
                {typeof tab.count === 'number' && (
                  <span className="font-mono-tabular text-[11px] text-slate-400">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Tab Workspace */}
        <div className="flex-1 overflow-hidden">
          {activeTab === 'overview' && (
            <SocOverviewTab
              onOpenAlert={(alertId) => {
                setSelectedAlertId(alertId);
                setActiveTab('alerts');
              }}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'alerts' && (
            <SocAlertsTab
              selectedAlertId={selectedAlertId}
              onSelectAlert={(id) => setSelectedAlertId(id)}
              onInspectAsset={(assetId) => {
                setSelectedAssetId(assetId);
                setActiveTab('assets');
              }}
              onIncidentCreated={(incId) => {
                setSelectedIncidentId(incId);
                setActiveTab('incidents');
              }}
              onOpenEvidenceWorkspace={(alertId) => {
                setSelectedAlertId(alertId);
                setActiveTab('investigations');
              }}
            />
          )}

          {activeTab === 'investigations' && (
            <SocInvestigationsTab
              selectedAlertId={selectedAlertId}
              onSelectAlert={(id) => setSelectedAlertId(id)}
              onOpenIncident={(incId) => {
                setSelectedIncidentId(incId);
                setActiveTab('incidents');
              }}
              onInspectAsset={(assetId) => {
                setSelectedAssetId(assetId);
                setActiveTab('assets');
              }}
            />
          )}

          {activeTab === 'incidents' && (
            <SocIncidentsTab
              selectedIncidentId={selectedIncidentId}
              onSelectIncident={(id) => setSelectedIncidentId(id)}
              onOpenAlert={(alertId) => {
                setSelectedAlertId(alertId);
                setActiveTab('alerts');
              }}
              onOpenReport={(incId) => {
                setSelectedIncidentId(incId);
                setActiveTab('reports');
              }}
            />
          )}

          {activeTab === 'reports' && (
            <SocReportsTab
              selectedIncidentId={selectedIncidentId}
              onSelectIncident={(id) => setSelectedIncidentId(id)}
              onOpenIncident={(incId) => {
                setSelectedIncidentId(incId);
                setActiveTab('incidents');
              }}
            />
          )}

          {activeTab === 'events' && <SocEventsTab />}

          {activeTab === 'assets' && (
            <SocAssetsTab
              selectedAssetId={selectedAssetId}
              onSelectAsset={(id) => setSelectedAssetId(id)}
              onOpenAlert={(alertId) => {
                setSelectedAlertId(alertId);
                setActiveTab('alerts');
              }}
            />
          )}

          {activeTab === 'messages' && (
            <SocMessagesTab
              onOpenAlert={(alertId) => {
                setSelectedAlertId(alertId);
                setActiveTab('alerts');
              }}
            />
          )}

          {activeTab === 'calendar' && <SocCalendarTab />}

          {activeTab === 'team' && (
            <SocTeamTab
              onOpenAlert={(alertId) => {
                setSelectedAlertId(alertId);
                setActiveTab('alerts');
              }}
            />
          )}

          {activeTab === 'projects' && <SocProjectsTab />}

          {activeTab === 'specializations' && (
            <SocSpecializationsTab
              onOpenAlert={(alertId) => {
                setSelectedAlertId(alertId);
                setActiveTab('alerts');
              }}
              onInspectAsset={(assetId) => {
                setSelectedAssetId(assetId);
                setActiveTab('assets');
              }}
            />
          )}

          {activeTab === 'career' && <SocCareerTab />}

          {activeTab === 'executive' && <SocExecutiveTab />}

          {activeTab === 'company' && <SocCompanyTab />}
        </div>
      </div>
    </div>
  );
}
