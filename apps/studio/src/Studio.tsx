import type { EffectRegistry } from "@mihawksolutions/core";
import "./studio.css";

export type StudioProps = {
  /** The effects the Studio can edit. */
  registry: EffectRegistry;
};

/**
 * The whole Studio. Mounted by main.tsx in the web app, and later by mihawk-design.
 * File access (load/save looks, import tokens) will come in through an `api` prop (step 4).
 */
export function Studio({ registry }: StudioProps) {
  const effects = registry.list();
  return (
    <div className="mihawk-studio ms:flex ms:h-full ms:flex-col">
      <header className="ms:flex ms:items-center ms:gap-3 ms:border-b ms:border-neutral-200 ms:px-5 ms:py-3">
        <h1 className="ms:m-0 ms:text-base ms:font-semibold">Mihawk Studio</h1>
        <span className="ms:text-sm ms:text-neutral-500">
          {effects.length === 0
            ? "No effects yet"
            : `${effects.length} effect${effects.length === 1 ? "" : "s"}`}
        </span>
      </header>
      <main className="ms:flex ms:flex-1 ms:items-center ms:justify-center ms:text-neutral-500">
        Gallery and editor arrive in step 3.
      </main>
    </div>
  );
}
