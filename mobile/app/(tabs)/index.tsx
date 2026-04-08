import { StyleSheet, Text, View } from "react-native";
import { Card, Screen } from "@/components/screen";
import { mobileHighlights } from "@/lib/fly-moms";
import { colors, spacing } from "@/lib/theme";

export default function HomeScreen() {
  return (
    <Screen>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Fly Moms Club app</Text>
        <Text style={styles.title}>Marketplace sparkle with 90s internet attitude.</Text>
        <Text style={styles.body}>
          The iPhone experience mirrors the web concept with vendor discovery, paid boosts, and community storytelling.
        </Text>
      </View>

      <Card>
        <Text style={styles.cardTitle}>What makes it move</Text>
        <Text style={styles.metric}>Vendor plans + featured business highlights</Text>
        <Text style={styles.meta}>Recurring subscriptions, blog promotion, and swipeable product discovery.</Text>
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Today on the front page</Text>
        {mobileHighlights.map((item) => (
          <View key={item.id} style={styles.row}>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>{item.title}</Text>
              <Text style={styles.meta}>{item.detail}</Text>
            </View>
            <Text style={styles.pill}>{item.badge}</Text>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  eyebrow: {
    color: colors.lemon,
    textTransform: "uppercase",
    letterSpacing: 2,
    fontSize: 12,
  },
  title: {
    color: colors.text,
    fontSize: 34,
    lineHeight: 38,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  body: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 24,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800",
  },
  metric: {
    color: colors.aqua,
    fontSize: 28,
    fontWeight: "800",
  },
  meta: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  rowCopy: {
    flex: 1,
    gap: 4,
  },
  rowTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  pill: {
    color: "#2f0032",
    backgroundColor: colors.lemon,
    overflow: "hidden",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    fontSize: 12,
    fontWeight: "800",
  },
});
