"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { MoreVerticalIcon } from "@/components/icons";

export type MenuItem = { label: string; onSelect: () => void; danger?: boolean };

/**
 * The task's "⋮" menu. Opens on click or tap (never on hover); arrow keys move through
 * the items, Escape closes it and returns to the button.
 */
export function TaskMenu({ label, items }: { label: string; items: readonly MenuItem[] }) {
  const [open, setOpen] = useState(false);
  // Near the bottom of the window the menu opens upward, so it isn't cut off.
  const [up, setUp] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    function onPointerDown(e: PointerEvent) {
      if (!wrapper.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLUListElement>) {
    const all = [...(menu.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])];
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    const go = (i: number) => all[(i + all.length) % all.length]?.focus();
    if (e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowUp") go(at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(all.length - 1);
    else if (e.key === "Escape") close();
    else if (e.key === "Tab") return setOpen(false);
    else return;
    e.preventDefault();
  }

  return (
    <div ref={wrapper} className="relative shrink-0">
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => {
          const box = button.current?.getBoundingClientRect();
          setUp(!!box && window.innerHeight - box.bottom < 240);
          setOpen((o) => !o);
        }}
        className={
          "grid size-11 place-items-center rounded-control text-ink transition-colors duration-150 hover:bg-accent hover:text-on-accent " +
          "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus"
        }
      >
        <MoreVerticalIcon className="size-5" />
      </button>
      {open && (
        <ul
          ref={menu}
          id={menuId}
          role="menu"
          aria-label={label}
          onKeyDown={onKeyDown}
          className={
            "absolute right-0 z-30 min-w-52 rounded-control border border-border-strong bg-surface py-1 " +
            (up ? "bottom-full mb-1" : "top-full mt-1")
          }
        >
          {items.map((item) => (
            <li key={item.label} role="none">
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                onClick={() => {
                  close();
                  item.onSelect();
                }}
                className={
                  "block w-full px-4 py-2.5 text-left text-base transition-colors duration-150 hover:bg-canvas " +
                  "focus:bg-canvas focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-focus " +
                  (item.danger ? "font-semibold text-danger" : "text-ink")
                }
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
