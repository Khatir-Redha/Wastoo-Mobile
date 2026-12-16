import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '../../theme/tokens';

type MaterialType = 'ALL' | 'PLASTIC' | 'PAPER' | 'METAL' | 'GLASS' | 'TEXTILE' | 'ORGANIC' | 'HAZARDOUS' | 'MIXED';

interface MaterialCategoryChipProps {
  material: MaterialType;
  icon?: string;
  label: string;
  isSelected?: boolean;
  onSelect?: () => void;
  showQuantity?: boolean;
  quantity?: number;
  unit?: string;
}

const MATERIAL_COLORS: Record<MaterialType, { bg: string; text: string; icon: string } | null> = {
  ALL: null,
  PLASTIC: { bg: '#0284C7', text: '#FFFFFF', icon: 'recycle' },
  PAPER: { bg: '#D97706', text: '#FFFFFF', icon: 'file' },
  METAL: { bg: '#475569', text: '#FFFFFF', icon: 'factory' },
  GLASS: { bg: '#059669', text: '#FFFFFF', icon: 'glass-wine' },
  TEXTILE: { bg: '#7C3AED', text: '#FFFFFF', icon: 'tshirt-crew-outline' },
  ORGANIC: { bg: '#65A30D', text: '#FFFFFF', icon: 'leaf' },
  HAZARDOUS: { bg: '#6B7280', text: '#FFFFFF', icon: 'alert-octagon' },
  MIXED: { bg: '#6B7280', text: '#FFFFFF', icon: 'package-variant-closed' },
};

export default function MaterialCategoryChip({
  material,
  icon,
  label,
  isSelected = false,
  onSelect,
  showQuantity = false,
  quantity,
  unit = 'kg',
}: MaterialCategoryChipProps) {
  const colors = MATERIAL_COLORS[material];
  const isAll = material === 'ALL';
  
  const handlePress = () => {
    if (onSelect) onSelect();
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={!onSelect}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      style={[
        styles.chip,
        isAll && styles.allChip,
        isSelected && colors && { backgroundColor: colors.bg },
      ]}
      activeOpacity={0.8}
    >
      <View style={styles.chipContent}>
        {!isAll && icon ? (
          <MaterialCommunityIcons
            name={icon as any}
            size={16}
            color={isAll ? theme.colors.primary : theme.colors.text.inverse}
          />
        ) : null}
        {!isAll && !icon && colors ? (
          <MaterialCommunityIcons
            name={colors.icon as any}
            size={16}
            color={theme.colors.text.inverse}
          />
        ) : null}
        <Text style={[
          styles.label,
          isAll && { color: theme.colors.primary },
          isSelected && colors && { color: colors.text },
        ]}>
          {label}
        </Text>
        {showQuantity && quantity !== undefined && (
          <View style={[
            styles.quantityBadge,
            isAll && styles.allQuantityBadge,
          ]}>
            <Text style={[
              styles.quantityText,
              isAll ? styles.allQuantityText : { color: colors?.text ?? theme.colors.text.tertiary },
            ]}>
              {quantity}{unit}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 36,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: theme.colors['surface-container-lowest'],
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    marginRight: theme.spacing.sm,
  },
  
  allChip: {
    backgroundColor: theme.colors['surface-container-lowest'],
    borderColor: theme.colors['outline'],
  },
  
  chipContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  
  label: {
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors['on-surface-variant'],
  },
  
  quantityBadge: {
    backgroundColor: theme.colors.emerald[100],
    borderRadius: theme.radius.full,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 6,
    minWidth: 20,
    alignItems: 'center',
  },
  
  quantityText: {
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors['on-surface'],
  },
  
  allQuantityBadge: {
    backgroundColor: theme.colors['surface-container'],
  },
  
  allQuantityText: {
    color: theme.colors['on-surface-variant'],
  },
});