import { NextResponse } from "next/server";
import { csvToCandidates, csvToInsights, csvToPosts } from "../../../../lib/csv";
import { upsertCandidate, upsertInsight, upsertPost } from "../../../../lib/repository";

export async function POST(request: Request, { params }: { params: { entity: string } }) {
  const csv = await request.text();
  const entity = params.entity.toLowerCase();

  switch (entity) {
    case "insights": {
      const insights = await csvToInsights(csv);
      const saved = await Promise.all(insights.map((insight) => upsertInsight(insight)));
      return NextResponse.json({ insights: saved });
    }
    case "candidates": {
      const candidates = await csvToCandidates(csv);
      const saved = await Promise.all(candidates.map((candidate) => upsertCandidate(candidate)));
      return NextResponse.json({ candidates: saved });
    }
    case "posts": {
      const posts = await csvToPosts(csv);
      const saved = await Promise.all(posts.map((post) => upsertPost(post)));
      return NextResponse.json({ posts: saved });
    }
    default:
      return NextResponse.json({ error: "Unsupported entity" }, { status: 400 });
  }
}
