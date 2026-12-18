// Fails typecheck when a look's part fields stop fitting the components' own part styles.
// Not exported from the package; checked by `bun run typecheck`.
import type { Loose, PartLook, PartStyle } from "../index";

type Assert<T extends true> = T;

export type LookTypes = [Assert<PartLook extends Loose<PartStyle> ? true : false>];
