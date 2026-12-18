import { ShiftArchetype } from '../desktop/types';
import { DEFAULT_RETENTION_LIMITS, RetentionLimits } from '../types';
import { formatClockTime } from '../time/clock';
import {
  DEFENSIVE_ACTIONS,
  computeBlastRadius,
  evaluateAndGeneratePirReport,
} from './responseCatalog';
import {
  BENIGN_TEMPLATES,
  MULTI_DAY_SCENARIOS,
  SCENARIO_TRUTHS,
  SHIFT5_PAYROLL_SCENARIO,
  SOC_SCENARIOS,
} from './scenarios';
import {
  ASTERION_ASSETS,
  INITIAL_SOC_ALERTS,
  INITIAL_TELEMETRY_EVENTS,
} from './seedData';
import {
  AlertClassification,
  AlertSeverity,
  AlertStatus,
  DefensiveResponseId,
  ExecutedResponseAction,
  HypothesisStatus,
  IncidentStatus,
  IncidentValidationState,
  InvestigationHypothesis,
  SocAlert,
  SocIncident,
  SocState,
  TelemetryEvent,
  ValidationStepId,
} from './types';

const MAX_EVENT_HISTORY = DEFAULT_RETENTION_LIMITS.maxTelemetryEvents;

export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function createDefaultValidationChecklist(): IncidentValidationState {
  return {
    containment_verified: false,
    eradication_confirmed: false,
    service_recovered: false,
    stakeholder_notified: false,
    pir_completed: false,
  };
}

export function createInitialSocState(): SocState {
  return {
    assets: ASTERION_ASSETS.map((a) => ({
      ...a,
      dependencies: [...a.dependencies],
      securityControls: [...a.securityControls],
    })),
    events: INITIAL_TELEMETRY_EVENTS.map((e) => ({
      ...e,
      metadata: { ...e.metadata },
    })),
    alerts: INITIAL_SOC_ALERTS.map((al) => ({
      ...al,
      relatedEventIds: [...al.relatedEventIds],
      pinnedEvidenceIds: [...al.pinnedEvidenceIds],
      hypotheses: al.hypotheses.map((h) => ({ ...h, supportingEventIds: [...h.supportingEventIds] })),
      guidedSteps: al.guidedSteps.map((g) => ({ ...g })),
      timeline: al.timeline.map((t) => ({ ...t })),
    })),
    incidents: [],
    isolatedAssetIds: [],
    suspendedUsers: [],
    blockedIndicators: [],
    enhancedMonitoringAssetIds: [],
    triggeredStage2Keys: [],
    nextEventSeq: 9005,
    nextAlertSeq: 4021,
    nextIncidentSeq: 1001,
    nextActionSeq: 1,
    lastEventGenSimMinute: 0,
    lastScenarioCheckSimMinute: 0,
    archivedClosedAlertsCount: 0,
    archivedClosedIncidentsCount: 0,
    archivedPirReportsCount: 0,
  };
}

/**
 * Hydrates missing Phase 4 fields cleanly when migrating or loading older saves.
 */
export function normalizeSocState(raw: Partial<SocState> | undefined): SocState {
  const base = createInitialSocState();
  if (!raw) return base;
  const assets = Array.isArray(raw.assets) ? raw.assets : base.assets;
  const alerts: SocAlert[] = Array.isArray(raw.alerts)
    ? raw.alerts.map((al) => ({
        ...al,
        relatedEventIds: [...(al.relatedEventIds ?? [])],
        pinnedEvidenceIds: [...(al.pinnedEvidenceIds ?? [])],
        hypotheses: Array.isArray(al.hypotheses) ? al.hypotheses : [],
        guidedSteps: Array.isArray(al.guidedSteps) ? al.guidedSteps : [],
        timeline: Array.isArray(al.timeline) ? al.timeline : [],
      }))
    : base.alerts;

  const incidents: SocIncident[] = Array.isArray(raw.incidents)
    ? raw.incidents.map((inc) => {
        const affected = Array.isArray(inc.affectedAssetIds) ? inc.affectedAssetIds : [];
        const blast = computeBlastRadius(assets, affected);
        return {
          ...inc,
          linkedAlertIds: [...(inc.linkedAlertIds ?? [])],
          linkedEventIds: [...(inc.linkedEventIds ?? [])],
          affectedAssetIds: affected,
          impactedDependencyIds:
            Array.isArray(inc.impactedDependencyIds) && inc.impactedDependencyIds.length > 0
              ? inc.impactedDependencyIds
              : blast.downstreamDependents.map((d) => d.id),
          businessImpactLevel: inc.businessImpactLevel ?? blast.businessImpactLevel,
          executedActions: Array.isArray(inc.executedActions) ? inc.executedActions : [],
          validationChecklist: {
            ...createDefaultValidationChecklist(),
            ...(inc.validationChecklist ?? {}),
          },
          timeline: Array.isArray(inc.timeline) ? inc.timeline : [],
        };
      })
    : [];

  return {
    assets,
    events: Array.isArray(raw.events) ? raw.events : base.events,
    alerts,
    incidents,
    isolatedAssetIds: Array.isArray(raw.isolatedAssetIds) ? raw.isolatedAssetIds : [],
    suspendedUsers: Array.isArray(raw.suspendedUsers) ? raw.suspendedUsers : [],
    blockedIndicators: Array.isArray(raw.blockedIndicators) ? raw.blockedIndicators : [],
    enhancedMonitoringAssetIds: Array.isArray(raw.enhancedMonitoringAssetIds)
      ? raw.enhancedMonitoringAssetIds
      : [],
    triggeredStage2Keys: Array.isArray(raw.triggeredStage2Keys) ? raw.triggeredStage2Keys : [],
    nextEventSeq: raw.nextEventSeq ?? base.nextEventSeq,
    nextAlertSeq: raw.nextAlertSeq ?? base.nextAlertSeq,
    nextIncidentSeq: raw.nextIncidentSeq ?? base.nextIncidentSeq,
    nextActionSeq: raw.nextActionSeq ?? 1,
    lastEventGenSimMinute: raw.lastEventGenSimMinute ?? 0,
    lastScenarioCheckSimMinute: raw.lastScenarioCheckSimMinute ?? 0,
    archivedClosedAlertsCount: raw.archivedClosedAlertsCount ?? 0,
    archivedClosedIncidentsCount: raw.archivedClosedIncidentsCount ?? 0,
    archivedPirReportsCount: raw.archivedPirReportsCount ?? 0,
  };
}

