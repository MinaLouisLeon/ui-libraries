import { StyleSheet, Text, View } from "react-native";

// Step 2 adds a screen per @mihawksolutions/native component here.
export default function App() {
  return (
    <View style={styles.root}>
      <Text style={styles.title}>Mihawk UI</Text>
      <Text style={styles.note}>Native components arrive in step 2.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  title: { fontSize: 20, fontWeight: "600" },
  note: { fontSize: 14, opacity: 0.6 },
});
