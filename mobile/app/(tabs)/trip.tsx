import { StyleSheet, Text, View } from "react-native";
import { Card, Screen } from "@/components/screen";
import { mobileHighlights, mobilePlans } from "@/lib/fly-moms";
import { colors, spacing } from "@/lib/theme";

export default function HighlightsScreen() {
  return (
    <Screen>
      <Card>
        <Text style={styles.eyebrow}>Highlights</Text>
        <Text style={styles.title}>Promote vendors with homepage boosts and editorial moments.</Text>
        <Text style={styles.meta}>Use this area for campaign slots, highlight scheduling, and performance snapshots.</Text>
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Active boosts</Text>
        {mobileHighlights.map((item) => (
          <View key={item.id} style={styles.row}>
            <Text style={styles.label}>{item.badge}</Text>
            <Text style={styles.value}>{item.title}</Text>
          </View>
        ))}
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Vendor plans</Text>
        {mobilePlans.map((plan) => (
          <View key={plan.id} style={styles.row}>
            <Text style={styles.value}>{plan.name}</Text>
            <Text style={styles.price}>{plan.price}</Text>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  eyebrow: {
    color: colors.lemon,
    textTransform: "uppercase",
    letterSpacing: 2,
    fontSize: 12,
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "800",
    lineHeight: 34,
  },
  meta: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800",
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  label: {
    color: "#2f0032",
    backgroundColor: colors.peach,
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    fontSize: 12,
    fontWeight: "800",
  },
  value: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  price: {
    color: colors.aqua,
    fontSize: 15,
    fontWeight: "800",
  },
});
