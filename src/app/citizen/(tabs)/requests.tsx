import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Platform,
  Image,
} from 'react-native';
import { useAuth } from '../../../../context/AuthProvider';
import { theme } from '../../../theme/tokens';
import PickupService, { Pickup, PickupStatus } from '../../../../services/pickup.service';
import { normalizeImageUrl, getFallbackImageUrl } from '../../../utils/image-utils';
import { ScreenContainer, ScreenHeader } from '../../../components/ui';

const COMPACT_HORIZONTAL_PADDING = theme.layout.compactPadding;

const ACTIVE_STATUSES: PickupStatus[] = [
  PickupStatus.PENDING,
  PickupStatus.REQUESTED,
  PickupStatus.ASSIGNED,
  PickupStatus.IN_TRANSIT,
];

const COMPLETED_STATUSES: PickupStatus[] = [
  PickupStatus.COMPLETED,
  PickupStatus.CANCELED,
];

const PICKUP_STATUS_CONFIG: Record<PickupStatus, { 
  label: string; 
  bg: string; 
  text: string;
  icon: string;
  dotColor: string;
} > = {
  PENDING: { 
    label: 'En attente', 
    bg: '#FFF8E1', 
    text: '#F59E0B',
    icon: 'clock-outline',
    dotColor: '#F59E0B',
  },
  REQUESTED: { 
    label: 'Demandé', 
    bg: '#E8F8EE', 
    text: '#1E5631',
    icon: 'clipboard-outline',
    dotColor: '#1E5631',
  },
  ASSIGNED: { 
    label: 'Confirmée', 
    bg: '#E8F8EE', 
    text: '#087F5B',
    icon: 'truck-outline',
    dotColor: '#087F5B',
  },
  IN_TRANSIT: { 
    label: 'En route', 
    bg: '#FFF4E6', 
    text: '#E67E22',
    icon: 'truck-fast-outline',
    dotColor: '#E67E22',
  },
  COLLECTED_PENDING_VERIFICATION: { 
    label: 'En pesée', 
    bg: '#F5F3FF', 
    text: '#8B5CF6',
    icon: 'package-variant-closed',
    dotColor: '#8B5CF6',
  },
  COMPLETED: { 
    label: 'Collectée', 
    bg: '#E8F8EE', 
    text: '#1E5631',
    icon: 'check-circle-outline',
    dotColor: '#1E5631',
  },
  CANCELED: { 
    label: 'Annulée', 
    bg: '#FEF2F2', 
    text: '#EF4444',
    icon: 'cancel-outline',
    dotColor: '#EF4444',
  }
};

