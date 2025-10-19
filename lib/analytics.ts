import { addDays, differenceInCalendarWeeks, parseISO } from "date-fns";
import { Candidate, Post } from "./types";

export interface WeeklyPerformance {
  weekStart: string;
  totalPosts: number;
  avgEngagementRate: number;
  topAngles: Array<{ angle: Candidate["angle"]; avgScore: number }>;
  bestHook: string | null;
  bestPostingHour: number | null;
}

export function summarizeWeeklyPerformance(candidates: Candidate[], posts: Post[]): WeeklyPerformance[] {
  const grouped: Record<string, { posts: Post[]; candidates: Candidate[] }> = {};

  posts.forEach((post) => {
    const date = parseISO(post.postedAt ?? post.createdAt);
    const weekStart = addDays(date, -date.getDay()); // Sunday as start
    const key = weekStart.toISOString().slice(0, 10);
    if (!grouped[key]) {
      grouped[key] = { posts: [], candidates: [] };
    }
    grouped[key].posts.push(post);
  });

  candidates
    .filter((candidate) => candidate.postedUrl)
    .forEach((candidate) => {
      const post = posts.find((p) => p.candidateId === candidate.id);
      if (!post) {
        return;
      }
      const date = parseISO(post.postedAt ?? post.createdAt);
      const weekStart = addDays(date, -date.getDay());
      const key = weekStart.toISOString().slice(0, 10);
      if (!grouped[key]) {
        grouped[key] = { posts: [], candidates: [] };
      }
      grouped[key].candidates.push(candidate);
    });

  return Object.entries(grouped)
    .sort(([a], [b]) => (a > b ? -1 : 1))
    .map(([weekStart, data]) => {
      const avgEngagement =
        data.posts.reduce((sum, post) => sum + (post.engagementRate ?? 0), 0) / (data.posts.length || 1);

      const angleGroups: Record<string, { sum: number; count: number }> = {};
      data.candidates.forEach((candidate) => {
        const group = (angleGroups[candidate.angle] ??= { sum: 0, count: 0 });
        group.sum += candidate.viralityScore;
        group.count += 1;
      });
      const topAngles = Object.entries(angleGroups)
        .map(([angle, { sum, count }]) => ({
          angle: angle as Candidate["angle"],
          avgScore: sum / count
        }))
        .sort((a, b) => b.avgScore - a.avgScore)
        .slice(0, 3);

      const bestCandidate = data.candidates.sort((a, b) => (b.engagementRate ?? 0) - (a.engagementRate ?? 0))[0];
      const bestHook = bestCandidate?.draft.split("\n")[0] ?? null;

      const hours: Record<string, number> = {};
      data.posts.forEach((post) => {
        const date = parseISO(post.postedAt ?? post.createdAt);
        const hour = String(date.getHours());
        hours[hour] = (hours[hour] ?? 0) + (post.engagementRate ?? 0);
      });

      const bestPostingHour =
        Object.entries(hours)
          .sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

      return {
        weekStart,
        totalPosts: data.posts.length,
        avgEngagementRate: Number(avgEngagement.toFixed(3)),
        topAngles,
        bestHook,
        bestPostingHour: bestPostingHour ? Number(bestPostingHour) : null
      };
    });
}

export interface Suggestion {
  hook: string;
  angle: Candidate["angle"];
  rationale: string;
}

export function suggestNextAngles(candidates: Candidate[], limit = 3): Suggestion[] {
  const posted = candidates.filter((candidate) => candidate.status === "posted" && candidate.postedUrl);
  if (posted.length === 0) {
    return [];
  }

  const ranked = posted.sort((a, b) => (b.engagementRate ?? 0) - (a.engagementRate ?? 0));
  return ranked.slice(0, limit).map((candidate) => ({
    hook: candidate.draft.split("\n")[0] ?? candidate.draft.slice(0, 120),
    angle: candidate.angle,
    rationale: `Performed with engagement rate ${(candidate.engagementRate ?? 0).toFixed(2)}; replicate the ${
      candidate.angle
    } angle.`
  }));
}

export function weeksSince(date: string): number {
  return Math.max(0, differenceInCalendarWeeks(new Date(), parseISO(date)));
}
