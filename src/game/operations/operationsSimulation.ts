import { appendConsequence, applyReputationDelta, clamp100 } from '../career/careerSimulation';
import { CareerState } from '../career/types';
import { applyNpcTrustDelta } from '../npc/npcSimulation';
import { SocState } from '../soc/types';
import { NpcState } from '../types';
import {
  BudgetAllocation,
  EnterpriseExpansionEvent,
  OperationsState,
  SecurityProject,
  TeamMemberOpsProfile,
} from './types';

export function createInitialTeamProfiles(): TeamMemberOpsProfile[] {
  return [
    {
      npcId: 'npc_marcus',
      skillLevel: 76,
      workload: 42,
      morale: 72,
      strengths: 'Deep evidence correlation & endpoint forensics',
      tradeOffNote: 'Methodical pace — high quality notes, slower alert turnaround.',
      assignedAlertId: null,
      assignmentProgress: 0,
      assignmentNote: 'Monitoring Desk #02 handover queue.',
      mentoredToday: false,
    },
    {
      npcId: 'npc_elena',
      skillLevel: 84,
      workload: 55,
      morale: 70,
      strengths: 'Incident coordination & stakeholder escalation',
      tradeOffNote: 'Carries evening-to-night leadership load; heavy delegation raises burnout risk.',
      assignedAlertId: null,
      assignmentProgress: 0,
      assignmentNote: 'Supervising active escalation thresholds.',
      mentoredToday: false,
    },
    {
      npcId: 'npc_devon',
      skillLevel: 71,
      workload: 60,
      morale: 66,
      strengths: 'Infrastructure, VPN failover & backup integrity',
      tradeOffNote: 'IT Ops maintenance window competes with SOC project time.',
      assignedAlertId: null,
      assignmentProgress: 0,
      assignmentNote: 'Executing #CHG-219 failover validation.',
      mentoredToday: false,
    },
    {
      npcId: 'npc_priya',
      skillLevel: 64,
      workload: 34,
      morale: 78,
      strengths: 'Fast initial triage & queue hygiene',
      tradeOffNote: 'High energy and speed, benefits from mentoring on complex multi-stage clues.',
      assignedAlertId: null,
      assignmentProgress: 0,
      assignmentNote: 'Scheduled for 06:05 Day Shift.',
      mentoredToday: false,
    },
  ];
}

export function createInitialProjects(): SecurityProject[] {
  return [
    {
      id: 'PRJ-01',
      title: 'Endpoint Telemetry Coverage Expansion',
      category: 'Telemetry',
      description:
        'Roll out full process-tree and PowerShell script-block logging to Finance and Regional Sales laptops.',
      costBudgetK: 45,
      durationShifts: 3,
      progress: 0,
      status: 'Proposed',
      leadNpcId: null,
      sponsorDept: 'itOperations',
      measurableOutcome: '+8 Security Posture; deeper forensic visibility across workstations.',
      riskNote: 'Requires brief endpoint agent restarts coordinated with Business Units.',
      postureGain: 8,
      confidenceGain: 4,
      reducesNoise: false,
    },
    {
      id: 'PRJ-02',
      title: 'Alert Noise Reduction & CI/CD Allowlisting',
      category: 'Response',
      description:
        'Tune package-registry DNS signatures and document recurring IT change tickets to cut false positives.',
      costBudgetK: 30,
      durationShifts: 2,
      progress: 0,
      status: 'Proposed',
      leadNpcId: null,
      sponsorDept: 'engineering',
      measurableOutcome: 'Reduces enterprise alert noise to Low; +6 Engineering trust.',
      riskNote: 'Over-broad suppression rules could hide supply-chain anomalies without peer review.',
      postureGain: 5,
      confidenceGain: 6,
      reducesNoise: true,
    },
    {
      id: 'PRJ-03',
      title: 'Phishing-Resistant FIDO2 & Session Hardening',
      category: 'Identity',
      description:
        'Eliminate legacy push-prompt MFA approvals across VPN gateways and privileged service accounts.',
      costBudgetK: 55,
      durationShifts: 4,
      progress: 0,
      status: 'Proposed',
      leadNpcId: null,
      sponsorDept: 'leadership',
      measurableOutcome: '+10 Security Posture; strongly mitigates MFA fatigue hijacking.',
      riskNote: 'Remote sales staff require staged token enrollment support.',
      postureGain: 10,
      confidenceGain: 5,
      reducesNoise: false,
    },
    {
      id: 'PRJ-04',
      title: 'Immutable Backup & Vault Readiness Audit',
      category: 'Infrastructure',
      description:
        'Automate air-gapped snapshot integrity checks and restore drills for AST-BKP-01 and AST-DB-CORE01.',
      costBudgetK: 40,
      durationShifts: 3,
      progress: 0,
      status: 'Proposed',
      leadNpcId: null,
      sponsorDept: 'businessUnits',
      measurableOutcome: '+7 Security Posture & +6 Stakeholder Confidence.',
      riskNote: 'Nightly I/O tests may trigger transient latency spikes on AST-BKP-01.',
      postureGain: 7,
      confidenceGain: 6,
      reducesNoise: false,
    },
  ];
}