export default function CitizenCollectesScreen() {
  const router = useRouter();
  const { filter: routeFilter } = useLocalSearchParams<{ filter?: string | string[] }>();
  const { user } = useAuth();
  const userId = user?.id;
  
  const [pickups, setPickups] = useState<Pickup[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Filter state
  const [activeFilter, setActiveFilter] = useState<'all' | 'in_progress' | 'completed'>(() => {
    const filter = Array.isArray(routeFilter) ? routeFilter[0] : routeFilter;
    return filter === 'in_progress' || filter === 'completed' ? filter : 'all';
  });

  const loadPickups = useCallback(async (isRefresh = false) => {
    if (userId == null) {
      setPickups([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const myPickups = await PickupService.getMyOwnedPickups();
      setPickups(myPickups);
    } catch (err: any) {
      console.error('Failed to load pickups:', err);
      setError(err?.response?.data?.message || 'Échec du chargement des données');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId]);

  useEffect(() => {
    loadPickups(false);
  }, [loadPickups]);

  const handleRefresh = () => loadPickups(true);

  // Filter pickups based on active filter
  const filteredPickups = useMemo(() => {
    if (activeFilter === 'in_progress') {
      return pickups.filter(p => ACTIVE_STATUSES.includes(p.status as PickupStatus));
    }
    if (activeFilter === 'completed') {
      return pickups.filter(p => COMPLETED_STATUSES.includes(p.status as PickupStatus));
    }
    return pickups;
  }, [pickups, activeFilter]);

  // Calculate summary statistics
  const stats = useMemo(() => {
    const activeCount = pickups.filter(p => ACTIVE_STATUSES.includes(p.status as PickupStatus)).length;
    const completedCount = pickups.filter(p => p.status === PickupStatus.COMPLETED).length;
    const historyCount = pickups.filter(p => COMPLETED_STATUSES.includes(p.status as PickupStatus)).length;
    const totalWeight = pickups
      .filter(p => p.status === PickupStatus.COMPLETED)
      .reduce((sum, p) => sum + (p.collected_weight || 0), 0);
    const totalCount = pickups.length;
    
    return {
      total: totalCount,
      activeCount,
      completedCount,
      historyCount,
      totalWeight,
    };
  }, [pickups]);

  // Scheduled pickups this week
  const scheduledThisWeek = useMemo(() => {
    const now = new Date();
    const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return pickups.filter(p => {
      if (!p.scheduled_date) return false;
      const scheduled = new Date(p.scheduled_date);
      return scheduled >= now && scheduled <= weekFromNow && ACTIVE_STATUSES.includes(p.status as PickupStatus);
    }).length;
  }, [pickups]);

  const pickupLotInfo = useMemo(() => {
    const pickupsByPost = new Map<number, Pickup[]>();
    for (const pickup of pickups) {
      const postPickups = pickupsByPost.get(pickup.post_id) ?? [];
      postPickups.push(pickup);
      pickupsByPost.set(pickup.post_id, postPickups);
    }

    const infoByPickupId = new Map<number, { index: number; total: number }>();
    for (const postPickups of pickupsByPost.values()) {
      postPickups.forEach((pickup, index) => {
        infoByPickupId.set(pickup.id, { index: index + 1, total: postPickups.length });
      });
    }
    return infoByPickupId;
  }, [pickups]);

  const formatTime = (dateString?: string, timeString?: string) => {
    if (!dateString) return timeString || 'À confirmer';
    const date = new Date(dateString);
    const day = date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
    if (timeString) return `${day} ${timeString}`;
    return day;
  };

  // Each pickup is a distinct record, even when several share a parent post.
  const renderPickupCard = (pickup: Pickup) => {
    const statusConfig = PICKUP_STATUS_CONFIG[pickup.status] || PICKUP_STATUS_CONFIG.PENDING;
    const post = pickup.post;
    let rawUrl: string | undefined;
    if (post?.images?.[0]) {
      const img = post.images[0];
      rawUrl = typeof img === 'string' ? img : (img as any)?.url;
    }
    const imageUrl = rawUrl ? normalizeImageUrl(rawUrl).url || getFallbackImageUrl() : getFallbackImageUrl();
    const lotInfo = pickupLotInfo.get(pickup.id);
    const quantityLabel = pickup.collected_weight != null
      ? `${pickup.collected_weight} kg collectés`
      : 'Poids de ce passage à confirmer';
    const scheduledDisplay = pickup.scheduled_date
      ? formatTime(pickup.scheduled_date, pickup.start_time)
      : pickup.start_time || 'Date à confirmer';

    return (
      <TouchableOpacity
        onPress={() => router.push(`/pickups/${pickup.id}?returnTo=%2Fcitizen%2Frequests&returnFilter=${activeFilter}`)}
        style={styles.redesignedPickupCard}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={`Collecte ${pickup.id}, ${statusConfig.label}, ${post?.title || 'annonce sans titre'}. Voir les détails.`}
      >
        <View style={styles.redesignedCardHeader}>
          <View style={styles.redesignedCardHeading}>
            <Text style={styles.redesignedCategory} numberOfLines={1}>
              {post?.category || 'Matière recyclable'}
            </Text>
            <Text style={styles.redesignedPostReference} numberOfLines={1}>
              Annonce #{post?.id ?? '—'}
              {lotInfo && lotInfo.total > 1 ? ` · Lot ${lotInfo.index}/${lotInfo.total}` : ''}
            </Text>
          </View>
          <View style={[styles.redesignedStatus, { backgroundColor: statusConfig.bg }]}>
            <View style={[styles.redesignedStatusDot, { backgroundColor: statusConfig.dotColor }]} />
            <Text style={[styles.redesignedStatusText, { color: statusConfig.text }]}>
              {statusConfig.label}
            </Text>
          </View>
        </View>

        <View style={styles.redesignedCardBody}>
          <View style={styles.redesignedImageFrame}>
            <Image
              source={{ uri: imageUrl }}
              style={styles.redesignedPickupImage}
              resizeMode="cover"
            />
          </View>
          <View style={styles.redesignedCardDetails}>
            <Text style={styles.redesignedPickupTitle} numberOfLines={2}>
              {post?.title || 'Annonce sans titre'}
            </Text>
            <View style={styles.redesignedMetaRow}>
              <MaterialCommunityIcons name="scale" size={16} color={theme.colors.text.tertiary} />
              <Text style={styles.redesignedMetaText} numberOfLines={1}>{quantityLabel}</Text>
            </View>
            <View style={styles.redesignedMetaRow}>
              <MaterialCommunityIcons name="calendar-blank-outline" size={16} color={theme.colors.text.tertiary} />
              <Text style={styles.redesignedMetaText} numberOfLines={1}>{scheduledDisplay}</Text>
            </View>
          </View>
        </View>

        <View style={styles.redesignedCardFooter}>
          <View style={styles.redesignedMetaRow}>
            <MaterialCommunityIcons name="map-marker-outline" size={16} color={theme.colors.text.tertiary} />
            <Text style={styles.redesignedLocation} numberOfLines={2}>
              {post?.address || 'Adresse non renseignée'}
            </Text>
          </View>
          <View style={styles.redesignedCardDivider} />
          <View style={styles.redesignedDetailsLink}>
            <Text style={styles.redesignedDetailsText}>Voir les détails</Text>
            <MaterialCommunityIcons name="chevron-right" size={20} color={theme.colors.primary} />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const EmptyPickups = () => (
    <View style={styles.redesignedEmptyState}>
      <View style={styles.redesignedEmptyIcon}>
        <MaterialCommunityIcons name="truck-outline" size={28} color={theme.colors.primary} />
      </View>
      <Text style={styles.redesignedEmptyTitle}>
        {pickups.length > 0 ? 'Aucune collecte dans ce filtre' : 'Aucun passage pour le moment'}
      </Text>
      <Text style={styles.redesignedEmptyDescription}>
        {pickups.length > 0
          ? 'Essayez une autre sélection pour retrouver vos collectes.'
          : 'Les collectes organisées pour vos annonces apparaîtront ici avec leur statut et leur suivi.'}
      </Text>
      {pickups.length === 0 ? (
        <>
          <TouchableOpacity
            onPress={() => router.push('/citizen/create-post')}
            style={styles.redesignedEmptyPrimary}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="plus" size={20} color={theme.colors.onPrimary} />
            <Text style={styles.redesignedEmptyPrimaryText}>Créer une annonce</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push('/citizen/my-posts')}
            style={styles.redesignedEmptySecondary}
            accessibilityRole="button"
          >
            <Text style={styles.redesignedEmptySecondaryText}>Voir mes annonces</Text>
          </TouchableOpacity>
        </>
      ) : null}
    </View>
  );

  if (loading) {
    return (
      <ScreenContainer
        backgroundColor={theme.colors.background}
        contentContainerStyle={{ paddingHorizontal: 0 }}
      >
        <ScreenHeader
          title="Mes collectes"
          variant="citizen"
          showBell
          backgroundColor={theme.colors.background}
        />
        <View style={styles.redesignedLoading}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text style={styles.redesignedLoadingText}>Chargement de vos collectes…</Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      backgroundColor={theme.colors.background}
      contentContainerStyle={{ paddingHorizontal: 0 }}
    >
      <ScreenHeader
        title="Mes collectes"
        variant="citizen"
        showBell
        backgroundColor={theme.colors.background}
      />

      <FlatList
        style={styles.pickupsList}
        contentContainerStyle={styles.redesignedListContent}
        data={filteredPickups}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => renderPickupCard(item)}
        ListHeaderComponent={
          <View style={styles.redesignedListHeader}>
            <View style={styles.redesignedSummaryRow}>
              <View style={styles.redesignedSummaryMetric}>
                <Text style={styles.redesignedSummaryValue}>{stats.activeCount}</Text>
                <Text style={styles.redesignedSummaryLabel}>En cours</Text>
              </View>
              <View style={styles.redesignedSummaryDivider} />
              <View style={styles.redesignedSummaryMetric}>
                <Text style={styles.redesignedSummaryValue}>{stats.completedCount}</Text>
                <Text style={styles.redesignedSummaryLabel}>Terminées</Text>
              </View>
              <View style={styles.redesignedSummaryDivider} />
              <View style={styles.redesignedSummaryMetric}>
                <Text style={styles.redesignedSummaryValue}>
                  {stats.totalWeight}<Text style={styles.redesignedSummaryUnit}> kg</Text>
                </Text>
                <Text style={styles.redesignedSummaryLabel}>Collectés</Text>
              </View>
            </View>

            {scheduledThisWeek > 0 && (
              <View style={styles.redesignedScheduleNote}>
                <MaterialCommunityIcons name="calendar-check-outline" size={16} color={theme.colors.primary} />
                <Text style={styles.redesignedScheduleText}>
                  {scheduledThisWeek} prévue{scheduledThisWeek > 1 ? 's' : ''} cette semaine
                </Text>
              </View>
            )}

            <View style={styles.redesignedFilterTabs}>
              <TouchableOpacity
                onPress={() => setActiveFilter('all')}
                style={[styles.redesignedFilterTab, activeFilter === 'all' && styles.redesignedFilterTabActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: activeFilter === 'all' }}
              >
                <Text style={[styles.redesignedFilterText, activeFilter === 'all' && styles.redesignedFilterTextActive]}>
                  Toutes {stats.total}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setActiveFilter('in_progress')}
                style={[styles.redesignedFilterTab, activeFilter === 'in_progress' && styles.redesignedFilterTabActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: activeFilter === 'in_progress' }}
              >
                <Text style={[styles.redesignedFilterText, activeFilter === 'in_progress' && styles.redesignedFilterTextActive]}>
                  En cours {stats.activeCount}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setActiveFilter('completed')}
                style={[styles.redesignedFilterTab, activeFilter === 'completed' && styles.redesignedFilterTabActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: activeFilter === 'completed' }}
              >
                <Text style={[styles.redesignedFilterText, activeFilter === 'completed' && styles.redesignedFilterTextActive]}>
                  Historique {stats.historyCount}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.redesignedMultiPickupNote}>
              <MaterialCommunityIcons name="information-outline" size={16} color={theme.colors.text.tertiary} />
              <Text style={styles.redesignedMultiPickupText}>
                Une annonce peut correspondre à plusieurs passages indépendants.
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={error ? (
          <View style={styles.redesignedErrorState}>
            <MaterialCommunityIcons name="alert-circle-outline" size={24} color={theme.colors.error} />
            <Text style={styles.redesignedErrorText}>{error}</Text>
            <TouchableOpacity onPress={handleRefresh} style={styles.redesignedRetryButton} accessibilityRole="button">
              <Text style={styles.redesignedRetryText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        ) : <EmptyPickups />}
        ListFooterComponent={error && filteredPickups.length > 0 ? (
          <View style={styles.errorBanner}>
            <MaterialCommunityIcons name="alert-circle-outline" size={18} color={theme.colors.error} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={handleRefresh} style={styles.retryButton}>
              <Text style={styles.retryText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        ) : null}
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        windowSize={5}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.primary}
          />
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  pickupsList: {
    flex: 1,
  },
  pickupsContent: {
    flexGrow: 1,
    paddingHorizontal: COMPACT_HORIZONTAL_PADDING,
    paddingBottom: theme.layout.tabBarBottom,
  },
  screen: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  
  // Fixed Header
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 56,
    paddingTop: Platform.OS === 'ios' ? 20 : 0,
    backgroundColor: theme.colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: COMPACT_HORIZONTAL_PADDING,
    zIndex: 50,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.outline + '20',
  },
  
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  
  logoWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  logoText: {
    fontSize: 18,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.primary,
    letterSpacing: -0.5,
  },
  
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  profileAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  // Scroll content
  scrollContent: {
    flex: 1,
    paddingTop: theme.spacing.md,
    paddingBottom: 100,
  },
  
  // Top Section
  topSection: {
    paddingHorizontal: COMPACT_HORIZONTAL_PADDING,
    paddingBottom: 8,
  },
  
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  
  pageTitle: {
    fontSize: 24,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.onSurface,
    letterSpacing: -0.5,
  },
  
  pageSubtitle: {
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.onSurfaceVariant,
    marginTop: 2,
  },
  
  calendarIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.secondaryContainer + '80',
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  scheduledPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: theme.colors.primaryFixed + '99',
  },
  
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.primary,
  },
  
  pillText: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onPrimaryFixed,
  },
  
  // Summary Grid
  summaryGrid: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: COMPACT_HORIZONTAL_PADDING,
    paddingBottom: 16,
  },
  
  summaryCard: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 24,
    backgroundColor: theme.colors.surfaceContainerLow,
    shadowColor: theme.colors.shadowDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  
  summaryCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  
  summaryIconWrapperInProgress: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.secondaryFixed + '80',
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  summaryIconWrapperCompleted: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.primary + '1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  summaryIconWrapperTotal: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.tertiaryFixed + '80',
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  summaryValue: {
    fontSize: 22,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.primary,
  },
  
  summaryValueUnit: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.onSurfaceVariant,
    marginLeft: 2,
  },
  
  summaryCardBottom: {
    marginTop: 8,
  },
  
  summaryLabel: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  
  summarySubLabel: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.secondary,
    marginTop: 1,
  },
  
  // Filter Tabs
  filterTabsContainer: {
    paddingHorizontal: COMPACT_HORIZONTAL_PADDING,
    paddingBottom: 12,
  },
  
  filterTabs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 4,
    borderRadius: 999,
    backgroundColor: theme.colors.surfaceContainerHigh + 'B3',
  },
  
  filterTab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    alignItems: 'center',
  },
  
  filterTabActive: {
    backgroundColor: theme.colors.primaryContainer,
    shadowColor: theme.colors.shadowDark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  
  filterTabText: {
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onSurfaceVariant,
    textAlign: 'center',
  },
  
  filterTabTextActive: {
    color: theme.colors.onPrimary,
  },
  
  // Multi-pickup notice
  multiPickupNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: COMPACT_HORIZONTAL_PADDING,
    paddingVertical: 10,
    marginBottom: 8,
    borderRadius: 16,
    backgroundColor: theme.colors.surfaceContainerHigh + '99',
  },
  
  multiPickupText: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.onSurfaceVariant,
    flex: 1,
  },
  
  // List Content
  listContent: {
    paddingHorizontal: COMPACT_HORIZONTAL_PADDING,
    paddingBottom: 24,
    gap: 12,
  },
  
  // Pickup Card
  pickupCard: {
    backgroundColor: theme.colors.surfaceContainerLowest,
    borderRadius: 24,
    padding: 16,
    shadowColor: theme.colors.shadowDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    gap: 12,
  },
  
  postMetaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingBottom: 8,
    borderBottomWidth: 0,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: theme.colors.surfaceContainerLow,
  },
  
  postMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  
  postMetaText: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.onSurfaceVariant,
  },
  
  lotBadge: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.primary,
  },
  
  mainDetails: {
    flexDirection: 'row',
    gap: 12,
  },
  
  imageWrapper: {
    position: 'relative',
    width: 80,
    height: 80,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: theme.colors.surfaceContainerHigh,
  },
  
  pickupImage: {
    width: '100%',
    height: '100%',
  },
  
  quantityBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: theme.colors.surfaceContainerLowest + 'E6',
  },
  
  quantityBadgeText: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.primary,
  },
  
  detailsContent: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  
  statusText: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  
  materialInfo: {
    gap: 4,
  },
  
  materialTitle: {
    fontSize: 16,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onSurface,
  },
  
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  
  locationText: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.onSurfaceVariant,
  },
  
  // Collector Section
  collectorSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
    paddingHorizontal: 4,
  },
  
  collectorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  
  collectorAvatarWrapper: {
    position: 'relative',
    flexShrink: 0,
  },
  
  collectorAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  
  collectorAvatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  collectorDetails: {
    minWidth: 0,
  },
  
  collectorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  
  collectorName: {
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onSurface,
  },
  
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  
  ratingText: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.onSurface,
  },
  
  vehicleText: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.onSurfaceVariant,
  },
  
  contactButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  // Action Button
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
  },
  
  actionButtonPrimary: {
    backgroundColor: theme.colors.primary,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  
  actionButtonSecondary: {
    backgroundColor: theme.colors.surfaceContainer,
  },
  
  actionButtonText: {
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.bold,
  },
  
  actionButtonTextPrimary: {
    color: theme.colors.onPrimary,
  },
  
  actionButtonTextSecondary: {
    color: theme.colors.onSurface,
  },
  
  // Empty State (rendered inside the list's 12dp gutter)
  emptyStateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
    paddingVertical: 24,
    position: 'relative',
  },
  
  emptyBlob1: {
    position: 'absolute',
    top: -48,
    right: -48,
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: theme.colors.primaryContainer + '33',
  },
  
  emptyBlob2: {
    position: 'absolute',
    bottom: -40,
    left: -40,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.colors.secondaryContainer + '33',
  },
  
  emptyIllustration: {
    position: 'relative',
    width: 176,
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  
  ecoBag: {
    position: 'absolute',
    left: 24,
    bottom: 24,
    width: 44,
    height: 56,
  },
  
  ecoBagBody: {
    position: 'absolute',
    left: 8,
    bottom: 0,
    width: 28,
    height: 40,
    backgroundColor: theme.colors.tertiaryFixed,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  
  ecoBagHandle: {
    position: 'absolute',
    left: 14,
    top: -8,
    width: 16,
    height: 16,
    borderWidth: 3,
    borderColor: theme.colors.tertiaryFixedDim,
    borderBottomWidth: 0,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  
  ecoBagSymbol: {
    position: 'absolute',
    left: 10,
    bottom: 12,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.colors.surfaceContainerLowest + 'E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  electricVan: {
    position: 'absolute',
    right: 12,
    bottom: 8,
    width: 56,
    height: 40,
  },
  
  vanBody: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    width: 44,
    height: 28,
    backgroundColor: theme.colors.primary,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  
  vanCabin: {
    position: 'absolute',
    left: 32,
    top: -8,
    width: 24,
    height: 16,
    backgroundColor: theme.colors.primary,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  
  vanWheel1: {
    position: 'absolute',
    left: 6,
    bottom: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: theme.colors.onSurface,
  },
  
  vanWheel2: {
    position: 'absolute',
    right: 6,
    bottom: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: theme.colors.onSurface,
  },
  
  vanLeaf: {
    position: 'absolute',
    left: 14,
    top: -2,
    width: 14,
    height: 10,
    backgroundColor: theme.colors.mint[400],
    borderRadius: 4,
  },
  
  sparkle1: {
    position: 'absolute',
    left: 72,
    top: 8,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.primary,
  },
  
  sparkle2: {
    position: 'absolute',
    right: 8,
    top: 16,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.secondaryFixedDim,
  },
  
  sparkle3: {
    position: 'absolute',
    left: 12,
    top: 8,
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: theme.colors.tertiaryFixedDim,
  },
  
  emptyTitle: {
    fontSize: 18,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.onSurface,
    marginTop: 8,
    textAlign: 'center',
  },
  
  emptyDescription: {
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.onSurfaceVariant,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 280,
  },
  
  motivationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: theme.colors.surfaceContainer,
  },
  
  motivationText: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.primary,
  },
  
  howItWorksCard: {
    marginTop: 20,
    width: '100%',
    maxWidth: 360,
    backgroundColor: theme.colors.surfaceContainerLow,
    borderRadius: 24,
    padding: 16,
    gap: 12,
  },
  
  howItWorksHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  
  howItWorksIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  howItWorksTitle: {
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.onSurface,
  },
  
  stepsBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: theme.colors.surfaceContainerLowest,
  },
  
  stepsBadgeText: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.primary,
  },
  
  stepsList: {
    paddingTop: 4,
    gap: 10,
  },
  
  stepRow: {
    flexDirection: 'row',
    gap: 10,
  },
  
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 2,
    shadowColor: theme.colors.shadowDark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  
  stepNumberText: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.onPrimary,
  },
  
  stepContent: {
    flex: 1,
    minWidth: 0,
  },
  
  stepTitle: {
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onSurface,
  },
  
  stepDesc: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.onSurfaceVariant,
    marginTop: 1,
    lineHeight: 16,
  },
  
  ctaContainer: {
    flexDirection: 'column',
    gap: 10,
    marginTop: 16,
    width: '100%',
    maxWidth: 360,
  },
  
  primaryCTA: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: 26,
    backgroundColor: theme.colors.primary,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 4,
  },
  
  secondaryCTA: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.surfaceContainerLowest,
    shadowColor: theme.colors.shadowDark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  
  ctaText: {
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.onPrimary,
  },
  
  secondaryCTAText: {
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.primary,
  },
  
  // Loading skeletons
  loadingList: {
    flexGrow: 1,
    paddingHorizontal: COMPACT_HORIZONTAL_PADDING,
    paddingTop: 16,
    gap: 16,
  },
  
  skeletonSummaryGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  
  skeletonSummaryCard: {
    flex: 1,
    backgroundColor: theme.colors.surfaceContainerLow,
    borderRadius: 24,
    padding: 16,
    gap: 8,
  },
  
  skeletonSummaryIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.outlineVariant + '80',
  },
  
  skeletonSummaryValue: {
    width: 60,
    height: 24,
    borderRadius: 4,
    backgroundColor: theme.colors.outlineVariant + '80',
  },
  
  skeletonSummaryLabel: {
    width: 80,
    height: 10,
    borderRadius: 4,
    backgroundColor: theme.colors.outlineVariant + '80',
  },
  
  skeletonFilterTabs: {
    height: 40,
    borderRadius: 999,
    backgroundColor: theme.colors.surfaceContainerHigh + '99',
  },
  
  skeletonPickupCard: {
    backgroundColor: theme.colors.surfaceContainerLowest,
    borderRadius: 24,
    padding: 16,
    gap: 12,
    shadowColor: theme.colors.shadowDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  
  skeletonPostMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 28,
  },
  
  skeletonMainDetails: {
    flexDirection: 'row',
    gap: 12,
  },
  
  skeletonImage: {
    width: 80,
    height: 80,
    borderRadius: 16,
    backgroundColor: theme.colors.outlineVariant + '80',
  },
  
  skeletonDetailsContent: {
    flex: 1,
    gap: 8,
  },
  
  skeletonStatusBadge: {
    width: 120,
    height: 24,
    borderRadius: 999,
    backgroundColor: theme.colors.outlineVariant + '80',
  },
  
  skeletonMaterialTitle: {
    width: '60%',
    height: 18,
    borderRadius: 4,
    backgroundColor: theme.colors.outlineVariant + '80',
  },
  
  skeletonLocationRow: {
    width: '80%',
    height: 14,
    borderRadius: 4,
    backgroundColor: theme.colors.outlineVariant + '80',
  },
  
  skeletonCollectorSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  
  skeletonCollectorAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.outlineVariant + '80',
  },
  
  skeletonCollectorDetails: {
    flex: 1,
    gap: 4,
  },
  
  skeletonCollectorName: {
    width: 100,
    height: 16,
    borderRadius: 4,
    backgroundColor: theme.colors.outlineVariant + '80',
  },
  
  skeletonVehicleText: {
    width: 140,
    height: 12,
    borderRadius: 4,
    backgroundColor: theme.colors.outlineVariant + '80',
  },
  
  skeletonContactButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.outlineVariant + '80',
  },
  
  skeletonActionButton: {
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.outlineVariant + '80',
  },
  
  // Error banner
  errorBanner: {
    marginHorizontal: 0,
    marginTop: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFF9EC',
    borderWidth: 1,
    borderColor: '#F2E3C4',
    borderRadius: 12,
  },
  
  errorText: {
    flex: 1,
    color: '#9B5B12',
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.medium,
  },
  
  retryButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: theme.colors.primary,
    borderRadius: 8,
  },
  
  retryText: {
    color: theme.colors.onPrimary,
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.semiBold,
  },

  redesignedListContent: {
    flexGrow: 1,
    paddingHorizontal: theme.layout.screenPadding,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.layout.tabBarBottom + theme.spacing.lg,
  },
  redesignedListHeader: {
    marginBottom: theme.spacing.md,
  },
  redesignedSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border.default,
  },
  redesignedSummaryMetric: {
    flex: 1,
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  redesignedSummaryDivider: {
    width: 1,
    height: 32,
    backgroundColor: theme.colors.border.default,
  },
  redesignedSummaryValue: {
    color: theme.colors.primary,
    fontSize: 20,
    lineHeight: 24,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  redesignedSummaryUnit: {
    color: theme.colors.text.secondary,
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.medium,
  },
  redesignedSummaryLabel: {
    color: theme.colors.text.secondary,
    fontSize: 12,
    lineHeight: 16,
    fontFamily: theme.typography.fontFamily.medium,
  },
  redesignedScheduleNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  redesignedScheduleText: {
    color: theme.colors.text.secondary,
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.medium,
  },
  redesignedFilterTabs: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.md,
    padding: theme.spacing.xs,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceContainerLow,
  },
  redesignedFilterTab: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xs,
    borderRadius: theme.radius.sm,
  },
  redesignedFilterTabActive: {
    backgroundColor: theme.colors.primary,
  },
  redesignedFilterText: {
    color: theme.colors.text.secondary,
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.medium,
    textAlign: 'center',
  },
  redesignedFilterTextActive: {
    color: theme.colors.onPrimary,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  redesignedMultiPickupNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  redesignedMultiPickupText: {
    flex: 1,
    color: theme.colors.text.tertiary,
    fontSize: 12,
    lineHeight: 16,
    fontFamily: theme.typography.fontFamily.regular,
  },
  redesignedPickupCard: {
    gap: theme.spacing.md,
    marginBottom: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
  },
  redesignedCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  redesignedCardHeading: {
    flex: 1,
    minWidth: 0,
    gap: theme.spacing.xs,
  },
  redesignedCategory: {
    color: theme.colors.primary,
    fontSize: 12,
    lineHeight: 16,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  redesignedPostReference: {
    color: theme.colors.text.tertiary,
    fontSize: 12,
    lineHeight: 16,
    fontFamily: theme.typography.fontFamily.regular,
  },
  redesignedStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.full,
  },
  redesignedStatusDot: {
    width: 7,
    height: 7,
    borderRadius: theme.radius.full,
  },
  redesignedStatusText: {
    fontSize: 11,
    lineHeight: 16,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  redesignedCardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  redesignedImageFrame: {
    width: 76,
    height: 76,
    flexShrink: 0,
    overflow: 'hidden',
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceContainerLow,
  },
  redesignedPickupImage: {
    width: '100%',
    height: '100%',
  },
  redesignedCardDetails: {
    flex: 1,
    minWidth: 0,
    gap: theme.spacing.sm,
  },
  redesignedPickupTitle: {
    color: theme.colors.text.primary,
    fontSize: 16,
    lineHeight: 22,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  redesignedMetaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
  },
  redesignedMetaText: {
    flex: 1,
    color: theme.colors.text.secondary,
    fontSize: 12,
    lineHeight: 16,
    fontFamily: theme.typography.fontFamily.regular,
  },
  redesignedCardFooter: {
    gap: theme.spacing.sm,
  },
  redesignedLocation: {
    flex: 1,
    color: theme.colors.text.secondary,
    fontSize: 12,
    lineHeight: 16,
    fontFamily: theme.typography.fontFamily.regular,
  },
  redesignedCardDivider: {
    height: 1,
    backgroundColor: theme.colors.border.default,
  },
  redesignedDetailsLink: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  redesignedDetailsText: {
    color: theme.colors.primary,
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  redesignedEmptyState: {
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing['2xl'],
    paddingBottom: theme.spacing.xl,
  },
  redesignedEmptyIcon: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceContainerLow,
  },
  redesignedEmptyTitle: {
    marginTop: theme.spacing.md,
    color: theme.colors.text.primary,
    fontSize: 18,
    lineHeight: 24,
    fontFamily: theme.typography.fontFamily.semiBold,
    textAlign: 'center',
  },
  redesignedEmptyDescription: {
    maxWidth: 300,
    marginTop: theme.spacing.sm,
    color: theme.colors.text.secondary,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: theme.typography.fontFamily.regular,
    textAlign: 'center',
  },
  redesignedEmptyPrimary: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
  },
  redesignedEmptyPrimaryText: {
    color: theme.colors.onPrimary,
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  redesignedEmptySecondary: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
  },
  redesignedEmptySecondaryText: {
    color: theme.colors.primary,
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  redesignedLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.md,
  },
  redesignedLoadingText: {
    color: theme.colors.text.secondary,
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.medium,
  },
  redesignedErrorState: {
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingTop: theme.spacing['2xl'],
  },
  redesignedErrorText: {
    maxWidth: 300,
    color: theme.colors.text.secondary,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: theme.typography.fontFamily.medium,
    textAlign: 'center',
  },
  redesignedRetryButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
  },
  redesignedRetryText: {
    color: theme.colors.onPrimary,
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
});