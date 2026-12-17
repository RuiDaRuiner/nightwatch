import { normalizeAtmosphereState } from '../game/atmosphere/atmosphereSimulation';
import { AudioMoodState } from '../game/audio/audioDirector';
import { normalizeCareerState } from '../game/career/careerSimulation';
import { normalizeEndgameState } from '../game/endgame/endgameSimulation';
import { normalizeEventDirectorState } from '../game/events/eventDirector';
import { createInitialNpcs } from '../game/npc/npcSimulation';
import { normalizeOperationsState } from '../game/operations/operationsSimulation';
import { createInitialSocState, normalizeSocState } from '../game/soc/socSimulation';
import { normalizeSpecializationsState } from '../game/specializations/specializationsSimulation';
import {
  GameSettings,
  SaveGame,
  SaveGameV1,
  SaveGameV2,
  SaveGameV3,
  SaveGameV4,
  SaveGameV5,
  SaveGameV6,
  SaveGameV7,
  SaveGameV8,
  SaveGameV9,
  SaveGameV10,
  SaveSlotMetadata,
} from '../game/types';
import { createInitialWeatherState } from '../game/weather/weatherSimulation';

const DB_NAME = 'nightwatch_saves_db';
const DB_VERSION = 1;
const STORE_NAME = 'saves';
const SETTINGS_STORAGE_KEY = 'nightwatch_settings_v1';
const FALLBACK_LOCAL_KEY = 'nightwatch_saves_fallback_v1';
const VETERAN_LEGACY_KEY = 'nightwatch_veteran_legacy_v1';

export const CURRENT_SAVE_SCHEMA_VERSION = 10;

export const DEFAULT_SETTINGS: GameSettings = {
  graphics: {
    renderScale: 1,
    fpsCap: 60,
    shadowsEnabled: true,
    retroPixelation: true,
    crtScanlines: true,
    reducedMotion: false,
    cameraShake: true,
  },
  audio: {
    muted: false,
    masterVolume: 0.65,
    ambienceVolume: 0.5,
    musicVolume: 0.5,
    sfxVolume: 0.75,
    adaptiveAudioEnabled: true,
    environmentalAudioEnabled: true,
    paranormalEventsEnabled: true,
    horrorIntensity: 0.65,
  },
  needReminders: true,
  highContrastHud: false,
  uiTextScale: 'normal',
  ambientAudioCaptions: false,
};

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'slotId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

function readFallbackMap(): Record<string, SaveGame> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(FALLBACK_LOCAL_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, SaveGame>;
  } catch {
    return {};
  }
}

function writeFallbackMap(map: Record<string, SaveGame>): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(FALLBACK_LOCAL_KEY, JSON.stringify(map));
}

function mergeLegacyNpc(legacyNpc: SaveGameV2['npc'] | undefined): ReturnType<typeof createInitialNpcs> {
  const npcs = createInitialNpcs();
  if (!legacyNpc) return npcs;
  return npcs.map((n, idx) =>
    idx === 0
      ? {
          ...n,
          position: { ...legacyNpc.position },
          facing: legacyNpc.facing,
          trust: legacyNpc.trust ?? n.trust,
          coffeeCount: legacyNpc.coffeeCount ?? n.coffeeCount,
          lastRemark: legacyNpc.lastRemark ?? n.lastRemark,
        }
      : n,
  );
}

export function normalizeSettings(raw: Partial<GameSettings> | undefined): GameSettings {
  if (!raw) return DEFAULT_SETTINGS;
  return {
    graphics: { ...DEFAULT_SETTINGS.graphics, ...(raw.graphics ?? {}) },
    audio: { ...DEFAULT_SETTINGS.audio, ...(raw.audio ?? {}) },
    needReminders: raw.needReminders ?? DEFAULT_SETTINGS.needReminders,
    highContrastHud: raw.highContrastHud ?? DEFAULT_SETTINGS.highContrastHud,
    uiTextScale: raw.uiTextScale === 'large' ? 'large' : 'normal',
    ambientAudioCaptions: raw.ambientAudioCaptions ?? DEFAULT_SETTINGS.ambientAudioCaptions,
  };
}

