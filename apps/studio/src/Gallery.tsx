import type { EffectDefinition, EffectKind, LookFile, Tokens } from "@mihawksolutions/core";
import { MihawkThemeProvider } from "@mihawksolutions/react";
import { useState } from "react";
import { effectParams } from "./looks/ops";
import { EffectPreview } from "./previews/EffectPreview";

export type GalleryProps = {
  effects: readonly EffectDefinition[];
  look: LookFile;
  tokens: Tokens;
  onOpen: (effectId: string) => void;
};

const KIND_LABELS: Record<EffectKind, string> = {
  wrapper: "Wrappers",
  standalone: "Standalone",
  group: "Groups",
  transition: "Transitions",
};

/** Every effect as a live tile, with the look's current settings. */
export function Gallery({ effects, look, tokens, onOpen }: GalleryProps) {
  const [kind, setKind] = useState<EffectKind | "all">("all");
  const kinds = [...new Set(effects.map((effect) => effect.kind))];
  const shown = kind === "all" ? effects : effects.filter((effect) => effect.kind === kind);

  return (
    <div className="ms:flex ms:min-h-0 ms:flex-1 ms:flex-col ms:overflow-y-auto ms:bg-neutral-100 ms:p-6">
      <div role="radiogroup" aria-label="Filter by kind" className="ms:mb-5 ms:flex ms:gap-1.5">
        {(["all", ...kinds] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={kind === option}
            onClick={() => setKind(option)}
            className={`ms:rounded-full ms:border ms:px-3 ms:py-1 ms:text-[12px] ${
              kind === option
                ? "ms:border-neutral-900 ms:bg-neutral-900 ms:text-white"
                : "ms:border-neutral-300 ms:bg-white ms:text-neutral-700"
            }`}
          >
            {option === "all" ? "All" : KIND_LABELS[option]}
          </button>
        ))}
      </div>
      <ul className="ms:m-0 ms:grid ms:list-none ms:grid-cols-[repeat(auto-fill,minmax(260px,1fr))] ms:gap-4 ms:p-0">
        {shown.map((effect) => (
          <li
            key={effect.id}
            className="ms:relative ms:flex ms:flex-col ms:overflow-hidden ms:rounded-lg ms:border ms:border-neutral-200 ms:bg-white ms:focus-within:ring-2 ms:focus-within:ring-blue-600"
          >
            <div
              aria-hidden
              className="ms:pointer-events-none ms:flex ms:h-44 ms:items-center ms:justify-center ms:bg-neutral-50"
            >
              <MihawkThemeProvider tokens={tokens} mode="light">
                <EffectPreview
                  effectId={effect.id}
                  params={effectParams(look, effect)}
                  paused={false}
                  time={undefined}
                  engaged={true}
                  size="tile"
                />
              </MihawkThemeProvider>
            </div>
            <div className="ms:flex ms:flex-col ms:gap-1 ms:border-t ms:border-neutral-200 ms:px-4 ms:py-3">
              <div className="ms:flex ms:items-center ms:gap-2">
                <h3 className="ms:m-0 ms:text-[13px] ms:font-semibold ms:text-neutral-900">
                  <button
                    type="button"
                    onClick={() => onOpen(effect.id)}
                    className="ms:cursor-pointer ms:text-left ms:outline-none ms:after:absolute ms:after:inset-0"
                  >
                    {effect.name}
                  </button>
                </h3>
                <span className="ms:rounded ms:bg-neutral-100 ms:px-1.5 ms:py-0.5 ms:text-[11px] ms:text-neutral-600">
                  {effect.kind}
                </span>
              </div>
              <p className="ms:m-0 ms:line-clamp-2 ms:text-[12px] ms:text-neutral-500">
                {effect.description}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
