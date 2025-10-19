import { z } from "zod";

const EnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url(),
  GOOGLE_SHEETS_ID: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  GOOGLE_OAUTH_REDIRECT_URI: z.string().url(),
  GOOGLE_OAUTH_REFRESH_TOKEN: z.string().optional(),
  LLM_PROVIDER: z.enum(["gemini"]).default("gemini"),
  GEMINI_API_KEY: z.string().optional(),
  X_API_KEY: z.string().optional(),
  X_API_SECRET: z.string().optional(),
  X_ACCESS_TOKEN: z.string().optional(),
  X_ACCESS_SECRET: z.string().optional(),
  SECRET_ENCRYPTION_KEY: z.string().min(32),
  FEATURE_FLAGS: z.string().default(""),
  PROMOTION_TIMEZONE: z.string().default("America/Phoenix"),
  PROMOTION_DEFAULT_HOUR: z.string().default("15"),
  PROMOTION_QUIET_HOURS: z.string().default("22-7"),
  POSTS_DAILY_CAP: z.string().default("3"),
  POSTS_MONTHLY_CAP: z.string().default("40"),
  AUTOPOSTING_ENABLED: z.string().default("false")
});

type Env = z.infer<typeof EnvSchema>;

let cachedEnv: Env | null = null;

export function getEnv(): Env {
  if (cachedEnv) {
    return cachedEnv;
  }

  const parsed = EnvSchema.safeParse({
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    GOOGLE_SHEETS_ID: process.env.GOOGLE_SHEETS_ID,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    GOOGLE_OAUTH_REDIRECT_URI: process.env.GOOGLE_OAUTH_REDIRECT_URI,
    GOOGLE_OAUTH_REFRESH_TOKEN: process.env.GOOGLE_OAUTH_REFRESH_TOKEN,
    LLM_PROVIDER: process.env.LLM_PROVIDER,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    X_API_KEY: process.env.X_API_KEY,
    X_API_SECRET: process.env.X_API_SECRET,
    X_ACCESS_TOKEN: process.env.X_ACCESS_TOKEN,
    X_ACCESS_SECRET: process.env.X_ACCESS_SECRET,
    SECRET_ENCRYPTION_KEY: process.env.SECRET_ENCRYPTION_KEY,
    FEATURE_FLAGS: process.env.FEATURE_FLAGS,
    PROMOTION_TIMEZONE: process.env.PROMOTION_TIMEZONE,
    PROMOTION_DEFAULT_HOUR: process.env.PROMOTION_DEFAULT_HOUR,
    PROMOTION_QUIET_HOURS: process.env.PROMOTION_QUIET_HOURS,
    POSTS_DAILY_CAP: process.env.POSTS_DAILY_CAP,
    POSTS_MONTHLY_CAP: process.env.POSTS_MONTHLY_CAP,
    AUTOPOSTING_ENABLED: process.env.AUTOPOSTING_ENABLED
  });

  if (!parsed.success) {
    console.error(parsed.error.format());
    throw new Error("Invalid environment configuration");
  }

  cachedEnv = parsed.data;
  return parsed.data;
}
