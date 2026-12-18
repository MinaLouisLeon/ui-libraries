import type { IconRole, ResolvedPart, TopBarOptions } from "@mihawksolutions/core";
import { topBar, topBarVariant } from "@mihawksolutions/core";
import type { HTMLAttributes, MouseEventHandler, ReactNode } from "react";
import { Glyph } from "./Glyph";
import { useInteraction } from "./interaction";
import { partCss } from "./partStyle";
import { useMihawkTheme } from "./theme";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type TopBarProps = TopBarOptions &
  Omit<HTMLAttributes<HTMLElement>, "title"> & {
    /** The screen's title, as its main heading. */
    title: string;
    /** Called by the back button. `leading` defaults to "back" when given, "none" without. */
    onBack?: MouseEventHandler<HTMLButtonElement>;
    /** The back button's name for screen readers. Default "Back". */
    backLabel?: string;
    /** Shows the kit's "more" button at the end. */
    onMore?: MouseEventHandler<HTMLButtonElement>;
    /** The more button's name for screen readers. Default "More". */
    moreLabel?: string;
    /** The app's own buttons at the end, instead of the more button. */
    actions?: ReactNode;
  };

/** Space around a bar glyph that also takes presses; taken back with a negative margin. */
const HIT = 6;

/** A built-in glyph as a round `<button>` that keeps the kit's layout (the kit draws the bare icon). */
function GlyphButton({
  part,
  role,
  label,
  onClick,
}: {
  part: ResolvedPart;
  role: IconRole;
  label: string;
  onClick: MouseEventHandler<HTMLButtonElement> | undefined;
}) {
  const { tokens, mode } = useMihawkTheme();
  const { handlers, feedback } = useInteraction<HTMLButtonElement>({});
  const color = part.color ?? "currentColor";
  return (
    <button
      {...handlers}
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      style={{
        display: "inline-flex",
        flexShrink: 0,
        margin: -HIT,
        padding: HIT,
        border: "none",
        borderRadius: 9999,
        background: "none",
        cursor: "pointer",
        ...feedback(color, false, tokens, mode),
      }}
    >
      <Glyph role={role} size={part.iconSize ?? 24} color={color} mirror={part.mirrorInRtl} />
    </button>
  );
}

/**
 * mihawk-design kit's top bar (iOS navigation bar, Material top app bar): a `<header>` with a
 * back button, the title as an `<h1>`, and a more button or the app's actions. The back chevron
 * flips in right-to-left layouts.
 */
export function TopBar({
  title,
  leading,
  onBack,
  backLabel = "Back",
  onMore,
  moreLabel = "More",
  actions,
  style,
  ...rest
}: TopBarProps) {
  const variantValues = topBarVariant({ leading: leading ?? (onBack ? "back" : "none") });
  const parts = useComponentParts(topBar, variantValues);
  const effects = useComponentEffects(topBar, variantValues, parts);

  return (
    <header
      {...rest}
      data-mihawk-component="top-bar"
      style={{
        ...effects.hostStyle,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        width: "100%",
        ...partCss(parts.root),
        ...style,
      }}
    >
      {parts.back.visible !== false && (
        <GlyphButton part={parts.back} role="back" label={backLabel} onClick={onBack} />
      )}
      <h1
        style={{
          flex: "1 1 0",
          minWidth: 0,
          margin: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          ...partCss(parts.title),
        }}
      >
        {title}
      </h1>
      {actions ??
        (onMore ? (
          <GlyphButton part={parts.action} role="more" label={moreLabel} onClick={onMore} />
        ) : (
          // A centred title (iOS) stays centred: the kit always draws the more icon.
          parts.title.align === "center" &&
          parts.back.visible !== false && (
            <span aria-hidden style={{ flexShrink: 0, width: parts.action.iconSize }} />
          )
        ))}
      {effects.layers}
    </header>
  );
}
