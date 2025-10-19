import { NextResponse } from "next/server";
import { getEnv } from "../../../../../lib/env";
import { google } from "googleapis";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.json({ error: "Missing authorization code" }, { status: 400 });
  }

  const env = getEnv();
  const oauth = new google.auth.OAuth2(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GOOGLE_OAUTH_REDIRECT_URI
  );

  try {
    const { tokens } = await oauth.getToken(code);
    const refreshToken = tokens.refresh_token;
    const accessToken = tokens.access_token;

    return NextResponse.json({
      message:
        "Copy the refresh token below and store it securely (e.g., Vercel environment variable GOOGLE_OAUTH_REFRESH_TOKEN).",
      refreshToken,
      accessToken,
      expiresIn: tokens.expiry_date
    });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
