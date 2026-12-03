import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import ScreenHeader from "../../../../components/collector/ScreenHeader";
import { Button, Card } from "../../../../components/ui";
import PreviewNotice from "../../_components/PreviewNotice";
import { CENTRE_PREVIEW_DATA } from "../../_components/preview-data";
import { theme } from "../../../../theme/tokens";

export default function CentreConfirmReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const delivery = CENTRE_PREVIEW_DATA?.deliveries.find(
    (item) => item.id === id,
  );
  const reviewFields = delivery
    ? [
        ["Delivery reference", delivery.reference],
        ["Material", delivery.material],
        [
          "Actual received weight",
          delivery.actualWeightKg === null
            ? "— kg"
            : `${delivery.actualWeightKg} kg`,
        ],
      ]
    : [
        ["Delivery reference", "—"],
        ["Material", "—"],
        ["Actual received weight", "— kg"],
      ];

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScreenHeader title="Review confirmation" showBell={false} />
      <ScrollView contentContainerStyle={styles.content}>
        <PreviewNotice />
        <Text style={styles.intro}>
          Check the delivery details before confirming receipt.
        </Text>
        <Card variant="bordered" padding="lg" style={styles.reviewCard}>
          {reviewFields.map(([label, value], index) => (
            <View
              key={label}
              style={[styles.reviewRow, index > 0 && styles.reviewDivider]}
            >
              <Text style={styles.reviewLabel}>{label}</Text>
              <Text style={styles.reviewValue}>{value}</Text>
            </View>
          ))}
          <Text style={styles.finalNotice}>
            Review the delivery details before confirming receipt.
          </Text>
        </Card>
        <Button
          title="Confirm receipt"
          onPress={() => undefined}
          variant="primary"
          size="md"
          fullWidth
          disabled
          hapticFeedback={false}
          style={styles.confirmButton}
        />
        <Text style={styles.disabledNote}>
          {CENTRE_PREVIEW_DATA
            ? "Sample delivery data is read-only; receipt confirmation is disabled."
            : "Receipt confirmation is disabled because no delivery data is available."}
        </Text>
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
  intro: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.regular,
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.lg,
  },
  reviewCard: {
    marginHorizontal: theme.spacing.xl,
  },
  reviewRow: {
    minHeight: theme.componentSizes.input.sm.height,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  reviewDivider: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
  },
  reviewLabel: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.medium,
    flex: 1,
  },
  reviewValue: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.medium,
    marginStart: theme.spacing.md,
  },
  finalNotice: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
    paddingTop: theme.spacing.md,
    marginTop: theme.spacing.sm,
  },
  confirmButton: {
    marginHorizontal: theme.spacing.xl,
    marginTop: theme.spacing.xl,
  },
  disabledNote: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.regular,
    textAlign: "center",
    marginHorizontal: theme.spacing.xl,
    marginTop: theme.spacing.sm,
  },
});
