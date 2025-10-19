"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useState, useRef } from "react";
import { format } from "date-fns";
import { Insight } from "../../lib/types";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Select } from "../ui/select";
import { Textarea } from "../ui/textarea";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";
import { useToast } from "../ui/toaster";

const schema = z.object({
  date: z.string().default(() => new Date().toISOString().slice(0, 10)),
  type: z.enum(["metric", "trend", "playbook"]),
  metricName: z.string().min(2),
  metricValue: z.preprocess((val) => Number(val), z.number()),
  metricDeltaPercent: z.preprocess((val) => Number(val), z.number()),
  timeframe: z.enum(["WoW", "MoM", "QoQ", "YoY"]),
  driver: z.string().min(3),
  segment: z.string().min(2),
  location: z.string().min(2),
  sampleSize: z.preprocess((val) => Number(val), z.number().int().nonnegative()),
  trustLevel: z.preprocess((val) => Number(val), z.number().min(1).max(5)),
  privacyOk: z.boolean(),
  hookSuggestion: z.string().optional()
});

type FormValues = z.infer<typeof schema>;

interface InsightsClientProps {
  initialInsights: Insight[];
}

export function InsightsClient({ initialInsights }: InsightsClientProps) {
  const [insights, setInsights] = useState(initialInsights);
  const [submitting, setSubmitting] = useState(false);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { push } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      date: new Date().toISOString().slice(0, 10),
      type: "metric",
      timeframe: "WoW",
      trustLevel: 3,
      privacyOk: false
    }
  });

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    try {
      const response = await fetch("/api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error ?? "Failed to save insight");
      }

      const json = await response.json();
      setInsights((prev) => [json.insight as Insight, ...prev]);
      reset();
      push({
        title: "Insight added",
        description: "The insight is now synced to Google Sheets.",
        intent: "success"
      });
    } catch (error) {
      push({
        title: "Failed to save insight",
        description: (error as Error).message,
        intent: "error"
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGenerate(insightId: string) {
    setGeneratingId(insightId);
    try {
      const response = await fetch("/api/candidates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generate", insightId })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error ?? "Generation failed");
      }

      push({
        title: "Drafts generated",
        description: "Three candidates were added to the Candidates list.",
        intent: "success"
      });
    } catch (error) {
      push({
        title: "Generation error",
        description: (error as Error).message,
        intent: "error"
      });
    } finally {
      setGeneratingId(null);
    }
  }

  async function handleImport(file: File) {
    const text = await file.text();
    try {
      const response = await fetch("/api/import/insights", {
        method: "POST",
        headers: { "Content-Type": "text/csv" },
        body: text
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error ?? "Import failed");
      }
      const json = await response.json();
      setInsights(json.insights);
      push({
        title: "Import successful",
        description: `Imported ${json.insights.length} insights.`,
        intent: "success"
      });
    } catch (error) {
      push({
        title: "Import error",
        description: (error as Error).message,
        intent: "error"
      });
    }
  }

  function triggerImport() {
    fileInputRef.current?.click();
  }

  function handleExport() {
    window.open("/api/export/insights", "_blank");
  }

  return (
    <div className="space-y-6">
      <Card>
        <form className="grid gap-4 md:grid-cols-4" onSubmit={handleSubmit(onSubmit)}>
          <div className="md:col-span-4">
            <h2 className="text-base font-semibold text-white">Add Insight</h2>
            <p className="text-xs text-slate-400">
              Privacy-approved insights sync immediately with the Google Sheet.
            </p>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400">Date</label>
            <Input type="date" {...register("date")} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400">Type</label>
            <Select {...register("type")}>
              <option value="metric">Metric</option>
              <option value="trend">Trend</option>
              <option value="playbook">Playbook</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400">Timeframe</label>
            <Select {...register("timeframe")}>
              <option value="WoW">WoW</option>
              <option value="MoM">MoM</option>
              <option value="QoQ">QoQ</option>
              <option value="YoY">YoY</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400">Trust Level</label>
            <Input type="number" min={1} max={5} {...register("trustLevel", { valueAsNumber: true })} />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-400">Metric</label>
            <Input placeholder="Net revenue per location" {...register("metricName")} />
            {errors.metricName ? (
              <p className="mt-1 text-xs text-red-400">{errors.metricName.message}</p>
            ) : null}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400">Metric Value</label>
            <Input type="number" step="0.01" {...register("metricValue", { valueAsNumber: true })} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400">Delta %</label>
            <Input
              type="number"
              step="0.01"
              {...register("metricDeltaPercent", { valueAsNumber: true })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400">Segment</label>
            <Input placeholder="Fast casual, high volume" {...register("segment")} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400">Location</label>
            <Input placeholder="Southwest" {...register("location")} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400">Sample Size</label>
            <Input type="number" {...register("sampleSize", { valueAsNumber: true })} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400">Driver</label>
            <Input placeholder="New curbside workflow" {...register("driver")} />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-400">Hook Suggestion (optional)</label>
            <Textarea rows={2} placeholder="Start with the surprise delta, then reveal the playbook." {...register("hookSuggestion")} />
          </div>
          <div className="flex items-center gap-2">
            <input
              id="privacy-ok"
              type="checkbox"
              className="h-4 w-4 rounded border border-slate-600 bg-slate-900"
              {...register("privacyOk")}
            />
            <label htmlFor="privacy-ok" className="text-xs text-slate-300">
              Privacy cleared
            </label>
            {errors.privacyOk ? (
              <p className="text-xs text-red-400">{errors.privacyOk.message}</p>
            ) : null}
          </div>
          <div className="md:col-span-4 flex items-center justify-end gap-3">
            <Button type="button" variant="secondary" onClick={triggerImport}>
              Import CSV
            </Button>
            <input
              type="file"
              accept=".csv"
              ref={fileInputRef}
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  void handleImport(file);
                }
                event.target.value = "";
              }}
            />
            <Button type="button" variant="ghost" onClick={handleExport}>
              Export CSV
            </Button>
            <Button type="submit" loading={submitting}>
              Save Insight
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <div className="flex items-center justify-between pb-4">
          <div>
            <h2 className="text-base font-semibold text-white">Recent Insights</h2>
            <p className="text-xs text-slate-400">
              Last writer wins. Edits in Sheets will appear here after refresh.
            </p>
          </div>
          <div className="text-xs text-slate-400">
                        Source of truth: Google Sheets -> "Insights"
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-800 text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-slate-400">
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Metric</th>
                <th className="px-3 py-2">Value</th>
                <th className="px-3 py-2">Delta</th>
                <th className="px-3 py-2">Segment</th>
                <th className="px-3 py-2">Driver</th>
                <th className="px-3 py-2">Trust</th>
                <th className="px-3 py-2">Privacy</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {insights.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-3 py-6 text-center text-sm text-slate-400">
                    No insights yet. Import from Google Sheets or add one above.
                  </td>
                </tr>
              ) : null}
              {insights.map((insight) => (
                <tr key={insight.id} className="hover:bg-slate-900/60">
                  <td className="px-3 py-2 text-slate-200">
                    {format(new Date(insight.date), "MMM d")}
                  </td>
                  <td className="px-3 py-2 text-white">{insight.metricName}</td>
                  <td className="px-3 py-2 text-slate-200">
                    {insight.metricValue.toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-slate-200">
                    {insight.metricDeltaPercent > 0 ? "+" : ""}
                    {insight.metricDeltaPercent.toFixed(1)}%
                  </td>
                  <td className="px-3 py-2 text-slate-300">{insight.segment}</td>
                  <td className="px-3 py-2 text-slate-300">{insight.driver}</td>
                  <td className="px-3 py-2">
                    <Badge variant={insight.trustLevel >= 4 ? "success" : "default"}>
                      {insight.trustLevel}/5
                    </Badge>
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant={insight.privacyOk ? "success" : "danger"}>
                      {insight.privacyOk ? "OK" : "Blocked"}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void handleGenerate(insight.id)}
                      loading={generatingId === insight.id}
                      disabled={!insight.privacyOk}
                    >
                      Generate drafts
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
