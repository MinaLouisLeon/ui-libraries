import type { AvatarOptions } from "@mihawksolutions/core";
import { avatar, avatarVariant } from "@mihawksolutions/core";
import type { HTMLAttributes } from "react";
import { useState } from "react";
import { partCss } from "./partStyle";
import { useComponentEffects } from "./useComponentEffects";
import { useComponentParts } from "./useComponentParts";

export type AvatarProps = AvatarOptions &
  HTMLAttributes<HTMLSpanElement> & {
    /** Shown when there is no picture, or it fails to load. */
    initials: string;
    /** The picture's URL. */
    image?: string;
    /** Who it is, for screen readers. Default: the initials. */
    label?: string;
  };

/**
 * mihawk-design kit's Avatar: a round picture covering the initials, which show when there is
 * no picture or it fails to load. Screen readers hear it as one image named by `label`.
 */
export function Avatar({ size, initials, image, label, style, ...rest }: AvatarProps) {
  const variantValues = avatarVariant({ size });
  const parts = useComponentParts(avatar, variantValues);
  const effects = useComponentEffects(avatar, variantValues, parts);
  const [failed, setFailed] = useState<string | undefined>(undefined);
  const showImage = image !== undefined && failed !== image;

  return (
    <span
      {...rest}
      role="img"
      aria-label={label ?? initials}
      data-mihawk-component="avatar"
      style={{
        ...effects.hostStyle,
        position: "relative",
        boxSizing: "border-box",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        overflow: "hidden",
        userSelect: "none",
        ...partCss(parts.root),
        ...style,
      }}
    >
      <span aria-hidden style={partCss(parts.initials)}>
        {initials}
      </span>
      {showImage && (
        <img
          src={image}
          alt=""
          onError={() => setFailed(image)}
          style={{
            position: "absolute",
            top: parts.image.y ?? 0,
            insetInlineStart: parts.image.x ?? 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      )}
      {effects.layers}
    </span>
  );
}
