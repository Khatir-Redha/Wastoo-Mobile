import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import React, { useState } from "react";
import { normalizeImageUrl } from "../../utils/image-utils";
import { getPostQuantities } from "../../utils/post-quantities";
import {
  Alert,
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { Post } from "../../../services/post.service";
import { theme } from "../../theme/tokens";

type PostCardProps = {
  post: Post;
  isOwner: boolean;
  ownerName?: string;
  onViewDetails: () => void;
  onRequestPickup?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
};

const MATERIAL_CATEGORIES = {
  PLASTIC: { name: "Plastic", icon: "recycle" as const },
  ORGANIC: { name: "Organic", icon: "leaf" as const },
  GLASS: { name: "Glass", icon: "bottle-wine" as const },
  METAL: { name: "Metal", icon: "cube" as const },
  PAPER: { name: "Paper", icon: "newspaper-variant" as const },
  TEXTILE: { name: "Textile", icon: "tshirt-crew" as const },
  HAZARDOUS: { name: "Hazardous", icon: "alert-octagon" as const },
  MIXED: { name: "Mixed", icon: "package-variant-closed" as const },
} as const;

const imageUrls = (post: Post) =>
  (post.images ?? [])
    .map((image) => normalizeImageUrl(image.url))
    .map((result) => result.url)
    .filter((url): url is string => Boolean(url?.trim()));

const relativeTime = (date?: string) => {
  if (!date) return "Recently posted";
  const timestamp = new Date(date).getTime();
  if (!Number.isFinite(timestamp)) return "Recently posted";

  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `${days}d ago` : new Date(date).toLocaleDateString();
};

const statusLabel = (status?: string) => {
  switch (status?.toUpperCase()) {
    case "OPEN":
      return "Available";
    case "CLAIMED":
      return "Pickup requested";
    case "COMPLETED":
      return "Collected";
    case "DELETED":
      return "Unavailable";
    default:
      return status ?? "Status unavailable";
  }
};

const formatCategory = (category?: string) => {
  if (!category) return "General";
  return category.charAt(0) + category.slice(1).toLowerCase();
};

function ImageFallback() {
  return (
    <View style={styles.imageFallback}>
      <MaterialCommunityIcons
        name="recycle"
        size={42}
        color={theme.colors.mint[500]}
      />
      <Text style={styles.imageFallbackText}>No photo available</Text>
    </View>
  );
}

export default function PostCard({
  post,
  isOwner,
  ownerName,
  onViewDetails,
  onRequestPickup,
  onEdit,
  onDelete,
}: PostCardProps) {
  const images = imageUrls(post);
  const [mediaWidth, setMediaWidth] = useState(
    Math.max(1, Dimensions.get("window").width - 36),
  );
  const [activeImage, setActiveImage] = useState(0);
  const [failedImages, setFailedImages] = useState<string[]>([]);
  
  const title = post.title?.trim() || "Recyclable material";
  const categoryRaw = post.category || "ORGANIC";
  const categoryFormatted = formatCategory(categoryRaw);
  const categoryInfo = (MATERIAL_CATEGORIES as Record<string, { name: string; icon: string }>)[categoryRaw] || 
    { name: categoryFormatted, icon: "recycle" };
  
  const quantities = getPostQuantities(post);
  const totalQuantity = quantities.total ?? post.quantity ?? 0;
  const availableQuantity = quantities.available ?? Math.max(0, totalQuantity - (post.reserved_quantity ?? 0) - (post.collected_quantity ?? 0));
  const unit = quantities.unit;
  
  const isSale = post.price && post.price > 0;
  const canManage = isOwner && post.status?.toUpperCase() === "OPEN";
  const isAvailable = post.status?.toUpperCase() === "OPEN";
  
  const location = post.address || post.location;
  const hasCoordinates = post.latitude !== null && post.longitude !== null;
  const createdAt = post.createdAt ? new Date(post.createdAt) : new Date();
  
  const displayName =
    post.author?.name ||
    post.User?.name ||
    (isOwner ? ownerName : undefined) ||
    "Wastoo member";
  const avatar = post.author?.photo || post.author?.avatar || post.User?.photo;

  const handleOptions = () => {
    const options: {
      text: string;
      style?: "cancel" | "destructive";
      onPress?: () => void;
    }[] = [{ text: "Cancel", style: "cancel" }];

    if (onEdit) options.unshift({ text: "Edit listing", onPress: onEdit });
    if (onDelete) {
      options.splice(options.length - 1, 0, {
        text: "Delete listing",
        style: "destructive",
        onPress: () =>
          Alert.alert(
            "Delete this listing?",
            "This listing will no longer be visible to collectors.",
            [
              { text: "Keep listing", style: "cancel" },
              { text: "Delete", style: "destructive", onPress: onDelete },
            ],
          ),
      });
    }

    Alert.alert("Listing options", undefined, options);
  };

  const handleMediaScroll = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    setActiveImage(
      Math.round(
        event.nativeEvent.contentOffset.x /
          event.nativeEvent.layoutMeasurement.width,
      ),
    );
  };

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onViewDetails}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
      ]}
    >
      {/* Header with Author */}
      <View style={styles.header}>
        {avatar ? (
          <Image source={{ uri: avatar }} style={styles.avatar} contentFit="cover" />
        ) : (
          <View style={styles.avatarFallback}>
            <MaterialCommunityIcons
              name="account"
              size={20}
              color={theme.colors.text.primary}
            />
          </View>
        )}
        <View style={styles.authorInfo}>
          <Text numberOfLines={1} style={styles.authorName}>
            {displayName}
            {isOwner ? " · You" : ""}
          </Text>
          {location ? (
            <Text numberOfLines={1} style={styles.locationText}>
              {location} • {relativeTime(createdAt.toISOString())}
            </Text>
          ) : hasCoordinates ? (
            <Text numberOfLines={1} style={styles.locationText}>
              Location set • {relativeTime(createdAt.toISOString())}
            </Text>
          ) : null}
        </View>
        {canManage ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Listing options"
            onPress={handleOptions}
            hitSlop={8}
            style={styles.optionsButton}
          >
            <Feather
              name="more-horizontal"
              size={22}
              color={theme.colors.text.secondary}
            />
          </Pressable>
        ) : null}
      </View>

      {/* Image Section */}
      <View
        style={styles.media}
        onLayout={(event) => setMediaWidth(event.nativeEvent.layout.width)}
      >
        {images.length ? (
          <>
            <ScrollView
              horizontal
              pagingEnabled
              nestedScrollEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={handleMediaScroll}
              accessibilityLabel={`${images.length} listing photos`}
            >
              {images.map((url, index) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`View ${title}, photo ${index + 1}`}
                  key={`${url}-${index}`}
                  onPress={onViewDetails}
                >
                  {failedImages.includes(url) ? (
                    <View style={[styles.mediaImage, { width: mediaWidth }]}>
                      <ImageFallback />
                    </View>
                  ) : (
                    <Image
                      source={{ uri: url }}
                      style={[styles.mediaImage, { width: mediaWidth }]}
                      contentFit="cover"
                      onError={() =>
                        setFailedImages((current) =>
                          current.includes(url) ? current : [...current, url],
                        )
                      }
                    />
                  )}
                </Pressable>
              ))}
            </ScrollView>
            {images.length > 1 ? (
              <View style={styles.imagePagination}>
                {images.map((url, index) => (
                  <View
                    key={`${url}-dot-${index}`}
                    style={[
                      styles.imageDot,
                      index === activeImage && styles.imageDotActive,
                    ]}
                  />
                ))}
              </View>
            ) : null}
          </>
        ) : (
          <ImageFallback />
        )}
      </View>

      {/* Content Section */}
      <View style={styles.content}>
        {/* Title and Category Badge */}
        <View style={styles.titleRow}>
          <Pressable
            accessibilityRole="button"
            onPress={onViewDetails}
            style={styles.titleButton}
          >
            <Text numberOfLines={2} style={styles.title}>
              {title}
            </Text>
          </Pressable>
        </View>

        {/* Description */}
        {post.description ? (
          <Text numberOfLines={2} style={styles.description}>
            {post.description}
          </Text>
        ) : null}

        {/* Category Badge */}
        <View style={styles.badgeRow}>
          <View style={styles.categoryBadge}>
            <MaterialCommunityIcons
              name={categoryInfo.icon as any}
              size={14}
              color={theme.colors.text.inverse}
            />
            <Text style={styles.categoryText}>{categoryFormatted}</Text>
          </View>
          
          {/* Listing Type Badge */}
          <View style={[
            styles.listingTypeBadge,
            isSale ? styles.saleBadge : styles.giveawayBadge
          ]}>
            <Text style={[
              styles.listingTypeText,
              isSale ? styles.saleText : styles.giveawayText
            ]}>
              {isSale ? "Sale" : "Giveaway"}
            </Text>
            {isSale && post.price && (
              <Text style={styles.priceText}>
                {post.price.toLocaleString()} $/{unit === 'L' ? 'L' : 'kg'}
              </Text>
            )}
          </View>
        </View>

        {/* Info Row: Quantity and Status */}
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Feather
              name="package"
              size={15}
              color={theme.colors.emerald[600]}
            />
            <Text style={styles.infoText}>
              {availableQuantity > 0 ? `${availableQuantity.toFixed(1)} available` : `${totalQuantity.toFixed(1)} ${unit}`}
            </Text>
          </View>
          
          <View
            style={[
              styles.statusBadge,
              isAvailable ? styles.availableBadge : styles.unavailableBadge,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                isAvailable ? styles.availableDot : styles.unavailableDot,
              ]}
            />
            <Text
              style={[
                styles.statusText,
                isAvailable ? styles.availableText : styles.unavailableText,
              ]}
            >
              {statusLabel(post.status)}
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            onPress={onViewDetails}
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.secondaryButtonText}>Details</Text>
          </Pressable>
          {onRequestPickup ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !isAvailable }}
              disabled={!isAvailable}
              onPress={onRequestPickup}
              style={({ pressed }) => [
                styles.primaryButton,
                !isAvailable && styles.disabledButton,
                pressed && isAvailable && styles.buttonPressed,
              ]}
            >
              {isAvailable ? (
                <>
                  <Feather
                    name="truck"
                    size={16}
                    color={theme.colors.text.inverse}
                  />
                  <Text style={styles.primaryButtonText}>Request</Text>
                </>
              ) : (
                <Text style={styles.primaryButtonText}>Unavailable</Text>
              )}
            </Pressable>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    overflow: "hidden",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E5EEE9",
    backgroundColor: "#FFFFFF",
    ...theme.shadows.sm,
  },
  cardPressed: {
    opacity: 0.95,
  },
  header: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.mint[50],
  },
  avatarFallback: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    backgroundColor: theme.colors.mint[50],
  },
  authorInfo: {
    flex: 1,
    marginLeft: 10,
  },
  authorName: {
    color: theme.colors.forest[500],
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  locationText: {
    flexShrink: 1,
    color: theme.colors.text.tertiary,
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.regular,
    marginTop: 2,
  },
  optionsButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  media: {
    width: "100%",
    aspectRatio: 1.3,
    overflow: "hidden",
    backgroundColor: "#EEF5F1",
  },
  mediaImage: {
    height: "100%",
    backgroundColor: "#EEF5F1",
  },
  imageFallback: {
    flex: 1,
    minHeight: 180,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EEF5F1",
  },
  imageFallbackText: {
    marginTop: 8,
    color: theme.colors.text.tertiary,
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.medium,
  },
  imagePagination: {
    position: "absolute",
    right: 0,
    bottom: 10,
    left: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 5,
  },
  imageDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.65)",
  },
  imageDotActive: {
    width: 16,
    backgroundColor: "#FFFFFF",
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  titleButton: {
    flex: 1,
  },
  title: {
    color: theme.colors.forest[500],
    fontSize: 16,
    lineHeight: 22,
    fontFamily: theme.typography.fontFamily.bold,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 6,
  },
  categoryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: theme.colors.emerald[500],
  },
  categoryText: {
    color: theme.colors.text.inverse,
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  listingTypeBadge: {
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
  listingTypeText: {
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
  description: {
    marginTop: 4,
    color: theme.colors.text.secondary,
    fontSize: 13,
    lineHeight: 18,
    fontFamily: theme.typography.fontFamily.regular,
  },
  infoRow: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  infoItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  infoText: {
    color: theme.colors.forest[500],
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.medium,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  availableBadge: {
    backgroundColor: "#EAF7F0",
  },
  unavailableBadge: {
    backgroundColor: "#F2F4F3",
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  availableDot: {
    backgroundColor: theme.colors.emerald[500],
  },
  unavailableDot: {
    backgroundColor: theme.colors.text.tertiary,
  },
  statusText: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  availableText: {
    color: theme.colors.emerald[700],
  },
  unavailableText: {
    color: theme.colors.text.tertiary,
  },
  footer: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
  },
  primaryButton: {
    minHeight: 36,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 12,
    backgroundColor: theme.colors.emerald[500],
  },
  secondaryButton: {
    minHeight: 36,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: theme.colors.mint[50],
  },
  primaryButtonText: {
    color: theme.colors.text.inverse,
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  secondaryButtonText: {
    color: theme.colors.emerald[700],
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  disabledButton: {
    backgroundColor: "#AEBBB5",
  },
  buttonPressed: {
    opacity: 0.8,
  },
});