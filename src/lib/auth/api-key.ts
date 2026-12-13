import { NextRequest, NextResponse } from "next/server";
import { validateApiKey } from "@/modules/api-keys/service";
import { type SessionUser } from "@/lib/auth/session";

export interface ApiKeyAuthResult {
  user: SessionUser;
  apiKey: { id: string; name: string; permissions: string[] };
}

// Extract API key from Authorization header or X-API-Key header
export function extractApiKey(request: NextRequest): { prefix: string; key: string } | null {
  // Check Authorization header: "Bearer osigk_xxxx_yyyy"
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    const underscoreIndex = token.indexOf("_");
    if (underscoreIndex > 0) {
      return { prefix: token.slice(0, underscoreIndex + 1), key: token.slice(underscoreIndex + 1) };
    }
  }

  // Check X-API-Key header
  const apiKeyHeader = request.headers.get("x-api-key");
  if (apiKeyHeader) {
    const underscoreIndex = apiKeyHeader.indexOf("_");
    if (underscoreIndex > 0) {
      return { prefix: apiKeyHeader.slice(0, underscoreIndex + 1), key: apiKeyHeader.slice(underscoreIndex + 1) };
    }
  }

  return null;
}

// Authenticate using API key
export async function authenticateApiKey(request: NextRequest): Promise<ApiKeyAuthResult | null> {
  const extracted = extractApiKey(request);
  if (!extracted) return null;

  const apiKey = await validateApiKey(extracted.prefix, extracted.key);
  if (!apiKey) return null;

  // Create a session-like user object from the API key
  // We need to fetch the organization to create a proper SessionUser
  const { db } = await import("@/lib/db/client");
  const { organizations } = await import("@/lib/db/schema");
  const { eq } = await import("drizzle-orm");

  const [org] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.id, apiKey.orgId))
    .limit(1);

  if (!org) return null;

  return {
    user: {
      user: {
        id: apiKey.id,
        email: `api-key-${apiKey.prefix}`,
        name: apiKey.name,
        passwordHash: "",
        role: "operator",
        orgId: apiKey.orgId,
        createdAt: apiKey.createdAt,
      },
      organization: org,
    },
    apiKey: {
      id: apiKey.id,
      name: apiKey.name,
      permissions: apiKey.permissions,
    },
  };
}

// Higher-order function to add API key auth to a route handler
export function withApiKeyAuth(
  handler: (request: NextRequest, auth: ApiKeyAuthResult) => Promise<NextResponse>
) {
  return async (request: NextRequest) => {
    const auth = await authenticateApiKey(request);
    if (!auth) {
      return NextResponse.json({ error: "API key inválida o expirada" }, { status: 401 });
    }
    return handler(request, auth);
  };
}