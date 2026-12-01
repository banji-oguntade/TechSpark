export type AuthEnv = {
  NODE_ENV?: string;
  NEXT_PHASE?: string;
  AUTH_SECRET?: string;
  AUTH_DEV_LOGIN?: string;
  AUTH_GOOGLE_ID?: string;
  AUTH_GOOGLE_SECRET?: string;
  AUTH_MICROSOFT_ENTRA_ID_ID?: string;
  AUTH_MICROSOFT_ENTRA_ID_SECRET?: string;
};

export function devLoginEnabled(env: AuthEnv): boolean {
  return env.AUTH_DEV_LOGIN === "true" && env.NODE_ENV !== "production";
}

export function hasOAuthProvider(env: AuthEnv): boolean {
  const google = Boolean(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET);
  const microsoft = Boolean(env.AUTH_MICROSOFT_ENTRA_ID_ID && env.AUTH_MICROSOFT_ENTRA_ID_SECRET);
  return google || microsoft;
}

export function productionAuthError(env: AuthEnv): string | null {
  if (env.NODE_ENV !== "production") return null;
  if (env.NEXT_PHASE === "phase-production-build") return null;
  if (env.AUTH_DEV_LOGIN === "true") return "AUTH_DEV_LOGIN must not be enabled in production.";
  if (!env.AUTH_SECRET) return "AUTH_SECRET is required in production.";
  if (!hasOAuthProvider(env)) return "A Google or Microsoft OAuth provider is required in production.";
  return null;
}
