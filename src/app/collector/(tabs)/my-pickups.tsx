import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState, useCallback } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { theme } from '../../../theme/tokens';
import PickupService, { getPickupCreatedAtTimestamp, getPickupScheduledAt, Pickup, PickupStatus } from '../../../../services/pickup.service';
import { EmptyState, ScreenContainer, ScreenHeader, ListContainer, Toast } from '../../../components/ui';
import { normalizeImageUrl } from '../../../utils/image-utils';

const STATUS_STYLES: Record<PickupStatus, { bg: string; text: string; icon: string; label: string }> = {
  PENDING: { bg: theme.colors.status.pending.bg, text: theme.colors.status.pending.text, icon: 'clock-outline', label: 'Pending' },
  REQUESTED: { bg: theme.colors.emerald[50], text: theme.colors.emerald[800], icon: 'clipboard-outline', label: 'Requested' },
  ASSIGNED: { bg: theme.colors.emerald[50], text: theme.colors.emerald[800], icon: 'truck-outline', label: 'Assigned' },
  IN_TRANSIT: { bg: theme.colors.mint[50], text: theme.colors.emerald[800], icon: 'truck-fast-outline', label: 'In transit' },
  COLLECTED_PENDING_VERIFICATION: { bg: theme.colors.status.pending.bg, text: theme.colors.status.pending.text, icon: 'package-variant-closed', label: 'Awaiting verification' },
  COMPLETED: { bg: theme.colors.emerald[50], text: theme.colors.emerald[800], icon: 'check-circle-outline', label: 'Completed' },
  CANCELED: { bg: theme.colors.errorContainer, text: theme.colors.onErrorContainer, icon: 'cancel-outline', label: 'Cancelled' },
};

const formatScheduleDate = (value: string | null | undefined, options: Intl.DateTimeFormatOptions) => {
  if (!value || Number.isNaN(new Date(value).getTime())) return 'Schedule pending';
  return new Date(value).toLocaleDateString('en-GB', options);
};

