// Fails typecheck when a component stops accepting every setting of its effect definition.
// Not exported; checked by `bun run typecheck`.
import type { ImplementsEffect, edgeLight } from "@mihawksolutions/core";
import type { ComponentProps } from "react";
import type { EdgeLight } from "./EdgeLight";

type Assert<T extends true> = T;

export type Parity = [Assert<ImplementsEffect<typeof edgeLight, ComponentProps<typeof EdgeLight>>>];
