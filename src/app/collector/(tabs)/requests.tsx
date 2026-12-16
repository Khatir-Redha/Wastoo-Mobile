import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { theme } from '../../../theme/tokens';
import PickupService, { getPickupCreatedAt, getPickupCreatedAtTimestamp, getPickupScheduledAt, Pickup, PickupStatus } from '../../../../services/pickup.service';
import { EmptyState, ScreenContainer, ScreenHeader, SectionContainer, ListContainer, useToast } from '../../../components/ui';
import { normalizeImageUrl } from '../../../utils/image-utils';

const PICKUP_STATUS_CONFIG: Record<PickupStatus, {
  label: string;
  bg: string;
  text: string;
  icon: string;
}> = {
  PENDING: { label: 'Pending', bg: theme.colors.emerald[50], text: theme.colors.emerald[800], icon: 'clock-outline' },
  REQUESTED: { label: 'Requested', bg: theme.colors.emerald[50], text: theme.colors.emerald[800], icon: 'clipboard-outline' },
  ASSIGNED: { label: 'Assigned', bg: theme.colors.emerald[50], text: theme.colors.emerald[800], icon: 'truck-outline' },
  IN_TRANSIT: { label: 'In transit', bg: theme.colors.mint[50], text: theme.colors.emerald[800], icon: 'truck-fast-outline' },
  COLLECTED_PENDING_VERIFICATION: { label: 'Awaiting verification', bg: theme.colors.status.pending.bg, text: theme.colors.status.pending.text, icon: 'package-variant-closed' },
  COMPLETED: { label: 'Completed', bg: theme.colors.emerald[50], text: theme.colors.emerald[800], icon: 'check-circle-outline' },
  CANCELED: { label: 'Cancelled', bg: theme.colors.errorContainer, text: theme.colors.onErrorContainer, icon: 'cancel-outline' },
};

const PICKUP_FILTERS: (PickupStatus | 'ALL')[] = [
  'ALL',
  PickupStatus.PENDING,
  PickupStatus.REQUESTED,
  PickupStatus.ASSIGNED,
  PickupStatus.IN_TRANSIT,
  PickupStatus.COLLECTED_PENDING_VERIFICATION,
  PickupStatus.COMPLETED,
  PickupStatus.CANCELED,
];

