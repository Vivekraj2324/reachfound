export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || "/api",
  appName: "ReachFound",
  tokenStorageKey: "reachfound_token",
  isDev: import.meta.env.DEV,
} as const;

