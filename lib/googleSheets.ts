import { google, sheets_v4 } from "googleapis";
import { getEnv } from "./env";
import type { AuditEvent, Candidate, Insight, Post, Setting } from "./types";
import { uuid } from "./utils";

type SheetsClient = sheets_v4.Sheets;

interface SheetRow<T> {
  rowNumber: number;
  data: T;
}

const INSIGHTS_RANGE = "Insights!A2:O";
const CANDIDATES_RANGE = "Candidates!A2:V";
const POSTS_RANGE = "Posts Log!A2:I";
const AUDIT_RANGE = "Audit!A2:G";
const SETTINGS_RANGE = "Settings!A2:C";

let cachedSheets: SheetsClient | null = null;

function getOAuthClient() {
  const env = getEnv();
  const oauth = new google.auth.OAuth2(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GOOGLE_OAUTH_REDIRECT_URI
  );

  if (env.GOOGLE_OAUTH_REFRESH_TOKEN) {
    oauth.setCredentials({
      refresh_token: env.GOOGLE_OAUTH_REFRESH_TOKEN
    });
  }

  return oauth;
}

export function getSheetsClient(): SheetsClient {
  if (cachedSheets) {
    return cachedSheets;
  }

  const auth = getOAuthClient();
  cachedSheets = google.sheets({ version: "v4", auth });
  return cachedSheets;
}

async function readRange(range: string) {
  const sheets = getSheetsClient();
  const env = getEnv();

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: env.GOOGLE_SHEETS_ID,
    range
  });

  return response.data.values ?? [];
}

async function appendRow(range: string, row: (string | number | boolean | null)[]) {
  const sheets = getSheetsClient();
  const env = getEnv();

  await sheets.spreadsheets.values.append({
    spreadsheetId: env.GOOGLE_SHEETS_ID,
    range,
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [row]
    }
  });
}

async function updateRow(range: string, rowNumber: number, row: (string | number | boolean | null)[]) {
  const sheets = getSheetsClient();
  const env = getEnv();
  const [sheetName, bounds] = range.split("!");
  const [start, end] = bounds.split(":");
  const startCol = start.replace(/[0-9]/g, "");
  const endCol = end.replace(/[0-9]/g, "");
  const targetRange = `${sheetName}!${startCol}${rowNumber}:${endCol}${rowNumber}`;

  await sheets.spreadsheets.values.update({
    spreadsheetId: env.GOOGLE_SHEETS_ID,
    range: targetRange,
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [row]
    }
  });
}

// -------- Insights --------

function parseInsightRow(row: string[]): Insight {
  return {
    id: row[0],
    date: row[1],
    type: row[2] as Insight["type"],
    metricName: row[3],
    metricValue: Number(row[4] ?? 0),
    metricDeltaPercent: Number(row[5] ?? 0),
    timeframe: (row[6] as Insight["timeframe"]) ?? "WoW",
    driver: row[7],
    segment: row[8],
    location: row[9],
    sampleSize: Number(row[10] ?? 0),
    trustLevel: Number(row[11] ?? 0),
    privacyOk: row[12]?.toLowerCase() === "true",
    hookSuggestion: row[13] ?? "",
    updatedAt: row[14] ?? new Date().toISOString()
  };
}

function insightToRow(insight: Insight): (string | number | boolean | null)[] {
  return [
    insight.id,
    insight.date,
    insight.type,
    insight.metricName,
    insight.metricValue,
    insight.metricDeltaPercent,
    insight.timeframe,
    insight.driver,
    insight.segment,
    insight.location,
    insight.sampleSize,
    insight.trustLevel,
    insight.privacyOk,
    insight.hookSuggestion ?? "",
    insight.updatedAt
  ];
}

export async function listInsights(): Promise<SheetRow<Insight>[]> {
  const rows = await readRange(INSIGHTS_RANGE);

  return rows
    .filter((row) => row[0])
    .map((row, index) => ({
      rowNumber: index + 2,
      data: parseInsightRow(row)
    }));
}

