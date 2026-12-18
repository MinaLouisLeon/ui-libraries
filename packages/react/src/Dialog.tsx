import type { DialogOptions } from "@mihawksolutions/core";
import { DIALOG_ACTIONS, DIALOG_SCRIM_OPACITY, dialog, dialogVariant } from "@mihawksolutions/core";
import type { HTMLAttributes, MouseEvent, ReactNode } from "react";
import { useEffect, useId, useRef } from "react";
import { Button } from "./Button";
import { partCss } from "./partStyle";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type DialogProps = DialogOptions &
  Omit<HTMLAttributes<HTMLDialogElement>, "title" | "onCancel"> & {
    title: string;
    message?: string;
    /** Extra content under the message. */
    children?: ReactNode;
    /** Default "OK". */
    confirmLabel?: string;
    /** Default "Cancel". */
    cancelLabel?: string;
    onConfirm?: () => void;
    /** Called by the Cancel button, the Escape key and a press on the dimmed page. */
    onCancel?: () => void;
  };

/** Shown only while open (as the browser shows a closed `<dialog>` as nothing), over a scrim. */
const DIALOG_CSS = `dialog[data-mihawk-component="dialog"][open]{display:flex}dialog[data-mihawk-component="dialog"]::backdrop{background:rgb(0 0 0 / ${DIALOG_SCRIM_OPACITY})}`;

/**
 * mihawk-design kit's Dialog, opened with `open` as a modal `<dialog>`: focus moves into it and
 * stays there, the page behind is dimmed and out of reach, and Escape cancels. The app closes it
 * by setting `open` to false (from `onConfirm` or `onCancel`).
 */
export function Dialog({
  open = false,
  title,
  message,
  children,
  confirmLabel = "OK",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
  modal = true,
  style,
  onClick,
  ...rest
}: DialogProps) {
  const variantValues = dialogVariant();
  const parts = useComponentParts(dialog, variantValues);
  // The <dialog> is the panel, and is already positioned (fixed when modal, absolute in place).
  const effects = useComponentEffects(dialog, variantValues, parts, { positioned: true });
  const ref = useRef<HTMLDialogElement>(null);
  const openRef = useRef(open);
  const id = useId();

  useEffect(() => {
    openRef.current = open;
    const element = ref.current;
    // In place (modal={false}), React sets the `open` attribute: it doesn't move focus.
    if (!element || !modal) return;
    if (open && !element.open) element.showModal();
    else if (!open && element.open) element.close();
  }, [open, modal]);

  function click(event: MouseEvent<HTMLDialogElement>) {
    onClick?.(event);
    // A press on the backdrop lands on the <dialog> itself, outside its box.
    const box = event.currentTarget.getBoundingClientRect();
    const outside =
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom;
    if (event.target === event.currentTarget && outside) onCancel?.();
  }

  return (
    <dialog
      {...rest}
      ref={ref}
      open={modal ? undefined : open}
      aria-labelledby={`${id}-title`}
      aria-describedby={message !== undefined ? `${id}-message` : undefined}
      onCancel={(event) => {
        // Escape: the app decides, through `open`.
        event.preventDefault();
        onCancel?.();
      }}
      onClose={() => {
        // Closed by the browser while the app still has it open.
        if (openRef.current) onCancel?.();
      }}
      onClick={click}
      data-mihawk-component="dialog"
      style={{
        ...effects.hostStyle,
        boxSizing: "border-box",
        flexDirection: "column",
        maxWidth: "calc(100% - 32px)",
        border: "none",
        color: "inherit",
        ...partCss(parts.root),
        ...style,
      }}
    >
      <style href="mihawk-dialog" precedence="default">
        {DIALOG_CSS}
      </style>
      <h2 id={`${id}-title`} style={{ margin: 0, ...partCss(parts.title) }}>
        {title}
      </h2>
      {message !== undefined && (
        <p id={`${id}-message`} style={{ margin: 0, ...partCss(parts.message) }}>
          {message}
        </p>
      )}
      {children}
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          justifyContent: "flex-end",
          ...partCss(parts.actions),
        }}
      >
        <Button {...DIALOG_ACTIONS.cancel} label={cancelLabel} onClick={onCancel} />
        <Button {...DIALOG_ACTIONS.confirm} label={confirmLabel} onClick={onConfirm} />
      </div>
      {effects.layers}
    </dialog>
  );
}