const formatPickupDate = (value: string | null | undefined) => {
  if (!value || Number.isNaN(new Date(value).getTime())) return 'Date unavailable';
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export default function CollectorRequestsScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const [pickups, setPickups] = useState<Pickup[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<PickupStatus | 'ALL'>('ALL');

  const loadPickups = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const data = await PickupService.getMyPickups();
      const sorted = data.sort((a, b) =>
        getPickupCreatedAtTimestamp(b) - getPickupCreatedAtTimestamp(a)
      );
      setPickups(sorted);
    } catch (err: any) {
      console.error('Failed to load pickups:', err);
      setError(err?.response?.data?.message || 'Failed to load pickups');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPickups(false);
  }, [loadPickups]);

  const handleRefresh = () => loadPickups(true);

  const filteredPickups = useMemo(() => {
    if (filter === 'ALL') return pickups;
    return pickups.filter(p => p.status === filter);
  }, [pickups, filter]);

  const handleCancelPress = async (pickup: Pickup) => {
    try {
      await PickupService.cancelPickup(pickup.id);
      showToast('Pickup cancelled', 'success');
      await loadPickups(true);
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to cancel pickup', 'error');
    }
  };

  const renderPickup = ({ item }: { item: Pickup }) => {
    const statusConfig = PICKUP_STATUS_CONFIG[item.status] || PICKUP_STATUS_CONFIG.PENDING;
    const post = item.post;
    const postTitle = post?.title || `Pickup #${item.id}`;
    const postCategory = post?.category || 'Unknown';
    const unit = ['ORGANIC', 'HAZARDOUS'].includes(postCategory) ? 'L' : 'kg';
    const scheduledAt = getPickupScheduledAt(item);
    const imageUrl = post?.images?.[0]?.url?.trim()
      ? normalizeImageUrl(post.images[0].url).url
      : null;

    return (
      <Pressable
        key={item.id}
        onPress={() => router.push(`/collector/pickup/${item.id}`)}
        style={styles.requestCard}
        accessibilityRole="button"
      >
        <View style={styles.cardHeader}>
          <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
            <View style={[styles.statusDot, { backgroundColor: statusConfig.text }]} />
            <Text style={[styles.statusText, { color: statusConfig.text }]}>
              {statusConfig.label}
            </Text>
          </View>
          <Text style={styles.dateText}>{formatPickupDate(getPickupCreatedAt(item))}</Text>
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
                <MaterialCommunityIcons name="scale" size={14} color={theme.colors.text.tertiary} />
                <Text style={styles.metaText}>
                  {item.collected_weight != null
                    ? `${item.collected_weight} ${unit} collected`
                    : 'Quantity not reported'}
                </Text>
              </View>
              <View style={styles.metaItem}>
                <MaterialCommunityIcons name="tag" size={14} color={theme.colors.text.tertiary} />
                <Text style={styles.metaText}>
                  {postCategory.charAt(0) + postCategory.slice(1).toLowerCase()}
                </Text>
              </View>
            </View>
            {(scheduledAt || item.start_time) && (
              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  <MaterialCommunityIcons name="calendar-clock" size={14} color={theme.colors.text.tertiary} />
                  <Text style={styles.metaText}>
                    {scheduledAt ? formatPickupDate(scheduledAt) : 'Schedule pending'}
                    {item.start_time ? ` · ${item.start_time}${item.end_time ? `–${item.end_time}` : ''}` : ''}
                  </Text>
                </View>
              </View>
            )}
            {post?.address && (
              <View style={[styles.metaRow, styles.addressRow]}>
                <View style={styles.metaItem}>
                  <MaterialCommunityIcons name="map-marker-outline" size={14} color={theme.colors.text.tertiary} />
                  <Text style={styles.metaText} numberOfLines={1}>{post.address}</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {item.status === PickupStatus.PENDING && (
          <View style={styles.actionBar}>
            <Pressable
              onPress={(event) => {
                event.stopPropagation();
                void handleCancelPress(item);
              }}
              style={styles.withdrawButton}
              accessibilityRole="button"
              accessibilityLabel="Cancel pickup request"
            >
              <Text style={styles.withdrawButtonText}>Cancel request</Text>
            </Pressable>
          </View>
        )}

        {item.status === PickupStatus.ASSIGNED && (
          <View style={styles.actionBar}>
            <Pressable
              onPress={(event) => {
                event.stopPropagation();
                router.push(`/collector/pickup/${item.id}`);
              }}
              style={styles.viewPickupButton}
              accessibilityRole="button"
              accessibilityLabel="View pickup details"
            >
              <Text style={styles.viewPickupButtonText}>View details</Text>
            </Pressable>
          </View>
        )}
      </Pressable>
    );
  };

  if (loading) {
    return (
      <ScreenContainer backgroundColor={theme.colors.canvas.secondary}>
        <ScreenHeader title="Pickup requests" subtitle="Loading collection work" />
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

  const hasAnyPickups = filteredPickups.length > 0;

  return (
    <ScreenContainer
      backgroundColor={theme.colors.canvas.secondary}
      contentContainerStyle={{ paddingHorizontal: 0 }}
    >
      <ScreenHeader
        title="Pickup requests"
        subtitle="Review and manage collection work"
        variant="citizen"
        showBell
        backgroundColor={theme.colors.canvas.secondary}
      />

      {error && (
        <View style={styles.errorBanner}>
          <MaterialCommunityIcons name="alert-circle-outline" size={18} color={theme.colors.error} />
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={handleRefresh} style={styles.retryButton}>
            <Text style={styles.retryText}>Réessayer</Text>
          </Pressable>
        </View>
      )}

      {/* Filter Tabs */}
      <SectionContainer paddingHorizontal={0} style={styles.filterSection}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterContainer}
        >
          {PICKUP_FILTERS.map((status) => (
            <Pressable
              key={status}
              onPress={() => setFilter(status)}
              style={[styles.filterButton, filter === status && styles.filterButtonActive]}
            >
              <Text style={[styles.filterText, filter === status && styles.filterTextActive]}>
                {status === 'ALL' ? 'All' : PICKUP_STATUS_CONFIG[status].label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </SectionContainer>

      {/* Pickups List */}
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
        {hasAnyPickups ? (
          filteredPickups.map((item: Pickup) => renderPickup({ item }))
        ) : (
          <EmptyState
            icon="clipboard-text-outline"
            title={filter === 'ALL' ? 'No pickup requests yet' : `No ${PICKUP_STATUS_CONFIG[filter].label.toLowerCase()} pickups`}
            description="Pickup requests and assignments will appear here."
          />
        )}
      </ListContainer>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.canvas.secondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 8,
  },
  heading: {
    flex: 1,
  },
  title: {
    color: theme.colors.forest[500],
    fontSize: 22,
    fontFamily: theme.typography.fontFamily.bold,
  },
  subtitle: {
    marginTop: 3,
    color: theme.colors.text.secondary,
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.regular,
  },
  filterSection: {
    marginBottom: theme.spacing.sm,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: theme.layout.compactPadding,
    gap: theme.spacing.sm,
  },
  filterButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.md,
  },
  filterButtonActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterText: {
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.secondary,
  },
  filterTextActive: {
    color: theme.colors.text.inverse,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  loadingList: {
    flexGrow: 1,
    paddingHorizontal: theme.layout.compactPadding,
    paddingTop: 8,
  },
  listContent: {
    paddingHorizontal: theme.layout.compactPadding,
    paddingBottom: theme.layout.tabBarBottom + theme.spacing.md,
  },
  requestCard: {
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
  addressRow: {
    marginTop: theme.spacing.sm,
  },
  metaText: {
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.secondary,
  },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.default,
  },
  withdrawButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.error,
    borderRadius: theme.radius.md,
    alignItems: 'center',
  },
  withdrawButtonText: {
    color: theme.colors.error,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  viewPickupButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    alignItems: 'center',
  },
  viewPickupButtonText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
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
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  skeletonCard: {
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.xl,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  skeletonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 14,
  },
  skeletonBadge: {
    width: 100,
    height: 24,
    borderRadius: 999,
    backgroundColor: '#E5EEE9',
  },
  skeletonDate: {
    width: 50,
    height: 14,
    borderRadius: 4,
    backgroundColor: '#E5EEE9',
  },
  skeletonContent: {
    padding: 14,
    gap: 8,
  },
  skeletonLine: {
    height: 18,
    borderRadius: 4,
    backgroundColor: '#E5EEE9',
    width: '70%',
  },
  skeletonShortLine: {
    width: '40%',
  },
});
