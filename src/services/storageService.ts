/**
 * Mock service abstraction layer for DineDesk.
 * Uses localStorage for instant offline persistence in this client demo.
 * Replace these methods with fetch/axios calls to connect a Node.js REST API later.
 */
export const STORAGE_KEY = 'dinedesk_state_v1';

export const mockStorageService = {
  load<T>(): T | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },

  save<T>(data: T): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore quota errors gracefully
    }
  },

  clear(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  },
};
