import AsyncStorage from '@react-native-async-storage/async-storage';

export interface StorageDriver {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  getAllKeys(): Promise<readonly string[]>;
  clear?(): Promise<void>;
}

// Persistent process-level store for Node / test environments that simulates durable local flash storage
const processStorage = new Map<string, string>();

export const defaultStorage: StorageDriver = {
  async getItem(key: string): Promise<string | null> {
    try {
      if (typeof AsyncStorage?.getItem === 'function') {
        const value = await AsyncStorage.getItem(key);
        if (value !== null) return value;
      }
    } catch {
      // Fall through to process storage
    }
    return processStorage.get(key) ?? null;
  },

  async setItem(key: string, value: string): Promise<void> {
    try {
      if (typeof AsyncStorage?.setItem === 'function') {
        await AsyncStorage.setItem(key, value);
      }
    } catch {
      // Fall through to process storage
    }
    processStorage.set(key, value);
  },

  async removeItem(key: string): Promise<void> {
    try {
      if (typeof AsyncStorage?.removeItem === 'function') {
        await AsyncStorage.removeItem(key);
      }
    } catch {
      // Fall through to process storage
    }
    processStorage.delete(key);
  },

  async getAllKeys(): Promise<readonly string[]> {
    const keys = new Set<string>();
    try {
      if (typeof AsyncStorage?.getAllKeys === 'function') {
        const asyncKeys = await AsyncStorage.getAllKeys();
        asyncKeys.forEach((k) => keys.add(k));
      }
    } catch {
      // Fall through to process storage
    }
    processStorage.forEach((_, k) => keys.add(k));
    return Array.from(keys);
  },

  async clear(): Promise<void> {
    try {
      if (typeof AsyncStorage?.clear === 'function') {
        await AsyncStorage.clear();
      }
    } catch {
      // Fall through to process storage
    }
    processStorage.clear();
  },
};
