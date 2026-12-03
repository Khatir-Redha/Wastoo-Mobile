import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import ScreenHeader from "../../../components/collector/ScreenHeader";
import PreviewNotice from "../_components/PreviewNotice";
import { theme } from "../../../theme/tokens";

const DESTINATION_GROUPS = [
  {
    title: "Reports",
    items: [
      {
        title: "Intake history",
        description: "Review confirmed deliveries",
        icon: "history",
        route: "/recycling_center/history",
      },
      {
        title: "Weekly summary",
        description: "View intake by week",
        icon: "chart-box-outline",
        route: "/recycling_center/weekly-summary",
      },
    ],
  },
  {
    title: "Facility",
    items: [
      {
        title: "Facility profile",
        description: "Facility details and accepted materials",
        icon: "office-building-outline",
        route: "/recycling_center/profile",
      },
    ],
  },
] as const;

export default function CentreMoreScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScreenHeader
        title="More"
        subtitle="Centre tools"
        showBack={false}
        showBell={false}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <PreviewNotice />
        {DESTINATION_GROUPS.map((group) => (
          <View key={group.title} style={styles.destinationGroup}>
            <Text style={styles.groupTitle}>{group.title}</Text>
            <View style={styles.destinationList}>
              {group.items.map((item, index) => (
                <Pressable
                  key={item.title}
                  accessibilityRole="button"
                  accessibilityLabel={item.title}
                  onPress={() => router.push(item.route)}
                  style={[
                    styles.destination,
                    index < group.items.length - 1 && styles.destinationDivider,
                  ]}
                >
                  <View style={styles.destinationIcon}>
                    <MaterialCommunityIcons
                      name={item.icon}
                      size={theme.componentSizes.icon.md}
                      color={theme.colors.emerald[600]}
                    />
                  </View>
                  <View style={styles.destinationCopy}>
                    <Text style={styles.destinationTitle}>{item.title}</Text>
                    <Text style={styles.destinationDescription}>
                      {item.description}
                    </Text>
                  </View>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={theme.componentSizes.icon.sm}
                    color={theme.colors.text.tertiary}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.canvas.secondary,
  },
  content: {
    paddingBottom: theme.spacing['4xl'],
  },
  destinationGroup: {
    marginBottom: theme.spacing.xl,
  },
  groupTitle: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.sm,
  },
  destinationList: {
    marginHorizontal: theme.spacing.xl,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.xl,
  },
  destination: {
    minHeight: theme.componentSizes.button.lg.height + theme.spacing.md,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: theme.spacing.md,
  },
  destinationDivider: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border.light,
  },
  destinationIcon: {
    width: theme.componentSizes.button.md.height,
    height: theme.componentSizes.button.md.height,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.mint[50],
    marginEnd: theme.spacing.md,
  },
  destinationCopy: {
    flex: 1,
    minWidth: 0,
  },
  destinationTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  destinationDescription: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.regular,
    marginTop: theme.spacing.xs,
  },
});
