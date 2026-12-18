# Changelog

All notable changes to `@mihawksolutions/native` are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow
[Semantic Versioning](https://semver.org/).

## Unreleased

## 0.1.0

First public release.

### Added

- Base components: Button, Card, TextField, IconButton, SearchField, Checkbox, Switch, Radio and RadioGroup, Chip, Badge, Avatar, ListItem, Toast, TopBar, TabBar, Sidebar and SidebarItem, Dialog, styled from tokens and a look's overrides.
- Effects, drawn with React Native Skia on the UI thread: EdgeLight, ThinkingIndicator, MaterialSurface, LiquidGroup and LiquidItem, VoiceGlow, VoiceRing, RevealLoader, ScreenWave.
- `useMicrophoneLevel` (expo-audio) from `@mihawksolutions/native/microphone`.
- `MihawkThemeProvider` (tokens, light or dark, a look). Every effect takes `paused` and `time`
  for still frames.
- Not yet tested on a phone in this release.
