import { describe, expect, it } from "vitest";
import { devLoginEnabled, productionAuthError } from "@/lib/auth-env";

describe("production auth guard", () => {
  it("allows dev login only outside production", () => {
    expect(devLoginEnabled({ AUTH_DEV_LOGIN: "true", NODE_ENV: "development" })).toBe(true);
    expect(devLoginEnabled({ AUTH_DEV_LOGIN: "true", NODE_ENV: "production" })).toBe(false);
    expect(devLoginEnabled({ AUTH_DEV_LOGIN: "false", NODE_ENV: "development" })).toBe(false);
  });

  it("requires a secret and an OAuth provider in production", () => {
    expect(productionAuthError({ NODE_ENV: "development" })).toBeNull();
    expect(
      productionAuthError({
        NODE_ENV: "production",
        NEXT_PHASE: "phase-production-build",
      }),
    ).toBeNull();
    expect(productionAuthError({ NODE_ENV: "production", AUTH_DEV_LOGIN: "true", AUTH_SECRET: "s" })).toMatch(/AUTH_DEV_LOGIN/);
    expect(productionAuthError({ NODE_ENV: "production", AUTH_GOOGLE_ID: "id", AUTH_GOOGLE_SECRET: "secret" })).toMatch(/AUTH_SECRET/);
    expect(productionAuthError({ NODE_ENV: "production", AUTH_SECRET: "s" })).toMatch(/OAuth/);
    expect(
      productionAuthError({
        NODE_ENV: "production",
        AUTH_SECRET: "s",
        AUTH_GOOGLE_ID: "id",
        AUTH_GOOGLE_SECRET: "secret",
      }),
    ).toBeNull();
  });
});