export function createInitialExpansions(): EnterpriseExpansionEvent[] {
  return [
    {
      id: 'EXP-1',
      minShiftDay: 2,
      title: 'Seattle Satellite Office Onboarded',
      description:
        'Asterion added 35 regional staff and a dedicated SaaS analytics gateway (AST-ANL-GW01) to production monitoring.',
      triggered: false,
      newEmployees: 35,
      newOffices: 1,
      postureDelta: -2,
      newAsset: {
        id: 'AST-ANL-GW01',
        hostname: 'anl-gw-sea01.asterion.local',
        assetType: 'CloudWorkload',
        owner: 'Engineering Analytics',
        department: 'Engineering',
        location: 'Seattle Satellite Office',
        environment: 'Production',
        criticality: 'High',
        dataSensitivity: 'Confidential',
        exposure: 'VPN / Remote',
        operatingStatus: 'Online',
        dependencies: ['AST-IDP-01', 'AST-DB-CORE01'],
        securityControls: ['SSO Federation', 'TLS Mutual Auth'],
        baselineNotes: 'Newly onboarded regional telemetry collector; baseline settling.',
        riskState: 'Normal',
      },
    },
    {
      id: 'EXP-2',
      minShiftDay: 4,
      title: 'FinTech Partner API Integration',
      description:
        'Finance launched automated invoice settlement APIs (AST-FIN-API02), increasing confidential data dependencies.',
      triggered: false,
      newEmployees: 22,
      newOffices: 0,
      postureDelta: -3,
      newAsset: {
        id: 'AST-FIN-API02',
        hostname: 'fin-partner-api02.asterion.local',
        assetType: 'Server',
        owner: 'Claire Novak',
        department: 'Finance',
        location: 'HQ Cloud VPC',
        environment: 'Production',
        criticality: 'Mission Critical',
        dataSensitivity: 'Restricted',
        exposure: 'Internet-Facing',
        operatingStatus: 'Online',
        dependencies: ['AST-IDP-01', 'AST-DB-CORE01', 'AST-CLD-REG01'],
        securityControls: ['WAF Policy', 'mTLS Partner Cert'],
        baselineNotes: 'Handles nightly settlement batches; high business sensitivity.',
        riskState: 'Normal',
      },
    },
  ];
}

export function createInitialOperationsState(): OperationsState {
  return {
    teamProfiles: createInitialTeamProfiles(),
    projects: createInitialProjects(),
    budget: {
      quarterlyTotalK: 180,
      spentOnProjectsK: 0,
      toolingReserveK: 50,
      trainingReserveK: 25,
      incidentReadinessK: 35,
    },
    expansions: createInitialExpansions(),
    lastOpsTickMinute: 0,
  };
}

