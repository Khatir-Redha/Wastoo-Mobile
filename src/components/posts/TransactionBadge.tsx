import React from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '../../theme/tokens';

interface TransactionBadgeProps {
  type: 'donation' | 'sale';
  price?: number;
  unit?: string;
  size?: 'sm' | 'md';
}

export default function TransactionBadge({
  type,
  price,
  unit = 'kg',
  size = 'md',
}: TransactionBadgeProps) {
  const isDonation = type === 'donation';
  
  return (
    <View style={[
      styles.badge,
      size === 'sm' && styles.badgeSm,
      size === 'md' && styles.badgeMd,
      isDonation ? styles.donationBadge : styles.saleBadge,
    ]}>
      {isDonation ? (
        <>
          <MaterialCommunityIcons
            name="leaf"
            size={14}
            color={theme.colors.primary}
          />
          <Text style={[
            styles.text,
            size === 'sm' && styles.textSm,
            size === 'md' && styles.textMd,
            isDonation ? styles.donationText : styles.saleText,
          ]}>
            DON (Gratuit)
          </Text>
        </>
      ) : (
        <>
          <Text style={[
            styles.text,
            size === 'sm' && styles.textSm,
            size === 'md' && styles.textMd,
            isDonation ? styles.donationText : styles.saleText,
          ]}>
            VENTE • {price} DA / kg
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: theme.radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  
  badgeSm: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  
  badgeMd: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  
  donationBadge: {
    backgroundColor: '#E6F7F2',
  },
  
  saleBadge: {
    backgroundColor: theme.colors.gold[50],
  },
  
  text: {
    fontFamily: theme.typography.fontFamily.bold,
    letterSpacing: 0.5,
  },
  
  textSm: {
    fontSize: theme.typography.fontSize.xs.size,
  },
  
  textMd: {
    fontSize: theme.typography.fontSize.sm.size,
  },
  
  donationText: {
    color: theme.colors.primary,
  },
  
  saleText: {
    color: theme.colors.gold[600],
  },
  
  emoji: {
    fontSize: 14,
  },
  
  price: {
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  
  priceSm: {
    fontSize: theme.typography.fontSize.xs.size,
  },
  
  priceMd: {
    fontSize: theme.typography.fontSize.sm.size,
  },
  
  donationEmoji: {
    color: theme.colors.primary,
  },
  
  saleEmoji: {
    color: theme.colors.gold[600],
  },
});