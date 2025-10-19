import { getEnv } from "./env";
import { getSettings, upsertSetting } from "./repository";

export interface EffectiveSettings {
  autopostingEnabled: boolean;
  postsDailyCap: number;
  postsMonthlyCap: number;
  promotionTimezone: string;
  promotionDefaultHour: number;
  promotionQuietHours: string;
  llmProvider: string;
}

function applyOverrides(envValue: string, override?: string) {
  return override && override.length > 0 ? override : envValue;
}

export async function loadSettings(): Promise<EffectiveSettings> {
  const env = getEnv();
  const settings = await getSettings();
  const map = new Map(settings.map((item) => [item.key, item.value]));

  return {
    autopostingEnabled:
      map.get("AUTOPOSTING_ENABLED")?.toLowerCase() === "true" ||
      env.AUTOPOSTING_ENABLED === "true",
    postsDailyCap: Number(applyOverrides(env.POSTS_DAILY_CAP, map.get("POSTS_DAILY_CAP"))) || 3,
    postsMonthlyCap: Number(applyOverrides(env.POSTS_MONTHLY_CAP, map.get("POSTS_MONTHLY_CAP"))) || 40,
    promotionTimezone: applyOverrides(env.PROMOTION_TIMEZONE, map.get("PROMOTION_TIMEZONE")),
    promotionDefaultHour:
      Number(applyOverrides(env.PROMOTION_DEFAULT_HOUR, map.get("PROMOTION_DEFAULT_HOUR"))) || 15,
    promotionQuietHours: applyOverrides(env.PROMOTION_QUIET_HOURS, map.get("PROMOTION_QUIET_HOURS")),
    llmProvider: applyOverrides(env.LLM_PROVIDER, map.get("LLM_PROVIDER"))
  };
}

export async function updateSettings(
  partial: Partial<EffectiveSettings>,
  actor = "system"
): Promise<EffectiveSettings> {
  const entries: Array<[string, string]> = [];
  if (partial.autopostingEnabled !== undefined) {
    entries.push(["AUTOPOSTING_ENABLED", String(partial.autopostingEnabled)]);
  }
  if (partial.postsDailyCap !== undefined) {
    entries.push(["POSTS_DAILY_CAP", String(partial.postsDailyCap)]);
  }
  if (partial.postsMonthlyCap !== undefined) {
    entries.push(["POSTS_MONTHLY_CAP", String(partial.postsMonthlyCap)]);
  }
  if (partial.promotionTimezone !== undefined) {
    entries.push(["PROMOTION_TIMEZONE", partial.promotionTimezone]);
  }
  if (partial.promotionDefaultHour !== undefined) {
    entries.push(["PROMOTION_DEFAULT_HOUR", String(partial.promotionDefaultHour)]);
  }
  if (partial.promotionQuietHours !== undefined) {
    entries.push(["PROMOTION_QUIET_HOURS", partial.promotionQuietHours]);
  }
  if (partial.llmProvider !== undefined) {
    entries.push(["LLM_PROVIDER", partial.llmProvider]);
  }

  await Promise.all(entries.map(([key, value]) => upsertSetting(key, value, actor)));
  return loadSettings();
}
