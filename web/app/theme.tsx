"use client";

import { useLocale } from "./locale";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

export const themes = ["light", "dark", "system"] as const;
type Theme = typeof themes[number];

const key = "xing-theme";
const systemLight = "(prefers-color-scheme: light)";
const ThemeContext = createContext<{ theme: Theme; light: boolean; setThemePreference: (theme: Theme) => void } | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [light, setLight] = useState(false);
  const preference = useRef<Theme>("dark");

  useEffect(() => {
    const scheme = window.matchMedia(systemLight);
    function apply(value: Theme) {
      preference.current = value;
      const nextLight = value === "light" || (value === "system" && scheme.matches);
      document.documentElement.dataset.theme = nextLight ? "light" : "dark";
      setTheme(value);
      setLight(nextLight);
    }

    function restore() {
      let saved: string | null = null;
      try { saved = window.localStorage.getItem(key); } catch { /* Theme works without storage. */ }
      apply(saved === "light" || saved === "system" ? saved : "dark");
    }

    function onStorage(event: StorageEvent) {
      if (event.key === key || event.key === null) restore();
    }
    function onSystemChange() {
      if (preference.current === "system") apply("system");
    }

    restore();
    window.addEventListener("storage", onStorage);
    scheme.addEventListener("change", onSystemChange);
    return () => {
      window.removeEventListener("storage", onStorage);
      scheme.removeEventListener("change", onSystemChange);
    };
  }, []);

  function setThemePreference(value: Theme) {
    preference.current = value;
    const nextLight = value === "light" || (value === "system" && window.matchMedia(systemLight).matches);
    try { window.localStorage.setItem(key, value); } catch { /* Keep the preference for this visit. */ }
    document.documentElement.dataset.theme = nextLight ? "light" : "dark";
    setTheme(value);
    setLight(nextLight);
  }

  return <ThemeContext.Provider value={{ theme, light, setThemePreference }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("ThemeProvider is required.");
  return theme;
}

export function ThemeIcon({ light }: { light: boolean }) {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={light ? "M20.7 15.1A9 9 0 0 1 8.9 3.3a9 9 0 1 0 11.8 11.8Z" : "M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5 19 19 M5 19l1.5-1.5 M17.5 6.5 19 5 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0"} />
  </svg>;
}

export function ThemeToggle({ className }: { className?: string }) {
  const { light, setThemePreference } = useTheme();
  const { t } = useLocale();
  const label = t(light ? "Switch to dark theme" : "Switch to light theme");
  return <button type="button" className={className} aria-label={label} title={label} onClick={() => setThemePreference(light ? "dark" : "light")}>
    <ThemeIcon light={light} />
  </button>;
}
