import { randomUUID, createHash, createCipheriv, createDecipheriv, randomBytes } from "crypto";

function secretKey(secret: string): Buffer {
  const normalized = secret.length >= 64 ? secret.slice(0, 64) : secret.padEnd(64, "0");
  return Buffer.from(normalized, "hex");
}

export function uuid(): string {
  return randomUUID();
}

export function hashString(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function encrypt(value: string, secret: string): string {
  const key = secretKey(secret);
  const iv = randomBytes(16);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]).toString("base64");
}

export function decrypt(payload: string, secret: string): string {
  const buffer = Buffer.from(payload, "base64");
  const iv = buffer.subarray(0, 16);
  const authTag = buffer.subarray(16, 32);
  const encrypted = buffer.subarray(32);
  const key = secretKey(secret);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString("utf8");
}

export function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}
