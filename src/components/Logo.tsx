import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-semibold text-ink">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <rect width="28" height="28" rx="8" fill="#ea580c" />
        <path
          d="M14 5.5 15.7 11H21.4l-4.6 3.4 1.8 5.4L14 16.5 9.4 19.8l1.8-5.4L6.6 11h5.7L14 5.5Z"
          fill="white"
        />
      </svg>
      <span>TechSpark</span>
    </Link>
  );
}
