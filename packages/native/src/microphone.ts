// The microphone hook, apart from the main entry because it needs expo-audio (an optional peer
// dependency): `import { useMicrophoneLevel } from "@mihawksolutions/native/microphone"`.
export { useMicrophoneLevel } from "./useMicrophoneLevel";
export type {
  MicrophoneLevel,
  MicrophoneLevelOptions,
  MicrophoneStatus,
} from "./useMicrophoneLevel";
