import AsyncStorage from '@react-native-async-storage/async-storage';

// Minimal local progress store for resource completion state.
// Persisted in AsyncStorage, cached in-memory, and observable via listeners.

const STORAGE_KEY = 'resource_progress_v1';

export type ProgressMap = Record<string, boolean>;

type Listener = () => void;

let cache: ProgressMap | null = null;
const listeners = new Set<Listener>();

async function load(): Promise<ProgressMap> {
  if (cache) return cache;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    cache = raw ? (JSON.parse(raw) as ProgressMap) : {};
  } catch {
    cache = {};
  }
  return cache!;
}

async function save(map: ProgressMap) {
  try {
    if (Object.keys(map).length) {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } else {
      await AsyncStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export const ResourceProgressStore = {
  async get(id: string): Promise<boolean> {
    const m = await load();
    return Boolean(m[id]);
  },

  async set(id: string, value: boolean) {
    const m = await load();
    m[id] = value;
    cache = { ...m };
    await save(cache);
    listeners.forEach((l) => l());
  },

  async toggle(id: string) {
    const m = await load();
    const next = !Boolean(m[id]);
    m[id] = next;
    cache = { ...m };
    await save(cache);
    listeners.forEach((l) => l());
    return next;
  },

  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  // Useful for batch screens
  async getMany(ids: string[]): Promise<Record<string, boolean>> {
    const m = await load();
    const out: Record<string, boolean> = {};
    ids.forEach((id) => (out[id] = Boolean(m[id])));
    return out;
  },
};
