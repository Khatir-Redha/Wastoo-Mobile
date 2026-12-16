import React from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Text, View, StyleSheet } from "react-native";
import { theme } from "../../theme/tokens";

export type WasteCategory = 
  | "PLASTIC" 
  | "ORGANIC" 
  | "GLASS" 
  | "METAL" 
  | "PAPER" 
  | "TEXTILE" 
  | "HAZARDOUS" 
  | "MIXED";

export const CATEGORY_CONFIG: Record<WasteCategory, { name: string; icon: string }> = {
  PLASTIC: { name: "Plastic", icon: "recycle" },
  ORGANIC: { name: "Organic", icon: "leaf" },
  GLASS: { name: "Glass", icon: "bottle-wine" },
  METAL: { name: "Metal", icon: "cube" },
  PAPER: { name: "Paper", icon: "newspaper-variant" },
  TEXTILE: { name: "Textile", icon: "tshirt-crew" },
  HAZARDOUS: { name: "Hazardous", icon: "alert-octagon" },
  MIXED: { name: "Mixed", icon: "package-variant-closed" },
};

type MaterialCategoryBadgeProps = {
  category: WasteCategory | string;
  selected?: boolean;
  showIcon?: boolean;
};

export default function MaterialCategoryBadge({
  category,
  selected = false,
  showIcon = true,
}: MaterialCategoryBadgeProps) {
  const config = (CATEGORY_CONFIG as Record<string, { name: string; icon: string }>)[category] || 
    { name: category.toString(), icon: "recycle" };

  return (
    <View style={[
      styles.badge,
      selected && styles.selectedBadge,
      !selected && { backgroundColor: theme.colors.emerald[50] }
    ]}>
      {showIcon && (
        <MaterialCommunityIcons
          name={config.icon as any}
          size={14}
          color={selected ? theme.colors.text.inverse : theme.colors.emerald[700]}
        />
      )}
      <Text style={[
        styles.text,
        selected && styles.selectedText,
        !selected && styles.defaultText
      ]}>
        {config.name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  selectedBadge: {
    backgroundColor: theme.colors.emerald[500],
  },
  text: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  selectedText: {
    color: theme.colors.text.inverse,
  },
  defaultText: {
    color: theme.colors.emerald[700],
  },
});