export function migrateSaveData(raw: unknown): SaveGameV10 {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Save payload is not an object.');
  }
  const candidate = raw as Partial<Omit<SaveGameV1, 'schemaVersion'>> &
    Partial<Omit<SaveGameV2, 'schemaVersion'>> &
    Partial<Omit<SaveGameV3, 'schemaVersion'>> &
    Partial<Omit<SaveGameV4, 'schemaVersion'>> &
    Partial<Omit<SaveGameV5, 'schemaVersion'>> &
    Partial<Omit<SaveGameV6, 'schemaVersion'>> &
    Partial<Omit<SaveGameV7, 'schemaVersion'>> &
    Partial<Omit<SaveGameV8, 'schemaVersion'>> &
    Partial<Omit<SaveGameV9, 'schemaVersion'>> &
    Partial<Omit<SaveGameV10, 'schemaVersion'>> & {
      schemaVersion?: unknown;
    };

  if (candidate.schemaVersion === 1) {
    if (!candidate.clock || !candidate.player || !candidate.npc) {
      throw new Error('v1 save file is missing required simulation fields.');
    }
    const baseSoc = createInitialSocState();
    const oldAlerts = Array.isArray(candidate.alerts) ? candidate.alerts : [];
    const migratedAlerts = baseSoc.alerts.map((al) => {
      const match = oldAlerts.find((oa) => oa.id === al.id);
      if (!match) return al;
      return {
        ...al,
        status: match.status,
        analystNote: match.analystNote,
      };
    });
    const seed = candidate.seed ?? 1998;
    return {
      schemaVersion: 10,
      slotId: candidate.slotId ?? 'slot_1',
      label: candidate.label ?? 'Migrated Shift',
      savedAtIso: candidate.savedAtIso ?? new Date().toISOString(),
      seed,
      clock: candidate.clock,
      weather: createInitialWeatherState(seed),
      player: candidate.player,
      npcs: mergeLegacyNpc(candidate.npc),
      soc: normalizeSocState({ ...baseSoc, alerts: migratedAlerts }),
      career: normalizeCareerState(undefined, candidate.player.name),
      operations: normalizeOperationsState(undefined),
      specializations: normalizeSpecializationsState(undefined),
      endgame: normalizeEndgameState(undefined),
      atmosphere: normalizeAtmosphereState(undefined),
      events: normalizeEventDirectorState(undefined),
      audioMood: 'Calm',
      settings: normalizeSettings(candidate.settings),
    };
  }

  if (candidate.schemaVersion === 2) {
    if (!candidate.clock || !candidate.player || !candidate.npc || !candidate.soc) {
      throw new Error('v2 save file is missing required simulation fields.');
    }
    const seed = candidate.seed ?? 1998;
    return {
      schemaVersion: 10,
      slotId: candidate.slotId ?? 'slot_1',
      label: candidate.label ?? 'Night Shift',
      savedAtIso: candidate.savedAtIso ?? new Date().toISOString(),
      seed,
      clock: candidate.clock,
      weather: createInitialWeatherState(seed),
      player: candidate.player,
      npcs: mergeLegacyNpc(candidate.npc),
      soc: normalizeSocState(candidate.soc),
      career: normalizeCareerState(undefined, candidate.player.name),
      operations: normalizeOperationsState(undefined),
      specializations: normalizeSpecializationsState(undefined),
      endgame: normalizeEndgameState(undefined),
      atmosphere: normalizeAtmosphereState(undefined),
      events: normalizeEventDirectorState(undefined),
      audioMood: 'Calm',
      settings: normalizeSettings(candidate.settings),
    };
  }

  if (candidate.schemaVersion === 3 || candidate.schemaVersion === 4) {
    if (!candidate.clock || !candidate.player || !Array.isArray(candidate.npcs) || !candidate.soc) {
      throw new Error(`v${String(candidate.schemaVersion)} save file is missing required simulation fields.`);
    }
    const seed = candidate.seed ?? 1998;
    return {
      schemaVersion: 10,
      slotId: candidate.slotId ?? 'slot_1',
      label: candidate.label ?? 'Night Shift',
      savedAtIso: candidate.savedAtIso ?? new Date().toISOString(),
      seed,
      clock: candidate.clock,
      weather: candidate.weather ?? createInitialWeatherState(seed),
      player: candidate.player,
      npcs: candidate.npcs,
      soc: normalizeSocState(candidate.soc),
      career: normalizeCareerState(undefined, candidate.player.name),
      operations: normalizeOperationsState(undefined),
      specializations: normalizeSpecializationsState(undefined),
      endgame: normalizeEndgameState(undefined),
      atmosphere: normalizeAtmosphereState(undefined),
      events: normalizeEventDirectorState(undefined),
      audioMood: 'Calm',
      settings: normalizeSettings(candidate.settings),
    };
  }

  if (candidate.schemaVersion === 5) {
    if (!candidate.clock || !candidate.player || !Array.isArray(candidate.npcs) || !candidate.soc) {
      throw new Error('v5 save file is missing required simulation fields.');
    }
    const seed = candidate.seed ?? 1998;
    return {
      schemaVersion: 10,
      slotId: candidate.slotId ?? 'slot_1',
      label: candidate.label ?? 'Night Shift',
      savedAtIso: candidate.savedAtIso ?? new Date().toISOString(),
      seed,
      clock: candidate.clock,
      weather: candidate.weather ?? createInitialWeatherState(seed),
      player: candidate.player,
      npcs: candidate.npcs,
      soc: normalizeSocState(candidate.soc),
      career: normalizeCareerState(candidate.career, candidate.player.name),
      operations: normalizeOperationsState(undefined),
      specializations: normalizeSpecializationsState(undefined),
      endgame: normalizeEndgameState(undefined),
      atmosphere: normalizeAtmosphereState(undefined),
      events: normalizeEventDirectorState(undefined),
      audioMood: 'Calm',
      settings: normalizeSettings(candidate.settings),
    };
  }

  if (candidate.schemaVersion === 6) {
    if (!candidate.clock || !candidate.player || !Array.isArray(candidate.npcs) || !candidate.soc) {
      throw new Error('v6 save file is missing required simulation fields.');
    }
    const seed = candidate.seed ?? 1998;
    return {
      schemaVersion: 10,
      slotId: candidate.slotId ?? 'slot_1',
      label: candidate.label ?? 'Night Shift',
      savedAtIso: candidate.savedAtIso ?? new Date().toISOString(),
      seed,
      clock: candidate.clock,
      weather: candidate.weather ?? createInitialWeatherState(seed),
      player: candidate.player,
      npcs: candidate.npcs,
      soc: normalizeSocState(candidate.soc),
      career: normalizeCareerState(candidate.career, candidate.player.name),
      operations: normalizeOperationsState(candidate.operations),
      specializations: normalizeSpecializationsState(undefined),
      endgame: normalizeEndgameState(undefined),
      atmosphere: normalizeAtmosphereState(undefined),
      events: normalizeEventDirectorState(undefined),
      audioMood: 'Calm',
      settings: normalizeSettings(candidate.settings),
    };
  }

  if (candidate.schemaVersion === 7) {
    if (!candidate.clock || !candidate.player || !Array.isArray(candidate.npcs) || !candidate.soc) {
      throw new Error('v7 save file is missing required simulation fields.');
    }
    const seed = candidate.seed ?? 1998;
    return {
      schemaVersion: 10,
      slotId: candidate.slotId ?? 'slot_1',
      label: candidate.label ?? 'Night Shift',
      savedAtIso: candidate.savedAtIso ?? new Date().toISOString(),
      seed,
      clock: candidate.clock,
      weather: candidate.weather ?? createInitialWeatherState(seed),
      player: candidate.player,
      npcs: candidate.npcs,
      soc: normalizeSocState(candidate.soc),
      career: normalizeCareerState(candidate.career, candidate.player.name),
      operations: normalizeOperationsState(candidate.operations),
      specializations: normalizeSpecializationsState(candidate.specializations),
      endgame: normalizeEndgameState(undefined),
      atmosphere: normalizeAtmosphereState(undefined),
      events: normalizeEventDirectorState(undefined),
      audioMood: 'Calm',
      settings: normalizeSettings(candidate.settings),
    };
  }

  if (candidate.schemaVersion === 8) {
    if (!candidate.clock || !candidate.player || !Array.isArray(candidate.npcs) || !candidate.soc) {
      throw new Error('v8 save file is missing required simulation fields.');
    }
    const seed = candidate.seed ?? 1998;
    return {
      schemaVersion: 10,
      slotId: candidate.slotId ?? 'slot_1',
      label: candidate.label ?? 'Night Shift',
      savedAtIso: candidate.savedAtIso ?? new Date().toISOString(),
      seed,
      clock: candidate.clock,
      weather: candidate.weather ?? createInitialWeatherState(seed),
      player: candidate.player,
      npcs: candidate.npcs,
      soc: normalizeSocState(candidate.soc),
      career: normalizeCareerState(candidate.career, candidate.player.name),
      operations: normalizeOperationsState(candidate.operations),
      specializations: normalizeSpecializationsState(candidate.specializations),
      endgame: normalizeEndgameState(candidate.endgame),
      atmosphere: normalizeAtmosphereState(undefined),
      events: normalizeEventDirectorState(undefined),
      audioMood: 'Calm',
      settings: normalizeSettings(candidate.settings),
    };
  }

  if (candidate.schemaVersion === 9) {
    if (!candidate.clock || !candidate.player || !Array.isArray(candidate.npcs) || !candidate.soc) {
      throw new Error('v9 save file is missing required simulation fields.');
    }
    const seed = candidate.seed ?? 1998;
    return {
      schemaVersion: 10,
      slotId: candidate.slotId ?? 'slot_1',
      label: candidate.label ?? 'Night Shift',
      savedAtIso: candidate.savedAtIso ?? new Date().toISOString(),
      seed,
      clock: candidate.clock,
      weather: candidate.weather ?? createInitialWeatherState(seed),
      player: candidate.player,
      npcs: candidate.npcs,
      soc: normalizeSocState(candidate.soc),
      career: normalizeCareerState(candidate.career, candidate.player.name),
      operations: normalizeOperationsState(candidate.operations),
      specializations: normalizeSpecializationsState(candidate.specializations),
      endgame: normalizeEndgameState(candidate.endgame),
      atmosphere: normalizeAtmosphereState(candidate.atmosphere),
      events: normalizeEventDirectorState(undefined),
      audioMood: 'Calm',
      settings: normalizeSettings(candidate.settings),
    };
  }

  if (candidate.schemaVersion !== 10) {
    throw new Error(`Unsupported save schema version: ${String(candidate.schemaVersion)}`);
  }

  if (!candidate.clock || !candidate.player || !Array.isArray(candidate.npcs) || !candidate.soc) {
    throw new Error('Save file is missing required simulation fields.');
  }

  const seed = candidate.seed ?? 1998;
  const validMoods: AudioMoodState[] = [
    'Calm',
    'Normal',
    'Busy',
    'Tension',
    'Critical',
    'Mystery',
    'Horror',
    'Relief',
  ];
  const audioMood: AudioMoodState = validMoods.includes(candidate.audioMood as AudioMoodState)
    ? (candidate.audioMood as AudioMoodState)
    : 'Calm';

  return {
    schemaVersion: 10,
    slotId: candidate.slotId ?? 'slot_1',
    label: candidate.label ?? 'Night Shift',
    savedAtIso: candidate.savedAtIso ?? new Date().toISOString(),
    seed,
    clock: candidate.clock,
    weather: candidate.weather ?? createInitialWeatherState(seed),
    player: candidate.player,
    npcs: candidate.npcs,
    soc: normalizeSocState(candidate.soc),
    career: normalizeCareerState(candidate.career, candidate.player.name),
    operations: normalizeOperationsState(candidate.operations),
    specializations: normalizeSpecializationsState(candidate.specializations),
    endgame: normalizeEndgameState(candidate.endgame),
    atmosphere: normalizeAtmosphereState(candidate.atmosphere),
    events: normalizeEventDirectorState(candidate.events),
    audioMood,
    settings: normalizeSettings(candidate.settings),
  };
}

