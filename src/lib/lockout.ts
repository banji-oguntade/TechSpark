const LOCK_MS = 10 * 60 * 1000;

export function nextLockout(
  failedLogins: number,
  now = new Date(),
): { failedLogins: number; lockedUntil: Date | null } {
  const next = failedLogins + 1;
  if (next >= 5) {
    return { failedLogins: next, lockedUntil: new Date(now.getTime() + LOCK_MS) };
  }
  return { failedLogins: next, lockedUntil: null };
}
