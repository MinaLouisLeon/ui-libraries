import type { LookFile } from "@mihawksolutions/core";
import {
  LOOK_VERSION,
  MATERIALS,
  REVEAL_PATTERNS,
  THINKING_STATES,
  VOICE_RING_STATES,
  simulatedLevel,
} from "@mihawksolutions/core";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Chip,
  Dialog,
  EdgeLight,
  IconButton,
  LiquidGroup,
  ListItem,
  LiquidItem,
  MaterialSurface,
  MihawkThemeProvider,
  Radio,
  RadioGroup,
  RevealLoader,
  ScreenWave,
  SearchField,
  Sidebar,
  SidebarItem,
  Switch,
  TabBar,
  TextField,
  ThinkingIndicator,
  Toast,
  TopBar,
  VoiceGlow,
  VoiceRing,
} from "@mihawksolutions/native";
import { useMicrophoneLevel } from "@mihawksolutions/native/microphone";
import { useEffect, useState } from "react";
import { Image, Platform, ScrollView, StyleSheet, Text, View, useColorScheme } from "react-native";

/** A two-tone 8 × 8 picture for the avatar demo (built in: the preview loads nothing online). */
const PICTURE =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAGElEQVR4nGM45MiDFTFQUeLvrhKsiIoSAJCXZ0EGKesnAAAAAElFTkSuQmCC";

/** Opens and closes a small menu so the blobs can be seen melting apart and back. */
function LiquidDemo() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => setOpen((o) => !o), 1800);
    return () => clearInterval(timer);
  }, []);
  return (
    <LiquidGroup state={open ? "open" : "closed"} width={260} height={220}>
      {[-1, 0, 1].map((i) => (
        <LiquidItem key={i} x={i * 76} y={-60} closedY={40} width={60} height={60} radius={30}>
          <Text style={styles.cardText}>{i + 2}</Text>
        </LiquidItem>
      ))}
      <LiquidItem x={0} y={40} closedY={40} width={72} height={72} radius={36}>
        <Text style={styles.cardText}>+</Text>
      </LiquidItem>
    </LiquidGroup>
  );
}

/**
 * The base components in every kind and state, on the page's dark background, in the
 * mihawk-design kit for this phone (iOS or Material).
 */
function BaseDemo() {
  const [email, setEmail] = useState("");
  const [tab, setTab] = useState(0);
  const [page, setPage] = useState(0);
  const [asking, setAsking] = useState(false);
  const invalid = email !== "" && !email.includes("@");
  return (
    <MihawkThemeProvider mode="dark" kit={Platform.OS === "ios" ? "ios" : "material"}>
      <View style={styles.base}>
        {(["md", "sm"] as const).map((size) => (
          <View key={size} style={styles.wrap}>
            {(["primary", "secondary", "ghost", "danger"] as const).map((kind) => (
              <Button key={kind} kind={kind} size={size} label={kind} />
            ))}
            <Button size={size} label="disabled" disabled />
          </View>
        ))}
        <Card>
          <Text style={styles.cardText}>Raised card</Text>
        </Card>
        <Card variant="outlined">
          <Text style={styles.cardText}>Outlined card</Text>
        </Card>
        <TextField
          label="Email"
          placeholder="you@example.com"
          helper="We never share it."
          value={email}
          onChangeText={setEmail}
          {...(invalid ? { error: "Enter a valid email." } : {})}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TextField label="Disabled" value="Can't change this" disabled />
        <SearchField />
        <View style={styles.wrap}>
          <IconButton label="Add" />
          <IconButton label="Add" kind="filled" />
          <IconButton label="Add" kind="filled" disabled />
          <Chip label="Chip" />
          <Chip label="Selected" defaultSelected />
          <Chip label="Disabled" disabled />
        </View>
        <View style={styles.wrap}>
          <Checkbox label="Remember me" />
          <Checkbox label="On" defaultChecked />
          <Checkbox label="Disabled" disabled />
        </View>
        <RadioGroup label="Size" defaultValue="m" style={styles.wrap}>
          <Radio value="s" label="Small" />
          <Radio value="m" label="Medium" />
          <Radio value="l" label="Large" disabled />
        </RadioGroup>
        <Switch label="Wi-Fi" defaultChecked />
        <Switch label="Bluetooth" />
        <Switch label="Disabled" disabled />
        <View style={styles.wrap}>
          <Badge label="New" />
          <Badge label="Primary" tone="primary" />
          <Badge label="Success" tone="success" />
          <Badge label="Danger" tone="danger" />
        </View>
        <View style={[styles.wrap, { alignItems: "center" }]}>
          <Avatar initials="AB" size="sm" />
          <Avatar initials="MS" />
          <Avatar initials="LG" size="lg" />
          <Avatar initials="IM" image={PICTURE} label="Photo" />
        </View>
        <View>
          <ListItem title="Profile" subtitle="Name, photo and email" onPress={() => {}} />
          <ListItem title="Plain row" subtitle="No action" />
          <ListItem title="Disabled" onPress={() => {}} disabled />
        </View>
        <Toast message="Saved" />
        <Toast message="Uploaded" tone="success" />
        <Toast message="Upload failed" tone="error" />
        <TopBar title="Inbox" onBack={() => {}} onMore={() => setAsking(true)} />
        <TabBar
          tabs={[{ label: "Home" }, { label: "Explore" }, { label: "Profile" }]}
          active={tab}
          onChange={setTab}
        />
        <View style={{ height: 160 }}>
          <Sidebar title="Mihawk">
            {["Files", "Shared"].map((label, index) => (
              <SidebarItem
                key={label}
                label={label}
                active={page === index}
                onPress={() => setPage(index)}
              />
            ))}
          </Sidebar>
        </View>
        <Button label="Open dialog" onPress={() => setAsking(true)} />
        <Dialog
          open={asking}
          title="Delete file?"
          message="This can't be undone."
          confirmLabel="Delete"
          onConfirm={() => setAsking(false)}
          onCancel={() => setAsking(false)}
        />
      </View>
    </MihawkThemeProvider>
  );
}