const SHIFT_KEY_REGEX = /^shift_alert:s(\d+)_/;

function inferMaxShiftInKeys(keys: string[]): number {
  let maxShift = 1;
  for (const key of keys) {
    const match = SHIFT_KEY_REGEX.exec(key);
    if (match) {
      maxShift = Math.max(maxShift, Number(match[1]));
    }
  }
  return maxShift;
}

/**
 * Enforces configurable Endless Operations retention limits while never dropping
 * active/open alerts, ongoing incidents, linked forensic evidence, or Story-1 keys.
 */
export function pruneSocState(
  soc: SocState,
  currentShiftIndex?: number,
  limits: RetentionLimits = DEFAULT_RETENTION_LIMITS,
): SocState {
  const effectiveShift = Math.max(
    1,
    currentShiftIndex ?? inferMaxShiftInKeys(soc.triggeredStage2Keys),
  );

  // 1. Incidents: keep all active (non-Closed) + newest closed incidents up to limit
  const activeIncidents = soc.incidents.filter((inc) => inc.status !== 'Closed');
  const closedIncidents = soc.incidents
    .filter((inc) => inc.status === 'Closed')
    .sort((a, b) => b.createdSimMinute - a.createdSimMinute);
  const keptClosedIncidents = closedIncidents.slice(0, Math.max(0, limits.maxClosedIncidents));
  const droppedIncidents = closedIncidents.slice(Math.max(0, limits.maxClosedIncidents));

  const nextIncidents = [...activeIncidents, ...keptClosedIncidents].sort(
    (a, b) => b.createdSimMinute - a.createdSimMinute,
  );

  const activeIncidentAlertIds = new Set<string>();
  const activeEvidenceIds = new Set<string>();
  for (const inc of activeIncidents) {
    inc.linkedAlertIds.forEach((id) => activeIncidentAlertIds.add(id));
    inc.linkedEventIds.forEach((id) => activeEvidenceIds.add(id));
  }

  // 2. Alerts: keep all open/non-Closed or active-incident-linked + newest closed alerts up to limit
  const essentialAlerts: SocAlert[] = [];
  const closedAlerts: SocAlert[] = [];
  for (const al of soc.alerts) {
    if (al.status !== 'Closed' || activeIncidentAlertIds.has(al.id)) {
      essentialAlerts.push(al);
      al.relatedEventIds.forEach((id) => activeEvidenceIds.add(id));
      al.pinnedEvidenceIds.forEach((id) => activeEvidenceIds.add(id));
    } else {
      closedAlerts.push(al);
    }
  }
  closedAlerts.sort((a, b) => b.createdSimMinute - a.createdSimMinute);
  const keptClosedAlerts = closedAlerts.slice(0, Math.max(0, limits.maxClosedAlerts));
  const droppedAlertsCount = Math.max(0, closedAlerts.length - keptClosedAlerts.length);
  const nextAlerts = [...essentialAlerts, ...keptClosedAlerts].sort(
    (a, b) => b.createdSimMinute - a.createdSimMinute,
  );

  // 3. Telemetry Events: keep newest maxTelemetryEvents plus any pinned/linked active evidence
  const sortedEvents = [...soc.events].sort((a, b) => b.simMinute - a.simMinute);
  const headEvents = sortedEvents.slice(0, Math.max(1, limits.maxTelemetryEvents));
  const headIds = new Set(headEvents.map((e) => e.id));
  const preservedActiveEvents = sortedEvents.filter(
    (e) => !headIds.has(e.id) && activeEvidenceIds.has(e.id),
  );
  const nextEvents = [...headEvents, ...preservedActiveEvents];

  // 4. Triggered scenario keys: retain all permanent/story keys & recent shift keys
  const minRetainedShift = Math.max(1, effectiveShift - Math.max(1, limits.shiftScenarioKeyWindow));
  const nextTriggeredKeys = soc.triggeredStage2Keys.filter((key) => {
    const match = SHIFT_KEY_REGEX.exec(key);
    if (!match) return true;
    return Number(match[1]) >= minRetainedShift;
  });

  const droppedPirCount = droppedIncidents.filter((inc) => Boolean(inc.report)).length;

  return {
    ...soc,
    events: nextEvents,
    alerts: nextAlerts,
    incidents: nextIncidents,
    triggeredStage2Keys: nextTriggeredKeys,
    archivedClosedAlertsCount: (soc.archivedClosedAlertsCount ?? 0) + droppedAlertsCount,
    archivedClosedIncidentsCount:
      (soc.archivedClosedIncidentsCount ?? 0) + droppedIncidents.length,
    archivedPirReportsCount: (soc.archivedPirReportsCount ?? 0) + droppedPirCount,
  };
}

