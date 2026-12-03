import React from "react";
import { Stack } from "expo-router";
import { theme } from "../../theme/tokens";

export default function RecyclingCenterLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.canvas.secondary },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="deliveries/[id]" />
      <Stack.Screen name="deliveries/[id]/confirm" />
      <Stack.Screen name="history" />
      <Stack.Screen name="weekly-summary" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="profile/edit" />
      <Stack.Screen name="prices/edit" />
    </Stack>
  );
}
