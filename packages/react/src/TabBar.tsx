import type { TabBarOptions, TabParts } from "@mihawksolutions/core";
import { resolveTabBar, tabBar } from "@mihawksolutions/core";
import type { HTMLAttributes, KeyboardEvent, ReactNode } from "react";
import { useRef } from "react";
import { IconSlot } from "./Button";
import { Glyph } from "./Glyph";
import { useControlled, useInteraction } from "./interaction";
import { partCss } from "./partStyle";
import { useMihawkTheme } from "./theme";
import { useComponentEffects } from "./useComponentEffects";

export type TabBarTab = {
  label: string;
  /** Phones: drawn in the tab's colour (use `currentColor` in SVGs). Default: the kit's icon. */
  icon?: ReactNode;
  /** The id of the panel this tab shows, for `aria-controls`. */
  controls?: string;
};

export type TabBarProps = TabBarOptions &
  Omit<HTMLAttributes<HTMLDivElement>, "onChange"> & {
    tabs: readonly TabBarTab[];
    /** The first selected tab when `active` isn't given (the bar then keeps its own). */
    defaultActive?: number;
    /** Called with the index of the tab the user picks (by press or arrow keys). */
    onChange?: (index: number) => void;
  };

/**
 * mihawk-design kit's tab bar. Desktop / Web kit: tabs along the top, the selected one
 * underlined. iOS and Material: a bottom bar of icon tabs. Either way a `tablist` of `tab`s: one
 * tab stop, arrow keys (mirrored in RTL), Home and End move and select.
 */
export function TabBar({
  tabs,
  active: activeProp,
  defaultActive = 0,
  onChange,
  style,
  onKeyDown,
  ...rest
}: TabBarProps) {
  const [active, setActive] = useControlled(activeProp, defaultActive, onChange);
  const { tokens, mode, kit, look } = useMihawkTheme();
  const bar = resolveTabBar(tokens, mode, kit, look);
  // Effects go round the whole bar, whichever tab is selected (a look can't name `active`).
  const effects = useComponentEffects(tabBar, {}, { root: bar.root });
  const list = useRef<HTMLDivElement>(null);
  const top = bar.layout === "top";

  function select(index: number) {
    const count = tabs.length;
    if (count === 0) return;
    const next = (index + count) % count;
    tabElements()[next]?.focus();
    setActive(next);
  }

  const tabElements = () => [
    ...(list.current?.querySelectorAll<HTMLElement>('[role="tab"]') ?? []),
  ];

  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event);
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[event.key];
    // From the focused tab, so keys keep moving even if the app holds `active` back.
    const focused = tabElements().indexOf(document.activeElement as HTMLElement);
    if (step !== undefined) select((focused === -1 ? active : focused) + step);
    else if (event.key === "Home") select(0);
    else if (event.key === "End") select(tabs.length - 1);
    else return;
    event.preventDefault();
  }

  return (
    <div
      {...rest}
      ref={list}
      role="tablist"
      onKeyDown={keyDown}
      data-mihawk-component="tab-bar"
      style={{
        ...effects.hostStyle,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "row",
        alignItems: top ? "flex-end" : "center",
        width: "100%",
        ...partCss(bar.root),
        ...style,
      }}
    >
      {tabs.map((tab, index) => (
        <Tab
          key={index}
          tab={tab}
          parts={index === active ? bar.active : bar.inactive}
          selected={index === active}
          top={top}
          defaultIcon={bar.defaultIcon(index)}
          onSelect={() => select(index)}
        />
      ))}
      {effects.layers}
    </div>
  );
}

function Tab({
  tab,
  parts,
  selected,
  top,
  defaultIcon,
  onSelect,
}: {
  tab: TabBarTab;
  parts: TabParts;
  selected: boolean;
  top: boolean;
  defaultIcon: ReturnType<ReturnType<typeof resolveTabBar>["defaultIcon"]>;
  onSelect: () => void;
}) {
  const { tokens, mode } = useMihawkTheme();
  const { handlers, feedback } = useInteraction<HTMLButtonElement>({});
  const color = parts.label.color ?? "currentColor";
  const icon = parts.icon;

  return (
    <button
      {...handlers}
      type="button"
      role="tab"
      aria-selected={selected}
      aria-controls={tab.controls}
      tabIndex={selected ? 0 : -1}
      onClick={onSelect}
      style={{
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        alignItems: top ? "stretch" : "center",
        justifyContent: "center",
        height: "100%",
        margin: 0,
        padding: 0,
        border: "none",
        background: "none",
        cursor: "pointer",
        ...(top ? {} : { flex: "1 1 0", minWidth: 0 }),
        ...partCss(parts.tab),
        ...feedback(color, false, tokens, mode),
      }}
    >
      {parts.indicator && (
        <span
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            ...partCss(parts.indicator),
          }}
        >
          {tab.icon !== undefined ? (
            <IconSlot size={icon?.iconSize} color={icon?.color}>
              {tab.icon}
            </IconSlot>
          ) : (
            defaultIcon && (
              <Glyph
                role={defaultIcon}
                size={icon?.iconSize ?? 24}
                color={icon?.color ?? "currentColor"}
              />
            )
          )}
        </span>
      )}
      <span style={{ whiteSpace: "nowrap", ...partCss(parts.label) }}>{tab.label}</span>
      {parts.line && parts.line.visible !== false && (
        <span aria-hidden style={{ display: "block", ...partCss(parts.line) }} />
      )}
    </button>
  );
}