export function normalizeOperationsState(raw: Partial<OperationsState> | undefined): OperationsState {
  const base = createInitialOperationsState();
  if (!raw) return base;
  return {
    teamProfiles:
      Array.isArray(raw.teamProfiles) && raw.teamProfiles.length > 0
        ? raw.teamProfiles
        : base.teamProfiles,
    projects:
      Array.isArray(raw.projects) && raw.projects.length > 0
        ? raw.projects
        : base.projects,
    budget: { ...base.budget, ...(raw.budget ?? {}) },
    expansions:
      Array.isArray(raw.expansions) && raw.expansions.length > 0
        ? raw.expansions
        : base.expansions,
    lastOpsTickMinute: raw.lastOpsTickMinute ?? 0,
  };
}

export function getAvailableBudgetK(budget: BudgetAllocation): number {
  return Math.max(
    0,
    budget.quarterlyTotalK -
      budget.spentOnProjectsK -
      budget.toolingReserveK -
      budget.trainingReserveK -
      budget.incidentReadinessK,
  );
}

export function delegateAlertToNpc(
  ops: OperationsState,
  soc: SocState,
  npcs: NpcState[],
  career: CareerState,
  alertId: string,
  npcId: string,
  actorName: string,
  day: number,
  timestamp: string,
): {
  ops: OperationsState;
  soc: SocState;
  career: CareerState;
  error?: string;
} {
  const alert = soc.alerts.find((a) => a.id === alertId);
  const npc = npcs.find((n) => n.id === npcId);
  const profile = ops.teamProfiles.find((p) => p.npcId === npcId);
  if (!alert || !npc || !profile) {
    return { ops, soc, career, error: 'Invalid alert or team member.' };
  }
  if (alert.status === 'Closed') {
    return { ops, soc, career, error: 'Cannot delegate a closed alert.' };
  }
  if (profile.assignedAlertId) {
    return {
      ops,
      soc,
      career,
      error: `${npc.name} is already investigating ${profile.assignedAlertId}.`,
    };
  }
  if (profile.workload >= 90) {
    return {
      ops,
      soc,
      career,
      error: `${npc.name} is overloaded (${profile.workload}% workload). Rebalance or mentor first.`,
    };
  }

  const workloadAdd = alert.severity === 'Critical' ? 22 : alert.severity === 'High' ? 16 : 12;
  const moraleShift = profile.workload >= 65 ? -4 : 0;

  const teamProfiles = ops.teamProfiles.map((p) =>
    p.npcId === npcId
      ? {
          ...p,
          assignedAlertId: alertId,
          assignmentProgress: 10,
          workload: clamp100(p.workload + workloadAdd),
          morale: clamp100(p.morale + moraleShift),
          assignmentNote: `Investigating ${alertId} (${alert.assetId})`,
        }
      : p,
  );

  const alerts = soc.alerts.map((al) =>
    al.id === alertId
      ? {
          ...al,
          owner: npc.name,
          status: al.status === 'New' ? ('In Progress' as const) : al.status,
          timeline: [
            ...al.timeline,
            {
              timestamp,
              actor: actorName,
              action: `Delegated triage & evidence check to ${npc.name}`,
            },
          ],
        }
      : al,
  );

  const nextCareer = appendConsequence(career, {
    day,
    timestamp,
    category: 'Operations',
    summary: `Delegated ${alertId} to ${npc.name}`,
    impactNote: `${npc.name} workload ${clamp100(profile.workload + workloadAdd)}% (${profile.tradeOffNote})`,
  });

  return {
    ops: { ...ops, teamProfiles },
    soc: { ...soc, alerts },
    career: nextCareer,
  };
}

