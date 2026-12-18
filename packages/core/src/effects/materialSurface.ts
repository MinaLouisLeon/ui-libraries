import { z } from "zod";
import { parseHex } from "../color";
import { defineEffect } from "../effect";
import { ColorRef, Radius } from "../primitives";

export const MATERIALS = ["metal", "glass", "frosted", "holo"] as const;
export type Material = (typeof MATERIALS)[number];

/**
 * Material surface: a surface behind a button, badge or card that looks like a material and
 * catches the light (concept §3.2). The light follows the pointer on web and the phone's tilt on
 * native, and drifts slowly on its own.
 *
 * Glass and frosted are self-contained looks (tinted, translucent, lit edges): they don't blur
 * what is behind them, so web, native and screenshots all match.
 */
export const materialSurface = defineEffect({
  id: "material-surface",
  name: "Material surface",
  description:
    "A surface behind any element that looks like a material and catches the light: brushed metal, glass, frosted glass or holographic film. The light follows the pointer (web) or the phone's tilt (native).",
  kind: "wrapper",
  onComponents: true,
  platforms: ["web", "native"],
  params: {
    material: z.enum(MATERIALS).default("metal").describe("Which material."),
    tint: ColorRef.default("$color.primary").describe("Colour mixed into the material."),
    tintAmount: z.number().min(0).max(1).default(0.12).describe("How much tint, from 0 to 1."),
    reflection: z
      .number()
      .min(0)
      .max(1)
      .default(0.75)
      .describe("Strength of highlights and the lit edge, from 0 to 1."),
    response: z
      .number()
      .min(0)
      .max(1)
      .default(0.6)
      .describe("How much the pointer or tilt moves the light, from 0 (not at all) to 1."),
    speed: z
      .number()
      .min(0)
      .max(4)
      .default(0.4)
      .describe("Speed of the light's slow drift (and the holographic shimmer). 0 holds still."),
    radius: Radius.default("$radius.md").describe(
      "Corner radius; match the wrapped element's own radius.",
    ),
    rim: z.number().min(0).max(4).default(1).describe("Width of the lit edge in pixels."),
  },
});

export type MaterialSurfaceParams = (typeof materialSurface)["defaults"];
export type LightDirection = { x: number; y: number };

function clamp1(v: number): number {
  "worklet";
  return Math.min(1, Math.max(-1, v));
}

/**
 * Where the light comes from (−1 to 1 on each axis; y down) at `timeMs`.
 * `input` is the pointer or tilt in the same range, or null when there is none.
 * With `reducedMotion` the light doesn't drift on its own (it still follows input).
 */
export function materialLight(
  params: Pick<MaterialSurfaceParams, "response" | "speed">,
  timeMs: number,
  input: LightDirection | null,
  reducedMotion: boolean,
): LightDirection {
  "worklet";
  const phase = reducedMotion ? 0 : (timeMs / 1000) * params.speed * 0.8;
  const idle = { x: 0.35 * Math.sin(phase), y: -0.3 + 0.15 * Math.cos(phase * 1.3) };
  if (!input) return idle;
  const k = params.response;
  return {
    x: clamp1(idle.x * (1 - k) + clamp1(input.x) * k),
    y: clamp1(idle.y * (1 - k) + clamp1(input.y) * k),
  };
}

/** Moves `current` towards `target`, smoothing over about `ms` milliseconds (frame-rate independent). */
export function approachLight(
  current: LightDirection,
  target: LightDirection,
  deltaMs: number,
  ms = 140,
): LightDirection {
  "worklet";
  const k = 1 - Math.exp(-Math.max(0, deltaMs) / ms);
  return { x: current.x + (target.x - current.x) * k, y: current.y + (target.y - current.y) * k };
}

/** Phone tilt (pitch and roll in radians, from a rotation sensor) → light direction. */
export function tiltToLight(pitch: number, roll: number): LightDirection {
  "worklet";
  // About 35° of tilt moves the light all the way to an edge.
  const range = 0.6;
  return { x: clamp1(roll / range), y: clamp1(-pitch / range) };
}

/** The shader's uniforms, in order, with their sizes. Both shaders declare exactly these. */
export const MATERIAL_UNIFORMS = [
  { name: "u_size", size: 2 },
  { name: "u_ratio", size: 1 },
  { name: "u_radius", size: 1 },
  { name: "u_rim", size: 1 },
  { name: "u_time", size: 1 },
  { name: "u_light", size: 2 },
  { name: "u_tint", size: 3 },
  { name: "u_tintAmount", size: 1 },
  { name: "u_reflection", size: 1 },
  { name: "u_material", size: 1 },
] as const;

export type MaterialUniformName = (typeof MATERIAL_UNIFORMS)[number]["name"];
export type MaterialUniforms = Record<MaterialUniformName, number | number[]>;

/** Uniform values for one frame. `width`/`height`/`radius` in CSS px (web) or dp (native). */
export function materialUniforms(
  params: Pick<MaterialSurfaceParams, "material" | "tintAmount" | "reflection" | "rim">,
  frame: {
    width: number;
    height: number;
    pixelRatio: number;
    radius: number;
    timeMs: number;
    light: LightDirection;
    tint: string;
  },
): MaterialUniforms {
  "worklet";
  const rgba = parseHex(frame.tint) ?? [128, 128, 128, 1];
  return {
    u_size: [frame.width, frame.height],
    u_ratio: frame.pixelRatio,
    u_radius: frame.radius,
    u_rim: params.rim,
    u_time: frame.timeMs / 1000,
    u_light: [frame.light.x, frame.light.y],
    u_tint: [rgba[0] / 255, rgba[1] / 255, rgba[2] / 255],
    u_tintAmount: params.tintAmount,
    u_reflection: params.reflection,
    u_material: MATERIALS.indexOf(params.material),
  };
}

