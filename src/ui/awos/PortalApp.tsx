import { useState } from 'react';
import { BookOpen, Building2, Check, Globe, Shield, Users } from 'lucide-react';
import { CAREER_RANKS, getRankDef } from '../../game/career/careerSimulation';
import { resolveActionAuthority, resolveToolAuthority } from '../../game/desktop/authority';
import { DEFENSIVE_ACTIONS } from '../../game/soc/responseCatalog';
import { useNightwatchStore } from '../../game/store';

type PortalSection = 'home' | 'directory' | 'kb' | 'ranks';

const STAFF_DIRECTORY = [
  { name: 'Marcus Vance', role: 'Senior SOC Analyst', dept: 'Security Operations', shift: '21:30–06:00', desk: 'Desk #02' },
  { name: 'Elena Park', role: 'Incident Response Lead', dept: 'Security Operations', shift: '15:30–01:30', desk: 'Lead Desk #03' },
  { name: 'Devon Reyes', role: 'IT Systems Engineer', dept: 'IT Operations', shift: 'Maint 22:05–23:50', desk: 'Server Vault' },
  { name: 'Priya Nair', role: 'Day Shift SOC Analyst', dept: 'Security Operations', shift: '06:05–15:15', desk: 'Desk #02' },
  { name: 'Hannah Kim', role: 'Senior Payroll Accountant', dept: 'Finance & Payroll', shift: 'Day / Batch Window', desk: 'WKSTN-FIN-014' },
  { name: 'Claire Novak', role: 'Finance Operations Manager', dept: 'Finance', shift: 'Day + Batch Close', desk: 'Floor 3' },
  { name: 'Soren Lindqvist', role: 'VP of Infrastructure', dept: 'Engineering', shift: 'On-Call Lead', desk: 'Executive Wing' },
  { name: 'Nadia Okafor', role: 'Director of Cybersecurity', dept: 'Security Leadership', shift: 'Executive Schedule', desk: 'Executive Suite' },
] as const;

const SECURITY_KB = [
  {
    title: '1. Baseline & Change Ticket Verification',
    summary:
      'Before isolating a shared server or VPN gateway, inspect Asset Baselines and Service Desk (#CHG-*, #IT-*). Expected failover tests and signed IT RMM runs look noisy in logs but are authorized business operations.',
  },
  {
    title: '2. Surgical Blast-Radius Containment',
    summary:
      'Taking AST-VPN-GW02 or AST-DB-CORE01 offline disrupts dependent Finance and Sales teams. Prefer quarantining malicious emails, revoking hijacked user sessions, or blocking malicious C2 domains before isolating multi-tenant infrastructure.',
  },
  {
    title: '3. Email Authentication & Phishing Lineage',
    summary:
      'Look-alike domains (e.g., asteri0n-billing.example), failed SPF/DKIM checks, and office macros spawning encoded PowerShell are classic initial-access indicators. Pin the Email log before requesting email quarantine.',
  },
  {
    title: '4. MFA Fatigue & Identity Session Hijacking',
    summary:
      'Repeated midnight MFA push prompts followed by impossible-travel or anomalous VPN logins indicate credential theft. Cross-check employee reports (#SD-*) and revoke sessions promptly.',
  },
  {
    title: '5. Post-Incident Reviews & Clear Handovers',
    summary:
      'Every confirmed incident benefits from root-cause verification and concise lessons learned. Morning crew relies on accurate handover summaries in /Handovers and /Incident-Reports.',
  },
] as const;