export interface SocStepResult {
  soc: SocState;
  newlyGeneratedAlerts: SocAlert[];
}

export function stepSocSimulation(
  soc: SocState,
  totalSimMinutes: number,
  minuteOfDay: number,
  seed: number,
  shiftIndex = 1,
  shiftStartTotalMinutes = 0,
  shiftArchetype?: ShiftArchetype,
): SocStepResult {
  let nextSoc = soc;
  const newlyGeneratedAlerts: SocAlert[] = [];
  const rand = mulberry32(seed + Math.floor(totalSimMinutes) * 13);

  // 1. Routine background telemetry every ~2.5 sim minutes
  if (totalSimMinutes - soc.lastEventGenSimMinute >= 2.5) {
    const tpl = BENIGN_TEMPLATES[Math.floor(rand() * BENIGN_TEMPLATES.length)];
    const evtId = `EVT-${soc.nextEventSeq}`;
    const evt: TelemetryEvent = {
      id: evtId,
      simMinute: totalSimMinutes,
      timestamp: formatClockTime(minuteOfDay),
      source: tpl.source,
      category: tpl.category,
      assetId: tpl.assetId,
      userRef: tpl.userRef,
      summary: tpl.summary,
      metadata: { ...tpl.metadata },
      correlationId: `CORR-BG-${soc.nextEventSeq}`,
      reliability: 'High',
    };

    const nextEvents = [evt, ...soc.events].slice(0, MAX_EVENT_HISTORY);
    nextSoc = {
      ...nextSoc,
      events: nextEvents,
      nextEventSeq: soc.nextEventSeq + 1,
      lastEventGenSimMinute: totalSimMinutes,
    };
  }

  // 2. Scenario triggers & reactive Stage-2 follow-up telemetry
  if (totalSimMinutes - nextSoc.lastScenarioCheckSimMinute >= 1) {
    let eventSeq = nextSoc.nextEventSeq;
    let alertSeq = nextSoc.nextAlertSeq;
    let events = nextSoc.events;
    let alerts = nextSoc.alerts;
    let assets = nextSoc.assets;
    let triggeredStage2Keys = [...nextSoc.triggeredStage2Keys];
    const ts = formatClockTime(minuteOfDay);

    for (const sc of SOC_SCENARIOS) {
      const existingAlert = alerts.find((a) => a.scenarioKey === sc.key);
      if (!existingAlert && totalSimMinutes >= sc.triggerOffsetMinutes) {
        const createdEvtIds: string[] = [];
        const createdEvents: TelemetryEvent[] = [];

        for (const evTpl of sc.events) {
          const id = `EVT-${eventSeq++}`;
          createdEvtIds.push(id);
          createdEvents.push({
            id,
            simMinute: totalSimMinutes,
            timestamp: ts,
            source: sc.source,
            category: evTpl.category,
            assetId: sc.assetId,
            userRef: sc.userRef,
            summary: evTpl.summary,
            metadata: { ...evTpl.metadata },
            correlationId: sc.correlationId,
            reliability: 'High',
          });
        }

        const alertId = `ALRT-${alertSeq++}`;
        const newAlert: SocAlert = {
          id: alertId,
          createdSimMinute: totalSimMinutes,
          timestamp: ts,
          title: sc.title,
          source: sc.source,
          assetId: sc.assetId,
          assetName: sc.assetId,
          userRef: sc.userRef,
          severity: sc.severity,
          confidence: sc.confidence,
          businessImpact: sc.businessImpact,
          detectionRationale: sc.detectionRationale,
          summary: sc.summary,
          recommendedAction: sc.recommendedAction,
          correlationId: sc.correlationId,
          relatedEventIds: createdEvtIds,
          pinnedEvidenceIds: [],
          status: 'New',
          classification: 'Unclassified',
          owner: 'Unassigned',
          analystNote: '',
          scenarioKey: sc.key,
          hypotheses: [],
          guidedSteps: sc.guidedSteps.map((g, idx) => ({
            id: `gs-${idx + 1}`,
            label: g.label,
            hint: g.hint,
            completed: false,
          })),
          timeline: [
            {
              timestamp: ts,
              actor: 'Detection Engine',
              action: `Alert generated (Severity: ${sc.severity})`,
            },
          ],
        };

        events = [...createdEvents.reverse(), ...events].slice(0, MAX_EVENT_HISTORY);
        alerts = [newAlert, ...alerts];
        assets = assets.map((a) =>
          a.id === sc.assetId ? { ...a, riskState: 'Under Investigation' } : a,
        );
        newlyGeneratedAlerts.push(newAlert);
      } else if (
        existingAlert &&
        sc.stage2 &&
        !triggeredStage2Keys.includes(sc.key) &&
        totalSimMinutes >= existingAlert.createdSimMinute + sc.stage2.offsetAfterTriggerMinutes
      ) {
        const isAssetIsolated = nextSoc.isolatedAssetIds.includes(sc.assetId);
        const isUserSuspended =
          nextSoc.suspendedUsers.includes(sc.userRef) ||
          nextSoc.suspendedUsers.includes(`${sc.userRef}:session-revoked`);
        const isContained =
          isAssetIsolated || isUserSuspended || existingAlert.status === 'Closed';
        const evtId = `EVT-${eventSeq++}`;
        const followUpEvt: TelemetryEvent = {
          id: evtId,
          simMinute: totalSimMinutes,
          timestamp: ts,
          source: sc.source,
          category: sc.stage2.category,
          assetId: sc.stage2.assetId ?? sc.assetId,
          userRef: sc.userRef,
          summary: isContained ? sc.stage2.summaryContained : sc.stage2.summaryUncontained,
          metadata: isContained
            ? { ...sc.stage2.metadataContained }
            : { ...sc.stage2.metadataUncontained },
          correlationId: sc.correlationId,
          reliability: 'High',
        };
        events = [followUpEvt, ...events].slice(0, MAX_EVENT_HISTORY);
        alerts = alerts.map((al) =>
          al.id === existingAlert.id
            ? {
                ...al,
                relatedEventIds: [...al.relatedEventIds, evtId],
                timeline: [
                  ...al.timeline,
                  {
                    timestamp: ts,
                    actor: 'Telemetry Stream',
                    action: `Correlated follow-up ${evtId} logged`,
                  },
                ],
              }
            : al,
        );
        triggeredStage2Keys.push(sc.key);
      }
    }

    // 3. Multi-day scenario progression for Shifts #2+ (respecting Shift #5 scripted assist & Quiet Watch)
    if (shiftIndex >= 2) {
      const shiftElapsed = Math.max(0, totalSimMinutes - shiftStartTotalMinutes);
      const slotThresholds =
        shiftIndex === 5
          ? [15, 25]
          : shiftArchetype === 'Quiet Watch'
            ? [15]
            : [15, 120];
      for (let slot = 0; slot < slotThresholds.length; slot++) {
        const triggerKey = `shift_alert:s${shiftIndex}_${slot}`;
        if (
          !triggeredStage2Keys.includes(triggerKey) &&
          shiftElapsed >= slotThresholds[slot]
        ) {
          triggeredStage2Keys.push(triggerKey);
          const openCount = alerts.filter((a) => a.status !== 'Closed').length;
          if (openCount < 8 && MULTI_DAY_SCENARIOS.length > 0) {
            const tpl =
              shiftIndex === 5
                ? slot === 0
                  ? SHIFT5_PAYROLL_SCENARIO
                  : MULTI_DAY_SCENARIOS[1]
                : shiftArchetype === 'Quiet Watch'
                  ? MULTI_DAY_SCENARIOS.find((m) => m.key === 'md_maint_cert_renew') ??
                    MULTI_DAY_SCENARIOS[MULTI_DAY_SCENARIOS.length - 1]
                  : MULTI_DAY_SCENARIOS[(shiftIndex * 2 + slot) % MULTI_DAY_SCENARIOS.length];
            const corrId = `CORR-SHIFT-${shiftIndex}-${slot + 1}`;
            const evtId = `EVT-${eventSeq++}`;
            const evt: TelemetryEvent = {
              id: evtId,
              simMinute: totalSimMinutes,
              timestamp: ts,
              source: tpl.source,
              category: tpl.category,
              assetId: tpl.assetId,
              userRef: tpl.userRef,
              summary: tpl.summary,
              metadata: { ...tpl.metadata, shift: String(shiftIndex) },
              correlationId: corrId,
              reliability: 'High',
            };
            const alertId = `ALRT-${alertSeq++}`;
            const newAlert: SocAlert = {
              id: alertId,
              createdSimMinute: totalSimMinutes,
              timestamp: ts,
              title: tpl.title,
              source: tpl.source,
              assetId: tpl.assetId,
              assetName: tpl.assetId,
              userRef: tpl.userRef,
              severity: tpl.severity,
              confidence: tpl.confidence,
              businessImpact: tpl.businessImpact,
              detectionRationale: tpl.detectionRationale,
              summary: tpl.summary,
              recommendedAction: tpl.recommendedAction,
              correlationId: corrId,
              relatedEventIds: [evtId],
              pinnedEvidenceIds: [],
              status: 'New',
              classification: 'Unclassified',
              owner: 'Unassigned',
              analystNote: '',
              scenarioKey: tpl.key,
              hypotheses: [],
              guidedSteps: tpl.guidedSteps.map((g, idx) => ({
                id: `gs-${idx + 1}`,
                label: g.label,
                hint: g.hint,
                completed: false,
              })),
              timeline: [
                {
                  timestamp: ts,
                  actor: 'Detection Engine',
                  action: `Shift #${shiftIndex} alert generated (Severity: ${tpl.severity})`,
                },
              ],
            };
            events = [evt, ...events].slice(0, MAX_EVENT_HISTORY);
            alerts = [newAlert, ...alerts];
            assets = assets.map((a) =>
              a.id === tpl.assetId ? { ...a, riskState: 'Under Investigation' } : a,
            );
            newlyGeneratedAlerts.push(newAlert);
          }
        }
      }
    }

    nextSoc = {
      ...nextSoc,
      events,
      alerts,
      assets,
      triggeredStage2Keys,
      nextEventSeq: eventSeq,
      nextAlertSeq: alertSeq,
      lastScenarioCheckSimMinute: totalSimMinutes,
    };
  }

  return { soc: pruneSocState(nextSoc, shiftIndex), newlyGeneratedAlerts };
}

