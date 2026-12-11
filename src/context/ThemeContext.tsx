import { BaseStyles, ThemeProvider as PrimerThemeProvider } from "@primer/react";
import React, { useCallback, useEffect, useState } from "react";
import { ThemeContext, type ColorTheme } from "./themeContextValue";

const THEME_COOKIE_NAME = "rs_theme";

function readThemeCookie(): ColorTheme | null {
  try {
    const match = document.cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${THEME_COOKIE_NAME}=`));
    const value = match ? match.slice(THEME_COOKIE_NAME.length + 1) : "";
    if (value === "light" || value === "dark") {
      return value;
    }
  } catch {
    // Ignore cookie read errors in restricted contexts
  }
  return null;
}

function writeThemeCookie(theme: ColorTheme): void {
  try {
    const secureFlag = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${THEME_COOKIE_NAME}=${theme}; Path=/; Max-Age=31536000; SameSite=Lax${secureFlag}`;
  } catch {
    // Ignore cookie write errors
  }
}

function getInitialTheme(): ColorTheme {
  if (typeof window === "undefined") return "dark";
  const urlTheme = new URLSearchParams(window.location.search).get("theme");
  if (urlTheme === "light" || urlTheme === "dark") {
    return urlTheme;
  }
  const cookieTheme = readThemeCookie();
  if (cookieTheme) {
    return cookieTheme;
  }
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr === "light" || attr === "dark") {
    return attr;
  }
  return "dark";
}

export const AppThemeProvider: React.FC<{
  children: React.ReactNode;
  initialTheme?: ColorTheme;
}> = ({ children, initialTheme }) => {
  const [theme, setThemeState] = useState<ColorTheme>(
    () => initialTheme ?? getInitialTheme()
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  const setTheme = useCallback(
    (next: ColorTheme) => {
      setThemeState(next);
      if (!initialTheme) {
        writeThemeCookie(next);
      }
    },
    [initialTheme]
  );

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      if (!initialTheme) {
        writeThemeCookie(next);
      }
      return next;
    });
  }, [initialTheme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      <PrimerThemeProvider colorMode={theme === "dark" ? "night" : "day"}>
        <BaseStyles>{children}</BaseStyles>
      </PrimerThemeProvider>
    </ThemeContext.Provider>
  );
};
