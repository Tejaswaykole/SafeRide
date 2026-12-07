/**
 * Feature flags for experimental SafeRide simulator modules.
 * Keeping the infotainment concept behind a flag ensures it can be
 * cleanly disabled or removed without affecting the rest of the experience.
 */
export const FEATURE_FLAGS = {
  ENABLE_INFOTAINMENT_DEMO: true,
} as const;