export function transitionAlertStatus(
  soc: SocState,
  alertId: string,
  nextStatus: AlertStatus,
  actor: string,
  timestamp: string,
): SocState {
  const alerts = soc.alerts.map((al) => {
    if (al.id !== alertId) return al;
    const owner = al.owner === 'Unassigned' && nextStatus !== 'New' ? actor : al.owner;
    return {
      ...al,
      status: nextStatus,
      owner,
      timeline: [
        ...al.timeline,
        { timestamp, actor, action: `Status changed to ${nextStatus}` },
      ],
    };
  });
  return { ...soc, alerts };
}

export function setAlertClassification(
  soc: SocState,
  alertId: string,
  classification: AlertClassification,
  actor: string,
  timestamp: string,
): SocState {
  const alerts = soc.alerts.map((al) => {
    if (al.id !== alertId) return al;
    return {
      ...al,
      classification,
      owner: al.owner === 'Unassigned' ? actor : al.owner,
      timeline: [
        ...al.timeline,
        { timestamp, actor, action: `Classified as ${classification}` },
      ],
    };
  });
  return { ...soc, alerts };
}

export function toggleAlertGuidedStep(
  soc: SocState,
  alertId: string,
  stepId: string,
): SocState {
  const alerts = soc.alerts.map((al) => {
    if (al.id !== alertId) return al;
    return {
      ...al,
      guidedSteps: al.guidedSteps.map((s) =>
        s.id === stepId ? { ...s, completed: !s.completed } : s,
      ),
    };
  });
  return { ...soc, alerts };
}

