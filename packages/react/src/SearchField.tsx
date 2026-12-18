import type { SearchFieldOptions } from "@mihawksolutions/core";
import {
  DISABLED_OPACITY,
  resolveColor,
  resolveComponent,
  searchField,
  searchFieldVariant,
} from "@mihawksolutions/core";
import type { CSSProperties, InputHTMLAttributes } from "react";
import { useState } from "react";
import { Glyph } from "./Glyph";
import { partCss } from "./partStyle";
import { useMihawkTheme } from "./theme";

export type SearchFieldProps = SearchFieldOptions &
  Omit<InputHTMLAttributes<HTMLInputElement>, "disabled" | "type" | "style"> & {
    /** The input's name for screen readers (it has no visible label). Default "Search". */
    label?: string;
    /** Style of the whole field. */
    style?: CSSProperties;
  };

/**
 * mihawk-design kit's Search field: a magnifier and an `<input type="search">` in a tinted box,
 * inside a search landmark. While typing, the box shows a primary ring.
 */
export function SearchField({
  disabled,
  label = "Search",
  placeholder = "Search",
  style,
  onFocus,
  onBlur,
  ...input
}: SearchFieldProps) {
  const { tokens, mode, kit } = useMihawkTheme();
  const parts = resolveComponent(searchField, searchFieldVariant(), tokens, mode, kit);
  const [focused, setFocused] = useState(false);

  return (
    <div
      role="search"
      data-mihawk-component="search-field"
      style={{
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        width: "100%",
        ...partCss(parts.root),
        ...(focused
          ? { boxShadow: `inset 0 0 0 2px ${resolveColor("$color.primary", tokens, mode)}` }
          : {}),
        ...(disabled ? { opacity: DISABLED_OPACITY } : {}),
        ...style,
      }}
    >
      <Glyph
        role="search"
        size={parts.icon.iconSize ?? 16}
        color={parts.icon.color ?? "currentColor"}
      />
      <input
        {...input}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        disabled={disabled}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={{
          display: "block",
          flex: "1 1 0",
          minWidth: 0,
          border: "none",
          outline: "none",
          background: "transparent",
          padding: 0,
          margin: 0,
          ...partCss(parts.input),
        }}
      />
    </div>
  );
}
