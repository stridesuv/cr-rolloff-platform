import { StyleSheet, Text, View } from "react-native";
import { Card, Screen } from "@/components/screen";
import { mobilePlans, mobilePosts } from "@/lib/fly-moms";
import { colors, spacing } from "@/lib/theme";

export default function ClubScreen() {
  return (
    <Screen>
      <Card>
        <Text style={styles.title}>The Club</Text>
        <Text style={styles.badge}>Blog, community, and vendor connections in one home.</Text>
        <Text style={styles.meta}>This is where profiles, comments, favorites, and saved posts can live.</Text>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Community board</Text>
        {mobilePosts.map((post) => (
          <View key={post.id} style={styles.stack}>
            <Text style={styles.postTitle}>{post.title}</Text>
            <Text style={styles.meta}>{post.detail}</Text>
          </View>
        ))}
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Sell with us</Text>
        {mobilePlans.map((plan) => (
          <View key={plan.id} style={styles.planRow}>
            <Text style={styles.postTitle}>{plan.name}</Text>
            <Text style={styles.planPrice}>{plan.price}</Text>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "800",
  },
  badge: {
    color: colors.lemon,
    fontSize: 16,
    fontWeight: "800",
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800",
  },
  meta: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  stack: {
    gap: 4,
    paddingTop: spacing.sm,
  },
  postTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  planRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  planPrice: {
    color: colors.aqua,
    fontSize: 15,
    fontWeight: "800",
  },
});
