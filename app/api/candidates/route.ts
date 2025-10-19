import { NextResponse } from "next/server";
import { z } from "zod";
import { generateCandidates } from "../../../lib/llm";
import { getCandidates, upsertCandidate } from "../../../lib/repository";
import { enforceCharacterLimit } from "../../../lib/scoring";
import { getInsights } from "../../../lib/repository";

const CandidateInput = z.object({
  id: z.string().optional(),
  insightId: z.string(),
  angle: z.enum(["data", "playbook", "hot_take"]),
  format: z.enum(["single", "thread", "reply_first"]),
  draft: z.string(),
  mediaSuggestion: z.enum(["none", "chart", "screenshot"]).default("none"),
  ratings: z.object({
    hook: z.number().min(0).max(10),
    novelty: z.number().min(0).max(10),
    specificity: z.number().min(0).max(10),
    clarity: z.number().min(0).max(10),
    emotion: z.number().min(0).max(10)
  }),
  status: z.enum(["draft", "approved", "scheduled", "posted", "error"]).default("draft"),
  scheduledTime: z.string().optional(),
  actor: z.string().optional()
});

const GenerateInput = z.object({
  insightId: z.string()
});

export async function GET() {
  const candidates = await getCandidates();
  return NextResponse.json({ candidates });
}

export async function POST(request: Request) {
  const body = await request.json();
  if (body.action === "generate") {
    const parsedGenerate = GenerateInput.safeParse(body);
    if (!parsedGenerate.success) {
      return NextResponse.json({ error: parsedGenerate.error.flatten() }, { status: 400 });
    }

    const insights = await getInsights();
    const insight = insights.find((item) => item.id === parsedGenerate.data.insightId);
    if (!insight) {
      return NextResponse.json({ error: "Insight not found" }, { status: 404 });
    }

    const generated = await generateCandidates({ insight });
    const saved = await Promise.all(
      generated.map((candidate) =>
        upsertCandidate({
          ...candidate,
          draft: enforceCharacterLimit(candidate.draft, candidate.format),
          insightId: insight.id
        })
      )
    );

    return NextResponse.json({ candidates: saved });
  }

  const parsed = CandidateInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const candidate = await upsertCandidate({
    ...parsed.data,
    draft: enforceCharacterLimit(parsed.data.draft, parsed.data.format)
  });

  return NextResponse.json({ candidate });
}