export default function CollectorMyPickupsScreen() {
  const router = useRouter();

  const [pickups, setPickups] = useState<Pickup[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadPickups = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      const myPickups = await PickupService.getMyPickups();
      myPickups.sort((a, b) =>
        getPickupCreatedAtTimestamp(b) - getPickupCreatedAtTimestamp(a)
      );
      setPickups(myPickups);
    } catch (err: any) {
      console.error('Failed to load pickups:', err);
      setError(err?.response?.data?.message || 'Failed to load collections');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPickups(false);
  }, [loadPickups]);

  const handleRefresh = () => loadPickups(true);

  const handleStartTransit = async (id: number) => {
    try {
      await PickupService.startTransit(id);
      setPickups(prev => prev.map(p => p.id === id ? { ...p, status: PickupStatus.IN_TRANSIT } : p));
      showToast('Pickup started');
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to start transit';
      showToast(msg, 'error');
    }
  };

  const activePickups = pickups.filter(p =>
    p.status === PickupStatus.PENDING ||
    p.status === PickupStatus.REQUESTED ||
    p.status === PickupStatus.ASSIGNED ||
    p.status === PickupStatus.IN_TRANSIT
  );

  const awaitingVerificationPickups = pickups.filter(p =>
    p.status === PickupStatus.COLLECTED_PENDING_VERIFICATION
  );

  const completedPickups = pickups.filter(p =>
    p.status === PickupStatus.COMPLETED
  );

  const cancelledPickups = pickups.filter(p =>
    p.status === PickupStatus.CANCELED
  );

  const renderPickup = ({ item }: { item: Pickup }) => {
    const statusStyle = STATUS_STYLES[item.status as PickupStatus] || STATUS_STYLES.PENDING;
    const postTitle = item.post?.title || 'Unknown Post';
    const unit = ['ORGANIC', 'HAZARDOUS'].includes(item.post?.category || '') ? 'L' : 'kg';
    const scheduledAt = getPickupScheduledAt(item);
    const imagePath = item.post?.images?.[0]?.url?.trim();
    const imageUrl = imagePath ? normalizeImageUrl(imagePath).url : null;

    return (
      <Pressable key={item.id} onPress={() => router.push(`/collector/pickup/${item.id}`)} style={styles.pickupCard} accessibilityRole="button">
        <View style={styles.cardHeader}>
          <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
            <View style={[styles.statusDot, { backgroundColor: statusStyle.text }]} />
            <Text style={[styles.statusText, { color: statusStyle.text }]}>
              {statusStyle.label}
            </Text>
          </View>
          <Text style={styles.dateText}>
            {formatScheduleDate(scheduledAt, { day: 'numeric', month: 'short' })}
          </Text>
        </View>

        <View style={styles.cardContent}>
          <View style={styles.imageWrapper}>
            {imageUrl ? (
              <Image source={{ uri: imageUrl }} style={styles.pickupImage} contentFit="cover" />
            ) : (
              <MaterialCommunityIcons name="recycle" size={24} color={theme.colors.text.tertiary} />
            )}
          </View>

          <View style={styles.infoWrapper}>
            <Text style={styles.postTitle} numberOfLines={2}>{postTitle}</Text>
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <MaterialCommunityIcons name="calendar" size={14} color={theme.colors.text.tertiary} />
                <Text style={styles.metaText}>
                  {formatScheduleDate(scheduledAt, { weekday: 'short', day: 'numeric', month: 'short' })}
                </Text>
              </View>
              <View style={styles.metaItem}>
                <MaterialCommunityIcons name="weight-kilogram" size={14} color={theme.colors.text.tertiary} />
                <Text style={styles.metaText}>
                  {item.collected_weight != null
                    ? `${item.collected_weight} ${unit} collected`
                    : 'Quantity not reported'}
                </Text>
              </View>
              {item.start_time && (
                <View style={styles.metaItem}>
                  <MaterialCommunityIcons name="clock" size={14} color={theme.colors.text.tertiary} />
                  <Text style={styles.metaText}>{item.start_time} - {item.end_time}</Text>
                </View>
              )}
            </View>
            {item.post?.address && (
              <View style={[styles.metaItem, styles.addressItem]}>
                <MaterialCommunityIcons name="map-marker-outline" size={14} color={theme.colors.text.tertiary} />
                <Text style={styles.metaText} numberOfLines={1}>{item.post.address}</Text>
              </View>
            )}
          </View>
        </View>

        {(item.status === PickupStatus.ASSIGNED || item.status === PickupStatus.IN_TRANSIT || item.status === PickupStatus.COLLECTED_PENDING_VERIFICATION) && (
          <View style={styles.actionBar}>
            {item.status === PickupStatus.ASSIGNED && (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  handleStartTransit(item.id);
                }}
                style={styles.primaryButton}
                accessibilityLabel="Start transit"
              >
                <MaterialCommunityIcons name="truck-fast-outline" size={16} color="#FFFFFF" />
                <Text style={styles.primaryButtonText}>Start Pickup</Text>
              </Pressable>
            )}
            {item.status === PickupStatus.IN_TRANSIT && (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  router.push(`/collector/pickup/confirm?id=${item.id}`);
                }}
                style={styles.reportButton}
                accessibilityLabel="Report collected quantity"
              >
                <MaterialCommunityIcons name="clipboard-check" size={16} color="#FFFFFF" />
                <Text style={styles.reportButtonText}>Report Quantity</Text>
              </Pressable>
            )}
            {item.status === PickupStatus.COLLECTED_PENDING_VERIFICATION && (
              <View style={styles.waitingContainer}>
                <MaterialCommunityIcons name="clock-alert-outline" size={16} color={theme.colors.status.pending.text} />
                <Text style={styles.waitingText}>Waiting for verification</Text>
              </View>
            )}
          </View>
        )}

        {item.status === PickupStatus.CANCELED && (
          <View style={styles.actionBar}>
            <Text style={styles.cancelledText}>This pickup was cancelled</Text>
          </View>
        )}
      </Pressable>
    );
  };

  if (loading) {
    return (
      <ScreenContainer
        backgroundColor={theme.colors.canvas.secondary}
        contentContainerStyle={{ paddingHorizontal: 0 }}
      >
        <ScreenHeader
          title="My pickups"
          subtitle="Active, completed and cancelled pickups"
          variant="citizen"
          showBell
          backgroundColor={theme.colors.canvas.secondary}
        />
        <ListContainer
          contentContainerStyle={styles.loadingList}
          showsVerticalScrollIndicator={false}
        >
          {[1, 2, 3].map(i => (
            <View key={i} style={styles.skeletonCard}>
              <View style={styles.skeletonHeader}>
                <View style={styles.skeletonBadge} />
                <View style={styles.skeletonDate} />
              </View>
              <View style={styles.skeletonContent}>
                <View style={styles.skeletonLine} />
                <View style={styles.skeletonShortLine} />
              </View>
            </View>
          ))}
        </ListContainer>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      backgroundColor={theme.colors.canvas.secondary}
      contentContainerStyle={{ paddingHorizontal: 0 }}
    >
      <ScreenHeader
        title="My pickups"
        subtitle="Assigned, active and completed pickups"
        variant="citizen"
        showBell
        backgroundColor={theme.colors.canvas.secondary}
      />

      {error && (
        <View style={styles.errorBanner}>
          <MaterialCommunityIcons name="alert-circle-outline" size={18} color={theme.colors.error} />
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={handleRefresh} style={styles.retryButton}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      )}

      <ListContainer
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.emerald[500]}
          />
        }
        contentContainerStyle={styles.listContent}
      >
        {[
          { section: 'Active', items: activePickups },
          { section: 'Awaiting verification', items: awaitingVerificationPickups },
          { section: 'Completed', items: completedPickups },
          { section: 'Cancelled', items: cancelledPickups },
        ].map(section => {
          if (section.items.length === 0) return null;
          return (
            <View key={section.section} style={styles.section}>
              <View style={styles.groupHeader}>
                <Text style={styles.groupTitle}>{section.section}</Text>
                <Text style={styles.groupCount}>{section.items.length} pickup{section.items.length !== 1 ? 's' : ''}</Text>
              </View>
              <View>
                {section.items.map((item: Pickup) => renderPickup({ item }))}
              </View>
            </View>
          );
        })}
        {pickups.length === 0 && (
          <EmptyState
            icon="truck-outline"
            title="No pickups yet"
            description="Accepted and completed pickups will appear here."
          />
        )}
      </ListContainer>

      {toast && <Toast visible={true} message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.canvas.secondary,
  },
  listContainer: {
    paddingBottom: theme.layout.tabBarBottom,
  },
  loadingList: {
    flexGrow: 1,
    paddingHorizontal: theme.layout.compactPadding,
    paddingTop: 8,
  },
  skeletonCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    padding: 16,
    marginBottom: theme.spacing.md,
  },
  skeletonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  skeletonBadge: {
    width: 80,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#F0F0F0',
  },
  skeletonDate: {
    width: 60,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#F0F0F0',
  },
  skeletonContent: {
    gap: 8,
  },
  skeletonLine: {
    width: '100%',
    height: 14,
    borderRadius: 7,
    backgroundColor: '#F0F0F0',
    marginBottom: 4,
  },
  skeletonShortLine: {
    width: '60%',
    height: 14,
    borderRadius: 7,
    backgroundColor: '#F0F0F0',
  },
  listContent: {
    paddingHorizontal: theme.layout.compactPadding,
    paddingBottom: theme.layout.tabBarBottom + theme.spacing.md,
  },
  section: {
    marginBottom: theme.spacing.sm,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 0,
    paddingVertical: theme.spacing.sm,
  },
  groupTitle: {
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.text.primary,
  },
  groupCount: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.tertiary,
  },
  pickupCard: {
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.lg,
    marginBottom: theme.spacing.md,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.sm,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  dateText: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  cardContent: {
    flexDirection: 'row',
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    gap: theme.spacing.md,
  },
  imageWrapper: {
    width: 72,
    height: 72,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.canvas.tertiary,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  pickupImage: {
    width: '100%',
    height: '100%',
  },
  infoWrapper: {
    flex: 1,
    justifyContent: 'center',
  },
  postTitle: {
    fontSize: theme.typography.fontSize.lg.size,
    lineHeight: theme.typography.fontSize.lg.lineHeight,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  addressItem: {
    marginTop: theme.spacing.sm,
  },
  metaText: {
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.secondary,
  },
  actionBar: {
    padding: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.default,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: theme.spacing.sm,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: 40,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  reportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: 40,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.status.pending.text,
    borderRadius: theme.radius.md,
  },
  reportButtonText: {
    color: '#FFFFFF',
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  waitingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: 40,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.status.pending.bg,
    borderRadius: theme.radius.md,
  },
  waitingText: {
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.status.pending.text,
  },
  successButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: theme.colors.emerald[700],
    borderRadius: theme.radius.md,
  },
  successButtonText: {
    color: '#FFFFFF',
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: 40,
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.emerald[500],
    borderRadius: theme.radius.md,
  },
  secondaryButtonText: {
    color: theme.colors.emerald[600],
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  cancelledText: {
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.tertiary,
  },
  errorBanner: {
    marginHorizontal: theme.layout.compactPadding,
    marginTop: theme.spacing.sm,
    padding: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.errorContainer,
    borderWidth: 1,
    borderColor: theme.colors.errorContainer,
    borderRadius: theme.radius.md,
  },
  errorText: {
    flex: 1,
    color: theme.colors.onErrorContainer,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  retryButton: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.sm,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 48,
  },
  emptyTitle: {
    marginTop: 16,
    color: theme.colors.forest[500],
    fontSize: 18,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  emptyDescription: {
    marginTop: 6,
    color: theme.colors.text.tertiary,
    fontSize: 14,
    textAlign: 'center',
    fontFamily: theme.typography.fontFamily.regular,
    lineHeight: 20,
  },
});
