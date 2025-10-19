import { NextResponse } from "next/server";
import { getCandidates, getPosts } from "../../../lib/repository";
import { summarizeWeeklyPerformance, suggestNextAngles } from "../../../lib/analytics";

export async function GET() {
  const [candidates, posts] = await Promise.all([getCandidates(), getPosts()]);
  const weekly = summarizeWeeklyPerformance(candidates, posts);
  const suggestions = suggestNextAngles(candidates);

  return NextResponse.json({
    weekly,
    suggestions
  });
}
