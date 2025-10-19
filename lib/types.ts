export type InsightType = "metric" | "trend" | "playbook";
export type InsightTimeframe = "WoW" | "MoM" | "QoQ" | "YoY";

export interface Insight {
  id: string;
  date: string; // ISO date
  type: InsightType;
  metricName: string;
  metricValue: number;
  metricDeltaPercent: number;
  timeframe: InsightTimeframe;
  driver: string;
  segment: string;
  location: string;
  sampleSize: number;
  trustLevel: number; // 1-5
  privacyOk: boolean;
  hookSuggestion?: string;
  updatedAt: string;
}

export type CandidateAngle = "data" | "playbook" | "hot_take";
export type CandidateFormat = "single" | "thread" | "reply_first";
export type CandidateStatus = "draft" | "approved" | "scheduled" | "posted" | "error";
export type MediaSuggestion = "none" | "chart" | "screenshot";

export interface CandidateRatings {
  hook: number;
  novelty: number;
  specificity: number;
  clarity: number;
  emotion: number;
}

export interface Candidate {
  id: string;
  insightId: string;
  angle: CandidateAngle;
  format: CandidateFormat;
  draft: string;
  mediaSuggestion: MediaSuggestion;
  ratings: CandidateRatings;
  viralityScore: number;
  status: CandidateStatus;
  scheduledTime?: string;
  postedUrl?: string;
  impressions?: number;
  engagements?: number;
  engagementRate?: number;
  updatedAt: string;
}

export interface Post {
  id: string;
  candidateId: string;
  postedAt: string;
  url: string;
  impressions?: number;
  engagements?: number;
  engagementRate?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Account {
  id: string;
  workspaceId: string;
  role: "owner" | "editor" | "viewer";
  xAccessTokenEncrypted?: string;
  xAccessSecretEncrypted?: string;
  dailyCap: number;
  monthlyCap: number;
}

export interface AuditEvent {
  id: string;
  entity: "insight" | "candidate" | "post" | "account" | "setting";
  entityId: string;
  action: string;
  actor: string;
  meta?: Record<string, unknown>;
  createdAt: string;
}

export interface Setting {
  key: string;
  value: string;
  updatedAt: string;
}
