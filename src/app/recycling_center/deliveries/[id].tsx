import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import ScreenHeader from "../../../components/collector/ScreenHeader";
import { Button, Card, Input } from "../../../components/ui";
import PreviewNotice from "../_components/PreviewNotice";
import { CENTRE_PREVIEW_DATA } from "../_components/preview-data";
import { theme } from "../../../theme/tokens";

export default function CentreDeliveryDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const delivery = CENTRE_PREVIEW_DATA?.deliveries.find(
    (item) => item.id === id,
  );
  const details = delivery
    ? [
        ["Reference", delivery.reference],
        ["Material", delivery.material],
        ["Expected weight", `${delivery.expectedWeightKg} kg`],
        ["Delivery date", delivery.date],
        ["Status", delivery.status],
      ]
    : [
        ["Reference", "—"],
        ["Material", "—"],
        ["Expected weight", "—"],
        ["Delivery date", "—"],
        ["Status", "Unavailable"],
      ];

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScreenHeader title="Delivery details" showBell={false} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <PreviewNotice />
        <Card variant="bordered" padding="lg" style={styles.detailsCard}>
          {details.map(([label, value], index) => (
            <View
              key={label}
              style={[styles.detailRow, index > 0 && styles.detailDivider]}
            >
              <Text style={styles.detailLabel}>{label}</Text>
              <Text style={styles.detailValue}>{value}</Text>
            </View>
          ))}
        </Card>

        <Text style={styles.sectionTitle}>Record received weight</Text>
        <Card variant="bordered" padding="lg" style={styles.weightCard}>
          <Input
            label="Actual weight (kg)"
            placeholder="Enter weight"
            keyboardType="decimal-pad"
            defaultValue={
              delivery?.actualWeightKg === null
                ? undefined
                : delivery?.actualWeightKg?.toString()
            }
            editable={false}
            accessibilityLabel="Actual received weight in kilograms"
          />
          <Text style={styles.helperText}>
            {CENTRE_PREVIEW_DATA
              ? "Sample delivery details are read-only in this preview."
              : "Weight entry is unavailable until delivery data is connected."}
          </Text>
        </Card>

        <Button
          title="Review confirmation"
          onPress={() =>
            router.push({
              pathname: "/recycling_center/deliveries/[id]/confirm",
              params: { id: delivery?.id ?? "preview" },
            })
          }
          variant="primary"
          size="md"
          fullWidth
          hapticFeedback={false}
          style={styles.action}
        />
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
  detailsCard: {
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing['2xl'],
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: theme.componentSizes.input.sm.height,
  },
  detailDivider: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
  },
  detailLabel: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  detailValue: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.regular,
    marginStart: theme.spacing.md,
  },
  sectionTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.md,
  },
  weightCard: {
    marginHorizontal: theme.spacing.xl,
  },
  helperText: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.regular,
  },
  action: {
    marginHorizontal: theme.spacing.xl,
    marginTop: theme.spacing.xl,
  },
});
