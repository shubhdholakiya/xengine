import { NextResponse } from "next/server";
import { getCandidates, getPosts } from "../../../lib/repository";
import { computeNextScheduleTime, remainingQuota } from "../../../lib/scheduler";

export async function GET() {
  const [candidates, posts] = await Promise.all([getCandidates(), getPosts()]);
  const queue = candidates
    .filter((candidate) => candidate.status === "approved" || candidate.status === "scheduled")
    .sort((a, b) => b.viralityScore - a.viralityScore);

  const quota = await remainingQuota(posts);
  const nextScheduleTime = (await computeNextScheduleTime()).toISOString();

  return NextResponse.json({
    queue,
    nextScheduleTime,
    quota
  });
}
