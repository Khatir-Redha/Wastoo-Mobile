import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import ScreenHeader from "../../../../components/collector/ScreenHeader";
import { Button, Card, EmptyState, Input } from "../../../../components/ui";
import DeliveryPreviewRow from "../../_components/DeliveryPreviewRow";
import PreviewNotice from "../../_components/PreviewNotice";
import { CENTRE_PREVIEW_DATA } from "../../_components/preview-data";
import { theme } from "../../../../theme/tokens";

const FILTERS = ["All", "Pending", "Confirmed"] as const;
type DeliveryFilter = (typeof FILTERS)[number];

export default function CentreDeliveriesScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<DeliveryFilter>("All");
  const [search, setSearch] = useState("");
  const filteredDeliveries =
    CENTRE_PREVIEW_DATA?.deliveries.filter((delivery) => {
      const matchesFilter = filter === "All" || delivery.status === filter;
      const matchesSearch = delivery.reference
        .toLowerCase()
        .includes(search.trim().toLowerCase());
      return matchesFilter && matchesSearch;
    }) ?? [];

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScreenHeader
        title="Deliveries"
        subtitle="Incoming loads"
        showBack={false}
        showBell={false}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <PreviewNotice />
        <View style={styles.searchWrap}>
          <Input
            label="Search deliveries"
            placeholder="Search by reference"
            value={search}
            onChangeText={setSearch}
            icon="search"
            returnKeyType="search"
            accessibilityLabel="Search deliveries by reference"
          />
        </View>

        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Delivery status filter"
          style={styles.filters}
        >
          {FILTERS.map((item) => {
            const selected = filter === item;
            return (
              <Pressable
                key={item}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => setFilter(item)}
                style={[styles.filter, selected && styles.filterSelected]}
              >
                <Text
                  style={[
                    styles.filterLabel,
                    selected && styles.filterLabelSelected,
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {CENTRE_PREVIEW_DATA ? (
          filteredDeliveries.length > 0 ? (
            filteredDeliveries.map((delivery) => (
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
                icon="magnify"
                title="No matching deliveries"
                description="Try a different reference or clear the selected filters."
                action={
                  <Button
                    title="Clear search and filters"
                    onPress={() => {
                      setSearch("");
                      setFilter("All");
                    }}
                    variant="secondary"
                    size="sm"
                    hapticFeedback={false}
                  />
                }
              />
            </Card>
          )
        ) : (
          <Card variant="bordered" padding="none" style={styles.emptyCard}>
            <EmptyState
              icon="truck-outline"
              title="No delivery data available"
              description="Incoming deliveries will appear here when data is connected."
              action={
                <Button
                  title="Preview detail layout"
                  onPress={() =>
                    router.push("/recycling_center/deliveries/preview")
                  }
                  variant="secondary"
                  size="sm"
                  hapticFeedback={false}
                />
              }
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
  searchWrap: {
    paddingHorizontal: theme.spacing.xl,
  },
  filters: {
    flexDirection: "row",
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.lg,
  },
  filter: {
    minHeight: theme.componentSizes.button.sm.height,
    justifyContent: "center",
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    backgroundColor: theme.colors.canvas.primary,
  },
  filterSelected: {
    borderColor: theme.colors.emerald[600],
    backgroundColor: theme.colors.emerald[600],
  },
  filterLabel: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  filterLabelSelected: {
    color: theme.colors.text.inverse,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  emptyCard: {
    marginHorizontal: theme.spacing.xl,
    overflow: "hidden",
  },
});
