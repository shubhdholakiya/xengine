import { describe, expect, it, vi, beforeEach } from "vitest";
import { generateCandidates } from "../lib/llm";
import { Insight } from "../lib/types";

vi.mock("../lib/llm/gemini", () => {
  return {
    GeminiProvider: class {
      async generate() {
        return [
          {
            format: "single",
            angle: "data",
            draft: "Sample single post",
            mediaSuggestion: "none",
            hookRating: 8,
            noveltyRating: 7,
            specificityRating: 9,
            clarityRating: 9,
            emotionRating: 6
          },
          {
            format: "thread",
            angle: "playbook",
            draft: "Post 1\n\nPost 2",
            mediaSuggestion: "chart",
            hookRating: 8,
            noveltyRating: 8,
            specificityRating: 8,
            clarityRating: 8,
            emotionRating: 7
          },
          {
            format: "reply_first",
            angle: "hot_take",
            draft: "Reply example",
            mediaSuggestion: "none",
            hookRating: 7,
            noveltyRating: 7,
            specificityRating: 7,
            clarityRating: 7,
            emotionRating: 7
          }
        ];
      }
    }
  };
});

const insight: Insight = {
  id: "i-1",
  date: new Date().toISOString(),
  type: "metric",
  metricName: "Average ticket",
  metricValue: 42,
  metricDeltaPercent: 12,
  timeframe: "WoW",
  driver: "Upsell prompts",
  segment: "Fast casual",
  location: "Phoenix",
  sampleSize: 48,
  trustLevel: 4,
  privacyOk: true,
  hookSuggestion: "Lead with the ticket delta",
  updatedAt: new Date().toISOString()
};

describe("generateCandidates", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("returns scored candidates for each required format", async () => {
    const candidates = await generateCandidates({ insight });
    expect(candidates).toHaveLength(3);
    const formats = candidates.map((candidate) => candidate.format);
    expect(formats).toContain("single");
    expect(formats).toContain("thread");
    expect(formats).toContain("reply_first");
    candidates.forEach((candidate) => {
      expect(candidate.viralityScore).toBeGreaterThanOrEqual(0);
      expect(candidate.draft).toBeTruthy();
    });
  });
});