// ---------------------------------------------------------------------------------------------
// Shaders. One shading function in the subset of GLSL that both WebGL (GLSL ES 3.00) and Skia
// (SkSL) accept, plus a small entry point per platform. Output is premultiplied alpha.
// Coordinates: CSS px / dp, origin top-left, y down (the GLSL entry point flips gl_FragCoord).
// ---------------------------------------------------------------------------------------------

const UNIFORMS = MATERIAL_UNIFORMS.map(
  (u) => `uniform ${u.size === 1 ? "float" : `vec${u.size}`} ${u.name};`,
).join("\n");

const SHADE = /* glsl */ `
float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

// Square without pow(): pow() is undefined for negative numbers in GLSL and SkSL.
float sq(float x) {
  return x * x;
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

vec3 hue(float h) {
  return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
}

vec4 shade(vec2 px) {
  vec2 hs = u_size * 0.5;
  vec2 p = px - hs;
  float r = min(u_radius, min(hs.x, hs.y));
  float d = sdRoundBox(p, hs, r);
  float coverage = clamp(0.5 - d * u_ratio, 0.0, 1.0);
  if (coverage <= 0.0) {
    return vec4(0.0);
  }
  vec2 uv = px / u_size;
  vec2 n = p / hs;
  vec2 L = u_light;
  float rim = 1.0 - smoothstep(0.0, 1.0, -d / max(u_rim * 1.5, 0.5));
  float depth = clamp(-d / min(hs.x, hs.y), 0.0, 1.0);
  vec3 col = vec3(0.0);
  float alpha = 1.0;

  if (u_material < 0.5) {
    // Brushed metal: horizontal bands of reflected sky and ground, fine brush lines,
    // and a diagonal highlight that slides with the light.
    float y = uv.y + L.y * 0.25;
    float env = 0.56 + 0.22 * sin(y * 6.2831 + 1.2) + 0.1 * sin(y * 14.45 + 0.4 + L.x);
    float brushed = (hash(vec2(floor(px.y * u_ratio), 3.0)) - 0.5) * 0.07;
    float band = exp(-sq((uv.x - (0.5 + L.x * 0.45)) * 3.0 - (uv.y - 0.5) * 1.2) * 4.0);
    vec3 base = vec3(env + brushed);
    col = mix(base, base * u_tint * 1.7, u_tintAmount) + band * u_reflection * 0.5;
    col += rim * 0.3 * u_reflection;
    alpha = 1.0;
  } else if (u_material < 1.5) {
    // Glass: almost clear, brighter towards the edges, with a thin streak of light.
    float fresnel = pow(1.0 - depth, 3.0);
    float streak = exp(-sq(n.x * 0.8 + n.y * 0.6 - L.x * 0.8 + 0.2) * 18.0);
    col = mix(vec3(1.0), u_tint, 0.35 + u_tintAmount * 0.5);
    col = mix(col, vec3(1.0), clamp(streak * u_reflection + rim * 0.6, 0.0, 1.0));
    alpha = clamp(0.1 + 0.25 * fresnel + streak * 0.45 * u_reflection + rim * 0.5, 0.0, 1.0);
  } else if (u_material < 2.5) {
    // Frosted: milky and grainy, with a soft glow where the light is.
    float grain = (hash(floor(px * u_ratio)) - 0.5) * 0.05;
    vec2 toLight = n - L * 0.8;
    float blob = exp(-dot(toLight, toLight) * 1.6);
    col = mix(vec3(0.97), u_tint, 0.15 + u_tintAmount * 0.6) + grain + blob * 0.12 * u_reflection;
    alpha = clamp(0.62 + blob * 0.12 + rim * 0.25, 0.0, 1.0);
  } else {
    // Holographic film: pastel rainbow that shifts with the light and slowly over time.
    float h = dot(n, vec2(0.6, 0.8)) * 0.35 + L.x * 0.35 + L.y * 0.15 + u_time * 0.05;
    vec3 pastel = mix(vec3(1.0), hue(fract(h)), 0.45);
    float sheen = exp(-sq(dot(n - L * 0.7, vec2(0.857, -0.514))) * 6.0);
    col = mix(pastel, u_tint, u_tintAmount * 0.5) + sheen * 0.25 * u_reflection + rim * 0.2;
    alpha = 1.0;
  }

  col = clamp(col, 0.0, 1.0);
  float a = alpha * coverage;
  return vec4(col * a, a);
}
`;

/** WebGL2 fragment shader (GLSL ES 3.00). Pair it with MATERIAL_VERTEX_GLSL. */
export const MATERIAL_FRAGMENT_GLSL = `#version 300 es
precision highp float;
${UNIFORMS}
${SHADE}
out vec4 outColor;
void main() {
  vec2 px = vec2(gl_FragCoord.x, u_size.y * u_ratio - gl_FragCoord.y) / u_ratio;
  outColor = shade(px);
}
`;

/** WebGL2 vertex shader: a full-screen triangle, no buffers needed. */
export const MATERIAL_VERTEX_GLSL = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

/** Skia runtime shader (SkSL), for React Native Skia's RuntimeEffect. */
export const MATERIAL_SKSL = `${UNIFORMS}
${SHADE}
half4 main(vec2 fragCoord) {
  return half4(shade(fragCoord));
}
`;
