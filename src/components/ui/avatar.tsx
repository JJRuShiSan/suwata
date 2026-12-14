"use client";

import { useState } from "react";
import { avatarUrl } from "@/lib/avatar";

/**
 * A member's round photo, or their initials until they add one (so it never looks like
 * the logo). Decorative: always shown next to the member's name. If the photo can't be
 * loaded, the initials show instead.
 */
export function Avatar({
  name,
  path,
  className = "size-9 text-sm",
}: {
  name: string | null;
  path: string | null;
  className?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  if (path && failed !== path) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- a private, per-member image served by our own route
      <img
        src={avatarUrl(path)}
        alt=""
        aria-hidden="true"
        onError={() => setFailed(path)}
        className={`shrink-0 rounded-full border border-border object-cover ${className}`}
      />
    );
  }
  const initials = (name ?? "")
    .split(/[\s_]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-accent font-semibold text-on-accent ${className}`}
    >
      {initials || "·"}
    </span>
  );
}
