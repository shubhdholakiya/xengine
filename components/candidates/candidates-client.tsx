"use client";

import { useMemo, useState } from "react";
import { Candidate, Insight } from "../../lib/types";
import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";
import { useToast } from "../ui/toaster";
import { CopyButton } from "../copy-button";
import { enforceCharacterLimit } from "../../lib/scoring";

interface CandidatesClientProps {
  initialCandidates: Candidate[];
  insights: Insight[];
}

type FilterState = {
  angle: "all" | Candidate["angle"];
  format: "all" | Candidate["format"];
  status: "all" | Candidate["status"];
};

const defaultFilter: FilterState = {
  angle: "all",
  format: "all",
  status: "draft"
};

export function CandidatesClient({ initialCandidates, insights }: CandidatesClientProps) {
  const [candidates, setCandidates] = useState(initialCandidates);
  const [filter, setFilter] = useState<FilterState>(defaultFilter);
  const [savingId, setSavingId] = useState<string | null>(null);
  const { push } = useToast();

  const filtered = useMemo(() => {
    return candidates.filter((candidate) => {
      if (filter.angle !== "all" && candidate.angle !== filter.angle) return false;
      if (filter.format !== "all" && candidate.format !== filter.format) return false;
      if (filter.status !== "all" && candidate.status !== filter.status) return false;
      return true;
    });
  }, [candidates, filter]);

  function findInsight(candidate: Candidate) {
    return insights.find((insight) => insight.id === candidate.insightId);
  }

  async function updateCandidate(id: string, payload: Partial<Candidate>) {
    setSavingId(id);
    try {
      const response = await fetch(`/api/candidates/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error ?? "Failed to update candidate");
      }
      const json = await response.json();
      setCandidates((prev) => prev.map((item) => (item.id === id ? json.candidate : item)));
      push({
        title: "Candidate updated",
        description: "Changes synced to Google Sheets.",
        intent: "success"
      });
    } catch (error) {
      push({
        title: "Update error",
        description: (error as Error).message,
        intent: "error"
      });
    } finally {
      setSavingId(null);
    }
  }

  function handleFilterChange(partial: Partial<FilterState>) {
    setFilter((prev) => ({ ...prev, ...partial }));
  }

  function chatGptPrompt(candidate: Candidate, insight?: Insight) {
    const instructions = `Format: ${candidate.format}. Angle: ${candidate.angle}. Keep under 280 characters unless thread (4-6 posts). Avoid hashtags. One emoji max if clarifying.`;
    return [
      "You are refining a POS insight into an X (Twitter) draft.",
      "Insight:",
      JSON.stringify(insight ?? {}, null, 2),
      "Existing draft to refine:",
      candidate.draft,
      "Instructions:",
      instructions,
      "Return up to three improved variants."
    ].join("\n\n");
  }

  async function sendToChatGPT(candidate: Candidate) {
    const insight = findInsight(candidate);
    const payload = chatGptPrompt(candidate, insight);
    try {
      await navigator.clipboard.writeText(payload);
      window.open("https://chat.openai.com/", "_blank", "noopener");
      push({
        title: "Manual flow ready",
        description: "Prompt copied. Paste into ChatGPT manually.",
        intent: "info"
      });
    } catch (error) {
      push({
        title: "Clipboard error",
        description: (error as Error).message,
        intent: "error"
      });
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <span className="text-xs uppercase text-slate-400">Angle</span>
            <div className="mt-1 flex gap-2">
              {(["all", "data", "playbook", "hot_take"] as const).map((option) => (
                <button
                  key={option}
                  className={`rounded-full px-3 py-1 text-xs ${
                    filter.angle === option
                      ? "bg-brand-500 text-white"
                      : "bg-slate-800 text-slate-100 hover:bg-slate-700"
                  }`}
                  onClick={() => handleFilterChange({ angle: option })}
                  aria-pressed={filter.angle === option}
                  type="button"
                >
                  {option.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="text-xs uppercase text-slate-400">Format</span>
            <div className="mt-1 flex gap-2">
              {(["all", "single", "thread", "reply_first"] as const).map((option) => (
                <button
                  key={option}
                  className={`rounded-full px-3 py-1 text-xs ${
                    filter.format === option
                      ? "bg-brand-500 text-white"
                      : "bg-slate-800 text-slate-100 hover:bg-slate-700"
                  }`}
                  onClick={() => handleFilterChange({ format: option })}
                  aria-pressed={filter.format === option}
                  type="button"
                >
                  {option.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="text-xs uppercase text-slate-400">Status</span>
            <div className="mt-1 flex gap-2">
              {(["all", "draft", "approved", "scheduled", "posted", "error"] as const).map((option) => (
                <button
                  key={option}
                  className={`rounded-full px-3 py-1 text-xs ${
                    filter.status === option
                      ? "bg-brand-500 text-white"
                      : "bg-slate-800 text-slate-100 hover:bg-slate-700"
                  }`}
                  onClick={() => handleFilterChange({ status: option })}
                  aria-pressed={filter.status === option}
                  type="button"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((candidate) => {
          const insight = findInsight(candidate);
          const [firstLine, ...rest] = candidate.draft.split("\n");

          return (
            <Card key={candidate.id} className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="default">{candidate.angle}</Badge>
                    <Badge variant="default">{candidate.format.replace("_", " ")}</Badge>
                    <Badge variant={candidate.status === "approved" ? "success" : candidate.status === "error" ? "danger" : "default"}>
                      {candidate.status}
                    </Badge>
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-white">{firstLine}</h3>
                  {rest.length ? (
                    <p className="mt-1 whitespace-pre-line text-sm text-slate-300">{rest.join("\n")}</p>
                  ) : null}
                </div>
                <div className="text-right text-sm text-slate-400">
                  <div className="text-lg font-semibold text-brand-300">{candidate.viralityScore}</div>
                  <div>virality</div>
                  {candidate.scheduledTime ? (
                    <div className="mt-2 text-xs">
                      Scheduled <br />
                      {new Date(candidate.scheduledTime).toLocaleString()}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="grid gap-2 text-xs text-slate-400 md:grid-cols-5">
                <div>Hook: {candidate.ratings.hook}/10</div>
                <div>Novelty: {candidate.ratings.novelty}/10</div>
                <div>Specificity: {candidate.ratings.specificity}/10</div>
                <div>Clarity: {candidate.ratings.clarity}/10</div>
                <div>Emotion: {candidate.ratings.emotion}/10</div>
              </div>

              <div>
                <span className="text-xs uppercase text-slate-500">Draft</span>
                <Textarea
                  key={candidate.updatedAt}
                  rows={candidate.format === "thread" ? 6 : 4}
                  defaultValue={candidate.draft}
                  aria-label={`Draft for candidate ${candidate.id}`}
                  onBlur={(event) => {
                    const value = enforceCharacterLimit(event.target.value, candidate.format);
                    if (value !== candidate.draft) {
                      void updateCandidate(candidate.id, { draft: value });
                    }
                  }}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <CopyButton text={candidate.draft} />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void sendToChatGPT(candidate)}
                >
                  Send to ChatGPT (manual)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  loading={savingId === candidate.id && candidate.status === "approved"}
                  onClick={() =>
                    updateCandidate(candidate.id, {
                      status: "approved"
                    })
                  }
                >
                  Approve
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    updateCandidate(candidate.id, {
                      status: "draft",
                      scheduledTime: undefined
                    })
                  }
                >
                  Return to draft
                </Button>
              </div>
              {insight ? (
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-400">
                  <div className="font-semibold text-slate-200">Linked Insight</div>
                  <div>{insight.metricName}</div>
                  <div>
                    {insight.metricValue.toLocaleString()} ({insight.metricDeltaPercent.toFixed(1)}%)
                  </div>
                  <div>{insight.driver}</div>
                </div>
              ) : null}
            </Card>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <Card className="text-center text-sm text-slate-400">
          No candidates match the selected filters. Adjust filters or generate new drafts from Insights.
        </Card>
      ) : null}
    </div>
  );
}
