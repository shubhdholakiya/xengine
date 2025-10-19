import { describe, expect, it } from "vitest";
import { calculateViralityScore, enforceCharacterLimit } from "../lib/scoring";

describe("calculateViralityScore", () => {
  it("rewards strong ratings and numbers while penalizing links", () => {
    const { total, bonuses, penalties } = calculateViralityScore({
      ratings: { hook: 9, novelty: 8, specificity: 9, clarity: 8, emotion: 7 },
      draft: "Revenue per guest jumped 27% after we shrunk the menu to 8 items. Link: https://example.com"
    });

    expect(total).toBeLessThan(100);
    expect(bonuses).toBeGreaterThan(0);
    expect(penalties).toBeGreaterThan(0);
  });

  it("caps score at 100 and never below 0", () => {
    const high = calculateViralityScore({
      ratings: { hook: 10, novelty: 10, specificity: 10, clarity: 10, emotion: 10 },
      draft: "Pure fire"
    });
    expect(high.total).toBeLessThanOrEqual(100);

    const low = calculateViralityScore({
      ratings: { hook: 0, novelty: 0, specificity: 0, clarity: 0, emotion: 0 },
      draft: "link https://example.com"
    });
    expect(low.total).toBeGreaterThanOrEqual(0);
  });
});

describe("enforceCharacterLimit", () => {
  it("truncates to 280 characters for single posts", () => {
    const draft = "x".repeat(500);
    const trimmed = enforceCharacterLimit(draft, "single");
    expect(trimmed.length).toBeLessThanOrEqual(280);
  });

  it("allows longer threads but enforces per-part trimming downstream", () => {
    const draft = "x".repeat(1200);
    const trimmed = enforceCharacterLimit(draft, "thread");
    expect(trimmed.length).toBeLessThanOrEqual(280 * 6);
  });
});
