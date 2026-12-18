import { KITS } from "@mihawksolutions/core";
import { BACKGROUNDS } from "../editor/stageOptions";
import type { ComponentStage } from "./componentStage";
import { KIT_IDS } from "./componentStage";

const select =
  "ms:rounded ms:border ms:border-neutral-300 ms:bg-white ms:px-2 ms:py-1 ms:text-[12px] ms:text-neutral-800";
const label = "ms:flex ms:items-center ms:gap-1.5 ms:text-[12px] ms:text-neutral-600";

/** Kit, colour mode, background and RTL for the components screens. */
export function StageControls({
  stage,
  onStage,
  background = true,
}: {
  stage: ComponentStage;
  onStage: (stage: ComponentStage) => void;
  /** Show the background choice (the component page has a stage; the gallery doesn't). */
  background?: boolean;
}) {
  return (
    <>
      <label className={label}>
        Kit
        <select
          value={stage.kit}
          onChange={(event) =>
            onStage({ ...stage, kit: event.target.value as ComponentStage["kit"] })
          }
          className={select}
        >
          {KIT_IDS.map((id) => (
            <option key={id} value={id}>
              {KITS[id].name}
            </option>
          ))}
        </select>
      </label>
      <label className={label}>
        Mode
        <select
          value={stage.mode}
          onChange={(event) =>
            onStage({ ...stage, mode: event.target.value as ComponentStage["mode"] })
          }
          className={select}
        >
          <option value="light">light</option>
          <option value="dark">dark</option>
        </select>
      </label>
      {background && (
        <label className={label}>
          Background
          <select
            value={stage.background}
            onChange={(event) =>
              onStage({
                ...stage,
                background: event.target.value as ComponentStage["background"],
              })
            }
            className={select}
          >
            {BACKGROUNDS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className={label}>
        <input
          type="checkbox"
          checked={stage.rtl}
          onChange={(event) => onStage({ ...stage, rtl: event.target.checked })}
          className="ms:accent-blue-600"
        />
        RTL
      </label>
    </>
  );
}
