import type { AvatarOptions } from "@mihawksolutions/core";
import { avatar, avatarVariant, resolveComponent } from "@mihawksolutions/core";
import type { HTMLAttributes } from "react";
import { useState } from "react";
import { partCss } from "./partStyle";
import { useMihawkTheme } from "./theme";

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
  const { tokens, mode, kit } = useMihawkTheme();
  const parts = resolveComponent(avatar, avatarVariant({ size }), tokens, mode, kit);
  const [failed, setFailed] = useState<string | undefined>(undefined);
  const showImage = image !== undefined && failed !== image;

  return (
    <span
      {...rest}
      role="img"
      aria-label={label ?? initials}
      data-mihawk-component="avatar"
      style={{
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
    </span>
  );
}
