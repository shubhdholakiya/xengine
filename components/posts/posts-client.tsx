"use client";

import { Candidate, Post } from "../../lib/types";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { CopyButton } from "../copy-button";
import { useToast } from "../ui/toaster";
import { WeeklyPerformance, Suggestion } from "../../lib/analytics";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from "recharts";
import { useState } from "react";

interface PostsClientProps {
  queue: Candidate[];
  posts: Post[];
  allCandidates: Candidate[];
  weekly: WeeklyPerformance[];
  suggestions: Suggestion[];
  quota: { daily: number; monthly: number };
  nextScheduleTime: string;
  autopostEnabled: boolean;
}

export function PostsClient({
  queue,
  posts,
  allCandidates,
  weekly,
  suggestions,
  quota,
  nextScheduleTime,
  autopostEnabled
}: PostsClientProps) {
  const { push } = useToast();
  const [localQueue, setLocalQueue] = useState(queue);
  const [localPosts, setLocalPosts] = useState(posts);
  const [runningCron, setRunningCron] = useState(false);

  async function runCron() {
    setRunningCron(true);
    try {
      const response = await fetch("/api/cron/promote", { method: "POST" });
      const json = await response.json();
      if (!response.ok) {
        throw new Error(json.error ?? "Cron failed");
      }
      push({
        title: "Cron executed",
        description: json.message ?? "Promotion ran successfully.",
        intent: "success"
      });
    } catch (error) {
      push({
        title: "Cron error",
        description: (error as Error).message,
        intent: "error"
      });
    } finally {
      setRunningCron(false);
    }
  }

  async function markPosted(candidate: Candidate) {
    const url = window.prompt("Posted URL (optional):") ?? undefined;
    const impressions = window.prompt("Impressions (optional):");
    const engagements = window.prompt("Engagements (optional):");
    const engagementRateInput = window.prompt("Engagement rate % (optional):");

    try {
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId: candidate.id,
          url,
          impressions: impressions ? Number(impressions) : undefined,
          engagements: engagements ? Number(engagements) : undefined,
          engagementRate: engagementRateInput ? Number(engagementRateInput) : undefined
        })
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error ?? "Failed to log post");
      }
      const json = await response.json();
      setLocalPosts((prev) => [json.post, ...prev]);
      setLocalQueue((prev) => prev.filter((item) => item.id !== candidate.id));
      await fetch(`/api/candidates/${candidate.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "posted",
          postedUrl: url
        })
      });

      push({
        title: "Post logged",
        description: "Metrics captured for analysis.",
        intent: "success"
      });
    } catch (error) {
      push({
        title: "Log error",
        description: (error as Error).message,
        intent: "error"
      });
    }
  }

  const postedCandidates = allCandidates.filter((candidate) => candidate.status === "posted");

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <h3 className="text-sm font-semibold text-white">Daily Remaining</h3>
          <p className="mt-2 text-3xl font-bold text-brand-300">{quota.daily}</p>
          <p className="text-xs text-slate-400">Posts left today before hitting cap.</p>
        </Card>
        <Card>
          <h3 className="text-sm font-semibold text-white">Monthly Remaining</h3>
          <p className="mt-2 text-3xl font-bold text-brand-300">{quota.monthly}</p>
          <p className="text-xs text-slate-400">Posts left this month.</p>
        </Card>
        <Card>
          <h3 className="text-sm font-semibold text-white">Next Promotion</h3>
          <p className="mt-2 text-lg text-slate-100">
            {new Date(nextScheduleTime).toLocaleString()}
          </p>
          <p className="text-xs text-slate-400">
            Autoposting {autopostEnabled ? "enabled" : "manual mode"}.
          </p>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Approval Queue</h2>
            <p className="text-xs text-slate-400">
              Approved items are posted automatically when enabled or can be copied for manual publish.
            </p>
          </div>
          <Button onClick={() => void runCron()} loading={runningCron} variant="secondary" size="sm">
            Run promotion now
          </Button>
        </div>
        <div className="mt-4 space-y-4">
          {localQueue.length === 0 ? (
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-300">
              No approved content waiting. Approve candidates to populate the queue.
            </div>
          ) : (
            localQueue.map((candidate) => (
              <div
                key={candidate.id}
                className="rounded-lg border border-slate-800 bg-slate-900/50 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge>{candidate.angle}</Badge>
                      <Badge>{candidate.format}</Badge>
                      <Badge variant="success">Score {candidate.viralityScore}</Badge>
                    </div>
                    <p className="mt-2 text-sm text-white">{candidate.draft}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <CopyButton text={candidate.draft} />
                    <Button size="sm" variant="primary" onClick={() => void markPosted(candidate)}>
                      Mark posted
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      <Card>
        <h2 className="text-base font-semibold text-white">What Worked (Weekly)</h2>
        <p className="text-xs text-slate-400">
          Engagement averaged by week. Hover to see angle performance.
        </p>
        <div className="mt-4 h-72 w-full">
          {weekly.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              Once posts are logged, weekly analysis appears here.
            </div>
          ) : (
            <ResponsiveContainer>
              <BarChart data={weekly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="weekStart" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #1e293b", borderRadius: 12 }}
                  labelStyle={{ color: "#e2e8f0" }}
                />
                <Legend />
                <Bar dataKey="avgEngagementRate" fill="#6366f1" name="Avg Engagement Rate" />
                <Bar dataKey="totalPosts" fill="#0ea5e9" name="Posts" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h3 className="text-base font-semibold text-white">Leaderboards</h3>
          <div className="mt-4 space-y-3 text-sm text-slate-300">
            {postedCandidates.length === 0 ? (
              <p>No posted candidates yet.</p>
            ) : (
              postedCandidates
                .sort((a, b) => (b.engagementRate ?? 0) - (a.engagementRate ?? 0))
                .slice(0, 5)
                .map((candidate) => (
                  <div key={candidate.id} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                    <div className="flex items-center justify-between">
                      <span>{candidate.angle}</span>
                      <Badge variant="success">
                        {(candidate.engagementRate ?? 0).toFixed(2)}% ER
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {candidate.draft.slice(0, 140)}
                      {candidate.draft.length > 140 ? "…" : ""}
                    </p>
                  </div>
                ))
            )}
          </div>
        </Card>
        <Card>
          <h3 className="text-base font-semibold text-white">Next Hooks &amp; Angles</h3>
          <div className="mt-4 space-y-2 text-sm text-slate-300">
            {suggestions.length === 0 ? (
              <p>We need more posts before suggesting follow-ups.</p>
            ) : (
              suggestions.map((suggestion, index) => (
                <div key={index} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-white">{suggestion.angle}</span>
                    <Badge>High potential</Badge>
                  </div>
                  <p className="mt-2 text-sm text-slate-200">{suggestion.hook}</p>
                  <p className="mt-2 text-xs text-slate-400">{suggestion.rationale}</p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
