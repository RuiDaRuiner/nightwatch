import { AwosAppId, DesktopWindowBounds } from '../../game/desktop/types';

export interface AwosAppDefinition {
  id: AwosAppId;
  title: string;
  shortLabel: string;
  subtitle: string;
  defaultBounds: DesktopWindowBounds;
}

export const AWOS_APPS: readonly AwosAppDefinition[] = [
  {
    id: 'soc_center',
    title: 'SOC Center',
    shortLabel: 'SOC Center',
    subtitle: 'Operations & Triage',
    defaultBounds: { x: 140, y: 20, width: 1080, height: 650, maximized: false },
  },
  {
    id: 'mail',
    title: 'Asterion Mail',
    shortLabel: 'Mail',
    subtitle: 'Corporate Inbox',
    defaultBounds: { x: 184, y: 44, width: 920, height: 570, maximized: false },
  },
  {
    id: 'service_desk',
    title: 'Service Desk',
    shortLabel: 'Service Desk',
    subtitle: 'Changes & Support',
    defaultBounds: { x: 230, y: 68, width: 900, height: 570, maximized: false },
  },
  {
    id: 'chat',
    title: 'Asterion Chat',
    shortLabel: 'Chat',
    subtitle: 'Channels & DMs',
    defaultBounds: { x: 276, y: 92, width: 860, height: 540, maximized: false },
  },
  {
    id: 'files',
    title: 'File Explorer',
    shortLabel: 'Files',
    subtitle: 'Runbooks & PIRs',
    defaultBounds: { x: 312, y: 112, width: 860, height: 540, maximized: false },
  },
  {
    id: 'calendar',
    title: 'Calendar',
    shortLabel: 'Calendar',
    subtitle: 'Shifts & Windows',
    defaultBounds: { x: 208, y: 56, width: 900, height: 560, maximized: false },
  },
  {
    id: 'portal',
    title: 'Asterion Portal',
    shortLabel: 'Portal',
    subtitle: 'Intranet & SOPs',
    defaultBounds: { x: 252, y: 80, width: 920, height: 560, maximized: false },
  },
];

export function getAwosAppDef(appId: AwosAppId): AwosAppDefinition {
  return AWOS_APPS.find((a) => a.id === appId) ?? AWOS_APPS[0];
}
