import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import ScreenHeader from "../../components/collector/ScreenHeader";
import { Card, EmptyState } from "../../components/ui";
import DeliveryPreviewRow from "./_components/DeliveryPreviewRow";
import PreviewNotice from "./_components/PreviewNotice";
import { CENTRE_PREVIEW_DATA } from "./_components/preview-data";
import { theme } from "../../theme/tokens";

export default function CentreHistoryScreen() {
  const router = useRouter();
  const confirmedDeliveries =
    CENTRE_PREVIEW_DATA?.deliveries.filter(
      (delivery) => delivery.status === "Confirmed",
    ) ?? [];

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScreenHeader title="Intake history" showBell={false} />
      <ScrollView contentContainerStyle={styles.content}>
        <PreviewNotice />
        {confirmedDeliveries.length > 0 ? (
          confirmedDeliveries.map((delivery) => (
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
              description="Confirmed intake records will appear here when data is connected."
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
  emptyCard: {
    marginHorizontal: theme.spacing.xl,
    overflow: "hidden",
  },
});