export async function saveGameToSlot(save: SaveGame): Promise<void> {
  const payload: SaveGame = {
    ...save,
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    savedAtIso: new Date().toISOString(),
  };

  if (!hasIndexedDb()) {
    const map = readFallbackMap();
    map[payload.slotId] = payload;
    writeFallbackMap(map);
    return;
  }

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(payload);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
    });
    db.close();
  } catch {
    const map = readFallbackMap();
    map[payload.slotId] = payload;
    writeFallbackMap(map);
  }
}

export async function loadGameFromSlot(slotId: string): Promise<SaveGame | null> {
  if (!hasIndexedDb()) {
    const map = readFallbackMap();
    return map[slotId] ? migrateSaveData(map[slotId]) : null;
  }

  try {
    const db = await openDatabase();
    const record = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(slotId);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB read failed'));
    });
    db.close();
    if (!record) return null;
    return migrateSaveData(record);
  } catch {
    const map = readFallbackMap();
    return map[slotId] ? migrateSaveData(map[slotId]) : null;
  }
}

export async function listSaveSlots(): Promise<SaveSlotMetadata[]> {
  const toMeta = (s: SaveGame): SaveSlotMetadata => ({
    slotId: s.slotId,
    label: s.label,
    savedAtIso: s.savedAtIso,
    day: s.clock.day,
    minuteOfDay: s.clock.minuteOfDay,
    playerName: s.player.name,
    roleTitle: s.player.roleTitle,
    currentRoom: s.player.currentRoom,
  });

  if (!hasIndexedDb()) {
    return Object.values(readFallbackMap())
      .map((s) => toMeta(migrateSaveData(s)))
      .sort((a, b) => b.savedAtIso.localeCompare(a.savedAtIso));
  }

  try {
    const db = await openDatabase();
    const records = await new Promise<unknown[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB list failed'));
    });
    db.close();

    const metas: SaveSlotMetadata[] = [];
    for (const r of records) {
      try {
        metas.push(toMeta(migrateSaveData(r)));
      } catch {
        // Skip corrupted entries safely
      }
    }
    return metas.sort((a, b) => b.savedAtIso.localeCompare(a.savedAtIso));
  } catch {
    return [];
  }
}