export function togglePinEvidenceOnAlert(
  soc: SocState,
  alertId: string,
  eventId: string,
  actor: string,
  timestamp: string,
): SocState {
  const alerts = soc.alerts.map((al) => {
    if (al.id !== alertId) return al;
    const exists = al.pinnedEvidenceIds.includes(eventId);
    const pinnedEvidenceIds = exists
      ? al.pinnedEvidenceIds.filter((id) => id !== eventId)
      : [...al.pinnedEvidenceIds, eventId];
    return {
      ...al,
      pinnedEvidenceIds,
      timeline: [
        ...al.timeline,
        {
          timestamp,
          actor,
          action: exists ? `Unpinned evidence ${eventId}` : `Pinned evidence ${eventId}`,
        },
      ],
    };
  });
  return { ...soc, alerts };
}

export function updateAlertNoteText(
  soc: SocState,
  alertId: string,
  analystNote: string,
): SocState {
  return {
    ...soc,
    alerts: soc.alerts.map((al) => (al.id === alertId ? { ...al, analystNote } : al)),
  };
}

export function addHypothesisToAlert(
  soc: SocState,
  alertId: string,
  statement: string,
  confidenceNote: string,
  supportingEventIds: string[],
  actor: string,
  timestamp: string,
): SocState {
  const trimmed = statement.trim();
  if (!trimmed) return soc;
  return {
    ...soc,
    alerts: soc.alerts.map((al) => {
      if (al.id !== alertId) return al;
      const hyp: InvestigationHypothesis = {
        id: `HYP-${al.hypotheses.length + 1}`,
        statement: trimmed,
        status: 'Open',
        supportingEventIds: [...supportingEventIds],
        confidenceNote: confidenceNote.trim(),
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      return {
        ...al,
        owner: al.owner === 'Unassigned' ? actor : al.owner,
        hypotheses: [...al.hypotheses, hyp],
        timeline: [
          ...al.timeline,
          { timestamp, actor, action: `Logged hypothesis ${hyp.id}: ${trimmed}` },
        ],
      };
    }),
  };
}

export function updateHypothesisStatus(
  soc: SocState,
  alertId: string,
  hypothesisId: string,
  status: HypothesisStatus,
  actor: string,
  timestamp: string,
): SocState {
  return {
    ...soc,
    alerts: soc.alerts.map((al) => {
      if (al.id !== alertId) return al;
      return {
        ...al,
        hypotheses: al.hypotheses.map((h) =>
          h.id === hypothesisId ? { ...h, status, updatedAt: timestamp } : h,
        ),
        timeline: [
          ...al.timeline,
          { timestamp, actor, action: `Marked hypothesis ${hypothesisId} as ${status}` },
        ],
      };
    }),
  };
}

/**
 * Finds alerts sharing correlationId, userRef, or assetId with the given alert.
 */
export function findCorrelatedAlerts(soc: SocState, sourceAlert: SocAlert): SocAlert[] {
  return soc.alerts.filter(
    (other) =>
      other.id !== sourceAlert.id &&
      (other.correlationId === sourceAlert.correlationId ||
        other.userRef === sourceAlert.userRef ||
        other.assetId === sourceAlert.assetId),
  );
}

const SEVERITY_RANK: Record<AlertSeverity, number> = {
  Low: 1,
  Medium: 2,
  High: 3,
  Critical: 4,
};

export function createIncidentFromAlert(
  soc: SocState,
  alertId: string,
  actor: string,
  totalSimMinutes: number,
  minuteOfDay: number,
): { soc: SocState; incident: SocIncident | null } {
  const alert = soc.alerts.find((a) => a.id === alertId);
  if (!alert) return { soc, incident: null };
  if (alert.incidentId) {
    const existing = soc.incidents.find((i) => i.id === alert.incidentId) ?? null;
    return { soc, incident: existing };
  }

  const ts = formatClockTime(minuteOfDay);
  const incId = `INC-${soc.nextIncidentSeq}`;
  const affectedAssetIds = [alert.assetId];
  const blast = computeBlastRadius(soc.assets, affectedAssetIds);

  const incident: SocIncident = {
    id: incId,
    title: alert.title,
    severity: alert.severity,
    status: 'Open',
    createdSimMinute: totalSimMinutes,
    createdTimestamp: ts,
    leadOwner: actor,
    linkedAlertIds: [alert.id],
    linkedEventIds: [...alert.pinnedEvidenceIds],
    affectedAssetIds,
    impactedDependencyIds: blast.downstreamDependents.map((d) => d.id),
    businessImpactLevel: blast.businessImpactLevel,
    summary: alert.summary,
    handoverNotes: alert.analystNote || `Escalated from ${alert.id} on ${alert.assetId}.`,
    executedActions: [],
    validationChecklist: createDefaultValidationChecklist(),
    timeline: [
      {
        timestamp: ts,
        actor,
        action: `Incident ${incId} opened from alert ${alert.id}`,
      },
    ],
  };

  const alerts = soc.alerts.map((a) =>
    a.id === alert.id
      ? {
          ...a,
          status: 'Escalated' as AlertStatus,
          owner: actor,
          incidentId: incId,
          timeline: [
            ...a.timeline,
            { timestamp: ts, actor, action: `Escalated to Incident ${incId}` },
          ],
        }
      : a,
  );

  return {
    soc: {
      ...soc,
      alerts,
      incidents: [incident, ...soc.incidents],
      nextIncidentSeq: soc.nextIncidentSeq + 1,
    },
    incident,
  };
}

export function linkAlertToIncident(
  soc: SocState,
  alertId: string,
  incidentId: string,
  actor: string,
  timestamp: string,
): SocState {
  const alert = soc.alerts.find((a) => a.id === alertId);
  const incident = soc.incidents.find((i) => i.id === incidentId);
  if (!alert || !incident) return soc;
  if (incident.linkedAlertIds.includes(alertId)) return soc;

  const affectedAssetIds = incident.affectedAssetIds.includes(alert.assetId)
    ? incident.affectedAssetIds
    : [...incident.affectedAssetIds, alert.assetId];
  const blast = computeBlastRadius(soc.assets, affectedAssetIds);
  const nextSeverity =
    SEVERITY_RANK[alert.severity] > SEVERITY_RANK[incident.severity]
      ? alert.severity
      : incident.severity;

  const mergedEventIds = Array.from(
    new Set([...incident.linkedEventIds, ...alert.pinnedEvidenceIds]),
  );

  const incidents = soc.incidents.map((inc) =>
    inc.id === incidentId
      ? {
          ...inc,
          severity: nextSeverity,
          linkedAlertIds: [...inc.linkedAlertIds, alertId],
          linkedEventIds: mergedEventIds,
          affectedAssetIds,
          impactedDependencyIds: blast.downstreamDependents.map((d) => d.id),
          businessImpactLevel: blast.businessImpactLevel,
          timeline: [
            ...inc.timeline,
            {
              timestamp,
              actor,
              action: `Correlated and linked ${alertId} (${alert.assetId} · ${alert.userRef})`,
            },
          ],
        }
      : inc,
  );

  const alerts = soc.alerts.map((al) =>
    al.id === alertId
      ? {
          ...al,
          status: 'Escalated' as AlertStatus,
          owner: al.owner === 'Unassigned' ? actor : al.owner,
          incidentId,
          timeline: [
            ...al.timeline,
            { timestamp, actor, action: `Correlated into Incident ${incidentId}` },
          ],
        }
      : al,
  );

  return { ...soc, alerts, incidents };
}

export function pinEventToIncident(
  soc: SocState,
  incidentId: string,
  eventId: string,
  actor: string,
  timestamp: string,
): SocState {
  return {
    ...soc,
    incidents: soc.incidents.map((inc) => {
      if (inc.id !== incidentId) return inc;
      const exists = inc.linkedEventIds.includes(eventId);
      return {
        ...inc,
        linkedEventIds: exists
          ? inc.linkedEventIds.filter((id) => id !== eventId)
          : [...inc.linkedEventIds, eventId],
        timeline: [
          ...inc.timeline,
          {
            timestamp,
            actor,
            action: exists
              ? `Removed telemetry ${eventId} from incident evidence`
              : `Attached telemetry ${eventId} to incident evidence`,
          },
        ],
      };
    }),
  };
}

export function executeDefensiveResponse(
  soc: SocState,
  incidentId: string,
  actionId: DefensiveResponseId,
  targetRef: string,
  actor: string,
  totalSimMinutes: number,
  timestamp: string,
): { soc: SocState; executed: ExecutedResponseAction | null } {
  const incident = soc.incidents.find((i) => i.id === incidentId);
  const def = DEFENSIVE_ACTIONS.find((a) => a.id === actionId);
  if (!incident || !def) return { soc, executed: null };

  const cleanTarget = targetRef.trim() || incident.affectedAssetIds[0] || incident.id;
  const linkedAlerts = soc.alerts.filter((a) => incident.linkedAlertIds.includes(a.id));

  // Evaluate whether containment is premature or hits protected infrastructure
  let prematureWarning: string | undefined;
  for (const al of linkedAlerts) {
    const truth = al.scenarioKey ? SCENARIO_TRUTHS[al.scenarioKey] : undefined;
    if (!truth) continue;
    if (
      !truth.requiresContainment &&
      (actionId === 'isolate_endpoint' ||
        actionId === 'suspend_account' ||
        actionId === 'revoke_sessions')
    ) {
      prematureWarning = truth.overreactionWarning;
      break;
    }
    if (actionId === 'isolate_endpoint' && truth.avoidIsolatingAssets.includes(cleanTarget)) {
      prematureWarning = truth.overreactionWarning;
      break;
    }
  }

  let assets = soc.assets;
  let isolatedAssetIds = [...soc.isolatedAssetIds];
  let suspendedUsers = [...soc.suspendedUsers];
  let blockedIndicators = [...soc.blockedIndicators];
  let enhancedMonitoringAssetIds = [...soc.enhancedMonitoringAssetIds];
  let nextIncStatus: IncidentStatus = incident.status;
  const nextChecklist: IncidentValidationState = { ...incident.validationChecklist };
  let impactNote = def.businessImpact;

  if (actionId === 'isolate_endpoint') {
    if (!isolatedAssetIds.includes(cleanTarget)) isolatedAssetIds.push(cleanTarget);
    const blast = computeBlastRadius(assets, [cleanTarget]);
    impactNote =
      blast.downstreamDependents.length > 0
        ? `Host ${cleanTarget} isolated — ${blast.downstreamDependents.length} dependent system(s) degraded.`
        : `Host ${cleanTarget} isolated with localized single-asset impact.`;
    assets = assets.map((a) =>
      a.id === cleanTarget
        ? { ...a, operatingStatus: 'Isolated', riskState: 'Under Investigation' }
        : a,
    );
    if (incident.status === 'Open' || incident.status === 'Investigating') {
      nextIncStatus = 'Contained';
    }
    nextChecklist.containment_verified = true;
  } else if (actionId === 'suspend_account') {
    if (!suspendedUsers.includes(cleanTarget)) suspendedUsers.push(cleanTarget);
    impactNote = `Identity ${cleanTarget} suspended cleanly across SSO/VPN.`;
    if (incident.status === 'Open' || incident.status === 'Investigating') {
      nextIncStatus = 'Contained';
    }
    nextChecklist.containment_verified = true;
  } else if (actionId === 'revoke_sessions') {
    if (!suspendedUsers.includes(`${cleanTarget}:session-revoked`)) {
      suspendedUsers.push(`${cleanTarget}:session-revoked`);
    }
    impactNote = `Active SSO/VPN sessions invalidated for ${cleanTarget}.`;
    if (incident.status === 'Open' || incident.status === 'Investigating') {
      nextIncStatus = 'Contained';
    }
    nextChecklist.containment_verified = true;
  } else if (actionId === 'block_indicator' || actionId === 'quarantine_email') {
    if (!blockedIndicators.includes(cleanTarget)) blockedIndicators.push(cleanTarget);
    impactNote =
      actionId === 'quarantine_email'
        ? `Email indicator ${cleanTarget} quarantined across AST-MAIL-GW01.`
        : `Network/DNS indicator ${cleanTarget} sinkholed at perimeter.`;
    if (actionId === 'quarantine_email') {
      nextChecklist.eradication_confirmed = true;
    } else {
      nextChecklist.containment_verified = true;
    }
  } else if (actionId === 'enable_monitoring') {
    if (!enhancedMonitoringAssetIds.includes(cleanTarget)) {
      enhancedMonitoringAssetIds.push(cleanTarget);
    }
    assets = assets.map((a) =>
      a.id === cleanTarget && a.operatingStatus === 'Online'
        ? { ...a, operatingStatus: 'Monitoring' }
        : a,
    );
    impactNote = `Enhanced verbose telemetry enabled on ${cleanTarget} with zero downtime.`;
  } else if (actionId === 'preserve_snapshot') {
    impactNote = `Forensic memory & log snapshot preserved for ${cleanTarget} in Evidence Vault.`;
  } else if (actionId === 'notify_owner') {
    nextChecklist.stakeholder_notified = true;
    impactNote = `Business owner advisory logged for ${cleanTarget}.`;
  } else if (actionId === 'request_it_support') {
    if (
      incident.status === 'Open' ||
      incident.status === 'Investigating' ||
      incident.status === 'Contained'
    ) {
      nextIncStatus = 'Eradicating';
    }
    nextChecklist.eradication_confirmed = true;
    impactNote = `IT remediation & secret rotation queued for ${cleanTarget}.`;
  } else if (actionId === 'initiate_recovery') {
    isolatedAssetIds = isolatedAssetIds.filter((id) => !incident.affectedAssetIds.includes(id));
    enhancedMonitoringAssetIds = enhancedMonitoringAssetIds.filter(
      (id) => !incident.affectedAssetIds.includes(id),
    );
    assets = assets.map((a) =>
      incident.affectedAssetIds.includes(a.id)
        ? { ...a, operatingStatus: 'Online', riskState: 'Normal' }
        : a,
    );
    nextIncStatus = 'Recovering';
    nextChecklist.service_recovered = true;
    impactNote = `Service recovery executed — ${incident.affectedAssetIds.join(', ')} restored to Online.`;
  }

  const executed: ExecutedResponseAction = {
    id: `ACT-${soc.nextActionSeq}`,
    actionId,
    label: def.label,
    category: def.category,
    targetRef: cleanTarget,
    timestamp,
    simMinute: totalSimMinutes,
    actor,
    businessImpactNote: impactNote,
    reversible: def.reversible,
    status: 'Applied',
    prematureWarning,
  };

  const incidents = soc.incidents.map((inc) =>
    inc.id === incidentId
      ? {
          ...inc,
          status: nextIncStatus,
          executedActions: [...inc.executedActions, executed],
          validationChecklist: nextChecklist,
          timeline: [
            ...inc.timeline,
            {
              timestamp,
              actor,
              action: `Executed ${def.label} on ${cleanTarget}`,
            },
          ],
        }
      : inc,
  );

  return {
    soc: {
      ...soc,
      assets,
      incidents,
      isolatedAssetIds,
      suspendedUsers,
      blockedIndicators,
      enhancedMonitoringAssetIds,
      nextActionSeq: soc.nextActionSeq + 1,
    },
    executed,
  };
}

export function rollbackDefensiveResponse(
  soc: SocState,
  incidentId: string,
  executedActionId: string,
  actor: string,
  timestamp: string,
): SocState {
  const incident = soc.incidents.find((i) => i.id === incidentId);
  if (!incident) return soc;
  const targetAct = incident.executedActions.find((a) => a.id === executedActionId);
  if (!targetAct || !targetAct.reversible || targetAct.status === 'Rolled Back') return soc;

  let assets = soc.assets;
  let isolatedAssetIds = [...soc.isolatedAssetIds];
  let suspendedUsers = [...soc.suspendedUsers];
  let blockedIndicators = [...soc.blockedIndicators];
  let enhancedMonitoringAssetIds = [...soc.enhancedMonitoringAssetIds];

  if (targetAct.actionId === 'isolate_endpoint') {
    isolatedAssetIds = isolatedAssetIds.filter((id) => id !== targetAct.targetRef);
    assets = assets.map((a) =>
      a.id === targetAct.targetRef ? { ...a, operatingStatus: 'Online' } : a,
    );
  } else if (targetAct.actionId === 'suspend_account') {
    suspendedUsers = suspendedUsers.filter((u) => u !== targetAct.targetRef);
  } else if (
    targetAct.actionId === 'block_indicator' ||
    targetAct.actionId === 'quarantine_email'
  ) {
    blockedIndicators = blockedIndicators.filter((ind) => ind !== targetAct.targetRef);
  } else if (targetAct.actionId === 'enable_monitoring') {
    enhancedMonitoringAssetIds = enhancedMonitoringAssetIds.filter(
      (id) => id !== targetAct.targetRef,
    );
    assets = assets.map((a) =>
      a.id === targetAct.targetRef && a.operatingStatus === 'Monitoring'
        ? { ...a, operatingStatus: 'Online' }
        : a,
    );
  }

  const incidents = soc.incidents.map((inc) =>
    inc.id === incidentId
      ? {
          ...inc,
          executedActions: inc.executedActions.map((a) =>
            a.id === executedActionId ? { ...a, status: 'Rolled Back' as const } : a,
          ),
          timeline: [
            ...inc.timeline,
            {
              timestamp,
              actor,
              action: `Rolled back ${targetAct.label} on ${targetAct.targetRef}`,
            },
          ],
        }
      : inc,
  );

  return {
    ...soc,
    assets,
    incidents,
    isolatedAssetIds,
    suspendedUsers,
    blockedIndicators,
    enhancedMonitoringAssetIds,
  };
}

export function toggleIncidentValidationStep(
  soc: SocState,
  incidentId: string,
  stepId: ValidationStepId,
  actor: string,
  timestamp: string,
): SocState {
  return {
    ...soc,
    incidents: soc.incidents.map((inc) => {
      if (inc.id !== incidentId) return inc;
      const nextVal = !inc.validationChecklist[stepId];
      return {
        ...inc,
        validationChecklist: {
          ...inc.validationChecklist,
          [stepId]: nextVal,
        },
        timeline: [
          ...inc.timeline,
          {
            timestamp,
            actor,
            action: `Validation "${stepId}" marked ${nextVal ? 'verified' : 'pending'}`,
          },
        ],
      };
    }),
  };
}

export function updateIncidentStatus(
  soc: SocState,
  incidentId: string,
  status: IncidentStatus,
  actor: string,
  timestamp: string,
): SocState {
  let assets = soc.assets;
  if (status === 'Closed') {
    const targetInc = soc.incidents.find((i) => i.id === incidentId);
    if (targetInc) {
      assets = assets.map((a) =>
        targetInc.affectedAssetIds.includes(a.id)
          ? {
              ...a,
              operatingStatus: a.operatingStatus === 'Isolated' ? 'Online' : a.operatingStatus,
              riskState: 'Normal',
            }
          : a,
      );
    }
  }

  return {
    ...soc,
    assets,
    incidents: soc.incidents.map((inc) =>
      inc.id === incidentId
        ? {
            ...inc,
            status,
            timeline: [
              ...inc.timeline,
              { timestamp, actor, action: `Incident status set to ${status}` },
            ],
          }
        : inc,
    ),
  };
}

export function updateIncidentNotes(
  soc: SocState,
  incidentId: string,
  handoverNotes: string,
): SocState {
  return {
    ...soc,
    incidents: soc.incidents.map((inc) =>
      inc.id === incidentId ? { ...inc, handoverNotes } : inc,
    ),
  };
}

export function generateIncidentReport(
  soc: SocState,
  incidentId: string,
  author: string,
  timestamp: string,
  overrides?: { rootCause?: string; lessonsLearned?: string },
): SocState {
  const inc = soc.incidents.find((i) => i.id === incidentId);
  if (!inc) return soc;
  const report = evaluateAndGeneratePirReport(soc, inc, author, timestamp, overrides);

  return {
    ...soc,
    incidents: soc.incidents.map((item) =>
      item.id === incidentId
        ? {
            ...item,
            report,
            validationChecklist: {
              ...item.validationChecklist,
              pir_completed: true,
            },
            timeline: [
              ...item.timeline,
              {
                timestamp,
                actor: author,
                action: `Generated Post-Incident Review (${report.evaluation.verdict} · ${report.evaluation.score}/100)`,
              },
            ],
          }
        : item,
    ),
  };
}
