import { TwitterApi, TwitterApiTokens } from "twitter-api-v2";
import { getEnv } from "./env";
import { encrypt, decrypt } from "./utils";

export interface XCredentials {
  apiKey: string;
  apiSecret: string;
  accessToken: string;
  accessSecret: string;
}

export function defaultCredentials(): XCredentials | null {
  const env = getEnv();
  if (
    !env.X_API_KEY ||
    !env.X_API_SECRET ||
    !env.X_ACCESS_TOKEN ||
    !env.X_ACCESS_SECRET
  ) {
    return null;
  }

  return {
    apiKey: env.X_API_KEY,
    apiSecret: env.X_API_SECRET,
    accessToken: env.X_ACCESS_TOKEN,
    accessSecret: env.X_ACCESS_SECRET
  };
}

export function encryptCredentials(creds: XCredentials, secret: string) {
  return {
    apiKey: encrypt(creds.apiKey, secret),
    apiSecret: encrypt(creds.apiSecret, secret),
    accessToken: encrypt(creds.accessToken, secret),
    accessSecret: encrypt(creds.accessSecret, secret)
  };
}

export function decryptCredentials(enc: Record<keyof XCredentials, string>, secret: string): XCredentials {
  return {
    apiKey: decrypt(enc.apiKey, secret),
    apiSecret: decrypt(enc.apiSecret, secret),
    accessToken: decrypt(enc.accessToken, secret),
    accessSecret: decrypt(enc.accessSecret, secret)
  };
}

function createClient(creds: XCredentials) {
  const tokens: TwitterApiTokens = {
    appKey: creds.apiKey,
    appSecret: creds.apiSecret,
    accessToken: creds.accessToken,
    accessSecret: creds.accessSecret
  };

  return new TwitterApi(tokens);
}

export async function postSingleTweet(text: string, creds?: XCredentials) {
  const credentials = creds ?? defaultCredentials();
  if (!credentials) {
    throw new Error("X credentials are not configured");
  }

  const client = createClient(credentials);
  const response = await client.v2.tweet(text);
  return response;
}

export async function postThread(parts: string[], creds?: XCredentials) {
  const credentials = creds ?? defaultCredentials();
  if (!credentials) {
    throw new Error("X credentials are not configured");
  }

  const client = createClient(credentials);
  const root = await client.v2.tweet(parts[0]);
  let previousId = root.data.id;

  for (const part of parts.slice(1)) {
    const next = await client.v2.tweet({
      text: part,
      reply: { in_reply_to_tweet_id: previousId }
    });
    previousId = next.data.id;
  }

  return previousId;
}

export async function postReply(parentId: string, text: string, creds?: XCredentials) {
  const credentials = creds ?? defaultCredentials();
  if (!credentials) {
    throw new Error("X credentials are not configured");
  }

  const client = createClient(credentials);
  const response = await client.v2.tweet({
    text,
    reply: { in_reply_to_tweet_id: parentId }
  });

  return response.data.id;
}
