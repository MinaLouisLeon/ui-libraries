import { EdgeLight, MihawkThemeProvider } from "@mihawksolutions/native";
import { ScrollView, StyleSheet, Text, View, useColorScheme } from "react-native";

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
});
