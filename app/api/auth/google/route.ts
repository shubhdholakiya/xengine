import { NextResponse } from "next/server";
import { getEnv } from "../../../../lib/env";
import { google } from "googleapis";

export async function GET() {
  const env = getEnv();
  const oauth = new google.auth.OAuth2(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GOOGLE_OAUTH_REDIRECT_URI
  );

  const url = oauth.generateAuthUrl({
    access_type: "offline",
    scope: ["https://www.googleapis.com/auth/spreadsheets"],
    prompt: "consent"
  });

  return NextResponse.json({ url });
}
