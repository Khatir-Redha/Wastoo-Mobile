import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import ScreenHeader from "../../../components/collector/ScreenHeader";
import { Button, Card, Input } from "../../../components/ui";
import CenterService, {
  getCenterServiceErrorMessage,
  type CenterCategoryPrice,
  type CenterMaterialCategory,
} from "../../../../services/center.service";
import { theme } from "../../../theme/tokens";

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

export default function CentrePriceEditScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const isEditing = rawId !== undefined;
  const categoryPriceId = Number(rawId);
  const invalidId =
    isEditing &&
    (!Number.isInteger(categoryPriceId) || categoryPriceId < 1);
  const [categoryPrices, setCategoryPrices] = useState<CenterCategoryPrice[]>(
    [],
  );
  const [selectedCategory, setSelectedCategory] =
    useState<CenterMaterialCategory | null>(null);
  const [priceValue, setPriceValue] = useState("");
  const [loading, setLoading] = useState(!invalidId);
  const [loadError, setLoadError] = useState<string | null>(
    invalidId ? "This price link is invalid. Return to the price list." : null,
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const applyCategoryPrices = useCallback(
    (prices: CenterCategoryPrice[]) => {
      setCategoryPrices(prices);

      if (isEditing) {
        const selectedPrice = prices.find(
          (item) => item.id === categoryPriceId,
        );
        if (!selectedPrice) {
          setLoadError(
            "This category price is no longer available. Return to the price list and try again.",
          );
          return;
        }
        setSelectedCategory(selectedPrice.category);
        setPriceValue(String(selectedPrice.price));
      } else {
        const pricedCategories = new Set(
          prices.map(({ category }) => category),
        );
        setSelectedCategory(
          MATERIAL_CATEGORIES.find(
            (category) => !pricedCategories.has(category),
          ) ?? null,
        );
      }

      setLoadError(null);
    },
    [categoryPriceId, isEditing],
  );

  const availableCategories = useMemo(() => {
    const pricedCategories = new Set(
      categoryPrices.map(({ category }) => category),
    );
    return MATERIAL_CATEGORIES.filter(
      (category) => !pricedCategories.has(category),
    );
  }, [categoryPrices]);

  useEffect(() => {
    if (invalidId) return;

    let active = true;
    CenterService.getCategoryPrices()
      .then((prices) => {
        if (active) applyCategoryPrices(prices);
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
  }, [applyCategoryPrices, invalidId]);

  const retryLoading = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      applyCategoryPrices(await CenterService.getCategoryPrices());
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

  const savePrice = async () => {
    const normalizedPrice = priceValue.trim().replace(",", ".");
    const parsedPrice = Number(normalizedPrice);
    if (!normalizedPrice || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFormError("Enter a valid price of 0 or more.");
      return;
    }
    if (!isEditing && !selectedCategory) {
      setFormError("Choose a material category.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      let savedPrice: CenterCategoryPrice;
      if (isEditing) {
        savedPrice = await CenterService.updateCategoryPrice(
          categoryPriceId,
          parsedPrice,
        );
      } else {
        savedPrice = await CenterService.addCategoryPrice({
          category: selectedCategory as CenterMaterialCategory,
          price: parsedPrice,
        });
      }

      Alert.alert(
        "Price saved",
        `${categoryName(savedPrice.category)} price has been saved.`,
        [{ text: "Done", onPress: () => router.back() }],
      );
    } catch (error) {
      setFormError(
        getCenterServiceErrorMessage(
          error,
          "The price could not be saved. Try again.",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScreenHeader
        title={isEditing ? "Edit material price" : "Add material price"}
        subtitle="Set your buying price"
        showBell={false}
      />
      <KeyboardAvoidingView
        style={styles.keyboardArea}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {loading ? (
            <View style={styles.loadingState} accessibilityRole="progressbar">
              <ActivityIndicator
                size="large"
                color={theme.colors.emerald[600]}
              />
              <Text style={styles.helperText}>Loading category prices</Text>
            </View>
          ) : loadError ? (
            <Card variant="bordered" padding="lg" style={styles.formCard}>
              <Text
                accessibilityLiveRegion="polite"
                style={styles.errorText}
              >
                {loadError}
              </Text>
              <View style={styles.errorActions}>
                <Button
                  title={invalidId ? "Back to prices" : "Try again"}
                  onPress={() =>
                    invalidId ? router.back() : void retryLoading()
                  }
                  variant="secondary"
                  size="md"
                  hapticFeedback={false}
                />
              </View>
            </Card>
          ) : (
            <>
              <Card variant="bordered" padding="lg" style={styles.formCard}>
                {isEditing ? (
                  <View style={styles.selectedMaterial}>
                    <Text style={styles.fieldLabel}>Material category</Text>
                    <Text style={styles.selectedMaterialName}>
                      {selectedCategory ? categoryName(selectedCategory) : ""}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.categorySection}>
                    <Text style={styles.fieldLabel}>Material category</Text>
                    {availableCategories.length > 0 ? (
                      <View
                        accessibilityRole="radiogroup"
                        accessibilityLabel="Material category"
                        style={styles.categoryGrid}
                      >
                        {availableCategories.map((category) => {
                          const selected = selectedCategory === category;
                          return (
                            <Pressable
                              key={category}
                              accessibilityRole="radio"
                              accessibilityLabel={categoryName(category)}
                              accessibilityState={{ checked: selected }}
                              onPress={() => setSelectedCategory(category)}
                              style={[
                                styles.categoryOption,
                                selected && styles.categoryOptionSelected,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.categoryOptionText,
                                  selected &&
                                    styles.categoryOptionTextSelected,
                                ]}
                              >
                                {categoryName(category)}
                              </Text>
                              {selected && (
                                <MaterialCommunityIcons
                                  name="check"
                                  size={theme.componentSizes.icon.sm}
                                  color={theme.colors.emerald[700]}
                                  accessibilityElementsHidden
                                  importantForAccessibility="no"
                                />
                              )}
                            </Pressable>
                          );
                        })}
                      </View>
                    ) : (
                      <Text style={styles.helperText}>
                        Every material category already has a price.
                      </Text>
                    )}
                  </View>
                )}

                <Input
                  label="Price (DZD/kg)"
                  placeholder="Enter price"
                  keyboardType="decimal-pad"
                  value={priceValue}
                  onChangeText={(value) => {
                    setPriceValue(value);
                    setFormError(null);
                  }}
                  editable={!saving}
                  accessibilityLabel="Price in Algerian dinars per kilogram"
                  error={formError ?? undefined}
                />
                <Text style={styles.helperText}>
                  This price will be shown to people bringing materials to your
                  centre.
                </Text>
              </Card>

              <Button
                title={isEditing ? "Update price" : "Save price"}
                onPress={() => void savePrice()}
                variant="primary"
                size="md"
                fullWidth
                loading={saving}
                disabled={
                  saving ||
                  !priceValue.trim() ||
                  (!isEditing && !selectedCategory)
                }
                hapticFeedback={false}
                style={styles.action}
              />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.canvas.secondary,
  },
  keyboardArea: {
    flex: 1,
  },
  content: {
    paddingBottom: theme.spacing["4xl"],
  },
  formCard: {
    marginHorizontal: theme.spacing.xl,
  },
  categorySection: {
    marginBottom: theme.spacing.lg,
  },
  fieldLabel: {
    color: theme.colors.emerald[700],
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
    marginBottom: theme.spacing.sm,
  },
  selectedMaterial: {
    marginBottom: theme.spacing.lg,
  },
  selectedMaterialName: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
  categoryOption: {
    width: "47%",
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.canvas.primary,
  },
  categoryOptionSelected: {
    borderColor: theme.colors.emerald[600],
    backgroundColor: theme.colors.mint[50],
  },
  categoryOptionText: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  categoryOptionTextSelected: {
    color: theme.colors.emerald[800],
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  helperText: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.regular,
  },
  errorText: {
    color: theme.colors.error,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  errorActions: {
    alignSelf: "flex-start",
    marginTop: theme.spacing.lg,
  },
  action: {
    marginHorizontal: theme.spacing.xl,
    marginTop: theme.spacing.xl,
  },
  loadingState: {
    minHeight: 180,
    alignItems: "center",
    justifyContent: "center",
  },
});
