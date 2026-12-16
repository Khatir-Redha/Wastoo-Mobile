import React from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { theme } from '../../theme/tokens';

interface QuantityBreakdownCardProps {
  total: number;
  reserved?: number;
  collected?: number;
  available: number;
  unit: string;
}

export default function QuantityBreakdownCard({
  total,
  reserved = 0,
  collected = 0,
  available,
  unit,
}: QuantityBreakdownCardProps) {
  const reservedQty = reserved ?? 0;
  const collectedQty = collected ?? 0;
  const availQty = available;
  
  const reservedPercent = total > 0 ? (reservedQty / total) * 100 : 0;
  const collectedPercent = total > 0 ? (collectedQty / total) * 100 : 0;
  const availablePercent = total > 0 ? (availQty / total) * 100 : 100;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Répartition du volume</Text>
      <Text style={styles.subtitle}>Gestion dynamique du stock</Text>
      
      {/* Progress rail */}
      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <View 
            style={[
              styles.reservedSegment,
              { width: `${reservedPercent}%` }
            ]} 
          />
          <View 
            style={[
              styles.collectedSegment,
              { width: `${collectedPercent}%` }
            ]} 
          />
          <View 
            style={[
              styles.availableSegment,
              { width: `${availablePercent}%` }
            ]} 
          />
        </View>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={styles.legendDotReserved} />
            <Text style={styles.legendTextReserved}>Réservé</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={styles.legendDotAvailable} />
            <Text style={styles.legendTextAvailable}>Disponible</Text>
          </View>
        </View>
      </View>
      
      {/* 4-column metric grid */}
      <View style={styles.grid}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Total</Text>
          <Text style={styles.metricValue}>{total}<Text style={styles.unit}>{unit}</Text></Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Réservé</Text>
          <Text style={[styles.metricValue, styles.reservedText]}>{reservedQty}<Text style={styles.unit}>{unit}</Text></Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Collecté</Text>
          <Text style={[styles.metricValue, styles.collectedText]}>{collectedQty}<Text style={styles.unit}>{unit}</Text></Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Disponible</Text>
          <Text style={[styles.metricValue, styles.availableText]}>{availQty}<Text style={styles.unit}>{unit}</Text></Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors['surface-container-lowest'],
    borderRadius: theme.radius['3xl'],
    padding: theme.spacing.md,
    shadowColor: '#172B2A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 1,
  },
  
  title: {
    fontSize: theme.typography.fontSize.md.size,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors['on-surface'],
    marginBottom: theme.spacing.xs,
  },
  
  subtitle: {
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors['on-surface-variant'],
    marginBottom: theme.spacing.md,
  },
  
  progressContainer: {
    marginBottom: theme.spacing.md,
  },
  
  progressTrack: {
    height: 8,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors['surface-dim'],
    overflow: 'hidden',
  },
  
  reservedSegment: {
    height: '100%',
    backgroundColor: '#6AF7CF',
  },
  
  collectedSegment: {
    height: '100%',
    backgroundColor: '#E6F7F2',
  },
  
  availableSegment: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },
  
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: theme.spacing.xs,
  },
  
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  
  legendDotReserved: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#6AF7CF',
  },
  
  legendDotAvailable: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.emerald[500],
  },
  
  legendTextReserved: {
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors['on-surface-variant'],
  },
  
  legendTextAvailable: {
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.primary,
  },
  
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
  },
  
  metricCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: theme.colors['surface-container-low'],
    borderRadius: theme.radius['2xl'],
    padding: theme.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  metricLabel: {
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors['on-surface-variant'],
    marginBottom: 4,
  },
  
  metricValue: {
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors['on-surface'],
  },
  
  unit: {
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors['on-surface-variant'],
  },
  
  reservedText: {
    color: theme.colors.warning,
  },
  
  collectedText: {
    color: theme.colors.success,
  },
  
  availableText: {
    color: theme.colors.emerald[500],
  },
});