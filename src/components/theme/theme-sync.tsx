"use client";

import { useEffect } from "react";
import { useSessionUser } from "@/hooks/use-session-user";
import { applyTheme } from "@/lib/theme";

/**
 * Applies the theme saved on the member's account (Profile → Theme), so it follows them
 * to every device. The boot script in <head> has already applied this device's copy.
 */
export function ThemeSync() {
  const { data: me } = useSessionUser();
  const theme = me?.theme;
  useEffect(() => {
    if (theme) applyTheme(theme);
  }, [theme]);
  return null;
}
