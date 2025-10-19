import { NextResponse } from "next/server";
import { getAuditEvents } from "../../../lib/repository";

export async function GET() {
  const events = await getAuditEvents();
  return NextResponse.json({ events });
}
