import { MATERIALS, THINKING_STATES } from "@mihawksolutions/core";
import {
  EdgeLight,
  MaterialSurface,
  MihawkThemeProvider,
  ThinkingIndicator,
} from "@mihawksolutions/native";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View, useColorScheme } from "react-native";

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

function Card({ label }: { label: string }) {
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
        <Text style={styles.title}>Edge light</Text>
        <EdgeLight radius={12} width={2} glow={10}>
          <Card label="travel" />
        </EdgeLight>
        <EdgeLight radius={12} width={2} mode="breathe">
          <Card label="breathe" />
        </EdgeLight>
        <EdgeLight radius={12} width={2} mode="focus" trigger="press" glow={12}>
          <Card label="focus · press me" />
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
          <Card label="travel · gradient" />
        </EdgeLight>
        <Text style={styles.title}>Thinking indicator</Text>
        <ThinkingDemo />
        <View style={styles.row}>
          {THINKING_STATES.map((state) => (
            <ThinkingIndicator key={state} state={state} size={36} />
          ))}
        </View>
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
      </ScrollView>
    </MihawkThemeProvider>
  );
}

const styles = StyleSheet.create({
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
  button: { width: 220, height: 56, alignItems: "center", justifyContent: "center" },
  darkText: { color: "#0F172A", fontSize: 16, fontWeight: "600" },
});
