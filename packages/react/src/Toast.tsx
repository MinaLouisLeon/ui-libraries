import type { ToastOptions } from "@mihawksolutions/core";
import { resolveComponent, toast, toastVariant } from "@mihawksolutions/core";
import type { HTMLAttributes, ReactNode } from "react";
import { IconSlot } from "./Button";
import { Glyph } from "./Glyph";
import { partCss } from "./partStyle";
import { useMihawkTheme } from "./theme";

export type ToastProps = ToastOptions &
  HTMLAttributes<HTMLDivElement> & {
    /** The text. `children` can be used instead. */
    message?: string;
    /** Replaces the tone's status icon (use `currentColor` in SVGs). */
    icon?: ReactNode;
  };

/**
 * mihawk-design kit's Toast: a short message with a status icon. It is a live region, so screen
 * readers announce it when it appears: politely (`status`), or at once for errors (`alert`).
 * Showing, stacking and hiding toasts is left to the app.
 */
export function Toast({ tone, message, icon, children, style, ...rest }: ToastProps) {
  const { tokens, mode, kit } = useMihawkTheme();
  const parts = resolveComponent(toast, toastVariant({ tone }), tokens, mode, kit);

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      {...rest}
      data-mihawk-component="toast"
      style={{
        boxSizing: "border-box",
        display: "inline-flex",
        flexDirection: "row",
        alignItems: "center",
        ...partCss(parts.root),
        ...style,
      }}
    >
      {icon !== undefined ? (
        <IconSlot size={parts.icon.iconSize} color={parts.icon.color}>
          {icon}
        </IconSlot>
      ) : (
        parts.icon.icon && (
          <Glyph
            role={parts.icon.icon}
            size={parts.icon.iconSize ?? 16}
            color={parts.icon.color ?? "currentColor"}
          />
        )
      )}
      <span style={partCss(parts.message)}>{children ?? message}</span>
    </div>
  );
}
