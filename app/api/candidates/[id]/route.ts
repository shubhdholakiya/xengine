import { NextResponse } from "next/server";
import { z } from "zod";
import { upsertCandidate } from "../../../../lib/repository";

const UpdateCandidate = z.object({
  draft: z.string().optional(),
  status: z.enum(["draft", "approved", "scheduled", "posted", "error"]).optional(),
  ratings: z
    .object({
      hook: z.number().min(0).max(10),
      novelty: z.number().min(0).max(10),
      specificity: z.number().min(0).max(10),
      clarity: z.number().min(0).max(10),
      emotion: z.number().min(0).max(10)
    })
    .optional(),
  scheduledTime: z.string().optional(),
  postedUrl: z.string().optional(),
  actor: z.string().optional()
});

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const body = await request.json();
  const parsed = UpdateCandidate.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const candidate = await upsertCandidate({
    ...parsed.data,
    id: params.id
  });

  return NextResponse.json({ candidate });
}
