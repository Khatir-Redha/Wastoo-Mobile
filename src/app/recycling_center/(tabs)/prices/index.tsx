import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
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
import ScreenHeader from "../../../../components/collector/ScreenHeader";
import { Button, Card, EmptyState } from "../../../../components/ui";
import CenterService, {
  type CenterCategoryPrice,
  type CenterMaterialCategory,
  getCenterServiceErrorMessage,
} from "../../../../../services/center.service";
import { theme } from "../../../../theme/tokens";

const MATERIAL_CATEGORIES: CenterMaterialCategory[] = [
  "PLASTIC",
  "GLASS",
  "PAPER",
  "METAL",
  "ORGANIC",
  "TEXTILE",
  "HAZARDOUS",
  "MIXED",
];

function categoryName(category: CenterMaterialCategory) {
  return category.charAt(0) + category.slice(1).toLowerCase();
}

export default function CentrePricesScreen() {
  const router = useRouter();
  const [prices, setPrices] = useState<CenterCategoryPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      CenterService.getCategoryPrices()
        .then((categoryPrices) => {
          if (active) {
            setPrices(categoryPrices);
            setLoadError(null);
          }
        })
        .catch((error: unknown) => {
          if (active) {
            setLoadError(
              getCenterServiceErrorMessage(
                error,
                "Please check your connection and try again.",
              ),
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });

      return () => {
        active = false;
      };
    }, []),
  );

  const retryLoading = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setPrices(await CenterService.getCategoryPrices());
    } catch (error) {
      setLoadError(
        getCenterServiceErrorMessage(
          error,
          "Please check your connection and try again.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  const refreshPrices = async () => {
    setRefreshing(true);
    setMutationError(null);
    try {
      setPrices(await CenterService.getCategoryPrices());
      setLoadError(null);
    } catch (error) {
      setLoadError(
        getCenterServiceErrorMessage(
          error,
          "Please check your connection and try again.",
        ),
      );
    } finally {
      setRefreshing(false);
    }
  };

  const availableCategoryCount =
    MATERIAL_CATEGORIES.length -
    new Set(prices.map(({ category }) => category)).size;

  const performDelete = async (item: CenterCategoryPrice) => {
    setDeletingId(item.id);
    setMutationError(null);
    setNotice("");
    try {
      await CenterService.deleteCategoryPrice(item.id);
      setPrices((current) => current.filter(({ id }) => id !== item.id));
      setNotice(`${categoryName(item.category)} price deleted.`);
    } catch (error) {
      setMutationError(
        getCenterServiceErrorMessage(
          error,
          "The price could not be deleted. Try again.",
        ),
      );
    } finally {
      setDeletingId(null);
    }
  };

  const confirmDelete = (item: CenterCategoryPrice) => {
    Alert.alert(
      "Delete category price?",
      `Remove the ${categoryName(item.category)} price? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => void performDelete(item),
        },
      ],
    );
  };

  const openAddForm = () => {
    setMutationError(null);
    setNotice("");
    router.push("/recycling_center/prices/edit");
  };

  const openEditForm = (item: CenterCategoryPrice) => {
    setMutationError(null);
    setNotice("");
    router.push({
      pathname: "/recycling_center/prices/edit",
      params: { id: String(item.id) },
    });
  };

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScreenHeader
        title="Material prices"
        subtitle="Current buy prices"
        showBack={false}
        showBell={false}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refreshPrices()}
            tintColor={theme.colors.emerald[500]}
          />
        }
      >
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Category prices</Text>
          {!loading && !loadError && (
            <Text style={styles.categoryCount}>
              {prices.length} {prices.length === 1 ? "category" : "categories"}
            </Text>
          )}
        </View>

        {!loading &&
          !loadError &&
          prices.length > 0 &&
          availableCategoryCount > 0 && (
          <Button
            title="Add price"
            onPress={openAddForm}
            variant="primary"
            size="md"
            fullWidth
            hapticFeedback={false}
            icon={
              <MaterialCommunityIcons
                name="plus"
                size={theme.componentSizes.icon.sm}
                color={theme.colors.text.inverse}
              />
            }
            style={styles.addButton}
          />
        )}

        {(mutationError || notice) && (
          <Text
            accessibilityLiveRegion="polite"
            style={mutationError ? styles.errorText : styles.noticeText}
          >
            {mutationError ?? notice}
          </Text>
        )}

        {loading ? (
          <View style={styles.loadingState} accessibilityRole="progressbar">
            <ActivityIndicator
              size="large"
              color={theme.colors.emerald[600]}
            />
            <Text style={styles.supportingText}>Loading category prices</Text>
          </View>
        ) : loadError ? (
          <Card variant="bordered" padding="lg" style={styles.stateCard}>
            <Text style={styles.stateTitle}>Couldn&apos;t load prices</Text>
            <Text style={styles.supportingText}>{loadError}</Text>
            <Button
              title="Try again"
              onPress={() => void retryLoading()}
              variant="secondary"
              size="md"
              hapticFeedback={false}
              style={styles.retryButton}
            />
          </Card>
        ) : prices.length > 0 ? (
          <Card variant="bordered" padding="lg" style={styles.priceCard}>
            {prices.map((item, index) => (
              <View
                key={item.id}
                style={[
                  styles.priceRow,
                  index > 0 && styles.priceDivider,
                ]}
              >
                <View style={styles.priceCopy}>
                  <Text style={styles.materialName}>
                    {categoryName(item.category)}
                  </Text>
                  <Text style={styles.priceValue}>
                    {item.price.toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}{" "}
                    DZD/kg
                  </Text>
                </View>
                <View style={styles.actions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${categoryName(item.category)} price`}
                    onPress={() => openEditForm(item)}
                    style={styles.actionButton}
                    hitSlop={4}
                  >
                    <MaterialCommunityIcons
                      name="pencil-outline"
                      size={theme.componentSizes.icon.sm}
                      color={theme.colors.emerald[700]}
                    />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${categoryName(item.category)} price`}
                    accessibilityState={{ disabled: deletingId === item.id }}
                    disabled={deletingId === item.id}
                    onPress={() => confirmDelete(item)}
                    style={styles.actionButton}
                    hitSlop={4}
                  >
                    {deletingId === item.id ? (
                      <ActivityIndicator
                        size="small"
                        color={theme.colors.error}
                      />
                    ) : (
                      <MaterialCommunityIcons
                        name="trash-can-outline"
                        size={theme.componentSizes.icon.sm}
                        color={theme.colors.error}
                      />
                    )}
                  </Pressable>
                </View>
              </View>
            ))}
          </Card>
        ) : (
          <Card variant="bordered" padding="none" style={styles.emptyCard}>
            <EmptyState
              icon="package-variant-closed"
              title="No prices yet"
              description="Add a buying price for a material category to get started."
              action={
                availableCategoryCount > 0 ? (
                  <Button
                    title="Add first price"
                    onPress={openAddForm}
                    variant="secondary"
                    size="md"
                    hapticFeedback={false}
                  />
                ) : undefined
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
    paddingBottom: theme.spacing["4xl"],
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginHorizontal: theme.spacing.xl,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  categoryCount: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  addButton: {
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.lg,
  },
  priceCard: {
    marginHorizontal: theme.spacing.xl,
  },
  priceRow: {
    minHeight: theme.componentSizes.button.md.height,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
  },
  priceDivider: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
  },
  priceCopy: {
    flex: 1,
    minWidth: 0,
  },
  materialName: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  priceValue: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    marginTop: theme.spacing.xs,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.xs,
  },
  actionButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.canvas.secondary,
  },
  emptyCard: {
    marginHorizontal: theme.spacing.xl,
    overflow: "hidden",
  },
  stateCard: {
    marginHorizontal: theme.spacing.xl,
  },
  stateTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  supportingText: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.regular,
    marginTop: theme.spacing.xs,
  },
  retryButton: {
    alignSelf: "flex-start",
    marginTop: theme.spacing.lg,
  },
  loadingState: {
    minHeight: 180,
    alignItems: "center",
    justifyContent: "center",
  },
  errorText: {
    color: theme.colors.error,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.md,
  },
  noticeText: {
    color: theme.colors.emerald[700],
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.md,
  },
});
