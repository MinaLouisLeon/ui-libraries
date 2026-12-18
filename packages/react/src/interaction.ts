import type { Tokens, ColorMode } from "@mihawksolutions/core";
import { resolveColor } from "@mihawksolutions/core";
import type { CSSProperties, FocusEvent, PointerEvent } from "react";
import { useState } from "react";
import { tint } from "./partStyle";

type Handlers<E> = {
  onFocus?: ((event: FocusEvent<E>) => void) | undefined;
  onBlur?: ((event: FocusEvent<E>) => void) | undefined;
  onPointerEnter?: ((event: PointerEvent<E>) => void) | undefined;
  onPointerLeave?: ((event: PointerEvent<E>) => void) | undefined;
  onPointerDown?: ((event: PointerEvent<E>) => void) | undefined;
  onPointerUp?: ((event: PointerEvent<E>) => void) | undefined;
};

/**
 * Hover, press and keyboard focus of a pressable element, calling the app's own handlers too.
 * `handlers` are spread on the element; `feedback` styles it like the kit's buttons: a light
 * tint of `color` on hover and press, and a primary ring for keyboard focus only.
 */
export function useInteraction<E extends Element>(own: Handlers<E>) {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [focusRing, setFocusRing] = useState(false);

  const handlers: Required<Handlers<E>> = {
    onFocus: (event) => {
      setFocusRing(event.currentTarget.matches(":focus-visible"));
      own.onFocus?.(event);
    },
    onBlur: (event) => {
      setFocusRing(false);
      own.onBlur?.(event);
    },
    onPointerEnter: (event) => {
      setHovered(true);
      own.onPointerEnter?.(event);
    },
    onPointerLeave: (event) => {
      setHovered(false);
      setPressed(false);
      own.onPointerLeave?.(event);
    },
    onPointerDown: (event) => {
      setPressed(true);
      own.onPointerDown?.(event);
    },
    onPointerUp: (event) => {
      setPressed(false);
      own.onPointerUp?.(event);
    },
  };

  function feedback(
    color: string,
    disabled: boolean | undefined,
    tokens: Tokens,
    mode: ColorMode,
  ): CSSProperties {
    return {
      ...(!disabled && (pressed || hovered)
        ? { backgroundImage: tint(color, pressed ? 16 : 8) }
        : {}),
      ...(focusRing ? focusRingCss(tokens, mode) : { outline: "none" }),
    };
  }

  return { handlers, feedback, hovered, pressed, focusRing };
}

/** The keyboard focus ring every control shows. */
export function focusRingCss(tokens: Tokens, mode: ColorMode): CSSProperties {
  return { outline: `2px solid ${resolveColor("$color.primary", tokens, mode)}`, outlineOffset: 2 };
}

/** A value the app may control (`value` given) or leave to the component (`initial`). */
export function useControlled<T>(
  value: T | undefined,
  initial: T,
  onChange: ((next: T) => void) | undefined,
): [T, (next: T) => void] {
  const [own, setOwn] = useState(initial);
  const current = value ?? own;
  return [
    current,
    (next) => {
      if (value === undefined) setOwn(next);
      onChange?.(next);
    },
  ];
}
