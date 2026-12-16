import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFocusEffect, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import ScreenHeader from "../../../components/collector/ScreenHeader";
import { Button, Card, EmptyState } from "../../../components/ui";
import DeliveryPreviewRow from "../_components/DeliveryPreviewRow";
import { CENTRE_PREVIEW_DATA } from "../_components/preview-data";
import CenterService, {
  getCenterServiceErrorMessage,
  type CenterDashboard,
} from "../../../../services/center.service";
import { theme } from "../../../theme/tokens";

export default function RecyclingCenterOverview() {
  const router = useRouter();
  const [centerDetails, setCenterDetails] = useState<CenterDashboard | null>(
    null,
  );
  const [centerLoading, setCenterLoading] = useState(true);
  const [centerRefreshing, setCenterRefreshing] = useState(false);
  const [centerError, setCenterError] = useState<string | null>(null);
  const pendingCount =
    CENTRE_PREVIEW_DATA?.deliveries.filter(
      (delivery) => delivery.status === "Pending",
    ).length ?? null;
  const recentDeliveries =
    CENTRE_PREVIEW_DATA?.deliveries
      .filter((delivery) => delivery.status === "Confirmed")
      .slice(0, 2) ?? [];

  const loadCenterDetails = useCallback(
    async (isActive: () => boolean = () => true) => {
      try {
        const dashboard = await CenterService.getDashboard();
        if (isActive()) {
          setCenterDetails(dashboard);
          setCenterError(null);
        }
      } catch (error) {
        if (isActive()) {
          console.error("Failed to load center details:", error);
          setCenterError(
            getCenterServiceErrorMessage(
              error,
              "Please check your connection and try again.",
            ),
          );
        }
      } finally {
        if (isActive()) setCenterLoading(false);
      }
    },
    [],
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void loadCenterDetails(() => active);
      return () => {
        active = false;
      };
    }, [loadCenterDetails]),
  );

  const retryCenterDetails = () => {
    setCenterLoading(true);
    setCenterError(null);
    void loadCenterDetails();
  };

  const refreshCenterDetails = async () => {
    setCenterRefreshing(true);
    await loadCenterDetails();
    setCenterRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScreenHeader
        title="Centre overview"
        subtitle="Your facility at a glance"
        showBack={false}
        showBell={false}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={centerRefreshing}
            onRefresh={() => void refreshCenterDetails()}
            tintColor={theme.colors.emerald[500]}
          />
        }
      >
        {centerLoading ? (
          <Card variant="bordered" padding="lg" style={styles.centerCard}>
            <View style={styles.centerLoading}>
              <ActivityIndicator
                size="small"
                color={theme.colors.emerald[600]}
              />
              <Text style={styles.supportingText}>
                Loading center information
              </Text>
            </View>
          </Card>
        ) : centerError ? (
          <Card
            variant="bordered"
            padding="lg"
            style={styles.centerCard}
          >
            <Text
              accessibilityLiveRegion="polite"
              style={styles.centerErrorTitle}
            >
              Center information unavailable
            </Text>
            <Text style={styles.supportingText}>{centerError}</Text>
            <Button
              title="Try again"
              onPress={retryCenterDetails}
              variant="secondary"
              size="sm"
              hapticFeedback={false}
              style={styles.centerRetry}
            />
          </Card>
        ) : centerDetails ? (
          <Card variant="bordered" padding="lg" style={styles.centerCard}>
            <View style={styles.centerHeading}>
              <View style={styles.centerIcon}>
                <MaterialCommunityIcons
                  name="office-building-outline"
                  size={theme.componentSizes.icon.md}
                  color={theme.colors.emerald[700]}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
              </View>
              <Text style={styles.centerName}>
                {centerDetails.name?.trim() || "Collection center"}
              </Text>
            </View>

            <View style={styles.centerDetailList}>
              <View style={styles.centerDetailRow}>
                <MaterialCommunityIcons
                  name="map-marker-outline"
                  size={theme.componentSizes.icon.sm}
                  color={theme.colors.text.tertiary}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
                <View style={styles.centerDetailCopy}>
                  <Text style={styles.centerDetailLabel}>Address</Text>
                  <Text style={styles.centerDetailValue}>
                    {centerDetails.address?.trim() || "Not provided"}
                  </Text>
                </View>
              </View>

              <View style={styles.centerDetailRow}>
                <MaterialCommunityIcons
                  name="recycle"
                  size={theme.componentSizes.icon.sm}
                  color={theme.colors.text.tertiary}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
                <View style={styles.centerDetailCopy}>
                  <Text style={styles.centerDetailLabel}>
                    Accepted categories
                  </Text>
                  <Text style={styles.centerDetailValue}>
                    {centerDetails.accepted_categories}{" "}
                    {centerDetails.accepted_categories === 1
                      ? "category"
                      : "categories"}
                  </Text>
                </View>
              </View>

              <View style={styles.centerDetailRow}>
                <MaterialCommunityIcons
                  name="clock-outline"
                  size={theme.componentSizes.icon.sm}
                  color={theme.colors.text.tertiary}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
                <View style={styles.centerDetailCopy}>
                  <Text style={styles.centerDetailLabel}>Opening hours</Text>
                  <Text style={styles.centerDetailValue}>
                    {centerDetails.opening_hours?.trim() || "Not provided"}
                  </Text>
                </View>
              </View>
            </View>
          </Card>
        ) : null}

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Operations</Text>
          <Text style={styles.unavailableLabel}>
            {CENTRE_PREVIEW_DATA ? "Sample data" : "No data"}
          </Text>
        </View>

        <Card variant="elevated" padding="lg" style={styles.pendingCard}>
          <View style={styles.metricHeader}>
            <View style={styles.metricCopy}>
              <Text style={styles.metricLabel}>Pending deliveries</Text>
              <Text style={styles.metricValue}>{pendingCount ?? "—"}</Text>
            </View>
            <View style={styles.metricIcon}>
              <MaterialCommunityIcons
                name="truck-delivery-outline"
                size={theme.componentSizes.icon.md}
                color={theme.colors.emerald[700]}
              />
            </View>
          </View>
          <Text style={styles.supportingText}>
            {CENTRE_PREVIEW_DATA
              ? "Development sample; no live deliveries are connected."
              : "Delivery information will appear when connected."}
          </Text>
          <Button
            title="View deliveries"
            onPress={() => router.push("/recycling_center/deliveries")}
            variant="primary"
            size="md"
            fullWidth
            hapticFeedback={false}
            style={styles.primaryAction}
          />
        </Card>

        <Card variant="bordered" padding="lg" style={styles.weekCard}>
          <View style={styles.metricHeader}>
            <Text style={styles.metricLabel}>This week</Text>
            <MaterialCommunityIcons
              name="calendar-week-outline"
              size={theme.componentSizes.icon.sm}
              color={theme.colors.text.tertiary}
            />
          </View>
          <View style={styles.weekMetrics}>
            <View style={styles.weekMetric}>
              <Text style={styles.weekValue}>
                {CENTRE_PREVIEW_DATA?.weeklySummary.receivedKg ?? "—"}
              </Text>
              <Text style={styles.supportingText}>Received (kg)</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.weekMetric}>
              <Text style={styles.weekValue}>
                {CENTRE_PREVIEW_DATA?.weeklySummary.confirmedDeliveries ?? "—"}
              </Text>
              <Text style={styles.supportingText}>Confirmed</Text>
            </View>
          </View>
        </Card>

        <View style={styles.activityHeading}>
          <Text style={styles.sectionTitle}>Recent intake</Text>
          <Text style={styles.unavailableLabel}>
            {CENTRE_PREVIEW_DATA ? "Sample data" : "No data"}
          </Text>
        </View>
        {recentDeliveries.length > 0 ? (
          recentDeliveries.map((delivery) => (
            <DeliveryPreviewRow
              key={delivery.id}
              delivery={delivery}
              onPress={() =>
                router.push({
                  pathname: "/recycling_center/deliveries/[id]",
                  params: { id: delivery.id },
                })
              }
            />
          ))
        ) : (
          <Card variant="bordered" padding="none" style={styles.emptyCard}>
            <EmptyState
              icon="clipboard-text-outline"
              title="No intake records available"
              description="Recent activity will appear here when data is connected."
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
  centerCard: {
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.xl,
  },
  centerLoading: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
  },
  centerErrorTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  centerRetry: {
    alignSelf: "flex-start",
    marginTop: theme.spacing.lg,
  },
  centerHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
  },
  centerIcon: {
    width: theme.componentSizes.button.md.height,
    height: theme.componentSizes.button.md.height,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.mint[50],
  },
  centerName: {
    flex: 1,
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.xl.size,
    lineHeight: theme.typography.fontSize.xl.lineHeight,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  centerDetailList: {
    marginTop: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
    gap: theme.spacing.md,
  },
  centerDetailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing.md,
  },
  centerDetailCopy: {
    flex: 1,
    minWidth: 0,
  },
  centerDetailLabel: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  centerDetailValue: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    marginTop: theme.spacing.xs,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  unavailableLabel: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  pendingCard: {
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.md,
  },
  metricHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  metricCopy: {
    flex: 1,
  },
  metricLabel: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  metricValue: {
    color: theme.colors.forest[500],
    fontSize: theme.typography.fontSize['4xl'].size,
    lineHeight: theme.typography.fontSize['4xl'].lineHeight,
    fontFamily: theme.typography.fontFamily.bold,
    marginTop: theme.spacing.xs,
  },
  metricIcon: {
    width: theme.componentSizes.button.lg.height,
    height: theme.componentSizes.button.lg.height,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.mint[50],
    marginStart: theme.spacing.md,
  },
  supportingText: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.regular,
    marginTop: theme.spacing.xs,
  },
  primaryAction: {
    marginTop: theme.spacing.lg,
  },
  weekCard: {
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing['2xl'],
  },
  weekMetrics: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: theme.spacing.lg,
  },
  weekMetric: {
    flex: 1,
  },
  weekValue: {
    color: theme.colors.forest[500],
    fontSize: theme.typography.fontSize['2xl'].size,
    fontFamily: theme.typography.fontFamily.bold,
  },
  metricDivider: {
    width: 1,
    alignSelf: "stretch",
    backgroundColor: theme.colors.border.default,
    marginHorizontal: theme.spacing.lg,
  },
  activityHeading: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.md,
  },
  emptyCard: {
    marginHorizontal: theme.spacing.xl,
    overflow: "hidden",
  },
});