const EFFECTS_LOOK: LookFile = {
  lookVersion: LOOK_VERSION,
  name: "Effects",
  components: {
    button: {
      overrides: [
        { when: { kind: "primary" }, effects: [{ effect: "edge-light", params: { glow: 8 } }] },
        {
          when: { kind: "secondary" },
          effects: [{ effect: "material-surface", params: { material: "holo" } }],
        },
        {
          when: { kind: "ghost" },
          effects: [{ effect: "edge-light", params: { trigger: "press" } }],
        },
      ],
    },
    "text-field": {
      overrides: [{ effects: [{ effect: "edge-light", params: { mode: "breathe" } }] }],
    },
    card: {
      overrides: [{ effects: [{ effect: "material-surface", params: { material: "frosted" } }] }],
    },
  },
};

/** A look that puts effects on base components: they take each component's own corners. */
function LookEffectsDemo() {
  return (
    <MihawkThemeProvider look={EFFECTS_LOOK} kit={Platform.OS === "ios" ? "ios" : "material"}>
      <View style={styles.base}>
        <View style={styles.wrap}>
          <Button label="Edge light" />
          <Button kind="secondary" label="Holo surface" />
          <Button kind="ghost" label="Lit while pressed" />
        </View>
        <TextField label="Breathing field" />
        <Card>
          <Text>Frosted card</Text>
        </Card>
      </View>
    </MihawkThemeProvider>
  );
}

/** Steps through every state so the morphs can be seen. */
function ThinkingDemo() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % THINKING_STATES.length), 2200);
    return () => clearInterval(timer);
  }, []);
  const state = THINKING_STATES[index] ?? "thinking";
  return (
    <View style={styles.row}>
      <ThinkingIndicator state={state} size={56} />
      <Text style={styles.cardText}>{state}</Text>
    </View>
  );
}

/** A made-up voice, read every frame on the JS thread (a plain getter, not a shared value). */
const SIMULATED = { get: () => simulatedLevel(Date.now()) };

/** Voice glow and ring on a made-up voice, or on the phone's microphone. */
function VoiceDemo() {
  const microphone = useMicrophoneLevel();
  const live = microphone.status === "on";
  const level = live ? microphone.level : SIMULATED;
  return (
    <View style={styles.voice}>
      <VoiceGlow level={level} radius={12}>
        <DemoCard label={live ? "microphone" : "made-up voice"} />
      </VoiceGlow>
      <View style={styles.row}>
        {VOICE_RING_STATES.map((state) => (
          <VoiceRing key={state} state={state} level={level} size={56} />
        ))}
      </View>
      <Button
        label={live ? "Stop microphone" : "Use microphone"}
        onPress={() => (live ? microphone.stop() : void microphone.start())}
      />
      {microphone.error !== undefined && <Text style={styles.cardText}>{microphone.error}</Text>}
    </View>
  );
}

