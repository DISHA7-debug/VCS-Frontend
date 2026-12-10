import { BaseStyles, ThemeProvider as PrimerThemeProvider } from "@primer/react";
import React, { useCallback, useEffect, useState } from "react";
import { ThemeContext, type ColorTheme } from "./themeContextValue";

function getInitialTheme(): ColorTheme {
  if (typeof window === "undefined") return "dark";
  const urlTheme = new URLSearchParams(window.location.search).get("theme");
  if (urlTheme === "light" || urlTheme === "dark") {
    return urlTheme;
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
  const [theme, setTheme] = useState<ColorTheme>(() => initialTheme ?? getInitialTheme());

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      <PrimerThemeProvider colorMode={theme === "dark" ? "night" : "day"}>
        <BaseStyles>{children}</BaseStyles>
      </PrimerThemeProvider>
    </ThemeContext.Provider>
  );
};
