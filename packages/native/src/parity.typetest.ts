// Fails typecheck when a component stops accepting every setting of its effect definition.
// Not exported; checked by `bun run typecheck`.
import type {
  ImplementsEffect,
  edgeLight,
  materialSurface,
  thinkingIndicator,
} from "@mihawksolutions/core";
import type { ComponentProps } from "react";
import type { EdgeLight } from "./EdgeLight";
import type { MaterialSurface } from "./MaterialSurface";
import type { ThinkingIndicator } from "./ThinkingIndicator";

type Assert<T extends true> = T;

export type Parity = [
  Assert<ImplementsEffect<typeof edgeLight, ComponentProps<typeof EdgeLight>>>,
  Assert<ImplementsEffect<typeof thinkingIndicator, ComponentProps<typeof ThinkingIndicator>>>,
  Assert<ImplementsEffect<typeof materialSurface, ComponentProps<typeof MaterialSurface>>>,
];
