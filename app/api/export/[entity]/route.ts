import { NextResponse } from "next/server";
import { getCandidates, getInsights, getPosts } from "../../../../lib/repository";
import { candidatesToCsv, insightsToCsv, postsToCsv } from "../../../../lib/csv";

export async function GET(_request: Request, { params }: { params: { entity: string } }) {
  const entity = params.entity.toLowerCase();

  switch (entity) {
    case "insights": {
      const insights = await getInsights();
      const csv = insightsToCsv(insights);
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": "attachment; filename=insights.csv"
        }
      });
    }
    case "candidates": {
      const candidates = await getCandidates();
      const csv = candidatesToCsv(candidates);
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": "attachment; filename=candidates.csv"
        }
      });
    }
    case "posts": {
      const posts = await getPosts();
      const csv = postsToCsv(posts);
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": "attachment; filename=posts.csv"
        }
      });
    }
    default:
      return NextResponse.json({ error: "Unsupported entity" }, { status: 400 });
  }
}
