import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
} from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { MapCenterResponse } from "../../../services/map.service";
import { theme } from "../../theme/tokens";

interface CenterPreviewCardProps {
  center: MapCenterResponse;
  distanceText: string;
  onViewDetails?: (centerId: number) => void;
  onGetDirections?: (center: MapCenterResponse) => void;
  isLoadingRoute?: boolean;
  onDismiss?: () => void;
  bottomOffset?: number;
}

export default function CenterPreviewCard({
  center,
  distanceText,
  onViewDetails,
  onGetDirections,
  isLoadingRoute = false,
  onDismiss,
  bottomOffset = 16,
}: CenterPreviewCardProps) {
  return (
    <View style={[styles.cardContainer, { bottom: bottomOffset }]}>
      <View style={styles.grabber} />
      <View style={styles.contentRow}>
        {/* Center icon badge */}
        <View style={styles.iconBadge}>
          <MaterialCommunityIcons
            name="recycle"
            size={28}
            color={theme.colors.emerald[600]}
          />
        </View>

        {/* Center info */}
        <View style={styles.detailsCol}>
          <View style={styles.headerRow}>
            <Text style={styles.title} numberOfLines={1}>
              {center.name}
            </Text>
            <View style={styles.centerBadge}>
              <Text style={styles.centerBadgeText}>Center</Text>
            </View>
            {onDismiss ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss selected center"
                onPress={onDismiss}
                hitSlop={8}
                style={styles.dismissButton}
              >
                <Feather name="x" size={18} color={theme.colors.text.tertiary} />
              </Pressable>
            ) : null}
          </View>

          {/* Address */}
          {center.address ? (
            <View style={styles.metaRow}>
              <Feather name="map-pin" size={12} color={theme.colors.text.tertiary} />
              <Text style={styles.metaText} numberOfLines={1}>
                {center.address}
              </Text>
            </View>
          ) : null}

          {/* Hours & Distance */}
          <View style={styles.metaRow}>
            {center.opening_hours ? (
              <View style={styles.hoursRow}>
                <Feather name="clock" size={12} color={theme.colors.text.tertiary} />
                <Text style={styles.metaText}>{center.opening_hours}</Text>
              </View>
            ) : null}
            <View style={styles.distanceBadge}>
              <Feather name="navigation" size={11} color={theme.colors.emerald[600]} />
              <Text style={styles.distanceText}>{distanceText}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Action Buttons: Directions (primary) + Details/Call */}
      <View style={styles.actionsRow}>
        {onGetDirections && (
          <Pressable
            style={[styles.directionsButton, isLoadingRoute && styles.buttonDisabled]}
            onPress={() => onGetDirections(center)}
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

        {onViewDetails && (
          <Pressable
            style={styles.detailsButton}
            onPress={() => onViewDetails(center.id)}
          >
            <Text style={styles.detailsButtonText}>Center Info</Text>
            <Feather name="chevron-right" size={16} color={theme.colors.emerald[600]} />
          </Pressable>
        )}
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
    alignItems: "center",
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.emerald[50],
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.emerald[100],
  },
  detailsCol: {
    flex: 1,
    marginLeft: 12,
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
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: theme.spacing.sm,
  },
  title: {
    fontSize: theme.typography.fontSize.md.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.text.primary,
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  centerBadge: {
    backgroundColor: theme.colors.emerald[100],
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.full,
  },
  centerBadgeText: {
    color: theme.colors.emerald[800],
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: theme.spacing.xs,
    gap: theme.spacing.md,
  },
  hoursRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.xs,
  },
  metaText: {
    fontSize: theme.typography.fontSize.xs.size,
    color: theme.colors['on-surface-variant'],
    fontFamily: theme.typography.fontFamily.regular,
  },
  distanceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.xs,
  },
  distanceText: {
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.emerald[600],
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
    marginTop: theme.spacing.lg,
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
    ...theme.shadows.sm,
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
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
});
