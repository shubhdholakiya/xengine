import { NextResponse } from "next/server";
import { z } from "zod";
import { upsertInsight } from "../../../../lib/repository";

const UpdateInsight = z.object({
  date: z.string().optional(),
  type: z.enum(["metric", "trend", "playbook"]).optional(),
  metricName: z.string().optional(),
  metricValue: z.number().optional(),
  metricDeltaPercent: z.number().optional(),
  timeframe: z.enum(["WoW", "MoM", "QoQ", "YoY"]).optional(),
  driver: z.string().optional(),
  segment: z.string().optional(),
  location: z.string().optional(),
  sampleSize: z.number().int().nonnegative().optional(),
  trustLevel: z.number().int().min(1).max(5).optional(),
  privacyOk: z.boolean().optional(),
  hookSuggestion: z.string().optional(),
  actor: z.string().optional()
});

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const body = await request.json();
  const parsed = UpdateInsight.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const insight = await upsertInsight({
    ...parsed.data,
    id: params.id
  });

  return NextResponse.json({ insight });
}
