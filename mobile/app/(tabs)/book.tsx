import { Pressable, StyleSheet, Text, View } from "react-native";
import { Card, Screen } from "@/components/screen";
import { mobileVendors } from "@/lib/fly-moms";
import { colors, spacing } from "@/lib/theme";

export default function MarketScreen() {
  return (
    <Screen>
      <Card>
        <Text style={styles.eyebrow}>Marketplace</Text>
        <Text style={styles.title}>Shop bold brands with playful cards and quick checkout.</Text>
        <Text style={styles.meta}>This tab becomes your browse, category, cart, and saved vendor flow.</Text>
      </Card>

      {mobileVendors.map((vendor) => (
        <Pressable key={vendor.id} style={styles.tile}>
          <View style={styles.tileCopy}>
            <Text style={styles.vendorName}>{vendor.name}</Text>
            <Text style={styles.meta}>{vendor.category}</Text>
          </View>
          <Text style={styles.price}>{vendor.price}</Text>
        </Pressable>
      ))}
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
  tile: {
    backgroundColor: colors.panel,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
  },
  tileCopy: {
    gap: 4,
    flex: 1,
  },
  vendorName: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
  },
  price: {
    color: colors.aqua,
    fontSize: 16,
    fontWeight: "800",
  },
});
