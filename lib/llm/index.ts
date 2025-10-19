import { getEnv } from "../env";
import { Candidate } from "../types";
import { scoreCandidate } from "../scoring";
import { uuid } from "../utils";
import { GeminiProvider } from "./gemini";
import { LLMGenerationOptions, LLMProvider } from "./types";

let providerCache: LLMProvider | null = null;

function resolveProvider(): LLMProvider {
  if (providerCache) {
    return providerCache;
  }

  const { LLM_PROVIDER } = getEnv();
  switch (LLM_PROVIDER) {
    case "gemini":
    default:
      providerCache = new GeminiProvider();
      return providerCache;
  }
}

type GeneratedCandidate = Omit<Candidate, "id"> & { id?: string };

export async function generateCandidates(options: LLMGenerationOptions) {
  const provider = resolveProvider();
  const rawCandidates = await provider.generate(options);

  return rawCandidates.map((entry) => {
    const candidate: GeneratedCandidate = {
      id: uuid(),
      insightId: options.insight.id,
      angle: entry.angle,
      format: entry.format,
      draft: entry.draft,
      mediaSuggestion: entry.mediaSuggestion,
      ratings: {
        hook: entry.hookRating,
        novelty: entry.noveltyRating,
        specificity: entry.specificityRating,
        clarity: entry.clarityRating,
        emotion: entry.emotionRating
      },
      viralityScore: 0,
      status: "draft",
      updatedAt: new Date().toISOString()
    };

    return scoreCandidate(candidate as Candidate);
  });
}
