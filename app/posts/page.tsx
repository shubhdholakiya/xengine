import { PostsClient } from "../../components/posts/posts-client";
import { getCandidates, getPosts } from "../../lib/repository";
import { summarizeWeeklyPerformance, suggestNextAngles } from "../../lib/analytics";
import { computeNextScheduleTime, remainingQuota } from "../../lib/scheduler";
import { isFeatureEnabled } from "../../lib/featureFlags";
import { loadSettings } from "../../lib/settings";

export const dynamic = "force-dynamic";

export default async function PostsPage() {
  const [candidates, posts] = await Promise.all([getCandidates(), getPosts()]);
  const queue = candidates
    .filter((candidate) => candidate.status === "approved" || candidate.status === "scheduled")
    .sort((a, b) => b.viralityScore - a.viralityScore);
  const weekly = summarizeWeeklyPerformance(candidates, posts);
  const suggestions = suggestNextAngles(candidates);
  const [quota, nextScheduleDate, settings] = await Promise.all([
    remainingQuota(posts),
    computeNextScheduleTime(),
    loadSettings()
  ]);
  const autopostEnabled = isFeatureEnabled("autoposting") && settings.autopostingEnabled;

  return (
    <PostsClient
      queue={queue}
      posts={posts}
      allCandidates={candidates}
      weekly={weekly}
      suggestions={suggestions}
      quota={quota}
      nextScheduleTime={nextScheduleDate.toISOString()}
      autopostEnabled={autopostEnabled}
    />
  );
}
