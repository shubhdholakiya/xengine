import { describe, expect, it, vi, beforeEach } from "vitest";
import type { Candidate, Post } from "../lib/types";
import { POST as cronHandler } from "../app/api/cron/promote/route";

const state = {
  candidates: [] as Candidate[],
  posts: [] as Post[]
};

vi.mock("../lib/repository", () => {
  return {
    getCandidates: vi.fn(async () => state.candidates),
    getPosts: vi.fn(async () => state.posts),
    upsertCandidate: vi.fn(async (candidate: Partial<Candidate>) => {
      const existingIndex = state.candidates.findIndex((item) => item.id === candidate.id);
      if (existingIndex >= 0) {
        state.candidates[existingIndex] = {
          ...state.candidates[existingIndex],
          ...candidate,
          updatedAt: new Date().toISOString()
        } as Candidate;
        return state.candidates[existingIndex];
      }
      const created = {
        ...(candidate as Candidate),
        updatedAt: new Date().toISOString()
      };
      state.candidates.push(created);
      return created;
    }),
    upsertPost: vi.fn(async (post: Partial<Post>) => {
      const created = {
        id: post.id ?? `p-${state.posts.length + 1}`,
        candidateId: post.candidateId!,
        postedAt: post.postedAt ?? new Date().toISOString(),
        url: post.url ?? "",
        impressions: post.impressions,
        engagements: post.engagements,
        engagementRate: post.engagementRate,
        createdAt: post.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      state.posts.push(created);
      return created;
    })
  };
});

vi.mock("../lib/settings", () => ({
  loadSettings: vi.fn(async () => ({
    autopostingEnabled: true,
    postsDailyCap: 5,
    postsMonthlyCap: 100,
    promotionTimezone: "UTC",
    promotionDefaultHour: 15,
    promotionQuietHours: "22-7",
    llmProvider: "gemini"
  }))
}));

vi.mock("../lib/scheduler", () => ({
  computeNextScheduleTime: vi.fn(async () => new Date("2030-01-01T15:00:00Z")),
  canAutopost: vi.fn(async () => true),
  pickNextCandidate: (candidates: Candidate[]) =>
    candidates.find((candidate) => candidate.status === "approved") ?? null
}));

vi.mock("../lib/featureFlags", () => ({
  isFeatureEnabled: (flag: string) => flag === "autoposting"
}));

vi.mock("../lib/xClient", () => ({
  postSingleTweet: vi.fn(async () => ({ data: { id: "999" } })),
  postThread: vi.fn(async (parts: string[]) => `${parts.length}`)
}));

describe("cron promotion handler", () => {
  beforeEach(() => {
    state.candidates = [
      {
        id: "cand-1",
        insightId: "ins-1",
        angle: "data",
        format: "single",
        draft: "Sample draft to auto-post",
        mediaSuggestion: "none",
        ratings: { hook: 8, novelty: 8, specificity: 8, clarity: 8, emotion: 8 },
        viralityScore: 85,
        status: "approved",
        updatedAt: new Date().toISOString()
      }
    ];
    state.posts = [];
    process.env.FEATURE_FLAGS = "autoposting=true";
  });

  it("auto-posts approved candidate and logs post", async () => {
    const response = await cronHandler();
    const json = await response.json();

    expect(json.message).toBe("Candidate auto-posted");
    expect(state.posts).toHaveLength(1);
    expect(state.candidates[0].status).toBe("posted");
    expect(state.candidates[0].postedUrl).toContain("https://x.com");
  });
});
