import type { Tokens } from "@mihawksolutions/core";
import { resolveColor } from "@mihawksolutions/core";
import type { CSSProperties, ReactNode } from "react";
import type { StageOptions } from "./stageOptions";
import { WIDTHS } from "./stageOptions";

function backgroundStyle(options: StageOptions, color: (name: string) => string): CSSProperties {
  const base = color("background");
  switch (options.background) {
    case "plain":
      return { background: base };
    case "grid": {
      const line = color("border");
      return {
        backgroundColor: base,
        backgroundImage: `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px)`,
        backgroundSize: "24px 24px",
      };
    }
    case "busy":
      // Strong colours and shapes, to see how see-through effects (glass) hold up.
      return {
        backgroundColor: base,
        backgroundImage: [
          "radial-gradient(circle at 20% 30%, #F97316 0 60px, transparent 61px)",
          "radial-gradient(circle at 75% 65%, #22D3EE 0 90px, transparent 91px)",
          "radial-gradient(circle at 55% 20%, #A855F7 0 40px, transparent 41px)",
          "repeating-linear-gradient(135deg, transparent 0 18px, rgba(127,127,127,.18) 18px 20px)",
        ].join(","),
      };
  }
}

/** The effect placed on sample content, to judge it in context as well as alone. */
function Placement({
  placement,
  color,
  children,
}: {
  placement: StageOptions["placement"];
  color: (name: string) => string;
  children: ReactNode;
}) {
  if (placement === "alone") return children;
  const text: CSSProperties = { color: color("text"), font: "600 16px/1.3 system-ui, sans-serif" };
  const muted: CSSProperties = {
    color: color("textMuted"),
    font: "400 13px/1.5 system-ui, sans-serif",
  };
  const panel: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: 14,
    width: 340,
    maxWidth: "100%",
    padding: 22,
    borderRadius: 10,
    background: color("surface"),
    border: `1px solid ${color("border")}`,
  };
  if (placement === "card") {
    return (
      <div data-placement="card" style={panel}>
        <div style={text}>Weekly summary</div>
        <div style={muted}>Your assistant read 14 new messages and drafted three replies.</div>
        <div style={{ display: "flex", justifyContent: "center", padding: "8px 0" }}>
          {children}
        </div>
        <div style={muted}>Updated a minute ago</div>
      </div>
    );
  }
  const field: CSSProperties = {
    height: 36,
    borderRadius: 6,
    border: `1px solid ${color("border")}`,
    background: color("background"),
  };
  return (
    <div data-placement="form" style={panel}>
      <div style={text}>Contact us</div>
      <div style={muted}>Email</div>
      <div style={field} />
      <div style={muted}>Message</div>
      <div style={{ ...field, height: 64 }} />
      <div style={{ display: "flex", justifyContent: "center" }}>{children}</div>
    </div>
  );
}

export function Stage({
  options,
  tokens,
  children,
}: {
  options: StageOptions;
  tokens: Tokens;
  children: ReactNode;
}) {
  const color = (name: string) => resolveColor(`$color.${name}`, tokens, options.mode);
  const width = WIDTHS[options.width];
  return (
    <div className="ms:flex ms:min-h-0 ms:flex-1 ms:items-stretch ms:justify-center ms:overflow-auto ms:bg-neutral-200 ms:p-4">
      <div
        data-testid="stage"
        data-mode={options.mode}
        dir={options.rtl ? "rtl" : "ltr"}
        className="ms:flex ms:items-center ms:justify-center ms:rounded-lg ms:p-10"
        style={{
          ...backgroundStyle(options, color),
          width: width ?? "100%",
          maxWidth: "100%",
          colorScheme: options.mode,
        }}
      >
        <Placement placement={options.placement} color={color}>
          {children}
        </Placement>
      </div>
    </div>
  );
}
