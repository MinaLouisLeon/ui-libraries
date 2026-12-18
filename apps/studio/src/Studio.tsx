import type { EffectRegistry, LookFile, Tokens } from "@mihawksolutions/core";
import { DEFAULT_TOKENS } from "@mihawksolutions/core";
import { useState } from "react";
import { Editor } from "./editor/Editor";
import { Gallery } from "./Gallery";
import { emptyLook } from "./looks/ops";
import "./studio.css";

export type StudioProps = {
  /** The effects the Studio can edit. */
  registry: EffectRegistry;
  /** The project's tokens. Default: mihawk-design's Desktop / Web kit tokens. */
  tokens?: Tokens;
  /** The look to start from. Default: an empty look (every effect on its defaults). */
  initialLook?: LookFile;
  /** Called with the new look after every change (for saving, and for the mihawk-design host). */
  onLookChange?: (look: LookFile) => void;
  /**
   * The open effect (undefined: the gallery). With `onOpenEffect`, the host controls it, e.g.
   * the standalone app keeps it in the URL. Without, the Studio keeps it itself and never
   * touches the page URL, so it can live inside mihawk-design.
   */
  openEffect?: string | undefined;
  onOpenEffect?: (effectId: string | undefined) => void;
};

/**
 * The whole Studio. Mounted by main.tsx in the web app, and later by mihawk-design.
 * File access (load/save looks, import tokens) will come in through an `api` prop (step 4).
 */
export function Studio(props: StudioProps) {
  const { registry, tokens = DEFAULT_TOKENS, initialLook, onLookChange, onOpenEffect } = props;
  const effects = registry.list();
  const [look, setLookState] = useState<LookFile>(() => initialLook ?? emptyLook());
  const setLook = (next: LookFile) => {
    setLookState(next);
    onLookChange?.(next);
  };
  const [ownOpenId, setOwnOpenId] = useState<string | undefined>(undefined);
  const openId = onOpenEffect ? props.openEffect : ownOpenId;
  const open = onOpenEffect ?? setOwnOpenId;
  const definition = openId === undefined ? undefined : registry.get(openId);

  return (
    <div className="mihawk-studio ms:flex ms:h-full ms:flex-col ms:bg-neutral-100 ms:text-neutral-900">
      <header className="ms:flex ms:items-center ms:gap-3 ms:border-b ms:border-neutral-200 ms:bg-white ms:px-5 ms:py-3">
        <h1 className="ms:m-0 ms:text-base ms:font-semibold">Mihawk Studio</h1>
        {definition ? (
          <button
            type="button"
            onClick={() => open(undefined)}
            className="ms:text-[13px] ms:text-blue-700"
          >
            ← All effects
          </button>
        ) : (
          <span className="ms:text-sm ms:text-neutral-500">
            {effects.length === 0
              ? "No effects yet"
              : `${effects.length} effect${effects.length === 1 ? "" : "s"}`}
          </span>
        )}
        <span className="ms:ml-auto ms:text-[12px] ms:text-neutral-500">{look.name}</span>
      </header>
      {openId !== undefined && !definition ? (
        <main className="ms:flex ms:flex-1 ms:flex-col ms:items-center ms:justify-center ms:gap-2 ms:text-neutral-500">
          <p className="ms:m-0">No effect called “{openId}”.</p>
          <button type="button" onClick={() => open(undefined)} className="ms:text-blue-700">
            Back to all effects
          </button>
        </main>
      ) : definition ? (
        <main className="ms:flex ms:min-h-0 ms:flex-1">
          <Editor
            key={definition.id}
            definition={definition}
            look={look}
            onLookChange={setLook}
            tokens={tokens}
          />
        </main>
      ) : effects.length === 0 ? (
        <main className="ms:flex ms:flex-1 ms:items-center ms:justify-center ms:text-neutral-500">
          Register effects to edit them here.
        </main>
      ) : (
        <main className="ms:flex ms:min-h-0 ms:flex-1">
          <Gallery effects={effects} look={look} tokens={tokens} onOpen={open} />
        </main>
      )}
    </div>
  );
}
