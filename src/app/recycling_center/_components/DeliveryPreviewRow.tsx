import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Card } from "../../../components/ui";
import { theme } from "../../../theme/tokens";
import type { CentrePreviewDelivery } from "./preview-data";

interface DeliveryPreviewRowProps {
  delivery: CentrePreviewDelivery;
  onPress: () => void;
}

export default function DeliveryPreviewRow({
  delivery,
  onPress,
}: DeliveryPreviewRowProps) {
  const isConfirmed = delivery.status === "Confirmed";
  const statusColors = isConfirmed
    ? theme.colors.status.completed
    : theme.colors.status.pending;
  const weightText =
    delivery.actualWeightKg === null
      ? `Expected ${delivery.expectedWeightKg} kg`
      : `Received ${delivery.actualWeightKg} kg`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${delivery.reference}, ${delivery.material}, ${delivery.status}, ${weightText}`}
      onPress={onPress}
    >
      <Card variant="bordered" padding="md" style={styles.card}>
        <View style={styles.header}>
          <View style={styles.copy}>
            <Text style={styles.reference}>{delivery.reference}</Text>
            <Text style={styles.metadata}>
              {delivery.material} · {delivery.date}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusColors.bg }]}>
            <Text style={[styles.statusText, { color: statusColors.text }]}>
              {delivery.status}
            </Text>
          </View>
        </View>
        <View style={styles.footer}>
          <Text style={styles.weight}>{weightText}</Text>
          <MaterialCommunityIcons
            name="chevron-right"
            size={theme.componentSizes.icon.sm}
            color={theme.colors.text.tertiary}
          />
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  copy: {
    flex: 1,
    minWidth: 0,
    marginEnd: theme.spacing.md,
  },
  reference: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  metadata: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.regular,
    marginTop: theme.spacing.xs,
  },
  statusBadge: {
    borderRadius: theme.radius.full,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  statusText: {
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
  },
  weight: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
});
