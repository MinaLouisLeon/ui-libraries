import { PREVIEWS } from "./registry";
import type { PreviewProps } from "./samples";

export function EffectPreview({ effectId, ...props }: PreviewProps & { effectId: string }) {
  const Render = PREVIEWS[effectId];
  if (!Render) {
    return (
      <div role="note" className="ms:text-sm ms:opacity-60">
        No web preview for “{effectId}” yet
      </div>
    );
  }
  return <Render {...props} />;
}
