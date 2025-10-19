import { NextResponse } from "next/server";
import { z } from "zod";
import { getInsights, upsertInsight } from "../../../lib/repository";

const InsightInput = z.object({
  id: z.string().optional(),
  date: z.string().default(new Date().toISOString()),
  type: z.enum(["metric", "trend", "playbook"]),
  metricName: z.string().min(1),
  metricValue: z.number(),
  metricDeltaPercent: z.number(),
  timeframe: z.enum(["WoW", "MoM", "QoQ", "YoY"]),
  driver: z.string().min(1),
  segment: z.string().min(1),
  location: z.string().min(1),
  sampleSize: z.number().int().nonnegative(),
  trustLevel: z.number().int().min(1).max(5),
  privacyOk: z.boolean(),
  hookSuggestion: z.string().optional(),
  actor: z.string().optional()
});

export async function GET() {
  const insights = await getInsights();
  return NextResponse.json({ insights });
}

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = InsightInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  if (!parsed.data.privacyOk) {
    return NextResponse.json(
      { error: "Insights must be privacy-approved before saving." },
      { status: 422 }
    );
  }

  const insight = await upsertInsight(parsed.data);
  return NextResponse.json({ insight });
}