export function PortalApp() {
  const career = useNightwatchStore((s) => s.career);
  const announcements = useNightwatchStore((s) => s.desktop.portalAnnouncements ?? []);
  const markPortalAnnouncementRead = useNightwatchStore((s) => s.markPortalAnnouncementRead);

  const [section, setSection] = useState<PortalSection>('home');
  const currentRank = getRankDef(career.rankId);

  return (
    <div className="flex h-full overflow-hidden bg-[#0a1017] text-slate-200">
      {/* Left Navigation */}
      <aside className="flex w-48 shrink-0 flex-col border-r border-slate-800 bg-[#0d141d] p-2.5">
        <div className="mb-3 flex items-center gap-2 px-2 py-1">
          <Globe className="h-4 w-4 text-teal-300" />
          <span className="text-xs font-semibold text-slate-100">Asterion Intranet</span>
        </div>

        <nav className="space-y-1 text-xs">
          {(
            [
              { id: 'home', label: 'Home & Bulletins', icon: Building2 },
              { id: 'directory', label: 'Staff Directory', icon: Users },
              { id: 'kb', label: 'Security SOPs', icon: BookOpen },
              { id: 'ranks', label: 'Ranks & Authority', icon: Shield },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex w-full items-center gap-2 rounded px-2.5 py-2 text-left cursor-pointer ${
                  section === item.id
                    ? 'bg-slate-800 text-slate-100 font-medium'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Portal Body */}
      <div className="flex-1 overflow-y-auto p-5">
        {section === 'home' && (
          <div className="space-y-5 max-w-3xl">
            <div className="rounded border border-slate-800 bg-[#0d141d] p-4">
              <div className="text-xs font-semibold text-teal-300">Asterion Technologies</div>
              <h2 className="mt-1 text-base font-semibold text-slate-100">
                Enterprise Security & Operations Hub
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Active Initiative: {career.company.activeInitiative} · {career.company.employeeCount}{' '}
                employees across {career.company.regionalOffices} regional offices.
              </p>
              <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
                <div className="rounded border border-slate-800 bg-slate-900/70 p-2.5">
                  <div className="text-[11px] text-slate-400">Security Posture</div>
                  <div className="mt-0.5 font-mono-tabular text-sm font-semibold text-teal-300">
                    {career.company.securityPosture}/100
                  </div>
                </div>
                <div className="rounded border border-slate-800 bg-slate-900/70 p-2.5">
                  <div className="text-[11px] text-slate-400">Stakeholder Trust</div>
                  <div className="mt-0.5 font-mono-tabular text-sm font-semibold text-sky-300">
                    {career.company.stakeholderConfidence}/100
                  </div>
                </div>
                <div className="rounded border border-slate-800 bg-slate-900/70 p-2.5">
                  <div className="text-[11px] text-slate-400">Alert Noise</div>
                  <div className="mt-0.5 text-sm font-semibold text-amber-200">
                    {career.company.alertNoiseLevel}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-300">Company Bulletins</div>
              {announcements.map((ann) => (
                <div
                  key={ann.id}
                  className="rounded border border-slate-800 bg-[#0d141d] p-4 text-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] text-teal-300">
                        {ann.department} · {ann.dateLabel}
                      </div>
                      <h3 className="mt-0.5 text-sm font-semibold text-slate-100">{ann.title}</h3>
                      <div className="text-[11px] text-slate-500">{ann.author}</div>
                    </div>
                    {!ann.read && (
                      <button
                        type="button"
                        onClick={() => markPortalAnnouncementRead(ann.id)}
                        className="flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-700 cursor-pointer shrink-0"
                      >
                        <Check className="h-3 w-3" />
                        <span>Acknowledge</span>
                      </button>
                    )}
                  </div>
                  <p className="mt-2 leading-relaxed text-slate-300">{ann.summary}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'directory' && (
          <div className="space-y-3 max-w-3xl">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">Asterion Staff Directory</h2>
              <p className="text-xs text-slate-400">
                Reference employee roles and normal shift windows when validating authentication or workstation telemetry.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {STAFF_DIRECTORY.map((p) => (
                <div
                  key={p.name}
                  className="rounded border border-slate-800 bg-[#0d141d] p-3 text-xs"
                >
                  <div className="font-semibold text-slate-100">{p.name}</div>
                  <div className="text-teal-300">{p.role}</div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    {p.dept} · {p.desk}
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-[11px] text-slate-500">
                    Window: {p.shift}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'kb' && (
          <div className="space-y-3 max-w-3xl">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Security SOPs & Practical Concepts
              </h2>
              <p className="text-xs text-slate-400">
                Field-tested defensive guidance for Asterion overnight watch analysts.
              </p>
            </div>
            {SECURITY_KB.map((item) => (
              <div
                key={item.title}
                className="rounded border border-slate-800 bg-[#0d141d] p-4 text-xs"
              >
                <div className="text-sm font-semibold text-teal-200">{item.title}</div>
                <p className="mt-1.5 leading-relaxed text-slate-300">{item.summary}</p>
              </div>
            ))}
          </div>
        )}

        {section === 'ranks' && (
          <div className="space-y-4 max-w-3xl">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Career Progression & Action Authority Matrix
              </h2>
              <p className="text-xs text-slate-400">
                Current Rank: <span className="text-teal-300 font-semibold">{currentRank.title}</span>
              </p>
            </div>

            <div className="space-y-2">
              {CAREER_RANKS.map((r) => {
                const isCurrent = r.id === career.rankId;
                return (
                  <div
                    key={r.id}
                    className={`rounded border p-3 text-xs ${
                      isCurrent
                        ? 'border-teal-500/50 bg-teal-950/20'
                        : 'border-slate-800 bg-[#0d141d]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-100">{r.title}</span>
                      <span className="font-mono-tabular text-[11px] text-slate-400">
                        {r.minShifts > 0
                          ? `Min ${r.minShifts} shifts · Score ${r.minAvgScore}+ · Ceiling Shift #${r.guaranteedCeilingShift}`
                          : 'Starting Rank'}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-300">{r.responsibilities}</p>
                  </div>
                );
              })}
            </div>

            <div className="rounded border border-slate-800 bg-[#0d141d] p-4 text-xs">
              <div className="font-semibold text-slate-200 mb-2">
                Your Current Permissions ({currentRank.title})
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {DEFENSIVE_ACTIONS.map((a) => {
                  const lvl = resolveActionAuthority(career.rankId, a.id);
                  return (
                    <div
                      key={a.id}
                      className="flex items-center justify-between rounded border border-slate-800/80 bg-slate-900/60 px-2.5 py-1.5"
                    >
                      <span className="text-slate-300">{a.label}</span>
                      <span
                        className={
                          lvl === 'independent'
                            ? 'text-emerald-300'
                            : lvl === 'senior_auth'
                              ? 'text-amber-300'
                              : 'text-slate-500'
                        }
                      >
                        {lvl === 'independent'
                          ? 'Independent'
                          : lvl === 'senior_auth'
                            ? 'Senior Sign-Off'
                            : 'Locked'}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-800 flex flex-wrap gap-3 text-[11px] text-slate-400">
                <span>Rollback: {resolveToolAuthority(career.rankId, 'rollback')}</span>
                <span>Delegation: {resolveToolAuthority(career.rankId, 'delegation')}</span>
                <span>Rule Tuning: {resolveToolAuthority(career.rankId, 'rule_tuning')}</span>
                <span>Threat Hunt: {resolveToolAuthority(career.rankId, 'threat_hunt')}</span>
                <span>Lead Upgrade: {resolveToolAuthority(career.rankId, 'lead_upgrade')}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
