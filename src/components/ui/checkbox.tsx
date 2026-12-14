import type { InputHTMLAttributes } from "react";
import { CheckIcon } from "@/components/icons";

/**
 * A to-do checkbox (design system §9 To-Do): outlined in Border Strong, filled with
 * Accent Strong when checked. A real <input type="checkbox">, so it keeps its keyboard
 * and screen reader behaviour; give it a label.
 */
export function Checkbox({ className = "", ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return (
    <span className={"relative inline-grid size-6 shrink-0 place-items-center " + className}>
      <input
        type="checkbox"
        className={
          "peer size-6 cursor-pointer appearance-none rounded-md border-2 border-border-strong bg-surface " +
          "transition-colors duration-150 checked:border-accent-strong checked:bg-accent-strong " +
          "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-wait"
        }
        {...props}
      />
      <CheckIcon
        strokeWidth={3}
        className="pointer-events-none absolute hidden size-4 text-canvas peer-checked:block"
      />
    </span>
  );
}
