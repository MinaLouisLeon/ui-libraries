import type { ComponentId, LookFile, Tokens } from "@mihawksolutions/core";
import { COMPONENTS, resolveColor } from "@mihawksolutions/core";
import { MihawkThemeProvider } from "@mihawksolutions/react";
import { ComponentSample } from "./ComponentSample";
import type { ComponentStage } from "./componentStage";
import { kitNote, stageTokens } from "./componentStage";
import { StageControls } from "./StageControls";

export type ComponentsGalleryProps = {
  stage: ComponentStage;
  onStage: (stage: ComponentStage) => void;
  /** The project's tokens, when imported; otherwise each kit's own. */
  projectTokens: Tokens | undefined;
  /** The open look: its component overrides show on the tiles. */
  look: LookFile;
  onOpen: (componentId: ComponentId) => void;
};

/** Every base component as a live tile in its default variant, in the chosen kit and mode. */
export function ComponentsGallery({
  stage,
  onStage,
  projectTokens,
  look,
  onOpen,
}: ComponentsGalleryProps) {
  const tokens = stageTokens(projectTokens, stage.kit);
  const background = resolveColor("$color.background", tokens, stage.mode);

  return (
    <div className="ms:flex ms:min-h-0 ms:flex-1 ms:flex-col ms:overflow-y-auto ms:bg-neutral-100 ms:p-6">
      <div className="ms:mb-5 ms:flex ms:flex-wrap ms:items-center ms:gap-3">
        <StageControls stage={stage} onStage={onStage} background={false} />
        <span className="ms:text-[12px] ms:text-neutral-500">
          {projectTokens ? "Project tokens" : "The kit's own tokens"}
        </span>
      </div>
      <ul className="ms:m-0 ms:grid ms:list-none ms:grid-cols-[repeat(auto-fill,minmax(300px,1fr))] ms:gap-4 ms:p-0">
        {COMPONENTS.map((definition) => {
          const note = kitNote(definition, stage.kit);
          return (
            <li
              key={definition.id}
              className="ms:relative ms:flex ms:flex-col ms:overflow-hidden ms:rounded-lg ms:border ms:border-neutral-200 ms:bg-white ms:focus-within:ring-2 ms:focus-within:ring-blue-600"
            >
              {/* Live, but out of reach: the tile's only control is its name. */}
              <div
                inert
                data-testid={`tile-${definition.id}`}
                dir={stage.rtl ? "rtl" : "ltr"}
                className="ms:pointer-events-none ms:flex ms:h-52 ms:items-center ms:justify-center ms:overflow-hidden ms:p-4"
                style={{ background, colorScheme: stage.mode }}
              >
                <MihawkThemeProvider
                  {...(projectTokens ? { tokens: projectTokens } : {})}
                  kit={stage.kit}
                  mode={stage.mode}
                  look={look}
                >
                  <div className="ms:flex ms:max-w-full ms:origin-center ms:scale-[0.8] ms:justify-center">
                    <ComponentSample id={definition.id} variant={definition.defaults} />
                  </div>
                </MihawkThemeProvider>
              </div>
              <div className="ms:flex ms:flex-col ms:gap-1 ms:border-t ms:border-neutral-200 ms:px-4 ms:py-3">
                <h3 className="ms:m-0 ms:text-[13px] ms:font-semibold ms:text-neutral-900">
                  <button
                    type="button"
                    onClick={() => onOpen(definition.id)}
                    className="ms:cursor-pointer ms:text-left ms:outline-none ms:after:absolute ms:after:inset-0"
                  >
                    {definition.name}
                  </button>
                </h3>
                <p className="ms:m-0 ms:line-clamp-2 ms:text-[12px] ms:text-neutral-500">
                  {definition.description}
                </p>
                {note && <p className="ms:m-0 ms:text-[11px] ms:text-amber-800">{note}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