/** Each pattern loads and reveals in turn, over a picture built into the app. */
function RevealDemo() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => setLoaded((value) => !value), 2600);
    return () => clearInterval(timer);
  }, []);
  return (
    <View style={styles.row}>
      {REVEAL_PATTERNS.map((pattern) => (
        <RevealLoader
          key={pattern}
          pattern={pattern}
          state={loaded ? "revealed" : "loading"}
          radius={10}
        >
          <Image source={{ uri: PICTURE }} style={styles.picture} />
        </RevealLoader>
      ))}
    </View>
  );
}

/** Two screens: "Next" spreads the wave from the button, "Back" closes it in on the button. */
function WaveDemo() {
  const [step, setStep] = useState(0);
  const [back, setBack] = useState(false);
  const go = (next: number) => {
    setBack(next < step);
    setStep(next);
  };
  return (
    <ScreenWave screen={step} direction={back ? "back" : "forward"} style={styles.waveArea}>
      <View style={[styles.waveScreen, step === 1 && styles.waveScreenTwo]}>
        <Text style={styles.cardText}>{step === 0 ? "Inbox" : "Message"}</Text>
        <Button label={step === 0 ? "Open" : "Back"} onPress={() => go(step === 0 ? 1 : 0)} />
      </View>
    </ScreenWave>
  );
}

function DemoCard({ label }: { label: string }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardText}>{label}</Text>
    </View>
  );
}

// One section per @mihawksolutions/native component.
export default function App() {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <MihawkThemeProvider mode={scheme}>
      <ScrollView contentContainerStyle={styles.root}>
        <Text style={styles.title}>Base components</Text>
        <BaseDemo />
        <Text style={styles.title}>Effects from a look</Text>
        <LookEffectsDemo />
        <Text style={styles.title}>Edge light</Text>
        <EdgeLight radius={12} width={2} glow={10}>
          <DemoCard label="travel" />
        </EdgeLight>
        <EdgeLight radius={12} width={2} mode="breathe">
          <DemoCard label="breathe" />
        </EdgeLight>
        <EdgeLight radius={12} width={2} mode="focus" trigger="press" glow={12}>
          <DemoCard label="focus · press me" />
        </EdgeLight>
        <EdgeLight
          radius={12}
          width={2}
          glow={12}
          speed={0.6}
          length={0.6}
          color={{
            type: "conic",
            stops: [
              { color: "#22D3EE", position: 0 },
              { color: "#A855F7", position: 1 },
            ],
          }}
        >
          <DemoCard label="travel · gradient" />
        </EdgeLight>
        <Text style={styles.title}>Thinking indicator</Text>
        <ThinkingDemo />
        <View style={styles.row}>
          {THINKING_STATES.map((state) => (
            <ThinkingIndicator key={state} state={state} size={36} />
          ))}
        </View>
        <Text style={styles.title}>Voice glow and ring</Text>
        <VoiceDemo />
        <Text style={styles.title}>Reveal loader</Text>
        <RevealDemo />
        <Text style={styles.title}>Screen wave</Text>
        <WaveDemo />
        <Text style={styles.title}>Material surface · tilt the phone</Text>
        {MATERIALS.map((material) => (
          <MaterialSurface key={material} material={material} radius={14}>
            <View style={styles.button}>
              <Text style={material === "glass" ? styles.cardText : styles.darkText}>
                {material}
              </Text>
            </View>
          </MaterialSurface>
        ))}
        <Text style={styles.title}>Liquid group</Text>
        <LiquidDemo />
      </ScrollView>
    </MihawkThemeProvider>
  );
}

const styles = StyleSheet.create({
  voice: { gap: 20, alignItems: "center" },
  picture: { width: 96, height: 72, borderRadius: 10 },
  waveArea: { width: 300, height: 200, borderRadius: 14, overflow: "hidden" },
  waveScreen: {
    flex: 1,
    padding: 20,
    gap: 16,
    justifyContent: "space-between",
    alignItems: "flex-start",
    backgroundColor: "#1E293B",
  },
  waveScreenTwo: { backgroundColor: "#134E4A", alignItems: "flex-end" },
  root: { padding: 32, gap: 28, alignItems: "center", backgroundColor: "#0B1120", flexGrow: 1 },
  title: { fontSize: 20, fontWeight: "600", color: "#F1F5F9", marginTop: 40 },
  card: {
    width: 240,
    height: 96,
    borderRadius: 12,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
  },
  cardText: { color: "#F1F5F9", fontSize: 15 },
  row: { flexDirection: "row", alignItems: "center", gap: 16 },
  base: { alignSelf: "stretch", gap: 16 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  button: { width: 220, height: 56, alignItems: "center", justifyContent: "center" },
  darkText: { color: "#0F172A", fontSize: 16, fontWeight: "600" },
});
