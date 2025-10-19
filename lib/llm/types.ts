import { Candidate, Insight } from "../types";

export interface LLMGenerationOptions {
  insight: Insight;
  tone?: "default" | "analyst" | "playbook";
}

export interface LLMGeneratedCandidate {
  format: Candidate["format"];
  angle: Candidate["angle"];
  draft: string;
  mediaSuggestion: Candidate["mediaSuggestion"];
  hookRating: number;
  noveltyRating: number;
  specificityRating: number;
  clarityRating: number;
  emotionRating: number;
}

export interface LLMProvider {
  id: string;
  name: string;
  generate(options: LLMGenerationOptions): Promise<LLMGeneratedCandidate[]>;
}
