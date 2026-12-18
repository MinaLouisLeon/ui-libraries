import type { EffectRegistry, LookFile, Tokens } from "@mihawksolutions/core";
import { COMPONENTS, DEFAULT_TOKENS } from "@mihawksolutions/core";
import { useState } from "react";
import { Compare } from "./compare/Compare";
import { ComponentPage } from "./components/ComponentPage";
import { ComponentsGallery } from "./components/ComponentsGallery";
import type { ComponentStage } from "./components/componentStage";
import { DEFAULT_COMPONENT_STAGE } from "./components/componentStage";
import { Editor } from "./editor/Editor";
import { Gallery } from "./Gallery";
import type { StudioApi } from "./looks/api";
import { createMemoryApi } from "./looks/api";
import { LooksScreen } from "./looks/LooksScreen";
import { useLookLibrary } from "./looks/useLookLibrary";
import type { StudioPlace } from "./navigation";
import { parsePlace, placePath } from "./navigation";
import "./studio.css";

export type StudioProps = {
  /** The effects the Studio can edit. */
  registry: EffectRegistry;
  /** The project's tokens. Default: mihawk-design's Desktop / Web kit tokens. An imported tokens.json wins. */
  tokens?: Tokens;
  /** The look to start from. Default: the last saved look, or an empty one. */
  initialLook?: LookFile;
  /** Called with the open look whenever it changes: edits, and opening, importing or starting one. */
  onLookChange?: (look: LookFile) => void;
  /**
   * Where looks are kept and how files come in and go out (concept §5.3). The web app passes
   * `createBrowserApi()`. Default: kept in memory, without export or import. Pass the same object
   * on every render (useState / useMemo): a new one reloads the saved looks.
   */
  api?: StudioApi;
  /**
   * Where the Studio is, as a path ("/", "/effect/<id>", "/looks", "/compare/<id>"; see
   * navigation.ts). With `onNavigate`, the host controls it, e.g. the standalone app keeps it in
   * the URL. Without, the Studio keeps it itself and never touches the page URL, so it can live
   * inside mihawk-design.
   */
  location?: string | undefined;
  onNavigate?: (location: string) => void;
};

const tab = "ms:rounded ms:px-2.5 ms:py-1 ms:text-[13px]";
const tabOn = "ms:bg-neutral-900 ms:text-white";
const tabOff = "ms:text-neutral-700 ms:hover:bg-neutral-100";

