import { getEnv } from "../env";
import { Candidate } from "../types";
import { LLMGeneratedCandidate, LLMGenerationOptions, LLMProvider } from "./types";

const MODEL = "models/gemini-pro";

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

export class GeminiProvider implements LLMProvider {
  id = "gemini";
  name = "Gemini (Google AI Studio)";

  async generate({ insight }: LLMGenerationOptions): Promise<LLMGeneratedCandidate[]> {
    const { GEMINI_API_KEY } = getEnv();
    if (!GEMINI_API_KEY) {
      throw new Error("Missing GEMINI_API_KEY environment variable");
    }

    const prompt = this.buildPrompt(insight);
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${MODEL}:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: prompt }]
            }
          ],
          generationConfig: {
            temperature: 0.7,
            topP: 0.95,
            topK: 40
          }
        })
      }
    );

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Gemini provider error: ${response.status} ${text}`);
    }

    const json = (await response.json()) as GeminiResponse;
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error("Gemini provider returned empty response");
    }

    const parsed = this.extractJson(text);
    if (!Array.isArray(parsed?.candidates)) {
      throw new Error("Gemini provider payload malformed: missing candidates array");
    }

    return parsed.candidates
      .map((candidate: any) => this.mapCandidate(candidate))
      .filter(Boolean) as LLMGeneratedCandidate[];
  }

  private buildPrompt(insight: LLMGenerationOptions["insight"]): string {
    return `
You are a social strategist for a POS analytics company. Based on the insight below, produce JSON with three X content candidates that follow the structure described.

Strict rules:
- Respond with valid JSON only.
- No markdown code fences.
- drafts must avoid hashtags unless essential.
- Maximum of one emoji only if it clarifies meaning.
- Do not name merchants; anonymize if needed.
- Apply the provided ratings on a 1-10 scale per field.

Insight JSON:
${JSON.stringify(insight, null, 2)}

JSON schema to output:
{
  "candidates": [
    {
      "format": "single" | "thread" | "reply_first",
      "angle": "data" | "playbook" | "hot_take",
      "draft": "text within limits",
      "mediaSuggestion": "none" | "chart" | "screenshot",
      "hookRating": 1-10,
      "noveltyRating": 1-10,
      "specificityRating": 1-10,
      "clarityRating": 1-10,
      "emotionRating": 1-10
    }
  ]
}

Required candidate mix:
1. A high-agency single post under 280 characters (format: "single").
2. A 4-6 post thread. Separate each post with a blank line. (format: "thread").
3. A reply-first variant referencing how to add value under a larger account (format: "reply_first").
`.trim();
  }

  private extractJson(text: string) {
    // Gemini sometimes wraps JSON in prose; attempt to isolate JSON block.
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end === -1) {
      return null;
    }

    const jsonString = text.slice(start, end + 1);
    try {
      return JSON.parse(jsonString);
    } catch {
      return null;
    }
  }

  private mapCandidate(raw: any): LLMGeneratedCandidate | null {
    if (!raw) {
      return null;
    }

    const format = raw.format as Candidate["format"];
    if (!["single", "thread", "reply_first"].includes(format)) {
      return null;
    }

    const angle = raw.angle as Candidate["angle"];
    if (!["data", "playbook", "hot_take"].includes(angle)) {
      return null;
    }

    return {
      format,
      angle,
      draft: String(raw.draft ?? ""),
      mediaSuggestion: (raw.mediaSuggestion as Candidate["mediaSuggestion"]) ?? "none",
      hookRating: Number(raw.hookRating ?? 0),
      noveltyRating: Number(raw.noveltyRating ?? 0),
      specificityRating: Number(raw.specificityRating ?? 0),
      clarityRating: Number(raw.clarityRating ?? 0),
      emotionRating: Number(raw.emotionRating ?? 0)
    };
  }
}