export async function saveInsight(insight: Partial<Insight> & { id?: string }): Promise<Insight> {
  const now = new Date().toISOString();
  const incoming: Insight = {
    id: insight.id ?? uuid(),
    date: insight.date ?? now,
    type: insight.type ?? "metric",
    metricName: insight.metricName ?? "",
    metricValue: insight.metricValue ?? 0,
    metricDeltaPercent: insight.metricDeltaPercent ?? 0,
    timeframe: insight.timeframe ?? "WoW",
    driver: insight.driver ?? "",
    segment: insight.segment ?? "",
    location: insight.location ?? "",
    sampleSize: insight.sampleSize ?? 0,
    trustLevel: insight.trustLevel ?? 3,
    privacyOk: insight.privacyOk ?? false,
    hookSuggestion: insight.hookSuggestion ?? "",
    updatedAt: now
  };

  const existing = await listInsights();
  const match = existing.find((row) => row.data.id === incoming.id);

  if (match) {
    await updateRow(INSIGHTS_RANGE, match.rowNumber, insightToRow(incoming));
  } else {
    await appendRow(INSIGHTS_RANGE, insightToRow(incoming));
  }

  return incoming;
}

// -------- Candidates --------

function parseCandidateRow(row: string[]): Candidate {
  return {
    id: row[0],
    insightId: row[1],
    angle: (row[2] as Candidate["angle"]) ?? "data",
    format: (row[3] as Candidate["format"]) ?? "single",
    draft: row[4] ?? "",
    mediaSuggestion: (row[5] as Candidate["mediaSuggestion"]) ?? "none",
    ratings: {
      hook: Number(row[6] ?? 0),
      novelty: Number(row[7] ?? 0),
      specificity: Number(row[8] ?? 0),
      clarity: Number(row[9] ?? 0),
      emotion: Number(row[10] ?? 0)
    },
    viralityScore: Number(row[11] ?? 0),
    status: (row[12] as Candidate["status"]) ?? "draft",
    scheduledTime: row[13] ?? undefined,
    postedUrl: row[14] ?? undefined,
    impressions: row[15] ? Number(row[15]) : undefined,
    engagements: row[16] ? Number(row[16]) : undefined,
    engagementRate: row[17] ? Number(row[17]) : undefined,
    updatedAt: row[18] ?? new Date().toISOString()
  };
}

function candidateToRow(candidate: Candidate): (string | number | boolean | null)[] {
  return [
    candidate.id,
    candidate.insightId,
    candidate.angle,
    candidate.format,
    candidate.draft,
    candidate.mediaSuggestion,
    candidate.ratings.hook,
    candidate.ratings.novelty,
    candidate.ratings.specificity,
    candidate.ratings.clarity,
    candidate.ratings.emotion,
    candidate.viralityScore,
    candidate.status,
    candidate.scheduledTime ?? "",
    candidate.postedUrl ?? "",
    candidate.impressions ?? "",
    candidate.engagements ?? "",
    candidate.engagementRate ?? "",
    candidate.updatedAt
  ];
}

export async function listCandidates(): Promise<SheetRow<Candidate>[]> {
  const rows = await readRange(CANDIDATES_RANGE);
  return rows
    .filter((row) => row[0])
    .map((row, index) => ({
      rowNumber: index + 2,
      data: parseCandidateRow(row)
    }));
}

export async function saveCandidate(candidate: Partial<Candidate> & { id?: string }): Promise<Candidate> {
  const now = new Date().toISOString();

  if (!candidate.insightId) {
    throw new Error("Candidate must reference an insightId");
  }

  const incoming: Candidate = {
    id: candidate.id ?? uuid(),
    insightId: candidate.insightId!,
    angle: candidate.angle ?? "data",
    format: candidate.format ?? "single",
    draft: candidate.draft ?? "",
    mediaSuggestion: candidate.mediaSuggestion ?? "none",
    ratings: {
      hook: candidate.ratings?.hook ?? 0,
      novelty: candidate.ratings?.novelty ?? 0,
      specificity: candidate.ratings?.specificity ?? 0,
      clarity: candidate.ratings?.clarity ?? 0,
      emotion: candidate.ratings?.emotion ?? 0
    },
    viralityScore: candidate.viralityScore ?? 0,
    status: candidate.status ?? "draft",
    scheduledTime: candidate.scheduledTime,
    postedUrl: candidate.postedUrl,
    impressions: candidate.impressions,
    engagements: candidate.engagements,
    engagementRate: candidate.engagementRate,
    updatedAt: now
  };

  const existing = await listCandidates();
  const match = existing.find((row) => row.data.id === incoming.id);

  if (match) {
    await updateRow(CANDIDATES_RANGE, match.rowNumber, candidateToRow(incoming));
  } else {
    await appendRow(CANDIDATES_RANGE, candidateToRow(incoming));
  }

  return incoming;
}

// -------- Posts --------

