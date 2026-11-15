import { useCallback, useEffect, useMemo, useState } from "react";

import {
  THEME_STORAGE_KEY,
  ThemeContext,
  getInitialTheme,
  getSavedTheme,
} from "./theme";

// Long enough for the slowest staggered element in theme-transition.css.
const SWITCH_MS = 1600;

function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme);
  // Counts user-made switches. It only exists to start the timed
  // "theme-switching" class, which staggers the colour change down the page.
  const [switchCount, setSwitchCount] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    if (switchCount === 0) return undefined;

    const root = document.documentElement;
    root.classList.add("theme-switching");

    // Remove the class once the sequence has played, so hover and other
    // transitions go back to normal. The cleanup stops a stale timer.
    const timer = setTimeout(() => {
      root.classList.remove("theme-switching");
    }, SWITCH_MS);

    return () => {
      clearTimeout(timer);
      root.classList.remove("theme-switching");
    };
  }, [switchCount]);

  useEffect(() => {
    if (!window.matchMedia) return undefined;

    const media = window.matchMedia("(prefers-color-scheme: dark)");

    function handleSystemChange(event) {
      if (!getSavedTheme()) {
        setThemeState(event.matches ? "dark" : "light");
      }
    }

    function handleStorage(event) {
      if (
        event.key === THEME_STORAGE_KEY &&
        (event.newValue === "light" || event.newValue === "dark")
      ) {
        setThemeState(event.newValue);
      }
    }

    media.addEventListener("change", handleSystemChange);
    window.addEventListener("storage", handleStorage);

    return () => {
      media.removeEventListener("change", handleSystemChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const setTheme = useCallback((nextTheme) => {
    setSwitchCount((count) => count + 1);
    setThemeState(nextTheme);

    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      return;
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export default ThemeProvider;
