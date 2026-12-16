import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '../../theme/tokens';
import type { Post } from '../../../services/post.service';
import { normalizeImageUrl } from '../../utils/image-utils';

type MarketplacePostCardProps = {
  post: Post;
  onViewDetails: () => void;
};

const CATEGORY_CONFIG: Record<string, { label: string; color: string }> = {
  PLASTIC: { label: 'Plastique', color: theme.colors.category.plastic },
  PAPER: { label: 'Papier et carton', color: theme.colors.category.paper },
  METAL: { label: 'Métal', color: theme.colors.category.metal },
  GLASS: { label: 'Verre', color: theme.colors.category.glass },
  TEXTILE: { label: 'Textile', color: theme.colors.category.textile },
  ORGANIC: { label: 'Organique', color: theme.colors.category.organic },
  HAZARDOUS: { label: 'Spécifique', color: theme.colors.category.general },
  MIXED: { label: 'Mélange', color: theme.colors.category.general },
};

const getQuantityUnit = (category?: string) =>
  category === 'ORGANIC' || category === 'HAZARDOUS' ? 'L' : 'kg';

const formatQuantity = (value: number) =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(value);

export default function MarketplacePostCard({
  post,
  onViewDetails,
}: MarketplacePostCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const category = post.category ?? '';
  const categoryInfo = CATEGORY_CONFIG[category] ?? {
    label: 'Matière recyclable',
    color: theme.colors.category.general,
  };
  const total = post.quantity ?? 0;
  const available = Math.max(
    0,
    post.available_quantity ?? total - (post.reserved_quantity ?? 0) - (post.collected_quantity ?? 0),
  );
  const unit = getQuantityUnit(category);
  const isAvailable = post.status === 'OPEN' && available > 0;
  const statusLabel = isAvailable
    ? 'Disponible'
    : post.status === 'COMPLETED'
      ? 'Terminée'
      : 'Indisponible';
  const price = typeof post.price === 'number' && post.price > 0
    ? new Intl.NumberFormat('fr-DZ', { style: 'currency', currency: 'DZD', maximumFractionDigits: 0 }).format(post.price)
    : null;
  const imagePath = post.images?.[0]?.url?.trim();
  const imageUrl = imagePath ? normalizeImageUrl(imagePath).url : undefined;
  const location = post.address?.trim() || post.location?.trim();
  const date = post.createdAt && !Number.isNaN(Date.parse(post.createdAt))
    ? new Date(post.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
    : null;

  useEffect(() => {
    setImageFailed(false);
  }, [imageUrl]);

  return (
    <Pressable
      onPress={onViewDetails}
      style={styles.card}
      android_ripple={{ color: theme.colors.surfaceContainerHigh }}
      accessibilityRole="button"
      accessibilityLabel={`Voir l'annonce ${post.title || 'sans titre'}, ${categoryInfo.label}, ${formatQuantity(available)} ${unit} disponibles`}
    >
      <View style={styles.mainRow}>
        <View style={styles.imageFrame}>
          {imageUrl && !imageFailed ? (
            <Image
              source={{ uri: imageUrl }}
              style={styles.image}
              resizeMode="cover"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <MaterialCommunityIcons
              name="recycle"
              size={28}
              color={theme.colors.text.tertiary}
            />
          )}
        </View>

        <View style={styles.content}>
          <View style={styles.categoryRow}>
            <View style={styles.categoryLabel}>
              <View style={[styles.categoryDot, { backgroundColor: categoryInfo.color }]} />
              <Text style={styles.categoryText} numberOfLines={1}>
                {categoryInfo.label}
              </Text>
            </View>
            <Text style={[styles.statusText, !isAvailable && styles.statusTextUnavailable]}>
              {statusLabel}
            </Text>
          </View>

          <Text style={styles.title} numberOfLines={2}>
            {post.title?.trim() || 'Annonce sans titre'}
          </Text>

          <View style={styles.metaRow}>
            <MaterialCommunityIcons name="scale" size={16} color={theme.colors.text.secondary} />
            <Text style={styles.metaText} numberOfLines={1}>
              {formatQuantity(available)} {unit} disponibles
            </Text>
          </View>

          {location ? (
            <View style={styles.metaRow}>
              <MaterialCommunityIcons name="map-marker-outline" size={16} color={theme.colors.text.secondary} />
              <Text style={styles.metaText} numberOfLines={1}>{location}</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.offerText}>
          {price ? `À vendre · ${price}` : 'À donner'}
          {date ? ` · ${date}` : ''}
        </Text>
        <View style={styles.detailsLink}>
          <Text style={styles.detailsText}>Voir l’annonce</Text>
          <MaterialCommunityIcons name="chevron-right" size={18} color={theme.colors.primary} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.canvas.primary,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    overflow: 'hidden',
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.md,
  },
  imageFrame: {
    width: 96,
    height: 96,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  content: {
    flex: 1,
    minHeight: 96,
    justifyContent: 'center',
    gap: theme.spacing.xs,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  categoryLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    flex: 1,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  categoryText: {
    flexShrink: 1,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  statusText: {
    color: theme.colors.emerald[700],
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  statusTextUnavailable: {
    color: theme.colors.text.tertiary,
  },
  title: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.lg.size,
    lineHeight: theme.typography.fontSize.lg.lineHeight,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  metaText: {
    flex: 1,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    lineHeight: theme.typography.fontSize.sm.lineHeight,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.default,
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  offerText: {
    flex: 1,
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
    lineHeight: theme.typography.fontSize.sm.lineHeight,
  },
  detailsLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailsText: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
});
