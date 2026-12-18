# @mihawksolutions/react

Mihawk UI for React on the web: base components styled from design tokens, and animated
effects (edge light, thinking indicator, material surface, liquid group, voice glow and ring,
reveal loader, screen wave). Every component takes the same settings as its React Native
version in `@mihawksolutions/native`.

```sh
npm install @mihawksolutions/react
```

Peer dependencies: `react` and `react-dom` 19.3+.

```tsx
import { Button, EdgeLight, MihawkThemeProvider, RevealLoader } from "@mihawksolutions/react";

export function App({ photo, loaded, onLoad }) {
  return (
    <MihawkThemeProvider mode="light">
      <EdgeLight mode="breathe" radius={12}>
        <Button label="Ask anything" />
      </EdgeLight>
      <RevealLoader state={loaded ? "revealed" : "loading"} pattern="noise">
        <img src={photo} width={320} height={200} onLoad={onLoad} alt="" />
      </RevealLoader>
    </MihawkThemeProvider>
  );
}
```

- `MihawkThemeProvider` takes `tokens`, `mode` and a `look` (a Mihawk Studio look file);
  `MihawkMotionProvider` sets a time scale and reduced motion.
- Every effect takes `paused` and `time` (a still frame, for screenshots) and follows the
  user's reduced-motion setting.
- `useMicrophoneLevel()` gives the voice effects a live level; call `start()` from a click.

Licence: Apache-2.0.
