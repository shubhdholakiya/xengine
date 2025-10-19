"use client";

import { useState } from "react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Input } from "../ui/input";
import { Select } from "../ui/select";
import { Badge } from "../ui/badge";
import { useToast } from "../ui/toaster";
import { FeatureFlag } from "../../lib/featureFlags";

interface SettingsPayload {
  autopostingEnabled: boolean;
  quota: { daily: number; monthly: number };
  promotion: { timezone: string; defaultHour: number; quietHours: string };
  provider: string;
  featureFlags: Record<FeatureFlag, boolean>;
  integrations: {
    googleSheetsConfigured: boolean;
    geminiConfigured: boolean;
    xApiConfigured: boolean;
  };
}

interface SettingsClientProps {
  initial: SettingsPayload;
}

export function SettingsClient({ initial }: SettingsClientProps) {
  const [settings, setSettings] = useState(initial);
  const [saving, setSaving] = useState(false);
  const { push } = useToast();

  async function update(partial: any) {
    setSaving(true);
    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(partial)
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error ?? "Failed to update settings");
      }
      const json = await response.json();
      setSettings((prev) => ({
        ...prev,
        autopostingEnabled: json.settings.autopostingEnabled,
        quota: {
          daily: json.settings.postsDailyCap,
          monthly: json.settings.postsMonthlyCap
        },
        promotion: {
          timezone: json.settings.promotionTimezone,
          defaultHour: json.settings.promotionDefaultHour,
          quietHours: json.settings.promotionQuietHours
        },
        provider: json.settings.llmProvider
      }));
      push({
        title: "Settings saved",
        description: "Changes synced to Google Sheets.",
        intent: "success"
      });
    } catch (error) {
      push({
        title: "Update failed",
        description: (error as Error).message,
        intent: "error"
      });
    } finally {
      setSaving(false);
    }
  }

  function handleAutopostToggle() {
    void update({ autopostingEnabled: !settings.autopostingEnabled });
  }

  function handleQuotaSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const daily = Number(formData.get("daily") ?? settings.quota.daily);
    const monthly = Number(formData.get("monthly") ?? settings.quota.monthly);
    void update({ postsDailyCap: daily, postsMonthlyCap: monthly });
  }

  function handlePromotionSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const timezone = String(formData.get("timezone") ?? settings.promotion.timezone);
    const defaultHour = Number(formData.get("defaultHour") ?? settings.promotion.defaultHour);
    const quietHours = String(formData.get("quietHours") ?? settings.promotion.quietHours);
    void update({
      promotionTimezone: timezone,
      promotionDefaultHour: defaultHour,
      promotionQuietHours: quietHours
    });
  }

  function handleProviderChange(provider: string) {
    void update({ llmProvider: provider });
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Auto-posting</h2>
            <p className="text-xs text-slate-400">
              Toggle the global kill switch. Always respects daily/monthly caps.
            </p>
          </div>
          <Button
            size="sm"
            variant={settings.autopostingEnabled ? "primary" : "secondary"}
            onClick={handleAutopostToggle}
            loading={saving}
          >
            {settings.autopostingEnabled ? "Disable auto-posting" : "Enable auto-posting"}
          </Button>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <form className="space-y-3" onSubmit={handleQuotaSave}>
            <h3 className="text-sm font-semibold text-white">Posting Caps</h3>
            <div>
              <label className="block text-xs text-slate-400">Daily cap</label>
              <Input name="daily" type="number" defaultValue={settings.quota.daily} />
            </div>
            <div>
              <label className="block text-xs text-slate-400">Monthly cap</label>
              <Input name="monthly" type="number" defaultValue={settings.quota.monthly} />
            </div>
            <Button type="submit" size="sm" loading={saving}>
              Save caps
            </Button>
          </form>
        </Card>

        <Card>
          <form className="space-y-3" onSubmit={handlePromotionSave}>
            <h3 className="text-sm font-semibold text-white">Scheduling Window</h3>
            <div>
              <label className="block text-xs text-slate-400">Timezone</label>
              <Input name="timezone" defaultValue={settings.promotion.timezone} />
            </div>
            <div>
              <label className="block text-xs text-slate-400">Default hour (0-23)</label>
              <Input
                name="defaultHour"
                type="number"
                min={0}
                max={23}
                defaultValue={settings.promotion.defaultHour}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400">Quiet hours (start-end)</label>
              <Input name="quietHours" defaultValue={settings.promotion.quietHours} />
            </div>
            <Button type="submit" size="sm" loading={saving}>
              Save window
            </Button>
          </form>
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-white">LLM Provider</h3>
            <p className="text-xs text-slate-400">
              Defaults to Gemini free tier. Configure API keys via environment variables.
            </p>
          </div>
          <Select
            defaultValue={settings.provider}
            onChange={(event) => handleProviderChange(event.target.value)}
          >
            <option value="gemini">Gemini (default)</option>
          </Select>
        </div>
      </Card>

      <Card>
        <h3 className="text-sm font-semibold text-white">Integrations</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-white">Google Sheets</span>
              <Badge variant={settings.integrations.googleSheetsConfigured ? "success" : "danger"}>
                {settings.integrations.googleSheetsConfigured ? "Connected" : "Action needed"}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Share the Sheets doc with your OAuth client. Use the button to obtain a refresh token.
            </p>
            <Button
              size="sm"
              variant="secondary"
              className="mt-3"
              onClick={() => window.open("/api/auth/google", "_blank", "noopener")}
            >
              Generate OAuth link
            </Button>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-white">X API</span>
              <Badge variant={settings.integrations.xApiConfigured ? "success" : "danger"}>
                {settings.integrations.xApiConfigured ? "Configured" : "Manual setup"}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Add API key/secret + access tokens in environment variables. Auto-posting respects rate
              limits and can be disabled instantly above.
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-white">LLM Key</span>
              <Badge variant={settings.integrations.geminiConfigured ? "success" : "danger"}>
                {settings.integrations.geminiConfigured ? "On" : "Missing"}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Set `GEMINI_API_KEY` from Google AI Studio free tier. Without it, manual ChatGPT flow is
              still available.
            </p>
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="text-sm font-semibold text-white">Feature Flags</h3>
        <p className="text-xs text-slate-400">
          Flags are read from the `FEATURE_FLAGS` environment variable. Update before enabling public mode.
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {Object.entries(settings.featureFlags).map(([flag, enabled]) => (
            <Badge key={flag} variant={enabled ? "success" : "default"}>
              {flag}: {enabled ? "on" : "off"}
            </Badge>
          ))}
        </div>
      </Card>

      <Card>
        <h3 className="text-sm font-semibold text-white">Operational Checklist</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-300">
          <li>Set Vercel environment variables (`env.example`) and redeploy.</li>
          <li>Share Google Sheet with the OAuth client ID email.</li>
          <li>Configure Vercel Cron to hit `/api/cron/promote` daily.</li>
          <li>Run seed script (see README) for demo datasets if desired.</li>
          <li>Verify kill switch and daily caps before enabling auto-post.</li>
        </ul>
      </Card>
    </div>
  );
}
