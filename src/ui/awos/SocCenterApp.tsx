import { useEffect, useState } from 'react';
import {
  Activity,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  HelpCircle,
  X,
} from 'lucide-react';
import { OfficeAudioEngine } from '../../game/audio/audioEngine';
import { getRankDef } from '../../game/career/careerSimulation';
import { canUseShift5SupervisedAssist } from '../../game/desktop/authority';
import { getShiftOnboardingGuide } from '../../game/desktop/desktopSimulation';
import { SocCenterTabId } from '../../game/desktop/types';
import { useNightwatchStore } from '../../game/store';
import { SocAlertsTab } from '../soc/SocAlertsTab';
import { SocAssetsTab } from '../soc/SocAssetsTab';
import { SocCareerTab } from '../soc/SocCareerTab';
import { SocCompanyTab } from '../soc/SocCompanyTab';
import { SocEventsTab } from '../soc/SocEventsTab';
import { SocExecutiveTab } from '../soc/SocExecutiveTab';
import { SocIncidentsTab } from '../soc/SocIncidentsTab';
import { SocInvestigationsTab } from '../soc/SocInvestigationsTab';
import { SocOverviewTab } from '../soc/SocOverviewTab';
import { SocProjectsTab } from '../soc/SocProjectsTab';
import { SocReportsTab } from '../soc/SocReportsTab';
import { SocSpecializationsTab } from '../soc/SocSpecializationsTab';
import { SocTeamTab } from '../soc/SocTeamTab';
import { SocTabId } from '../soc/socStyles';

type QueueSubView = 'overview' | 'alerts';
type CaseSubView = 'investigations' | 'incidents' | 'reports';
type NetworkSubView = 'events' | 'assets' | 'specializations';
type DeskSubView = 'career' | 'team' | 'projects' | 'executive' | 'company';

