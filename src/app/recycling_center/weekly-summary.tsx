import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import ScreenHeader from "../../components/collector/ScreenHeader";
import { Card, EmptyState } from "../../components/ui";
import PreviewNotice from "./_components/PreviewNotice";
import { CENTRE_PREVIEW_DATA } from "./_components/preview-data";
import { theme } from "../../theme/tokens";

export default function CentreWeeklySummaryScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScreenHeader title="Weekly summary" showBell={false} />
      <ScrollView contentContainerStyle={styles.content}>
        <PreviewNotice />
        <Card variant="bordered" padding="lg" style={styles.summaryCard}>
          <View style={styles.weekHeader}>
            <Text style={styles.sectionLabel}>Selected week</Text>
            <MaterialCommunityIcons
              name="calendar-week-outline"
              size={theme.componentSizes.icon.sm}
              color={theme.colors.text.tertiary}
            />
          </View>
          <Text style={styles.weekRange}>
            {CENTRE_PREVIEW_DATA?.weeklySummary.weekRange ?? "—"}
          </Text>
          <View style={styles.summaryMetrics}>
            <View style={styles.summaryMetric}>
              <Text style={styles.metricValue}>
                {CENTRE_PREVIEW_DATA?.weeklySummary.receivedKg ?? "—"}
              </Text>
              <Text style={styles.metricLabel}>Received (kg)</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.summaryMetric}>
              <Text style={styles.metricValue}>
                {CENTRE_PREVIEW_DATA?.weeklySummary.confirmedDeliveries ?? "—"}
              </Text>
              <Text style={styles.metricLabel}>Confirmed</Text>
            </View>
          </View>
        </Card>
        <Text style={styles.breakdownTitle}>By material</Text>
        {CENTRE_PREVIEW_DATA ? (
          <Card variant="bordered" padding="lg" style={styles.materialCard}>
            {CENTRE_PREVIEW_DATA.weeklySummary.materials.map(
              (item, index) => (
                <View
                  key={item.material}
                  style={[
                    styles.materialRow,
                    index > 0 && styles.materialDivider,
                  ]}
                >
                  <Text style={styles.metricLabel}>{item.material}</Text>
                  <Text style={styles.materialValue}>
                    {item.receivedKg} kg
                  </Text>
                </View>
              ),
            )}
          </Card>
        ) : (
          <Card variant="bordered" padding="none" style={styles.emptyCard}>
            <EmptyState
              icon="clipboard-text-outline"
              title="No weekly data available"
              description="A material breakdown will appear here when data is connected."
            />
          </Card>
        )}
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
  summaryCard: {
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing['2xl'],
  },
  weekHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionLabel: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  weekRange: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.md.size,
    fontFamily: theme.typography.fontFamily.medium,
    marginTop: theme.spacing.md,
  },
  summaryMetrics: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: theme.spacing.lg,
  },
  summaryMetric: {
    flex: 1,
  },
  metricValue: {
    color: theme.colors.forest[500],
    fontSize: theme.typography.fontSize['2xl'].size,
    fontFamily: theme.typography.fontFamily.bold,
  },
  metricLabel: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.regular,
    marginTop: theme.spacing.xs,
  },
  metricDivider: {
    width: 1,
    alignSelf: "stretch",
    backgroundColor: theme.colors.border.default,
    marginHorizontal: theme.spacing.lg,
  },
  breakdownTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.md,
  },
  emptyCard: {
    marginHorizontal: theme.spacing.xl,
    overflow: "hidden",
  },
  materialCard: {
    marginHorizontal: theme.spacing.xl,
  },
  materialRow: {
    minHeight: theme.componentSizes.input.sm.height,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  materialDivider: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
  },
  materialValue: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
});
