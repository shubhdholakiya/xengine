import type { Candidate, CandidateRatings } from "./types";

const RATING_WEIGHTS: Record<keyof CandidateRatings, number> = {
  hook: 0.25,
  novelty: 0.2,
  specificity: 0.2,
  clarity: 0.2,
  emotion: 0.15
};

interface ScoreInput {
  ratings: CandidateRatings;
  draft: string;
}

export interface ScoreBreakdown {
  weightedRatings: number;
  penalties: number;
  bonuses: number;
  total: number;
}

function hasExternalLink(text: string): boolean {
  return /(https?:\/\/[^\s]+)/i.test(text);
}

function countNumbers(text: string): number {
  const matches = text.match(/\b\d+([\.,]\d+)?%?/g);
  return matches ? matches.length : 0;
}

export function limitForFormat(format: Candidate["format"]): number {
  switch (format) {
    case "thread":
      return 280 * 6;
    case "reply_first":
      return 280;
    default:
      return 280;
  }
}

export function calculateViralityScore({ ratings, draft }: ScoreInput): ScoreBreakdown {
  const weightedRatings = (Object.entries(ratings) as [keyof CandidateRatings, number][])
    .reduce((sum, [key, rating]) => sum + rating * RATING_WEIGHTS[key], 0);

  let penalties = 0;
  if (draft.length > 280) {
    penalties += Math.min(20, Math.floor((draft.length - 280) / 20) * 2);
  }

  if (hasExternalLink(draft)) {
    penalties += 5;
  }

  let bonuses = 0;
  const numberCount = countNumbers(draft);
  if (numberCount > 0) {
    bonuses += Math.min(10, numberCount * 2);
  }

  const total = Math.max(0, Math.min(100, weightedRatings - penalties + bonuses));
  return { weightedRatings, penalties, bonuses, total };
}

export function scoreCandidate(candidate: Candidate): Candidate {
  const { total } = calculateViralityScore({
    ratings: candidate.ratings,
    draft: candidate.draft
  });

  return {
    ...candidate,
    viralityScore: Math.round(total)
  };
}

export function enforceCharacterLimit(draft: string, format: Candidate["format"]): string {
  const limit = limitForFormat(format);
  if (draft.length <= limit) {
    return draft;
  }

  return draft.slice(0, limit);
}
