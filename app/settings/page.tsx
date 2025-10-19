import { SettingsClient } from "../../components/settings/settings-client";
import { loadSettings } from "../../lib/settings";
import { getFeatureFlags } from "../../lib/featureFlags";
import { getEnv } from "../../lib/env";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [settings, featureFlags] = await Promise.all([loadSettings(), getFeatureFlags()]);
  const env = getEnv();

  return (
    <SettingsClient
      initial={{
        autopostingEnabled: settings.autopostingEnabled,
        quota: {
          daily: settings.postsDailyCap,
          monthly: settings.postsMonthlyCap
        },
        promotion: {
          timezone: settings.promotionTimezone,
          defaultHour: settings.promotionDefaultHour,
          quietHours: settings.promotionQuietHours
        },
        provider: settings.llmProvider,
        featureFlags,
        integrations: {
          googleSheetsConfigured: Boolean(env.GOOGLE_SHEETS_ID),
          geminiConfigured: Boolean(env.GEMINI_API_KEY),
          xApiConfigured: Boolean(env.X_API_KEY && env.X_ACCESS_TOKEN)
        }
      }}
    />
  );
}