export function mentorTeamMember(
  ops: OperationsState,
  npcs: NpcState[],
  career: CareerState,
  npcId: string,
  day: number,
  timestamp: string,
): {
  ops: OperationsState;
  npcs: NpcState[];
  career: CareerState;
  error?: string;
} {
  const profile = ops.teamProfiles.find((p) => p.npcId === npcId);
  const npc = npcs.find((n) => n.id === npcId);
  if (!profile || !npc) return { ops, npcs, career, error: 'Team member not found.' };
  if (profile.mentoredToday) {
    return {
      ops,
      npcs,
      career,
      error: `${npc.name} already completed a coaching session this shift.`,
    };
  }

  const teamProfiles = ops.teamProfiles.map((p) =>
    p.npcId === npcId
      ? {
          ...p,
          skillLevel: clamp100(p.skillLevel + 3),
          morale: clamp100(p.morale + 7),
          workload: clamp100(p.workload - 8),
          mentoredToday: true,
        }
      : p,
  );
  const nextNpcs = applyNpcTrustDelta(
    npcs,
    npcId,
    4,
    'Completed coaching session on the SOC floor',
    timestamp,
  );

  let nextCareer: CareerState = {
    ...career,
    dimensions: {
      ...career.dimensions,
      collaboration: clamp100(career.dimensions.collaboration + 2),
    },
    reputation: applyReputationDelta(career.reputation, { socColleagues: 2 }),
  };
  nextCareer = appendConsequence(nextCareer, {
    day,
    timestamp,
    category: 'Operations',
    summary: `Mentored ${npc.name} (+Skill, +Morale, -Workload)`,
    impactNote: `${npc.name} trust and readiness improved for upcoming shifts.`,
  });

  return { ops: { ...ops, teamProfiles }, npcs: nextNpcs, career: nextCareer };
}

export function startSecurityProject(
  ops: OperationsState,
  npcs: NpcState[],
  career: CareerState,
  projectId: string,
  leadNpcId: string,
  day: number,
  timestamp: string,
): {
  ops: OperationsState;
  career: CareerState;
  error?: string;
} {
  const project = ops.projects.find((p) => p.id === projectId);
  const npc = npcs.find((n) => n.id === leadNpcId);
  const profile = ops.teamProfiles.find((p) => p.npcId === leadNpcId);
  if (!project || !npc || !profile) return { ops, career, error: 'Project or lead not found.' };
  if (project.status === 'Completed') {
    return { ops, career, error: 'Project is already completed.' };
  }

  const available = getAvailableBudgetK(ops.budget);
  if (project.status === 'Proposed' && available < project.costBudgetK) {
    return {
      ops,
      career,
      error: `Insufficient unassigned budget ($${available}k free, needs $${project.costBudgetK}k). Reallocate reserves first.`,
    };
  }

  const budgetSpendAdd = project.status === 'Proposed' ? project.costBudgetK : 0;
  const projects = ops.projects.map((p) =>
    p.id === projectId
      ? {
          ...p,
          status: 'Active' as const,
          leadNpcId,
          progress: Math.max(p.progress, 5),
        }
      : p,
  );

  const teamProfiles = ops.teamProfiles.map((tp) =>
    tp.npcId === leadNpcId
      ? { ...tp, workload: clamp100(tp.workload + 10) }
      : tp,
  );

  const nextCareer = appendConsequence(career, {
    day,
    timestamp,
    category: 'Operations',
    summary: `Activated project ${project.id}: ${project.title}`,
    impactNote: `Allocated $${project.costBudgetK}k; ${npc.name} assigned as technical lead.`,
  });

  return {
    ops: {
      ...ops,
      projects,
      teamProfiles,
      budget: {
        ...ops.budget,
        spentOnProjectsK: ops.budget.spentOnProjectsK + budgetSpendAdd,
      },
    },
    career: nextCareer,
  };
}

export function toggleProjectPause(
  ops: OperationsState,
  projectId: string,
): OperationsState {
  return {
    ...ops,
    projects: ops.projects.map((p) => {
      if (p.id !== projectId) return p;
      if (p.status === 'Active') return { ...p, status: 'Paused' };
      if (p.status === 'Paused') return { ...p, status: 'Active' };
      return p;
    }),
  };
}

export function updateBudgetReserve(
  ops: OperationsState,
  field: 'toolingReserveK' | 'trainingReserveK' | 'incidentReadinessK',
  deltaK: number,
): OperationsState {
  const current = ops.budget[field];
  const candidate = Math.max(0, current + deltaK);
  const actualDelta = candidate - current;
  if (actualDelta > 0 && getAvailableBudgetK(ops.budget) < actualDelta) {
    return ops;
  }
  return {
    ...ops,
    budget: {
      ...ops.budget,
      [field]: candidate,
    },
  };
}

