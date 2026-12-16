import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import { MapPostResponse, PostStatus } from "../../../services/map.service";
import { theme } from "../../theme/tokens";
import { getCategoryColor, getCategoryIcon, getCategoryName } from "../../utils/category-utils";
import { getPostQuantities } from "../../utils/post-quantities";

interface PostPreviewCardProps {
  post: MapPostResponse;
  distanceText: string;
  onViewDetails: (postId: number) => void;
  onGetDirections?: (post: MapPostResponse) => void;
  isLoadingRoute?: boolean;
  onDismiss?: () => void;
  bottomOffset?: number;
}

const getStatusColor = (status: PostStatus) => {
  switch (status) {
    case PostStatus.OPEN: return theme.colors.emerald[500];
    case PostStatus.CLAIMED: return theme.colors.warning[500];
    case PostStatus.COMPLETED: return theme.colors.success;
    default: return theme.colors.text.tertiary;
  }
};

const getAvailabilityText = (post: MapPostResponse) => {
  const quantities = getPostQuantities(post);
  const available = quantities.available ?? 0;
  const total = quantities.total ?? 0;

  if (available <= 0) {
    return { text: "Fully Reserved", color: theme.colors.text.tertiary };
  }

  const unit = quantities.unit;

  return {
    text: `Available • ${available} / ${total} ${unit}`,
    color: theme.colors.emerald[600]
  };
};

export default function PostPreviewCard({
  post,
  distanceText,
  onViewDetails,
  onGetDirections,
  isLoadingRoute = false,
  onDismiss,
  bottomOffset = 16,
}: PostPreviewCardProps) {
  const imageUri = post.image;
  const availability = getAvailabilityText(post);

  return (
    <View style={[styles.cardContainer, { bottom: bottomOffset }]}>
      <View style={styles.grabber} />
      <View style={styles.contentRow}>
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            style={styles.thumbnail}
            contentFit="cover"
            transition={150}
          />
        ) : (
          <View style={styles.thumbnailFallback}>
            <MaterialCommunityIcons
              name="recycle"
              size={26}
              color={getCategoryColor(post.category)}
            />
          </View>
        )}

        <View style={styles.detailsCol}>
          <View style={styles.headerRow}>
            <Text style={styles.title} numberOfLines={2}>
              {post.title}
            </Text>
            <View style={styles.availabilityLabel}>
              <View style={[styles.statusDot, { backgroundColor: availability.color }]} />
              <Text style={[styles.availabilityText, { color: availability.color }]}>
                {availability.text}
              </Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <MaterialCommunityIcons
                name={getCategoryIcon(post.category) as any}
                size={14}
                color={getCategoryColor(post.category)}
              />
              <Text style={styles.categoryText}>
                {getCategoryName(post.category)}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Feather name="map-pin" size={12} color={theme.colors.text.quaternary} />
              <Text style={styles.distanceText}>{distanceText}</Text>
            </View>
          </View>
        </View>
        {onDismiss ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss selected post"
            onPress={onDismiss}
            hitSlop={8}
            style={styles.dismissButton}
          >
            <Feather name="x" size={18} color={theme.colors.text.tertiary} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.actionsRow}>
        {onGetDirections && (
          <Pressable
            accessibilityRole="button"
            style={[styles.directionsButton, isLoadingRoute && styles.buttonDisabled]}
            onPress={() => onGetDirections(post)}
            disabled={isLoadingRoute}
          >
            {isLoadingRoute ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <MaterialCommunityIcons
                  name="directions"
                  size={18}
                  color="#FFFFFF"
                />
                <Text style={styles.directionsButtonText}>Directions</Text>
              </>
            )}
          </Pressable>
        )}

        <Pressable
          accessibilityRole="button"
          style={styles.detailsButton}
          onPress={() => onViewDetails(post.id)}
        >
          <Text style={styles.detailsButtonText}>View Details</Text>
          <Feather name="chevron-right" size={16} color={theme.colors.emerald[600]} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    position: "absolute",
    left: 12,
    right: 12,
    backgroundColor: theme.colors.canvas.primary,
    borderRadius: theme.radius.lg,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    ...theme.shadows.sm,
    zIndex: 40,
    elevation: 4,
  },
  grabber: {
    alignSelf: "center",
    width: 34,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.border.light,
    marginBottom: theme.spacing.md,
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  thumbnail: {
    width: 72,
    height: 72,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors['surface-container'],
  },
  thumbnailFallback: {
    width: 72,
    height: 72,
    borderRadius: theme.radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.emerald[50],
  },
  detailsCol: {
    flex: 1,
    minHeight: 72,
    marginLeft: theme.spacing.sm,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  title: {
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.text.primary,
    flex: 1,
    lineHeight: theme.typography.fontSize.lg.lineHeight,
  },
  availabilityLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.xs,
    flexShrink: 0,
    paddingTop: theme.spacing.xs,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  availabilityText: {
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
  },
  categoryText: {
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.secondary,
  },
  distanceText: {
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.text.tertiary,
  },
  dismissButton: {
    width: 32,
    height: 32,
    borderRadius: theme.radius.sm,
    marginLeft: theme.spacing.xs,
    marginTop: theme.spacing.xs,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.canvas.secondary,
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
    marginTop: theme.spacing.md,
  },
  directionsButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.emerald[500],
    borderRadius: theme.radius.md,
    minHeight: 44,
    gap: theme.spacing.sm,
  },
  directionsButtonText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  detailsButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors['surface-container'],
    borderRadius: theme.radius.md,
    minHeight: 44,
    gap: theme.spacing.xs,
  },
  detailsButtonText: {
    color: theme.colors.emerald[600],
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
});