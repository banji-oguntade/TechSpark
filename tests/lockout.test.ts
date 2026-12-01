import { describe, expect, it } from "vitest";
import { nextLockout } from "@/lib/lockout";

describe("login lockout", () => {
  const now = new Date("2026-11-30T12:00:00.000Z");

  it("counts failures and locks for 10 minutes on the fifth", () => {
    expect(nextLockout(3, now)).toEqual({ failedLogins: 4, lockedUntil: null });
    const locked = nextLockout(4, now);
    expect(locked.failedLogins).toBe(5);
    expect(locked.lockedUntil?.toISOString()).toBe("2026-11-30T12:10:00.000Z");
  });
});
