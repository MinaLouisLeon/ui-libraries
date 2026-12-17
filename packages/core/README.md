# @mihawksolutions/core

The core of Mihawk UI: pure TypeScript, no UI.

- `defineEffect`: describe an effect once (ID, kind, platforms, states and settings as a zod
  shape, each with a default). The React and React Native packages implement that description.
- `createRegistry`: the set of effects a look is checked against.
- `validateLook`: checks a look file (the Mihawk Studio output) and fills in default settings.
  Errors carry the exact path in the file.
- `resolveParams`: turns component props into complete settings.

Token references use the same names as mihawk-design (`$color.primary`, `$radius.md`, …).

Licence: Apache-2.0.
