import { db } from "@/lib/db/client";
import { apiKeys } from "@/lib/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { randomBytes, createHash, timingSafeEqual } from "crypto";

export interface ApiKey {
  id: string;
  orgId: string;
  name: string;
  keyHash: string;
  prefix: string;
  permissions: string[];
  expiresAt: Date | null;
  lastUsedAt: Date | null;
  createdAt: Date;
}

export interface CreateApiKeyInput {
  orgId: string;
  name: string;
  permissions?: string[];
  expiresAt?: Date;
}

export interface ApiKeyWithSecret extends ApiKey {
  secret: string; // Only returned on creation
}

// Generate a new API key
function generateApiKey(): { key: string; hash: string; prefix: string } {
  const rawKey = randomBytes(32).toString("base64url");
  const hash = createHash("sha256").update(rawKey).digest("hex");
  const prefix = `osk_${randomBytes(4).toString("hex")}`; // osigk_ prefix + 8 chars
  return { key: `${prefix}_${rawKey}`, hash, prefix };
}

// Verify an API key against its hash
export function verifyApiKey(rawKey: string, hash: string): boolean {
  const computedHash = createHash("sha256").update(rawKey).digest("hex");
  return timingSafeEqual(Buffer.from(computedHash), Buffer.from(hash));
}

export async function createApiKey(input: CreateApiKeyInput): Promise<ApiKeyWithSecret> {
  const { key, hash, prefix } = generateApiKey();

  const [apiKey] = await db
    .insert(apiKeys)
    .values({
      orgId: input.orgId,
      name: input.name,
      keyHash: hash,
      prefix,
      permissions: input.permissions ?? [],
      expiresAt: input.expiresAt ?? null,
    })
    .returning();

  return { ...apiKey, secret: key };
}

export async function listApiKeys(orgId: string): Promise<ApiKey[]> {
  return db
    .select()
    .from(apiKeys)
    .where(eq(apiKeys.orgId, orgId))
    .orderBy(desc(apiKeys.createdAt));
}

export async function getApiKey(orgId: string, id: string): Promise<ApiKey | null> {
  const [result] = await db
    .select()
    .from(apiKeys)
    .where(and(eq(apiKeys.id, id), eq(apiKeys.orgId, orgId)));
  return result ?? null;
}

export async function revokeApiKey(orgId: string, id: string): Promise<boolean> {
  const result = await db
    .delete(apiKeys)
    .where(and(eq(apiKeys.id, id), eq(apiKeys.orgId, orgId)));
  return (result.rowCount ?? 0) > 0;
}

export async function validateApiKey(prefix: string, rawKey: string): Promise<ApiKey | null> {
  const [candidate] = await db
    .select()
    .from(apiKeys)
    .where(eq(apiKeys.prefix, prefix));

  if (!candidate) return null;

  // Check expiration
  if (candidate.expiresAt && new Date(candidate.expiresAt) < new Date()) {
    return null;
  }

  if (!verifyApiKey(rawKey, candidate.keyHash)) {
    return null;
  }

  // Update last used
  await db
    .update(apiKeys)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiKeys.id, candidate.id));

  return candidate;
}