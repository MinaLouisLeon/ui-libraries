# Changelog

All notable changes to `@mihawksolutions/core` are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow
[Semantic Versioning](https://semver.org/).

## Unreleased

## 0.1.0

First public release.

### Added

- `defineEffect`, `createRegistry`, `resolveParams` and the `ImplementsEffect` /
  `ImplementsOptions` parity types.
- Eight effect definitions (`builtInEffects`): Edge light, Thinking indicator, Material surface,
  Liquid group, Voice glow, Voice ring, Reveal loader and Screen wave, with the frame functions
  both platforms draw from (marked `"worklet"` for the React Native UI thread).
- Run-time inputs: `level` (`LevelProps`, voice effects) and `point` (`PointProps`, Screen wave).
- Sound level helpers: `samplesToDb`, `levelFromDb`, `respondToLevel`, `followLevel`,
  `simulatedLevel`.
- The 18 base components of mihawk-design's kits (`COMPONENTS`, `defineComponent`), with the
  iOS, Material 3 and Desktop kits and their tokens.
- Look files, format 2: `validateLook` (with exact error paths), migration from format 1,
  component overrides with `when`, and effects on components.
- Design tokens (`DEFAULT_TOKENS`) and colour helpers.
