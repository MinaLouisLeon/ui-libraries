# Mihawk UI

Animated, token-driven UI components for React and React Native, and **Mihawk Studio**, the web
app for deciding how they look. Plan: [`docs/plans/00-concept.md`](docs/plans/00-concept.md).

| Path                  | What                                                                               |
| --------------------- | ---------------------------------------------------------------------------------- |
| `packages/core`       | `@mihawksolutions/core`: definitions, settings schemas, look file format (pure TS) |
| `packages/react`      | `@mihawksolutions/react`: web components                                           |
| `packages/native`     | `@mihawksolutions/native`: React Native components (Skia + Reanimated)             |
| `apps/studio`         | Mihawk Studio (web app, port 1430)                                                 |
| `apps/native-preview` | Expo app to try native components (outside the Bun workspace, own install)         |

## Develop

Requirements: [Bun](https://bun.sh) 1.4+.

```sh
bun install
bun run dev          # Mihawk Studio at http://localhost:1430
bun run lint && bun run typecheck && bun run format:check && bun run test
```

Bun doesn't install peer dependencies here (`bunfig.toml`): React Native, Skia and Reanimated come
from the app that uses the library.

Licence: [Apache-2.0](LICENSE).
