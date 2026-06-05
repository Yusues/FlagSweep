// A tiny stand-in for a real feature flag SDK, just so the example compiles.
export const flags = {
  variation<T>(_key: string, _userId: string, fallback: T): T {
    return fallback;
  },
};
