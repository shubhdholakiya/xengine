import { getEnv } from "./env";

export type FeatureFlag =
  | "autoposting"
  | "multiWorkspace"
  | "publicSignup"
  | "externalScheduler";

const defaultFlags: Record<FeatureFlag, boolean> = {
  autoposting: false,
  multiWorkspace: false,
  publicSignup: false,
  externalScheduler: false
};

let cachedFlags: Record<FeatureFlag, boolean> | null = null;

export function getFeatureFlags(): Record<FeatureFlag, boolean> {
  if (cachedFlags) {
    return cachedFlags;
  }

  const { FEATURE_FLAGS } = getEnv();
  const parsed = { ...defaultFlags };

  if (FEATURE_FLAGS) {
    FEATURE_FLAGS.split(",")
      .map((flag) => flag.trim())
      .filter(Boolean)
      .forEach((part) => {
        const [key, value] = part.split("=");
        if (key && value && key in parsed) {
          parsed[key as FeatureFlag] = value === "true";
        }
      });
  }

  cachedFlags = parsed;
  return parsed;
}

export function isFeatureEnabled(flag: FeatureFlag): boolean {
  return getFeatureFlags()[flag];
}
