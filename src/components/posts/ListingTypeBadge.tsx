import React from "react";
import { Text, View, StyleSheet } from "react-native";
import { theme } from "../../theme/tokens";

type ListingTypeBadgeProps = {
  isSale: boolean;
  price?: number | null;
  unit?: "kg" | "L";
};

export default function ListingTypeBadge({
  isSale,
  price,
  unit = "kg",
}: ListingTypeBadgeProps) {
  return (
    <View style={[
      styles.badge,
      isSale ? styles.saleBadge : styles.giveawayBadge
    ]}>
      <Text style={[
        styles.text,
        isSale ? styles.saleText : styles.giveawayText
      ]}>
        {isSale ? "Sale" : "Giveaway"}
      </Text>
      {isSale && price && price > 0 && (
        <Text style={styles.priceText}>
          {price.toLocaleString()} $/{unit}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  giveawayBadge: {
    backgroundColor: "#E8F8EE",
  },
  saleBadge: {
    backgroundColor: theme.colors.mint[50],
  },
  text: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  saleText: {
    color: theme.colors.emerald[700],
  },
  giveawayText: {
    color: theme.colors.forest[500],
  },
  priceText: {
    fontSize: 10,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.text.secondary,
  },
});