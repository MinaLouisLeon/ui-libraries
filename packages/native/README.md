# @mihawksolutions/native

Mihawk UI for React Native, drawn with React Native Skia and animated with Reanimated on the
UI thread. Components take the same settings as the web versions in `@mihawksolutions/react`.

```sh
npx expo install @mihawksolutions/native @shopify/react-native-skia react-native-reanimated react-native-worklets
```

Peer dependencies: `react` 19.3+, `react-native` 0.88+, `@shopify/react-native-skia` 2.14+,
`react-native-reanimated` 4.7+ and `react-native-worklets` 0.13+. Reanimated's Babel plugin
must be set up (Expo's default Babel preset does this): it compiles the effects' worklets,
including those inside this package.

```tsx
import { Button, EdgeLight, MihawkThemeProvider, ThinkingIndicator } from "@mihawksolutions/native";

export function Screen() {
  return (
    <MihawkThemeProvider mode="dark">
      <EdgeLight radius={12} trigger="press" mode="focus">
        <Button label="Send" />
      </EdgeLight>
      <ThinkingIndicator state="thinking" size={40} />
    </MihawkThemeProvider>
  );
}
```

**Microphone (optional).** The voice effects take a `level`. For the phone's microphone, install
`expo-audio` (with its config plugin) and import the hook from its own entry, so apps without
expo-audio are not affected:

```tsx
import { useMicrophoneLevel } from "@mihawksolutions/native/microphone";
```

Licence: Apache-2.0.
