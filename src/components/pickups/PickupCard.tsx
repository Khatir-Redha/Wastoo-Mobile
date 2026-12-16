import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { Image } from 'expo-image';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '../../theme/tokens';
import type { Pickup, PickupStatus } from '../../services/pickup.service';
import { normalizeImageUrl, getFallbackImageUrl } from '../../utils/image-utils';

const screenWidth = Dimensions.get('window').width;

type PickupCardProps = {
  pickup: Pickup;
  onPress: () => void;
  isOwner: boolean;
};

const MATERIAL_CATEGORIES = {
  PLASTIC: { name: 'Plastique', color: '#0284C7' },
  PAPER: { name: 'Papier', color: '#D97706' },
  METAL: { name: 'Métal', color: '#475569' },
  GLASS: { name: 'Verre', color: '#059669' },
  TEXTILE: { name: 'Textile', color: '#7C3AED' },
  ORGANIC: { name: 'Organique', color: '#65A30D' },
  HAZARDOUS: { name: 'Dangereux', color: '#6B7280' },
  MIXED: { name: 'Mélange', color: '#6B7280' },
} as const;

const getQuantityUnit = (category?: string) => {
  const liquidCategories = ['ORGANIC', 'HAZARDOUS'];
  return (liquidCategories as string[]).includes(category || '') ? 'L' : 'kg';
};

const PICKUP_STATUS_CONFIG: Record<PickupStatus, { 
  label: string; 
  bg: string; 
  text: string;
  icon: string;
} > = {
  PENDING: { 
    label: 'En attente', 
    bg: '#FFF8E1', 
    text: '#F59E0B',
    icon: 'clock-outline'
  },
  REQUESTED: { 
    label: 'Demandé', 
    bg: '#E8F8EE', 
    text: '#1E5631',
    icon: 'clipboard-outline'
  },
  ASSIGNED: { 
    label: 'Assigné', 
    bg: '#EFF6FF', 
    text: '#3B82F6',
    icon: 'truck-outline'
  },
  IN_TRANSIT: { 
    label: 'En transit', 
    bg: '#F5F3FF', 
    text: '#8B5CF6',
    icon: 'truck-fast-outline'
  },
  COLLECTED_PENDING_VERIFICATION: { 
    label: 'Vérification', 
    bg: '#FFF4E6', 
    text: '#E67E22',
    icon: 'package-variant-closed'
  },
  COMPLETED: { 
    label: 'Terminé', 
    bg: '#E8F8EE', 
    text: '#1E5631',
    icon: 'check-circle-outline'
  },
  CANCELED: { 
    label: 'Annulé', 
    bg: '#FEF2F2', 
    text: '#EF4444',
    icon: 'cancel-outline'
  }
};

