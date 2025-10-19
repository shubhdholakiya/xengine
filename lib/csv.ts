import Papa from "papaparse";
import { Candidate, Insight, Post } from "./types";

export function insightsToCsv(insights: Insight[]): string {
  return Papa.unparse(
    insights.map((insight) => ({
      id: insight.id,
      date: insight.date,
      type: insight.type,
      metric_name: insight.metricName,
      metric_value: insight.metricValue,
      metric_delta_percent: insight.metricDeltaPercent,
      timeframe: insight.timeframe,
      driver: insight.driver,
      segment: insight.segment,
      location: insight.location,
      sample_size: insight.sampleSize,
      trust_level: insight.trustLevel,
      privacy_ok: insight.privacyOk,
      hook_suggestion: insight.hookSuggestion ?? "",
      updated_at: insight.updatedAt
    }))
  );
}

export function candidatesToCsv(candidates: Candidate[]): string {
  return Papa.unparse(
    candidates.map((candidate) => ({
      id: candidate.id,
      insight_id: candidate.insightId,
      angle: candidate.angle,
      format: candidate.format,
      draft: candidate.draft,
      media_suggestion: candidate.mediaSuggestion,
      hook_rating: candidate.ratings.hook,
      novelty_rating: candidate.ratings.novelty,
      specificity_rating: candidate.ratings.specificity,
      clarity_rating: candidate.ratings.clarity,
      emotion_rating: candidate.ratings.emotion,
      virality_score: candidate.viralityScore,
      status: candidate.status,
      scheduled_time: candidate.scheduledTime ?? "",
      posted_url: candidate.postedUrl ?? "",
      impressions: candidate.impressions ?? "",
      engagements: candidate.engagements ?? "",
      engagement_rate: candidate.engagementRate ?? "",
      updated_at: candidate.updatedAt
    }))
  );
}

export function postsToCsv(posts: Post[]): string {
  return Papa.unparse(
    posts.map((post) => ({
      id: post.id,
      candidate_id: post.candidateId,
      posted_at: post.postedAt,
      url: post.url,
      impressions: post.impressions ?? "",
      engagements: post.engagements ?? "",
      engagement_rate: post.engagementRate ?? "",
      created_at: post.createdAt,
      updated_at: post.updatedAt
    }))
  );
}

export async function csvToInsights(csv: string): Promise<Partial<Insight>[]> {
  const parsed = Papa.parse(csv, { header: true, skipEmptyLines: true });
  if (parsed.errors.length) {
    throw new Error(parsed.errors[0].message);
  }
  return (parsed.data as Record<string, string>[]).map((row) => ({
    id: row.id,
    date: row.date,
    type: (row.type as Insight["type"]) ?? "metric",
    metricName: row.metric_name,
    metricValue: row.metric_value ? Number(row.metric_value) : 0,
    metricDeltaPercent: row.metric_delta_percent ? Number(row.metric_delta_percent) : 0,
    timeframe: (row.timeframe as Insight["timeframe"]) ?? "WoW",
    driver: row.driver,
    segment: row.segment,
    location: row.location,
    sampleSize: row.sample_size ? Number(row.sample_size) : 0,
    trustLevel: row.trust_level ? Number(row.trust_level) : 3,
    privacyOk: row.privacy_ok === "true" || row.privacy_ok === "1",
    hookSuggestion: row.hook_suggestion,
    updatedAt: row.updated_at
  }));
}

export async function csvToCandidates(csv: string): Promise<Partial<Candidate>[]> {
  const parsed = Papa.parse(csv, { header: true, skipEmptyLines: true });
  if (parsed.errors.length) {
    throw new Error(parsed.errors[0].message);
  }
  return (parsed.data as Record<string, string>[]).map((row) => ({
    id: row.id,
    insightId: row.insight_id,
    angle: row.angle as Candidate["angle"],
    format: row.format as Candidate["format"],
    draft: row.draft,
    mediaSuggestion: (row.media_suggestion as Candidate["mediaSuggestion"]) ?? "none",
    ratings: {
      hook: row.hook_rating ? Number(row.hook_rating) : 0,
      novelty: row.novelty_rating ? Number(row.novelty_rating) : 0,
      specificity: row.specificity_rating ? Number(row.specificity_rating) : 0,
      clarity: row.clarity_rating ? Number(row.clarity_rating) : 0,
      emotion: row.emotion_rating ? Number(row.emotion_rating) : 0
    },
    viralityScore: row.virality_score ? Number(row.virality_score) : 0,
    status: (row.status as Candidate["status"]) ?? "draft",
    scheduledTime: row.scheduled_time,
    postedUrl: row.posted_url,
    impressions: row.impressions ? Number(row.impressions) : undefined,
    engagements: row.engagements ? Number(row.engagements) : undefined,
    engagementRate: row.engagement_rate ? Number(row.engagement_rate) : undefined,
    updatedAt: row.updated_at
  }));
}

export async function csvToPosts(csv: string): Promise<Partial<Post>[]> {
  const parsed = Papa.parse(csv, { header: true, skipEmptyLines: true });
  if (parsed.errors.length) {
    throw new Error(parsed.errors[0].message);
  }
  return (parsed.data as Record<string, string>[]).map((row) => ({
    id: row.id,
    candidateId: row.candidate_id,
    postedAt: row.posted_at,
    url: row.url,
    impressions: row.impressions ? Number(row.impressions) : undefined,
    engagements: row.engagements ? Number(row.engagements) : undefined,
    engagementRate: row.engagement_rate ? Number(row.engagement_rate) : undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }));
}
