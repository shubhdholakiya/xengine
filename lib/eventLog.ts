import { appendAuditEvent } from "./googleSheets";
import { AuditEvent } from "./types";

export async function logEvent(event: Omit<AuditEvent, "id" | "createdAt">) {
  await appendAuditEvent(event);
}
