"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LandscapeMark } from "@/components/brand/landscape-mark";
import { CloseIcon, MenuIcon } from "@/components/icons";
import { useSessionUser } from "@/hooks/use-session-user";

/** The five main screens, always one click away (design system §4). */
export const NAV_ITEMS = [
  { href: "/home", label: "Home" },
  { href: "/journals", label: "Journals" },
  { href: "/calendar", label: "Calendar" },
  { href: "/mood", label: "Mood" },
  { href: "/todo", label: "To-Do" },
] as const;

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

const pillShape = "rounded-full px-4 text-base font-semibold transition-colors duration-150 ease-[var(--ease-calm)] ";
const pillBase = pillShape + "py-2 ";
const pillActive = "bg-primary text-on-primary";
const pillIdle = "text-nav-ink-muted hover:text-nav-ink";

/**
 * The dark top bar on every signed-in screen: logo, the five screens, profile.
 * On phones the five screens fold into a Menu button next to the profile picture.
 */
export function AppNavbar() {
  const pathname = usePathname();
  const { data: me } = useSessionUser();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Close the phone menu whenever the page changes.
  useEffect(() => setMenuOpen(false), [pathname]);

  // Escape closes the phone menu and returns focus to its button.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const name = me?.displayName ?? me?.username ?? "Profile";
  const profileActive = isActive(pathname, "/profile");

  return (
    <header data-surface="nav" className="sticky top-0 z-40 bg-nav text-nav-ink">
      <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-3 px-4 md:px-6">
        <Link href="/home" className="flex shrink-0 items-center gap-2.5 rounded-control py-1 pr-2">
          <LandscapeMark className="size-9" />
          <span className="font-display text-2xl font-semibold">Suwata</span>
        </Link>

        <nav aria-label="Main" className="mx-auto hidden items-center gap-1 md:flex lg:gap-3">
          {NAV_ITEMS.map(({ href, label }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={pillBase + (active ? pillActive : pillIdle)}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <button
            ref={menuButtonRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex h-11 items-center gap-2 rounded-control px-3 text-base font-semibold text-nav-ink-muted hover:text-nav-ink md:hidden"
          >
            {menuOpen ? <CloseIcon className="size-5" /> : <MenuIcon className="size-5" />}
            Menu
          </button>

          <Link
            href="/profile"
            aria-current={profileActive ? "page" : undefined}
            className={
              "flex items-center gap-2.5 rounded-full py-1 pr-1 pl-3 text-base font-semibold transition-colors duration-150 " +
              (profileActive ? pillActive : pillIdle)
            }
          >
            <span className="hidden max-w-[12rem] truncate sm:inline">{name}</span>
            <span className="sr-only sm:hidden">Profile</span>
            <Avatar name={me?.displayName ?? me?.username ?? null} />
          </Link>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-panel-edge px-4 pt-2 pb-4 md:hidden">
          <ul className="flex flex-col gap-1">
            {NAV_ITEMS.map(({ href, label }) => {
              const active = isActive(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                    className={"block py-3 " + pillShape + (active ? pillActive : pillIdle)}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}

/** Initials until profile photos exist, so the avatar never looks like the logo. */
function Avatar({ name }: { name: string | null }) {
  const initials = (name ?? "")
    .split(/[\s_]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
  return (
    <span
      aria-hidden="true"
      className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-on-accent"
    >
      {initials || "·"}
    </span>
  );
}
