export type AsyncStateStore = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem?: (key: string) => Promise<void>;
};

export const createLocalStorageAsyncStateStore = (storage: Storage = window.localStorage): AsyncStateStore => {
  return {
    getItem: async (key) => storage.getItem(key),
    setItem: async (key, value) => {
      storage.setItem(key, value);
    },
    removeItem: async (key) => {
      storage.removeItem(key);
    },
  };
};