/** The whole Studio. Mounted by StandaloneStudio in the web app, and later by mihawk-design. */
export function Studio(props: StudioProps) {
  const { registry, onNavigate } = props;
  const effects = registry.list();
  const [memoryApi] = useState(createMemoryApi);
  const api = props.api ?? memoryApi;
  const library = useLookLibrary({
    api,
    registry,
    initialLook: props.initialLook,
    onLookChange: props.onLookChange,
  });
  /** Tokens the user imported or the host passed: components then use these in every kit. */
  const projectTokens = library.tokens?.tokens ?? props.tokens;
  const tokens = projectTokens ?? DEFAULT_TOKENS;
  const [componentStage, setComponentStage] = useState<ComponentStage>(DEFAULT_COMPONENT_STAGE);
  const { look, setLook } = library;

  const [ownLocation, setOwnLocation] = useState("/");
  const place = parsePlace(onNavigate ? (props.location ?? "/") : ownLocation);
  const go = (next: StudioPlace) => (onNavigate ?? setOwnLocation)(placePath(next));

  const tabs = [
    { label: "Effects", screen: "gallery", place: { screen: "gallery" } },
    { label: "Components", screen: "components", place: { screen: "components" } },
    { label: "Looks", screen: "looks", place: { screen: "looks" } },
    {
      label: "Compare",
      screen: "compare",
      place: {
        screen: "compare",
        effectId: place.screen === "editor" ? place.effectId : undefined,
      },
    },
  ] as const;
  const current =
    place.screen === "editor"
      ? "gallery"
      : place.screen === "component"
        ? "components"
        : place.screen;

  return (
    <div className="mihawk-studio ms:flex ms:h-full ms:flex-col ms:bg-neutral-100 ms:text-neutral-900">
      <header className="ms:flex ms:items-center ms:gap-3 ms:border-b ms:border-neutral-200 ms:bg-white ms:px-5 ms:py-2.5">
        <h1 className="ms:m-0 ms:text-base ms:font-semibold">Mihawk Studio</h1>
        <nav aria-label="Screens" className="ms:flex ms:gap-1">
          {tabs.map((item) => (
            <button
              key={item.screen}
              type="button"
              aria-current={current === item.screen ? "page" : undefined}
              onClick={() => go(item.place)}
              className={`${tab} ${current === item.screen ? tabOn : tabOff}`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        {place.screen === "editor" ? (
          <button
            type="button"
            onClick={() => go({ screen: "gallery" })}
            className="ms:text-[13px] ms:text-blue-700"
          >
            ← All effects
          </button>
        ) : place.screen === "component" ? (
          <button
            type="button"
            onClick={() => go({ screen: "components" })}
            className="ms:text-[13px] ms:text-blue-700"
          >
            ← All components
          </button>
        ) : place.screen === "components" ? (
          <span className="ms:text-sm ms:text-neutral-500">{COMPONENTS.length} components</span>
        ) : place.screen === "gallery" ? (
          <span className="ms:text-sm ms:text-neutral-500">
            {effects.length === 0
              ? "No effects yet"
              : `${effects.length} effect${effects.length === 1 ? "" : "s"}`}
          </span>
        ) : null}
        <div className="ms:ml-auto ms:flex ms:items-center ms:gap-2 ms:text-[12px] ms:text-neutral-600">
          <span data-testid="look-name">{look.name}</span>
          {library.loaded && library.unsaved && (
            <span
              title="Unsaved changes"
              className="ms:rounded ms:bg-amber-100 ms:px-1.5 ms:py-0.5 ms:text-[11px] ms:text-amber-900"
            >
              unsaved
            </span>
          )}
          <button
            type="button"
            disabled={!library.loaded || !library.canSave}
            onClick={() => void library.save()}
            className="ms:rounded ms:border ms:border-blue-700 ms:bg-blue-600 ms:px-2.5 ms:py-1 ms:text-white ms:disabled:border-neutral-300 ms:disabled:bg-white ms:disabled:text-neutral-400"
          >
            Save
          </button>
        </div>
      </header>
      <main className="ms:flex ms:min-h-0 ms:flex-1">{screen()}</main>
    </div>
  );

  function screen() {
    if (!library.loaded) {
      return (
        <p className="ms:m-auto ms:text-neutral-500" role="status">
          Loading looks…
        </p>
      );
    }
    if (place.screen === "looks") {
      return <LooksScreen library={library} api={api} tokens={tokens} />;
    }
    if (place.screen === "components") {
      return (
        <ComponentsGallery
          stage={componentStage}
          onStage={setComponentStage}
          projectTokens={projectTokens}
          look={look}
          onOpen={(componentId) => go({ screen: "component", componentId })}
        />
      );
    }
    if (place.screen === "component") {
      const definition = COMPONENTS.find((item) => item.id === place.componentId);
      if (!definition) {
        return (
          <div className="ms:m-auto ms:flex ms:flex-col ms:items-center ms:gap-2 ms:text-neutral-500">
            <p className="ms:m-0">No component called “{place.componentId}”.</p>
            <button
              type="button"
              onClick={() => go({ screen: "components" })}
              className="ms:text-blue-700"
            >
              Back to all components
            </button>
          </div>
        );
      }
      return (
        <ComponentPage
          definition={definition}
          stage={componentStage}
          onStage={setComponentStage}
          projectTokens={projectTokens}
          look={look}
          onLookChange={setLook}
          registry={registry}
        />
      );
    }
    if (effects.length === 0) {
      return <p className="ms:m-auto ms:text-neutral-500">Register effects to edit them here.</p>;
    }
    if (place.screen === "compare") {
      const definition = registry.get(place.effectId ?? "") ?? effects[0];
      if (!definition) return null;
      return (
        <Compare
          key={definition.id}
          registry={registry}
          definition={definition}
          onEffect={(effectId) => go({ screen: "compare", effectId })}
          look={look}
          saved={library.saved}
          tokens={tokens}
          onLookChange={setLook}
        />
      );
    }
    if (place.screen === "editor") {
      const definition = registry.get(place.effectId);
      if (!definition) {
        return (
          <div className="ms:m-auto ms:flex ms:flex-col ms:items-center ms:gap-2 ms:text-neutral-500">
            <p className="ms:m-0">No effect called “{place.effectId}”.</p>
            <button
              type="button"
              onClick={() => go({ screen: "gallery" })}
              className="ms:text-blue-700"
            >
              Back to all effects
            </button>
          </div>
        );
      }
      return (
        <Editor
          key={definition.id}
          definition={definition}
          look={look}
          onLookChange={setLook}
          tokens={tokens}
        />
      );
    }
    return (
      <Gallery
        effects={effects}
        look={look}
        tokens={tokens}
        onOpen={(effectId) => go({ screen: "editor", effectId })}
      />
    );
  }
}
