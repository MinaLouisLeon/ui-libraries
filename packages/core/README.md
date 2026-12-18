# @mihawksolutions/core

The core of Mihawk UI: pure TypeScript, no UI. It describes every effect and base component
once; `@mihawksolutions/react` (web) and `@mihawksolutions/native` (React Native) draw them.
Install it on its own to check look files, for example on a server or in a build step.

```sh
npm install @mihawksolutions/core
```

```ts
import { builtInEffects, createRegistry, validateLook } from "@mihawksolutions/core";

const result = validateLook(lookFile, createRegistry(builtInEffects));
if (!result.ok) console.error(result.issues); // each issue has the exact path in the file
```

- `defineEffect`: describe an effect once (id, kind, platforms, states and settings as a zod
  shape, each with a default). `builtInEffects` lists the eight that ship.
- `createRegistry`: the set of effects a look is checked against.
- `validateLook`: checks a look file (the Mihawk Studio output) and fills in default settings.
- `resolveParams`: turns component props into complete settings.

Token references use the same names as mihawk-design (`$color.primary`, `$radius.md`, …).
Its only dependency is `zod`.

Licence: Apache-2.0.