function parsePostRow(row: string[]): Post {
  return {
    id: row[0],
    candidateId: row[1],
    postedAt: row[2],
    url: row[3],
    impressions: row[4] ? Number(row[4]) : undefined,
    engagements: row[5] ? Number(row[5]) : undefined,
    engagementRate: row[6] ? Number(row[6]) : undefined,
    createdAt: row[7] ?? new Date().toISOString(),
    updatedAt: row[8] ?? new Date().toISOString()
  };
}

function postToRow(post: Post): (string | number | boolean | null)[] {
  return [
    post.id,
    post.candidateId,
    post.postedAt,
    post.url,
    post.impressions ?? "",
    post.engagements ?? "",
    post.engagementRate ?? "",
    post.createdAt,
    post.updatedAt
  ];
}

export async function listPosts(): Promise<SheetRow<Post>[]> {
  const rows = await readRange(POSTS_RANGE);
  return rows
    .filter((row) => row[0])
    .map((row, index) => ({
      rowNumber: index + 2,
      data: parsePostRow(row)
    }));
}

export async function savePost(post: Partial<Post> & { id?: string }): Promise<Post> {
  const now = new Date().toISOString();

  if (!post.candidateId) {
    throw new Error("Post must reference a candidateId");
  }

  const incoming: Post = {
    id: post.id ?? uuid(),
    candidateId: post.candidateId!,
    postedAt: post.postedAt ?? now,
    url: post.url ?? "",
    impressions: post.impressions,
    engagements: post.engagements,
    engagementRate: post.engagementRate,
    createdAt: post.createdAt ?? now,
    updatedAt: now
  };

  const existing = await listPosts();
  const match = existing.find((row) => row.data.id === incoming.id);

  if (match) {
    await updateRow(POSTS_RANGE, match.rowNumber, postToRow(incoming));
  } else {
    await appendRow(POSTS_RANGE, postToRow(incoming));
  }

  return incoming;
}

// -------- Audit --------

function parseAuditRow(row: string[]): AuditEvent {
  return {
    id: row[0],
    entity: row[1] as AuditEvent["entity"],
    entityId: row[2],
    action: row[3],
    actor: row[4],
    meta: row[5] ? JSON.parse(row[5]) : undefined,
    createdAt: row[6] ?? new Date().toISOString()
  };
}

function auditToRow(event: AuditEvent): (string | number | boolean | null)[] {
  return [
    event.id,
    event.entity,
    event.entityId,
    event.action,
    event.actor,
    event.meta ? JSON.stringify(event.meta) : "",
    event.createdAt
  ];
}

export async function listAuditEvents(): Promise<SheetRow<AuditEvent>[]> {
  const rows = await readRange(AUDIT_RANGE);
  return rows
    .filter((row) => row[0])
    .map((row, index) => ({
      rowNumber: index + 2,
      data: parseAuditRow(row)
    }));
}

export async function appendAuditEvent(event: Omit<AuditEvent, "id" | "createdAt"> & { id?: string; createdAt?: string }) {
  const now = new Date().toISOString();
  const payload: AuditEvent = {
    id: event.id ?? uuid(),
    entity: event.entity,
    entityId: event.entityId,
    action: event.action,
    actor: event.actor,
    meta: event.meta,
    createdAt: event.createdAt ?? now
  };

  await appendRow(AUDIT_RANGE, auditToRow(payload));
  return payload;
}

// -------- Settings --------

function parseSettingRow(row: string[]): Setting {
  return {
    key: row[0],
    value: row[1] ?? "",
    updatedAt: row[2] ?? new Date().toISOString()
  };
}

function settingToRow(setting: Setting): (string | number | boolean | null)[] {
  return [setting.key, setting.value, setting.updatedAt];
}

export async function listSettings(): Promise<SheetRow<Setting>[]> {
  const rows = await readRange(SETTINGS_RANGE);
  return rows
    .filter((row) => row[0])
    .map((row, index) => ({
      rowNumber: index + 2,
      data: parseSettingRow(row)
    }));
}

export async function saveSetting(setting: Setting): Promise<Setting> {
  const existing = await listSettings();
  const match = existing.find((item) => item.data.key === setting.key);
  const payload = {
    ...setting,
    updatedAt: new Date().toISOString()
  };

  if (match) {
    await updateRow(SETTINGS_RANGE, match.rowNumber, settingToRow(payload));
  } else {
    await appendRow(SETTINGS_RANGE, settingToRow(payload));
  }

  return payload;
}