export function SocCenterApp({ audioEngine }: { audioEngine: OfficeAudioEngine }) {
  const soc = useNightwatchStore((s) => s.soc);
  const career = useNightwatchStore((s) => s.career);
  const desktop = useNightwatchStore((s) => s.desktop);
  const operations = useNightwatchStore((s) => s.operations);
  const specializations = useNightwatchStore((s) => s.specializations);
  const updateAwosState = useNightwatchStore((s) => s.updateAwosState);
  const openAwosApp = useNightwatchStore((s) => s.openAwosApp);
  const dismissOnboardingForShift = useNightwatchStore((s) => s.dismissOnboardingForShift);
  const acceptMarcusShift5Assist = useNightwatchStore((s) => s.acceptMarcusShift5Assist);

  const awos = desktop.awos;
  const activeTab: SocCenterTabId = awos.activeSocTab || 'shift_queue';

  const [queueView, setQueueView] = useState<QueueSubView>('overview');
  const [caseView, setCaseView] = useState<CaseSubView>('investigations');
  const [networkView, setNetworkView] = useState<NetworkSubView>('events');
  const [deskView, setDeskView] = useState<DeskSubView>('career');
  const [selectedAssetId, setSelectedAssetId] = useState<string>(soc.assets[0]?.id ?? '');

  const selectedAlertId =
    soc.alerts.find((a) => a.id === awos.selectedAlertId)?.id ?? soc.alerts[0]?.id ?? '';
  const selectedIncidentId =
    soc.incidents.find((i) => i.id === awos.selectedIncidentId)?.id ??
    soc.incidents[0]?.id ??
    '';

  useEffect(() => {
    if (awos.selectedIncidentId && activeTab === 'case_workspace') {
      setCaseView('incidents');
    }
  }, [awos.selectedIncidentId, activeTab]);

  const setActiveTab = (tab: SocCenterTabId) => {
    audioEngine.play('click');
    updateAwosState({ activeSocTab: tab });
  };

  const selectAlert = (alertId: string, goTo?: 'alerts' | 'investigations') => {
    updateAwosState({
      selectedAlertId: alertId,
      activeSocTab: goTo === 'investigations' ? 'case_workspace' : 'shift_queue',
    });
    if (goTo === 'investigations') {
      setCaseView('investigations');
    } else {
      setQueueView('alerts');
    }
  };

  const selectIncident = (incidentId: string, goTo: 'incidents' | 'reports' = 'incidents') => {
    updateAwosState({
      selectedIncidentId: incidentId,
      activeSocTab: 'case_workspace',
    });
    setCaseView(goTo);
  };

  const inspectAsset = (assetId: string) => {
    setSelectedAssetId(assetId);
    updateAwosState({ activeSocTab: 'network_logs' });
    setNetworkView('assets');
  };

  const handleLegacyTabNav = (legacyTab: SocTabId) => {
    switch (legacyTab) {
      case 'overview':
        updateAwosState({ activeSocTab: 'shift_queue' });
        setQueueView('overview');
        return;
      case 'alerts':
        updateAwosState({ activeSocTab: 'shift_queue' });
        setQueueView('alerts');
        return;
      case 'investigations':
        updateAwosState({ activeSocTab: 'case_workspace' });
        setCaseView('investigations');
        return;
      case 'incidents':
        updateAwosState({ activeSocTab: 'case_workspace' });
        setCaseView('incidents');
        return;
      case 'reports':
        updateAwosState({ activeSocTab: 'case_workspace' });
        setCaseView('reports');
        return;
      case 'events':
        updateAwosState({ activeSocTab: 'network_logs' });
        setNetworkView('events');
        return;
      case 'assets':
        updateAwosState({ activeSocTab: 'network_logs' });
        setNetworkView('assets');
        return;
      case 'specializations':
        updateAwosState({ activeSocTab: 'network_logs' });
        setNetworkView('specializations');
        return;
      case 'career':
        updateAwosState({ activeSocTab: 'desk_team' });
        setDeskView('career');
        return;
      case 'team':
        updateAwosState({ activeSocTab: 'desk_team' });
        setDeskView('team');
        return;
      case 'projects':
        updateAwosState({ activeSocTab: 'desk_team' });
        setDeskView('projects');
        return;
      case 'executive':
        updateAwosState({ activeSocTab: 'desk_team' });
        setDeskView('executive');
        return;
      case 'company':
        updateAwosState({ activeSocTab: 'desk_team' });
        setDeskView('company');
        return;
      case 'messages':
        openAwosApp('mail');
        return;
      case 'calendar':
        openAwosApp('calendar');
        return;
    }
  };

  const shiftIndex = Math.max(1, career.currentShiftIndex || 1);
  const rank = getRankDef(career.rankId);
  const onboardingGuide = getShiftOnboardingGuide(shiftIndex);
  const showOnboarding =
    Boolean(onboardingGuide) && !(desktop.dismissedOnboardingShifts ?? []).includes(shiftIndex);

  const shift5Candidate = soc.alerts.find((a) =>
    canUseShift5SupervisedAssist(career.rankId, shiftIndex, a, desktop),
  );

  const openAlertsCount = soc.alerts.filter((a) => a.status !== 'Closed').length;
  const openIncidentsCount = soc.incidents.filter((i) => i.status !== 'Closed').length;
  const activeProjectsCount = operations.projects.filter((p) => p.status === 'Active').length;
  const pendingSpecCount =
    specializations.forensics.filter((f) => f.status === 'Queued').length +
    specializations.cloudFindings.filter((c) => c.status === 'Open').length +
    specializations.vulnerabilities.filter((v) => v.status === 'Open').length;

  const topTabs: Array<{
    id: SocCenterTabId;
    label: string;
    icon: typeof ClipboardList;
    count?: number;
  }> = [
    {
      id: 'shift_queue',
      label: 'Shift Queue',
      icon: ClipboardList,
      count: openAlertsCount || undefined,
    },
    {
      id: 'case_workspace',
      label: 'Case Workspace',
      icon: FolderKanban,
      count: openIncidentsCount || undefined,
    },
    {
      id: 'network_logs',
      label: 'Network & Logs',
      icon: Activity,
      count: pendingSpecCount || undefined,
    },
    {
      id: 'desk_team',
      label: 'Desk & Team',
      icon: Briefcase,
      count: activeProjectsCount || undefined,
    },
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#081014] text-slate-200">
      {/* Strict 4-Tab Top-Level Navigation */}
      <nav
        aria-label="SOC Center Sections"
        data-testid="soc-center-nav"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0b141a] px-4 py-2"
      >
        <div className="flex items-center gap-1 overflow-x-auto">
          {topTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`soc-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 rounded px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'border border-teal-500/40 bg-teal-500/15 text-teal-200'
                    : 'border border-transparent text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="font-mono-tabular text-[11px] text-amber-300">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="hidden lg:flex items-center gap-3 text-[11px] text-slate-400">
          <span>
            Rank: <span className="font-medium text-slate-200">{rank.title}</span>
          </span>
          <span>·</span>
          <span className="font-mono-tabular">
            Posture {career.company.securityPosture}/100
          </span>
        </div>
      </nav>

      {/* Secondary Sub-View Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-[#091116] px-4 py-1.5 text-xs">
        {activeTab === 'shift_queue' && (
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'overview', label: 'Shift Overview' },
                { id: 'alerts', label: `Alert Queue (${openAlertsCount})` },
              ] as const
            ).map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setQueueView(sub.id)}
                className={`rounded px-2.5 py-1 font-medium cursor-pointer whitespace-nowrap ${
                  queueView === sub.id
                    ? 'bg-slate-800 text-teal-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'case_workspace' && (
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'investigations', label: 'Evidence & Hypotheses' },
                { id: 'incidents', label: `Incidents & Response (${soc.incidents.length})` },
                { id: 'reports', label: 'Post-Incident Reviews (PIR)' },
              ] as const
            ).map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setCaseView(sub.id)}
                className={`rounded px-2.5 py-1 font-medium cursor-pointer whitespace-nowrap ${
                  caseView === sub.id
                    ? 'bg-slate-800 text-teal-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'network_logs' && (
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'events', label: `Live Telemetry (${soc.events.length})` },
                { id: 'assets', label: `Asset Registry (${soc.assets.length})` },
                { id: 'specializations', label: 'Specialist Workbench' },
              ] as const
            ).map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setNetworkView(sub.id)}
                className={`rounded px-2.5 py-1 font-medium cursor-pointer whitespace-nowrap ${
                  networkView === sub.id
                    ? 'bg-slate-800 text-teal-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'desk_team' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'career', label: 'Career & Reviews' },
                { id: 'team', label: 'Team Delegation' },
                { id: 'projects', label: 'Security Projects' },
                { id: 'executive', label: 'Leadership Briefs' },
                { id: 'company', label: 'Company Profile' },
              ] as const
            ).map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setDeskView(sub.id)}
                className={`rounded px-2.5 py-1 font-medium cursor-pointer whitespace-nowrap ${
                  deskView === sub.id
                    ? 'bg-slate-800 text-teal-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => openAwosApp('service_desk')}
            className="text-slate-400 hover:text-teal-300 cursor-pointer whitespace-nowrap"
          >
            Service Desk
          </button>
          <span className="text-slate-700">·</span>
          <button
            type="button"
            onClick={() => openAwosApp('mail')}
            className="text-slate-400 hover:text-teal-300 cursor-pointer whitespace-nowrap"
          >
            Mail
          </button>
          <span className="text-slate-700">·</span>
          <button
            type="button"
            onClick={() => openAwosApp('files')}
            className="text-slate-400 hover:text-teal-300 cursor-pointer whitespace-nowrap"
          >
            Runbooks
          </button>
        </div>
      </div>

      {/* Contextual Onboarding & Shift #5 Supervised Assist */}
      {activeTab === 'shift_queue' && (showOnboarding || shift5Candidate) && (
        <div className="space-y-2 border-b border-slate-800 bg-[#0b151c] px-4 py-2.5">
          {showOnboarding && onboardingGuide && (
            <div
              data-testid="shift-onboarding-banner"
              className="flex flex-wrap items-start justify-between gap-3 rounded border border-slate-700/90 bg-[#0e1922] px-3.5 py-2.5 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-semibold text-slate-100">
                  <HelpCircle className="h-3.5 w-3.5 text-teal-300" />
                  <span>{onboardingGuide.title}</span>
                </div>
                <p className="text-[11px] text-slate-400">{onboardingGuide.subtitle}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 pt-0.5 text-[11px] text-slate-300">
                  {onboardingGuide.steps.map((step, i) => (
                    <span key={i}>• {step}</span>
                  ))}
                </div>
              </div>
              <button
                type="button"
                aria-label="Dismiss shift onboarding"
                onClick={() => dismissOnboardingForShift(shiftIndex)}
                className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
                <span>Dismiss</span>
              </button>
            </div>
          )}

          {shift5Candidate && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-amber-500/40 bg-amber-950/20 px-3.5 py-2 text-xs">
              <div>
                <span className="font-semibold text-amber-200">
                  Marcus Supervised Verification Available ({shift5Candidate.id}):
                </span>{' '}
                <span className="text-slate-300">
                  Need a sanity check on {shift5Candidate.assetId} Friday Payroll noise? Marcus can confirm the expected window once.
                </span>
              </div>
              <button
                type="button"
                onClick={() => acceptMarcusShift5Assist(shift5Candidate.id)}
                className="flex items-center gap-1.5 rounded border border-amber-500/50 bg-amber-500/15 px-3 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Ask Marcus to Co-Verify</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Workspace Body */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {activeTab === 'shift_queue' && queueView === 'overview' && (
          <SocOverviewTab
            onOpenAlert={(alertId) => selectAlert(alertId, 'alerts')}
            onNavigateTab={handleLegacyTabNav}
          />
        )}

        {activeTab === 'shift_queue' && queueView === 'alerts' && (
          <SocAlertsTab
            selectedAlertId={selectedAlertId}
            onSelectAlert={(id) => updateAwosState({ selectedAlertId: id })}
            onInspectAsset={inspectAsset}
            onIncidentCreated={(incId) => selectIncident(incId, 'incidents')}
            onOpenEvidenceWorkspace={(alertId) => selectAlert(alertId, 'investigations')}
          />
        )}

        {activeTab === 'case_workspace' && caseView === 'investigations' && (
          <SocInvestigationsTab
            selectedAlertId={selectedAlertId}
            onSelectAlert={(id) => updateAwosState({ selectedAlertId: id })}
            onOpenIncident={(incId) => selectIncident(incId, 'incidents')}
            onInspectAsset={inspectAsset}
          />
        )}

        {activeTab === 'case_workspace' && caseView === 'incidents' && (
          <SocIncidentsTab
            selectedIncidentId={selectedIncidentId}
            onSelectIncident={(id) => updateAwosState({ selectedIncidentId: id })}
            onOpenAlert={(alertId) => selectAlert(alertId, 'alerts')}
            onOpenReport={(incId) => selectIncident(incId, 'reports')}
          />
        )}

        {activeTab === 'case_workspace' && caseView === 'reports' && (
          <SocReportsTab
            selectedIncidentId={selectedIncidentId}
            onSelectIncident={(id) => updateAwosState({ selectedIncidentId: id })}
            onOpenIncident={(incId) => selectIncident(incId, 'incidents')}
          />
        )}

        {activeTab === 'network_logs' && networkView === 'events' && <SocEventsTab />}

        {activeTab === 'network_logs' && networkView === 'assets' && (
          <SocAssetsTab
            selectedAssetId={selectedAssetId}
            onSelectAsset={(id) => setSelectedAssetId(id)}
            onOpenAlert={(alertId) => selectAlert(alertId, 'alerts')}
          />
        )}

        {activeTab === 'network_logs' && networkView === 'specializations' && (
          <SocSpecializationsTab
            onOpenAlert={(alertId) => selectAlert(alertId, 'alerts')}
            onInspectAsset={inspectAsset}
          />
        )}

        {activeTab === 'desk_team' && deskView === 'career' && <SocCareerTab />}

        {activeTab === 'desk_team' && deskView === 'team' && (
          <SocTeamTab onOpenAlert={(alertId) => selectAlert(alertId, 'alerts')} />
        )}

        {activeTab === 'desk_team' && deskView === 'projects' && <SocProjectsTab />}

        {activeTab === 'desk_team' && deskView === 'executive' && <SocExecutiveTab />}

        {activeTab === 'desk_team' && deskView === 'company' && <SocCompanyTab />}
      </div>
    </div>
  );
}
