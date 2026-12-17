import type { ColorMode, Tokens } from "@mihawksolutions/core";
import { DEFAULT_TOKENS } from "@mihawksolutions/core";
import type { ReactNode } from "react";
import { createContext, useContext, useMemo } from "react";

export type MihawkTheme = { tokens: Tokens; mode: ColorMode };

const ThemeContext = createContext<MihawkTheme>({ tokens: DEFAULT_TOKENS, mode: "light" });

/** Gives every Mihawk UI component below it a project's tokens and colour mode. */
export function MihawkThemeProvider({
  tokens = DEFAULT_TOKENS,
  mode = "light",
  children,
}: {
  tokens?: Tokens;
  mode?: ColorMode;
  children: ReactNode;
}) {
  const value = useMemo(() => ({ tokens, mode }), [tokens, mode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** The current tokens and mode (mihawk-design's Desktop / Web kit tokens, light, if none given). */
export function useMihawkTheme(): MihawkTheme {
  return useContext(ThemeContext);
}