export function stepOperationsSimulation(
  ops: OperationsState,
  soc: SocState,
  npcs: NpcState[],
  career: CareerState,
  totalSimMinutes: number,
  day: number,
  timestamp: string,
  shiftCompletedTick = false,
  shiftIndex?: number,
  isOffShiftCatchUp = false,
): {
  ops: OperationsState;
  soc: SocState;
  career: CareerState;
  notifications: string[];
} {
  const notifications: string[] = [];
  const elapsed = Math.max(0, totalSimMinutes - ops.lastOpsTickMinute);
  if (elapsed < 10 && !shiftCompletedTick) {
    return { ops, soc, career, notifications };
  }

  const effectiveShiftIndex = shiftIndex ?? day;
  const thirtyMinTicks = Math.max(
    0,
    Math.floor(totalSimMinutes / 30) - Math.floor(ops.lastOpsTickMinute / 30),
  );
  const sixtyMinTicks = Math.max(
    0,
    Math.floor(totalSimMinutes / 60) - Math.floor(ops.lastOpsTickMinute / 60),
  );

  let nextSoc = soc;
  let nextCareer = career;

  // 1. Advance delegated alerts and passive off-duty recovery for team members
  const teamProfiles = ops.teamProfiles.map((tp) => {
    const npc = npcs.find((n) => n.id === tp.npcId);
    const isOffDuty = Boolean(npc && (!npc.onDuty || npc.activity === 'off_duty'));

    if (!tp.assignedAlertId) {
      if (shiftCompletedTick) {
        return {
          ...tp,
          workload: clamp100(tp.workload - 12),
          morale: clamp100(tp.morale + 4),
          mentoredToday: false,
        };
      }
      if (isOffDuty && thirtyMinTicks > 0) {
        const nextWorkload =
          tp.workload > 15
            ? Math.max(15, tp.workload - thirtyMinTicks * 2)
            : tp.workload;
        const nextMorale =
          tp.morale < 85 && sixtyMinTicks > 0
            ? Math.min(85, tp.morale + sixtyMinTicks)
            : tp.morale;
        if (nextWorkload !== tp.workload || nextMorale !== tp.morale) {
          return {
            ...tp,
            workload: nextWorkload,
            morale: nextMorale,
          };
        }
      }
      return tp;
    }

    const alert = nextSoc.alerts.find((a) => a.id === tp.assignedAlertId);
    if (!alert || alert.status === 'Closed') {
      return {
        ...tp,
        assignedAlertId: null,
        assignmentProgress: 0,
        assignmentNote: 'Queue clear.',
        mentoredToday: shiftCompletedTick ? false : tp.mentoredToday,
      };
    }

    // Skill & morale determine pace; Marcus is methodical (slower, deeper notes), Priya is quick
    const speedFactor = tp.npcId === 'npc_priya' ? 1.35 : tp.npcId === 'npc_marcus' ? 0.85 : 1.0;
    const moraleFactor = tp.morale >= 60 ? 1.0 : 0.75;
    const progressStep = shiftCompletedTick
      ? 60
      : Math.round((elapsed / 25) * 35 * speedFactor * moraleFactor);
    const nextProg = Math.min(100, tp.assignmentProgress + progressStep);

    if (nextProg >= 100) {
      const noteAdd =
        tp.npcId === 'npc_marcus'
          ? `[${npc?.name ?? 'Analyst'}] Correlated asset dependencies & user baseline; ready for final sign-off.`
          : `[${npc?.name ?? 'Analyst'}] Initial triage complete; verified host risk & queued recommendation.`;
      nextSoc = {
        ...nextSoc,
        alerts: nextSoc.alerts.map((al) =>
          al.id === tp.assignedAlertId
            ? {
                ...al,
                status: al.severity === 'Low' || al.severity === 'Medium' ? 'Monitoring' : 'In Progress',
                analystNote: al.analystNote ? `${al.analystNote}\n${noteAdd}` : noteAdd,
                timeline: [
                  ...al.timeline,
                  {
                    timestamp,
                    actor: npc?.name ?? 'SOC Team',
                    action: 'Completed delegated triage & evidence summary',
                  },
                ],
              }
            : al,
        ),
      };
      notifications.push(`${npc?.name ?? 'Analyst'} finished delegated review on ${tp.assignedAlertId}.`);
      return {
        ...tp,
        assignedAlertId: null,
        assignmentProgress: 0,
        workload: clamp100(tp.workload - 10),
        assignmentNote: `Completed review on ${alert.id}.`,
        mentoredToday: shiftCompletedTick ? false : tp.mentoredToday,
      };
    }

    return {
      ...tp,
      assignmentProgress: nextProg,
      mentoredToday: shiftCompletedTick ? false : tp.mentoredToday,
    };
  });

  // 2. Advance active security projects (shift-based pacing; skip daytime off-shift catch-up double counting)
  const projects = ops.projects.map((prj) => {
    if (prj.status !== 'Active') return prj;
    if (isOffShiftCatchUp && !shiftCompletedTick) return prj;
    const leadProfile = teamProfiles.find((t) => t.npcId === prj.leadNpcId);
    const skillBonus = leadProfile ? leadProfile.skillLevel / 75 : 1;
    const trainingBonus = ops.budget.trainingReserveK >= 30 ? 1.15 : 1.0;
    const step = shiftCompletedTick
      ? Math.round((100 / prj.durationShifts) * skillBonus * trainingBonus)
      : Math.floor((elapsed / 480) * (100 / prj.durationShifts) * skillBonus);
    if (step <= 0) return prj;

    const nextProgress = Math.min(100, prj.progress + step);
    if (nextProgress >= 100) {
      nextCareer = {
        ...nextCareer,
        reputation: applyReputationDelta(nextCareer.reputation, {
          [prj.sponsorDept]: 6,
          leadership: 4,
        }),
        company: {
          ...nextCareer.company,
          securityPosture: clamp100(nextCareer.company.securityPosture + prj.postureGain),
          stakeholderConfidence: clamp100(
            nextCareer.company.stakeholderConfidence + prj.confidenceGain,
          ),
          alertNoiseLevel: prj.reducesNoise ? 'Low' : nextCareer.company.alertNoiseLevel,
        },
      };
      nextCareer = appendConsequence(nextCareer, {
        day,
        timestamp,
        category: 'Operations',
        summary: `Completed Project ${prj.id}: ${prj.title}`,
        impactNote: prj.measurableOutcome,
      });
      notifications.push(`Project ${prj.id} (${prj.title}) completed!`);
      return { ...prj, progress: 100, status: 'Completed' as const };
    }

    return { ...prj, progress: nextProgress };
  });

  // 3. Check Enterprise Expansion milestones by shift index
  const expansions = ops.expansions.map((exp) => {
    if (exp.triggered || effectiveShiftIndex < exp.minShiftDay) return exp;
    if (exp.newAsset && !nextSoc.assets.some((a) => a.id === exp.newAsset!.id)) {
      nextSoc = {
        ...nextSoc,
        assets: [...nextSoc.assets, exp.newAsset],
      };
    }
    nextCareer = {
      ...nextCareer,
      company: {
        ...nextCareer.company,
        employeeCount: nextCareer.company.employeeCount + exp.newEmployees,
        regionalOffices: nextCareer.company.regionalOffices + exp.newOffices,
        securityPosture: clamp100(nextCareer.company.securityPosture + exp.postureDelta),
      },
    };
    nextCareer = appendConsequence(nextCareer, {
      day,
      timestamp,
      category: 'Operations',
      summary: `Enterprise Expansion: ${exp.title}`,
      impactNote: exp.description,
    });
    notifications.push(`Enterprise Expansion: ${exp.title}`);
    return { ...exp, triggered: true };
  });

  return {
    ops: {
      ...ops,
      teamProfiles,
      projects,
      expansions,
      lastOpsTickMinute: totalSimMinutes,
    },
    soc: nextSoc,
    career: nextCareer,
    notifications,
  };
}
