export const AVATAR_KEYS = ["spark", "ocean", "forest", "violet", "rose", "slate"] as const;

export type AvatarKey = (typeof AVATAR_KEYS)[number];

export const AVATARS: Record<AvatarKey, string> = {
  spark: "#ea580c",
  ocean: "#0369A1",
  forest: "#15803D",
  violet: "#6D28D9",
  rose: "#BE123C",
  slate: "#334155",
};

export function isAvatarKey(value: string): value is AvatarKey {
  return Object.prototype.hasOwnProperty.call(AVATARS, value);
}
