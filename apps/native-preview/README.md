# Mihawk UI native preview

A small Expo app for trying `@mihawksolutions/native` components on a real phone.

It is **not** part of the Bun workspace: Expo pins an exact React version (19.3.0 for Expo 58),
while the workspace uses `^19.3.1` like mihawk-design. Keeping this app separate means it has its
own install, so there is only one React in each place. `metro.config.js` loads the library
packages straight from `../../packages`.

```sh
cd apps/native-preview
bun install
bun run start      # then open in Expo Go or a development build
```

Skia and Reanimated need a development build (`bunx expo run:android` / `run:ios`) rather than
Expo Go if the Expo Go version doesn't match.
