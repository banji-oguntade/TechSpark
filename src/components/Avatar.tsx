import { AVATARS, type AvatarKey } from "@/lib/avatars";

export function Avatar({
  nickname,
  avatar,
  size = 36,
}: {
  nickname: string;
  avatar: string;
  size?: number;
}) {
  const colour = avatar in AVATARS ? AVATARS[avatar as AvatarKey] : AVATARS.spark;
  const initial = nickname.trim().charAt(0).toUpperCase() || "?";

  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ backgroundColor: colour, width: size, height: size, fontSize: size * 0.4 }}
      aria-hidden="true"
    >
      {initial}
    </span>
  );
}