export default function PickupCard({ pickup, onPress, isOwner }: PickupCardProps) {
  const statusConfig = PICKUP_STATUS_CONFIG[pickup.status] || PICKUP_STATUS_CONFIG.PENDING;
  const post = pickup.post;
  const categoryRaw = post?.category || 'GENERAL';
  const categoryInfo = (MATERIAL_CATEGORIES as Record<string, { name: string; color: string }>)[categoryRaw] || 
    { name: 'Général', color: '#6D7A6E' };
  
  const unit = getQuantityUnit(categoryRaw);
  const title = post?.title || 'Annonce sans titre';
  const description = post?.description || '';
  
  // Calculate quantity info
  const totalQty = post?.quantity || 0;
  const reservedQty = post?.reserved_quantity || 0;
  const collectedQty = post?.collected_quantity || 0;
  const availableQty = Math.max(0, totalQty - reservedQty - collectedQty);
  
  // Get image URL
  let rawUrl: string | undefined;
  if (post?.images?.[0]) {
    const img = post.images[0];
    rawUrl = typeof img === 'string' ? img : (img as any)?.url;
  }
  const imageUrl = rawUrl ? normalizeImageUrl(rawUrl).url || getFallbackImageUrl() : getFallbackImageUrl();

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'ASAP';
    return new Date(dateString).toLocaleDateString('fr-FR', { 
      day: 'numeric', 
      month: 'short', 
      year: 'numeric' 
    });
  };

  const formatDateTime = (dateString?: string) => {
    if (!dateString) return 'ASAP';
    return new Date(dateString).toLocaleDateString('fr-FR', { 
      weekday: 'short', 
      day: 'numeric', 
      month: 'short' 
    });
  };

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={styles.card}
    >
      {/* Header with Status Badge */}
      <View style={styles.cardHeader}>
        <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
          <MaterialCommunityIcons 
            name={statusConfig.icon as any} 
            size={14} 
            color={statusConfig.text} 
          />
          <Text style={[styles.statusText, { color: statusConfig.text }]}>
            {statusConfig.label}
          </Text>
        </View>
        
        {pickup.scheduled_date ? (
          <Text style={styles.dateText}>
            {formatDate(pickup.scheduled_date)}
          </Text>
        ) : (
          <Text style={styles.dateText}>ASAP</Text>
        )}
      </View>

      {/* Card Content */}
      <View style={styles.cardContent}>
        {/* Post Image */}
        <View style={styles.imageWrapper}>
          <Image
            source={{ uri: imageUrl }}
            style={styles.postImage}
            contentFit="contain"
            fallback={getFallbackImageUrl()}
          />
          <View style={styles.imageOverlay} />
        </View>

        {/* Post Info */}
        <View style={styles.infoWrapper}>
          {/* Category Badge */}
          <View style={[styles.categoryBadge, { backgroundColor: categoryInfo.color }]}>
            <Text style={styles.categoryText}>{categoryInfo.name}</Text>
          </View>

          {/* Title */}
          <Text style={styles.postTitle} numberOfLines={2}>
            {title}
          </Text>

          {/* Description (optional, truncated) */}
          {description ? (
            <Text style={styles.postDescription} numberOfLines={2}>
              {description}
            </Text>
          ) : null}

          {/* Quantity Info */}
          <View style={styles.quantityRow}>
            <View style={styles.qtyInfo}>
              <Text style={styles.qtyLabel}>Quantité:</Text>
              <Text style={styles.qtyValue}>
                {isOwner 
                  ? `${availableQty > 0 ? availableQty : totalQty} ${unit}`
                  : `${totalQty > 0 ? totalQty : 0} ${unit}`
                }
              </Text>
            </View>
            
            <View style={styles.qtyInfo}>
              <MaterialCommunityIcons 
                name="calendar" 
                size={14} 
                color={theme.colors.text.tertiary} 
              />
              <Text style={styles.scheduleText}>
                {pickup.scheduled_date 
                  ? formatDateTime(pickup.scheduled_date)
                  : 'ASAP'
                }
              </Text>
            </View>
          </View>

          {/* Time Window (if available) */}
          {pickup.start_time && (
            <View style={styles.timeRow}>
              <MaterialCommunityIcons 
                name="clock" 
                size={14} 
                color={theme.colors.text.tertiary} 
              />
              <Text style={styles.timeText}>
                {pickup.start_time} - {pickup.end_time}
              </Text>
            </View>
          )}

          {/* Contact Number (for citizen view) */}
          {isOwner && pickup.contact_number && (
            <View style={styles.contactRow}>
              <MaterialCommunityIcons 
                name="phone" 
                size={14} 
                color={theme.colors.text.tertiary} 
              />
              <Text style={styles.contactText}>
                {pickup.contact_number}
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.canvas.primary,
    borderRadius: theme.radius.xl,
    marginHorizontal: 16,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    ...theme.shadows.sm,
  },
  
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border.light,
  },
  
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  
  statusText: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  
  dateText: {
    color: theme.colors.text.tertiary,
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.medium,
    flex: 1,
    textAlign: 'right',
  },
  
  cardContent: {
    flexDirection: 'row',
    padding: 14,
    gap: 12,
  },
  
  imageWrapper: {
    width: 80,
    height: 80,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.canvas.tertiary,
    overflow: 'hidden',
    position: 'relative',
  },
  
  postImage: {
    width: '100%',
    height: '100%',
  },
  
  imageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
  },
  
  infoWrapper: {
    flex: 1,
    justifyContent: 'center',
  },
  
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
    marginBottom: 6,
    alignSelf: 'flex-start',
  },
  
  categoryText: {
    color: theme.colors.text.inverse,
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  
  postTitle: {
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.text.primary,
    lineHeight: 20,
    marginBottom: 4,
  },
  
  postDescription: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.text.secondary,
    lineHeight: 16,
    marginBottom: 6,
  },
  
  quantityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  
  qtyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  
  qtyLabel: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.secondary,
  },
  
  qtyValue: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.text.primary,
  },
  
  scheduleText: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.secondary,
  },
  
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  
  timeText: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.tertiary,
  },
  
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  
  contactText: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.secondary,
  },
});