export async function deleteSaveSlot(slotId: string): Promise<void> {
  if (!hasIndexedDb()) {
    const map = readFallbackMap();
    delete map[slotId];
    writeFallbackMap(map);
    return;
  }

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(slotId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB delete failed'));
    });
    db.close();
  } catch {
    const map = readFallbackMap();
    delete map[slotId];
    writeFallbackMap(map);
  }
}

export function serializeSaveForExport(save: SaveGame): string {
  return JSON.stringify(save, null, 2);
}

export function parseImportedSave(jsonText: string): SaveGame {
  const parsed = JSON.parse(jsonText) as unknown;
  return migrateSaveData(parsed);
}

export function loadPersistedSettings(): GameSettings {
  if (typeof localStorage === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return normalizeSettings(parsed);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function persistSettings(settings: GameSettings): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors
  }
}

export interface VeteranLegacyMeta {
  ngPlusCycle: number;
  lastPlayerName: string;
  highestRankTitle: string;
}

export function loadVeteranLegacyMeta(): VeteranLegacyMeta | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(VETERAN_LEGACY_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as VeteranLegacyMeta;
  } catch {
    return null;
  }
}

export function saveVeteranLegacyMeta(meta: VeteranLegacyMeta): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(VETERAN_LEGACY_KEY, JSON.stringify(meta));
  } catch {
    // Ignore quota errors
  }
}
