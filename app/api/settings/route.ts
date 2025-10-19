import { NextResponse } from "next/server";
import { z } from "zod";
import { getEnv } from "../../../lib/env";
import { getFeatureFlags } from "../../../lib/featureFlags";
import { loadSettings, updateSettings } from "../../../lib/settings";

const UpdateSchema = z.object({
  autopostingEnabled: z.boolean().optional(),
  postsDailyCap: z.number().int().min(0).optional(),
  postsMonthlyCap: z.number().int().min(0).optional(),
  promotionTimezone: z.string().optional(),
  promotionDefaultHour: z.number().int().min(0).max(23).optional(),
  promotionQuietHours: z.string().regex(/^\d{1,2}-\d{1,2}$/).optional(),
  llmProvider: z.enum(["gemini"]).optional(),
  actor: z.string().optional()
});

export async function GET() {
  const env = getEnv();
  const flags = getFeatureFlags();
  const settings = await loadSettings();

  return NextResponse.json({
    featureFlags: flags,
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
    integrations: {
      googleSheetsConfigured: Boolean(env.GOOGLE_SHEETS_ID),
      geminiConfigured: Boolean(env.GEMINI_API_KEY),
      xApiConfigured: Boolean(env.X_API_KEY && env.X_ACCESS_TOKEN)
    }
  });
}

export async function PATCH(request: Request) {
  const body = await request.json();
  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { actor, ...rest } = parsed.data;
  const settings = await updateSettings(rest, actor ?? "admin");
  return NextResponse.json({ settings });
}
