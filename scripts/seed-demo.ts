import { upsertInsight, upsertCandidate, upsertPost } from "../lib/repository";
import { scoreCandidate } from "../lib/scoring";
import { Candidate } from "../lib/types";

async function main() {
  const insights = [
    {
      date: new Date().toISOString().slice(0, 10),
      type: "metric" as const,
      metricName: "Average ticket",
      metricValue: 42,
      metricDeltaPercent: 12,
      timeframe: "WoW" as const,
      driver: "Staff upsell script",
      segment: "Fast casual",
      location: "Phoenix",
      sampleSize: 48,
      trustLevel: 4,
      privacyOk: true,
      hookSuggestion: "Lead with the +12% swing"
    },
    {
      date: new Date().toISOString().slice(0, 10),
      type: "playbook" as const,
      metricName: "Table turn time",
      metricValue: 18,
      metricDeltaPercent: -9,
      timeframe: "MoM" as const,
      driver: "Two-step floor layout",
      segment: "Full service",
      location: "Austin",
      sampleSize: 26,
      trustLevel: 5,
      privacyOk: true,
      hookSuggestion: "Explain the layout shift"
    }
  ];

  const createdInsights = [];
  for (const insight of insights) {
    const saved = await upsertInsight({ ...insight, actor: "seed" });
    createdInsights.push(saved);
  }

  const sampleCandidates: Candidate[] = createdInsights.map((insight, index) => {
    const baseDraft =
      index === 0
        ? `We cut menu clutter and average ticket jumped ${insight.metricDeltaPercent}%.
Here\'s the 2-minute upsell script that did it.`
        : `We shaved table turns to ${insight.metricValue} minutes by redrawing the floorplan.
Here\'s the diagram any GM can copy in 30 minutes.`;

    return scoreCandidate({
      id: `seed-candidate-${index}`,
      insightId: insight.id,
      angle: index === 0 ? "data" : "playbook",
      format: index === 0 ? "single" : "thread",
      draft: baseDraft,
      mediaSuggestion: index === 0 ? "none" : "chart",
      ratings: { hook: 8, novelty: 7, specificity: 8, clarity: 8, emotion: 6 },
      viralityScore: 0,
      status: index === 0 ? "posted" : "approved",
      scheduledTime: undefined,
      postedUrl: index === 0 ? "https://x.com/i/web/status/seed-single" : undefined,
      impressions: index === 0 ? 12000 : undefined,
      engagements: index === 0 ? 1100 : undefined,
      engagementRate: index === 0 ? 9.1 : undefined,
      updatedAt: new Date().toISOString()
    });
  });

  for (const candidate of sampleCandidates) {
    await upsertCandidate({ ...candidate, actor: "seed" });
    if (candidate.status === "posted") {
      await upsertPost({
        candidateId: candidate.id,
        url: candidate.postedUrl,
        postedAt: new Date().toISOString(),
        impressions: candidate.impressions,
        engagements: candidate.engagements,
        engagementRate: candidate.engagementRate,
        actor: "seed"
      });
    }
  }

  console.log(
    `Seeded ${createdInsights.length} insights and ${sampleCandidates.length} candidates (with one post).`
  );
}

main().catch((error) => {
  console.error("Seed failed", error);
  process.exitCode = 1;
});
