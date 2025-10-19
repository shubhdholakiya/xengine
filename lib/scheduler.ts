import { addDays, addHours } from "date-fns";
import { utcToZonedTime, zonedTimeToUtc } from "date-fns-tz";
import { Candidate, Post } from "./types";
import { loadSettings } from "./settings";

interface ScheduleContext {
  timezone: string;
  defaultHour: number;
  quietStart: number;
  quietEnd: number;
  dailyCap: number;
  monthlyCap: number;
}

const CACHE_TTL = 60_000;
let cachedContext: { value: ScheduleContext; fetchedAt: number } | null = null;

async function getContext(): Promise<ScheduleContext> {
  if (cachedContext && Date.now() - cachedContext.fetchedAt < CACHE_TTL) {
    return cachedContext.value;
  }

  const settings = await loadSettings();
  const [quietStart, quietEnd] = parseQuietHours(settings.promotionQuietHours);
  const value: ScheduleContext = {
    timezone: settings.promotionTimezone,
    defaultHour: settings.promotionDefaultHour,
    quietStart,
    quietEnd,
    dailyCap: settings.postsDailyCap,
    monthlyCap: settings.postsMonthlyCap
  };

  cachedContext = { value, fetchedAt: Date.now() };
  return value;
}

function parseQuietHours(value: string): [number, number] {
  const [start, end] = value.split("-").map((p) => Number(p));
  if (Number.isNaN(start) || Number.isNaN(end)) {
    return [22, 7];
  }
  return [start, end];
}

function isQuietHour(date: Date, ctx: ScheduleContext): boolean {
  const zoned = utcToZonedTime(date, ctx.timezone);
  const hour = zoned.getHours();
  if (ctx.quietStart < ctx.quietEnd) {
    // same day window
    return hour >= ctx.quietStart && hour < ctx.quietEnd;
  }
  // window crossing midnight
  return hour >= ctx.quietStart || hour < ctx.quietEnd;
}

function clampToPostingHour(date: Date, ctx: ScheduleContext): Date {
  const zoned = utcToZonedTime(date, ctx.timezone);
  zoned.setMinutes(0, 0, 0);
  zoned.setHours(ctx.defaultHour);
  return zonedTimeToUtc(zoned, ctx.timezone);
}

export async function computeNextScheduleTime(now = new Date()): Promise<Date> {
  const ctx = await getContext();
  let candidate = clampToPostingHour(now, ctx);

  if (candidate <= now) {
    candidate = addDays(candidate, 1);
  }

  // Move forward until outside quiet hours
  let attempts = 0;
  while (isQuietHour(candidate, ctx) && attempts < 48) {
    candidate = addHours(candidate, 1);
    attempts += 1;
  }

  return candidate;
}

function postsWithinRange(posts: Post[], start: Date, end: Date): number {
  return posts.filter((post) => {
    const postedAt = new Date(post.postedAt ?? post.createdAt);
    return postedAt >= start && postedAt <= end;
  }).length;
}

export async function remainingQuota(posts: Post[], reference = new Date()): Promise<{ daily: number; monthly: number }> {
  const ctx = await getContext();
  const dayStart = new Date(reference);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(reference);
  dayEnd.setHours(23, 59, 59, 999);

  const monthStart = new Date(reference);
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthEnd = new Date(reference);
  monthEnd.setMonth(monthEnd.getMonth() + 1, 0);
  monthEnd.setHours(23, 59, 59, 999);

  const postedToday = postsWithinRange(posts, dayStart, dayEnd);
  const postedMonth = postsWithinRange(posts, monthStart, monthEnd);

  return {
    daily: Math.max(0, ctx.dailyCap - postedToday),
    monthly: Math.max(0, ctx.monthlyCap - postedMonth)
  };
}

export function pickNextCandidate(candidates: Candidate[]): Candidate | null {
  const approved = candidates.filter((candidate) => candidate.status === "approved");
  if (approved.length === 0) {
    return null;
  }

  return approved.sort((a, b) => b.viralityScore - a.viralityScore)[0];
}

export async function canAutopost(posts: Post[], reference = new Date()): Promise<boolean> {
  const { daily, monthly } = await remainingQuota(posts, reference);
  return daily > 0 && monthly > 0;
}
