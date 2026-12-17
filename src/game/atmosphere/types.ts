export type AtmosphereEventCategory = 'Facility' | 'Weather' | 'Shift' | 'Archive';

export interface NightAtmosphereEvent {
  id: string;
  triggerMinuteOfDay: number;
  title: string;
  category: AtmosphereEventCategory;
  description: string;
  audioCaption: string;
}

export interface NpcStoryBeat {
  id: string;
  npcId: string;
  stage: number;
  minTrust: number;
  title: string;
  promptLabel: string;
  storyText: string;
  trustDelta: number;
  moodDelta: number;
}

export interface MysteryClue {
  id: string;
  code: string;
  title: string;
  sourceLabel: string;
  summary: string;
  discovered: boolean;
  discoveredDay?: number;
  discoveredTime?: string;
}

export interface AtmosphereState {
  triggeredEventIds: string[];
  eventLog: Array<{
    id: string;
    day: number;
    timestamp: string;
    title: string;
    category: AtmosphereEventCategory;
    description: string;
  }>;
  unlockedStoryIds: string[];
  completedStoryIds: string[];
  optionalMysteryEnabled: boolean;
  mysteryClues: MysteryClue[];
  mysteryResolved: boolean;
  lastAudioCaption: string | null;
}
