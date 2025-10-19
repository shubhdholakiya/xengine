import { NextResponse } from "next/server";
import { z } from "zod";
import { getPosts, upsertPost } from "../../../lib/repository";

const PostInput = z.object({
  id: z.string().optional(),
  candidateId: z.string(),
  postedAt: z.string().optional(),
  url: z.string().url().optional(),
  impressions: z.number().optional(),
  engagements: z.number().optional(),
  engagementRate: z.number().optional(),
  actor: z.string().optional()
});

export async function GET() {
  const posts = await getPosts();
  return NextResponse.json({ posts });
}

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = PostInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const post = await upsertPost(parsed.data);
  return NextResponse.json({ post });
}
