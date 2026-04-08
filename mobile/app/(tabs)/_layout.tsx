import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/lib/theme";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: "#2a0031" },
        headerTintColor: colors.text,
        tabBarStyle: {
          backgroundColor: "#2a0031",
          borderTopColor: "rgba(255,255,255,0.12)"
        },
        tabBarActiveTintColor: colors.lemon,
        tabBarInactiveTintColor: colors.muted
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => <Ionicons name="sparkles-outline" color={color} size={size} />
        }}
      />
      <Tabs.Screen
        name="book"
        options={{
          title: "Market",
          tabBarIcon: ({ color, size }) => <Ionicons name="bag-handle-outline" color={color} size={size} />
        }}
      />
      <Tabs.Screen
        name="trip"
        options={{
          title: "Highlights",
          tabBarIcon: ({ color, size }) => <Ionicons name="megaphone-outline" color={color} size={size} />
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Club",
          tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" color={color} size={size} />
        }}
      />
    </Tabs>
  );
}
