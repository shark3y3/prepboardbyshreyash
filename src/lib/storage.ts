import type { StateStorage } from 'zustand/middleware';

const memory = new Map<string, string>();

export const safeStorage: StateStorage = {
  getItem(name) {
    let value: string | null = null;
    try {
      value =
        typeof window === 'undefined'
          ? (memory.get(name) ?? null)
          : window.localStorage.getItem(name);
    } catch {
      value = memory.get(name) ?? null;
    }
    if (value === null) return null;
    try {
      JSON.parse(value);
      return value;
    } catch {
      memory.delete(name);
      try {
        if (typeof window !== 'undefined') window.localStorage.removeItem(name);
      } catch {
        return null;
      }
      return null;
    }
  },
  setItem(name, value) {
    memory.set(name, value);
    try {
      if (typeof window !== 'undefined') window.localStorage.setItem(name, value);
    } catch {
      // The in-memory copy keeps the current session usable when browser storage is blocked.
    }
  },
  removeItem(name) {
    memory.delete(name);
    try {
      if (typeof window !== 'undefined') window.localStorage.removeItem(name);
    } catch {
      // Removing the in-memory copy is sufficient when browser storage is blocked.
    }
  },
};

export function resetMemoryStorage(): void {
  memory.clear();
}
