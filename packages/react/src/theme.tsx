import type { ColorMode, KitId, KitMetrics, LookFile, Tokens } from "@mihawksolutions/core";
import { DEFAULT_KIT, DEFAULT_TOKENS, KITS, KIT_TOKENS } from "@mihawksolutions/core";
import type { ReactNode } from "react";
import { createContext, useContext, useMemo } from "react";

export type MihawkTheme = {
  tokens: Tokens;
  mode: ColorMode;
  kit: KitMetrics;
  /** The look whose component overrides apply, if any. */
  look: LookFile | undefined;
};

const ThemeContext = createContext<MihawkTheme>({
  tokens: DEFAULT_TOKENS,
  mode: "light",
  kit: DEFAULT_KIT,
  look: undefined,
});

/**
 * Gives every Mihawk UI component below it a project's tokens, colour mode and starter kit.
 * The kit (mihawk-design's "ios", "material" or "desktop") sets the base components' sizes;
 * without `tokens`, that kit's own tokens are used. A `look` restyles the base components with its
 * `components[id].overrides`; pass one that `validateLook` accepted.
 */
export function MihawkThemeProvider({
  tokens,
  mode = "light",
  kit = "desktop",
  look,
  children,
}: {
  tokens?: Tokens;
  mode?: ColorMode;
  kit?: KitId;
  look?: LookFile;
  children: ReactNode;
}) {
  const value = useMemo(
    () => ({ tokens: tokens ?? KIT_TOKENS[kit], mode, kit: KITS[kit], look }),
    [tokens, mode, kit, look],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** The current tokens, mode, kit and look (mihawk-design's Desktop / Web kit, light, if none given). */
export function useMihawkTheme(): MihawkTheme {
  return useContext(ThemeContext);
}
