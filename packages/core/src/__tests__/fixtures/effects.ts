import { z } from "zod";
import { ColorOrGradient, createRegistry, defineEffect } from "../../index";

/** Test-only effects. The real effects arrive in step 2. */
export const testGlow = defineEffect({
  id: "test-glow",
  name: "Test glow",
  description: "A glow around the edge, for tests.",
  kind: "wrapper",
  onComponents: true,
  platforms: ["web", "native"],
  params: {
    mode: z.enum(["travel", "breathe", "focus"]).default("travel"),
    color: ColorOrGradient.default("$color.primary"),
    speed: z.number().min(0).max(4).default(1),
  },
});

export const testSpinner = defineEffect({
  id: "test-spinner",
  name: "Test spinner",
  description: "A standalone animated mark with states, for tests.",
  kind: "standalone",
  platforms: ["web"],
  states: ["idle", "thinking", "done"],
  params: {
    state: z.enum(["idle", "thinking", "done"]).default("idle"),
    size: z.number().int().min(8).max(256).default(32),
    speed: z.number().min(0).max(4).default(1),
  },
});

export const registry = createRegistry([testGlow, testSpinner]);
