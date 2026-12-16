import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { theme } from "../../../theme/tokens";
import { CENTRE_PREVIEW_DATA } from "./preview-data";

export default function PreviewNotice() {
  return (
    <View
      accessibilityRole="summary"
      accessibilityLiveRegion="polite"
      style={styles.container}
    >
      <MaterialCommunityIcons
        name="information-outline"
        size={theme.componentSizes.icon.sm}
        color={theme.colors.info}
      />
      <Text style={styles.text}>
        {CENTRE_PREVIEW_DATA
          ? "UI preview · Sample centre data only; edits and receipt confirmations are disabled"
          : "UI preview · Live data and actions are not connected"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.lg,
  },
  text: {
    flex: 1,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
    marginStart: theme.spacing.sm,
  },
});
