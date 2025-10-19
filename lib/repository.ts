import {
  listCandidates,
  listInsights,
  listPosts,
  listAuditEvents,
  listSettings,
  saveCandidate,
  saveInsight,
  savePost,
  saveSetting
} from "./googleSheets";
import { logEvent } from "./eventLog";
import { AuditEvent, Candidate, Insight, Post, Setting } from "./types";

export async function getInsights(): Promise<Insight[]> {
  const rows = await listInsights();
  return rows.map((row) => row.data);
}

export async function upsertInsight(input: Partial<Insight> & { id?: string; actor?: string }): Promise<Insight> {
  const insight = await saveInsight(input);
  await logEvent({
    entity: "insight",
    entityId: insight.id,
    action: input.id ? "update" : "create",
    actor: input.actor ?? "system",
    meta: { insight }
  });
  return insight;
}

export async function getCandidates(): Promise<Candidate[]> {
  const rows = await listCandidates();
  return rows.map((row) => row.data);
}

export async function upsertCandidate(input: Partial<Candidate> & { id?: string; actor?: string }): Promise<Candidate> {
  const candidate = await saveCandidate(input);
  await logEvent({
    entity: "candidate",
    entityId: candidate.id,
    action: input.status === "approved" ? "approve" : input.id ? "update" : "create",
    actor: input.actor ?? "system",
    meta: { candidate }
  });
  return candidate;
}

export async function getPosts(): Promise<Post[]> {
  const rows = await listPosts();
  return rows.map((row) => row.data);
}

export async function upsertPost(input: Partial<Post> & { id?: string; actor?: string }): Promise<Post> {
  const post = await savePost(input);
  await logEvent({
    entity: "post",
    entityId: post.id,
    action: input.id ? "update" : "create",
    actor: input.actor ?? "system",
    meta: { post }
  });
  return post;
}

export async function getAuditEvents(): Promise<AuditEvent[]> {
  const rows = await listAuditEvents();
  return rows.map((row) => row.data);
}

export async function getSettings(): Promise<Setting[]> {
  const rows = await listSettings();
  return rows.map((row) => row.data);
}

export async function upsertSetting(key: string, value: string, actor = "system"): Promise<Setting> {
  const setting = await saveSetting({ key, value, updatedAt: new Date().toISOString() });
  await logEvent({
    entity: "setting",
    entityId: key,
    action: "update",
    actor,
    meta: { value }
  });
  return setting;
}
