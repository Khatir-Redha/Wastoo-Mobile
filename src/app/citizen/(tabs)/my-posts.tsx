import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import PostService, { Post } from '../../../../services/post.service';
import { usePendingRequestsSummary } from '@/hooks/usePendingRequestsSummary';
import { theme } from '../../../theme/tokens';
import { ScreenContainer, ScreenHeader, Skeleton } from '../../../components/ui';
import { normalizeImageUrl } from '../../../utils/image-utils';

type PostStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'DELETED';
type FilterKey = 'all' | 'open' | 'in_progress' | 'completed';

const CATEGORY_LABELS: Record<string, string> = {
  PLASTIC: 'Plastique',
  PAPER: 'Papier et carton',
  METAL: 'Métal',
  GLASS: 'Verre',
  TEXTILE: 'Textile',
  ORGANIC: 'Organique',
  HAZARDOUS: 'Matière spécifique',
  MIXED: 'Mélange',
};

const STATUS_CONFIG: Record<PostStatus, { label: string; background: string; color: string }> = {
  OPEN: {
    label: 'En ligne',
    background: theme.colors.emerald[50],
    color: theme.colors.emerald[800],
  },
  IN_PROGRESS: {
    label: 'Collecte en cours',
    background: theme.colors.tertiaryFixed,
    color: theme.colors.tertiary,
  },
  COMPLETED: {
    label: 'Terminée',
    background: theme.colors.surfaceContainer,
    color: theme.colors.text.secondary,
  },
  DELETED: {
    label: 'Supprimée',
    background: theme.colors.errorContainer,
    color: theme.colors.error,
  },
};

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'Toutes' },
  { key: 'open', label: 'En ligne' },
  { key: 'in_progress', label: 'En collecte' },
  { key: 'completed', label: 'Terminées' },
];

function getPostStatus(post: Post): PostStatus {
  if (post.status === 'DELETED') return 'DELETED';
  if (post.status === 'COMPLETED') return 'COMPLETED';
  if ((post.reserved_quantity ?? 0) > 0 || (post.collected_quantity ?? 0) > 0) {
    return 'IN_PROGRESS';
  }
  return 'OPEN';
}

function getQuantityUnit(category?: string) {
  return category === 'ORGANIC' || category === 'HAZARDOUS' ? 'L' : 'kg';
}

function formatQuantity(value: number) {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(value);
}

function formatDate(value?: string) {
  if (!value || Number.isNaN(Date.parse(value))) return null;
  return new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export default function CitizenMyPostsScreen() {
  const router = useRouter();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');

  const { summary } = usePendingRequestsSummary();
  const pendingByPost = summary.perPost;

  const fetchPosts = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      setPosts(await PostService.getMyPosts());
    } catch (reason) {
      console.error('Failed to load citizen announcements:', reason);
      setError(reason instanceof Error ? reason.message : 'Impossible de charger vos annonces.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchPosts();
  }, [fetchPosts]);

  const counts = useMemo(() => {
    const result: Record<FilterKey, number> = {
      all: posts.length,
      open: 0,
      in_progress: 0,
      completed: 0,
    };
    posts.forEach((post) => {
      const status = getPostStatus(post);
      if (status === 'OPEN') result.open += 1;
      else if (status === 'IN_PROGRESS') result.in_progress += 1;
      else result.completed += 1;
    });
    return result;
  }, [posts]);

  const pendingCount = useMemo(
    () => Array.from(pendingByPost.values()).reduce((total, count) => total + count, 0),
    [pendingByPost],
  );

  const filteredPosts = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return posts.filter((post) => {
      const status = getPostStatus(post);
      const matchesStatus =
        activeFilter === 'all' ||
        (activeFilter === 'open' && status === 'OPEN') ||
        (activeFilter === 'in_progress' && status === 'IN_PROGRESS') ||
        (activeFilter === 'completed' && (status === 'COMPLETED' || status === 'DELETED'));
      if (!matchesStatus) return false;
      if (!term) return true;
      return [
        post.title,
        post.description,
        post.address,
        post.location,
        CATEGORY_LABELS[post.category ?? ''],
      ]
        .filter((value): value is string => Boolean(value))
        .some((value) => value.toLocaleLowerCase().includes(term));
    });
  }, [posts, activeFilter, search]);

  const renderPost = ({ item }: { item: Post }) => {
    const status = getPostStatus(item);
    const config = STATUS_CONFIG[status];
    const total = item.quantity ?? 0;
    const available = Math.max(
      0,
      item.available_quantity ??
        total - (item.reserved_quantity ?? 0) - (item.collected_quantity ?? 0),
    );
    const unit = getQuantityUnit(item.category);
    const pending = pendingByPost.get(item.id) ?? 0;
    const imagePath = item.images?.[0]?.url;
    const imageUrl = imagePath ? normalizeImageUrl(imagePath).url : null;
    const location = item.address?.trim() || item.location?.trim();
    const date = formatDate(item.createdAt);

    return (
      <TouchableOpacity
        onPress={() => router.push(`/citizen/${item.id}`)}
        style={styles.postCard}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={`Ouvrir l’annonce ${item.title || 'sans titre'}, statut ${config.label}`}
      >
        <View style={styles.postTop}>
          <View style={styles.imageFrame}>
            {imageUrl ? (
              <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
            ) : (
              <MaterialCommunityIcons
                name="recycle"
                size={26}
                color={theme.colors.text.tertiary}
              />
            )}
          </View>
          <View style={styles.postContent}>
            <View style={styles.postMetaTop}>
              <Text style={styles.categoryText} numberOfLines={1}>
                {CATEGORY_LABELS[item.category ?? ''] ?? 'Matière recyclable'}
              </Text>
              <Text style={[styles.statusText, { color: config.color }]}>{config.label}</Text>
            </View>
            <Text style={styles.postTitle} numberOfLines={2}>
              {item.title?.trim() || 'Annonce sans titre'}
            </Text>
            <Text style={styles.quantityText}>
              {formatQuantity(available)} {unit} disponibles
            </Text>
            {location ? (
              <View style={styles.locationRow}>
                <MaterialCommunityIcons
                  name="map-marker-outline"
                  size={15}
                  color={theme.colors.text.tertiary}
                />
                <Text style={styles.locationText} numberOfLines={1}>{location}</Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.dateText}>{date ? `Publié le ${date}` : 'Date non disponible'}</Text>
          {pending > 0 ? (
            <View style={[styles.pendingLabel, { backgroundColor: config.background }]}>
              <Feather name="bell" size={14} color={config.color} />
              <Text style={[styles.pendingText, { color: config.color }]}>
                {pending} demande{pending === 1 ? '' : 's'}
              </Text>
            </View>
          ) : (
            <View style={styles.detailsLink}>
              <Text style={styles.detailsText}>Détails</Text>
              <MaterialCommunityIcons name="chevron-right" size={18} color={theme.colors.primary} />
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const listHeader = (
    <View>
      <View style={styles.intro}>
        <Text style={styles.introTitle}>Suivez vos annonces</Text>
        <Text style={styles.introDescription}>
          Consultez leur disponibilité et les collectes associées.
        </Text>
        <TouchableOpacity
          onPress={() => router.push('/citizen/create-post')}
          style={styles.createButton}
          accessibilityRole="button"
        >
          <MaterialCommunityIcons name="plus" size={19} color={theme.colors.text.inverse} />
          <Text style={styles.createButtonText}>Déposer une annonce</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.summaryMain}>
          <Text style={styles.summaryValue}>{posts.length}</Text>
          <Text style={styles.summaryLabel}>annonces</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryMain}>
          <Text style={styles.summaryValue}>{counts.open}</Text>
          <Text style={styles.summaryLabel}>en ligne</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryMain}>
          <Text style={styles.summaryValue}>{pendingCount}</Text>
          <Text style={styles.summaryLabel}>demandes</Text>
        </View>
      </View>

      <View style={styles.searchBox}>
        <MaterialCommunityIcons name="magnify" size={20} color={theme.colors.text.secondary} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher dans mes annonces"
          placeholderTextColor={theme.colors.text.tertiary}
          style={styles.searchInput}
          returnKeyType="search"
          accessibilityLabel="Rechercher dans mes annonces"
        />
        {search ? (
          <TouchableOpacity
            onPress={() => setSearch('')}
            style={styles.clearButton}
            accessibilityRole="button"
            accessibilityLabel="Effacer la recherche"
          >
            <MaterialCommunityIcons name="close" size={18} color={theme.colors.text.secondary} />
          </TouchableOpacity>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
      >
        {FILTERS.map((filter) => {
          const selected = activeFilter === filter.key;
          return (
            <TouchableOpacity
              key={filter.key}
              onPress={() => setActiveFilter(filter.key)}
              style={[styles.filterButton, selected && styles.filterButtonSelected]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              <Text style={[styles.filterText, selected && styles.filterTextSelected]}>
                {filter.label}
              </Text>
              <Text style={[styles.filterCount, selected && styles.filterCountSelected]}>
                {counts[filter.key]}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Text style={styles.resultsHeading}>
        {filteredPosts.length} annonce{filteredPosts.length === 1 ? '' : 's'}
      </Text>
    </View>
  );

  if (loading) {
    return (
      <ScreenContainer
        backgroundColor={theme.colors.background}
        contentContainerStyle={styles.screenContent}
      >
        <ScreenHeader
          title="Annonces"
          variant="citizen"
          showBell
          backgroundColor={theme.colors.background}
        />
        <View style={styles.loadingContent}>
          <Skeleton width="100%" height={120} borderRadius={theme.radius.lg} />
          <Skeleton width="100%" height={72} borderRadius={theme.radius.lg} />
          <Skeleton width="100%" height={136} borderRadius={theme.radius.lg} />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      backgroundColor={theme.colors.background}
      contentContainerStyle={styles.screenContent}
    >
      <ScreenHeader
        title="Annonces"
        variant="citizen"
        showBell
        backgroundColor={theme.colors.background}
      />
      <FlatList
        data={filteredPosts}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderPost}
        ListHeaderComponent={listHeader}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void fetchPosts(true)}
            tintColor={theme.colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <MaterialCommunityIcons
              name={error ? 'alert-circle-outline' : 'package-variant'}
              size={32}
              color={error ? theme.colors.error : theme.colors.text.tertiary}
            />
            <Text style={styles.emptyTitle}>
              {error
                ? 'Impossible de charger vos annonces'
                : search.trim()
                  ? 'Aucun résultat'
                  : posts.length === 0
                    ? 'Vous n’avez pas encore publié d’annonce'
                    : 'Aucune annonce dans cette sélection'}
            </Text>
            <Text style={styles.emptyDescription}>
              {error
                ? error
                : search.trim()
                  ? 'Essayez un autre mot-clé.'
                  : posts.length === 0
                    ? 'Déposez une annonce pour donner une nouvelle vie à vos matières.'
                    : 'Choisissez un autre statut pour consulter vos annonces.'}
            </Text>
            {error ? (
              <TouchableOpacity
                onPress={() => void fetchPosts(true)}
                style={styles.retryButton}
                accessibilityRole="button"
              >
                <Text style={styles.retryText}>Réessayer</Text>
              </TouchableOpacity>
            ) : posts.length === 0 ? (
              <TouchableOpacity
                onPress={() => router.push('/citizen/create-post')}
                style={styles.retryButton}
                accessibilityRole="button"
              >
                <Text style={styles.retryText}>Déposer une annonce</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingHorizontal: 0,
  },
  intro: {
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
  },
  introTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize['2xl'].size,
    lineHeight: theme.typography.fontSize['2xl'].lineHeight,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  introDescription: {
    marginTop: theme.spacing.xs,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    lineHeight: 20,
  },
  createButton: {
    alignSelf: 'flex-start',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
  },
  createButtonText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  summaryRow: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.md,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.lg,
  },
  summaryMain: {
    flex: 1,
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  summaryValue: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.xl.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  summaryLabel: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.xs.size,
  },
  summaryDivider: {
    width: 1,
    height: 36,
    backgroundColor: theme.colors.border.default,
  },
  searchBox: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.md,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.md,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.base.size,
  },
  clearButton: {
    width: 28,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filters: {
    gap: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
  },
  filterButton: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.md,
  },
  filterButtonSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterText: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  filterTextSelected: {
    color: theme.colors.text.inverse,
  },
  filterCount: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs.size,
  },
  filterCountSelected: {
    color: theme.colors.text.inverse,
  },
  resultsHeading: {
    marginBottom: theme.spacing.sm,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  listContent: {
    paddingHorizontal: theme.layout.compactPadding,
    paddingBottom: theme.layout.tabBarBottom,
  },
  postCard: {
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.lg,
  },
  postTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.md,
  },
  imageFrame: {
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: theme.colors.surfaceContainer,
    borderRadius: theme.radius.md,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  postContent: {
    flex: 1,
    minHeight: 88,
    justifyContent: 'center',
    gap: theme.spacing.xs,
  },
  postMetaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  categoryText: {
    flex: 1,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
  },
  statusText: {
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  postTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.base.size,
    lineHeight: theme.typography.fontSize.base.lineHeight,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  quantityText: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  locationText: {
    flex: 1,
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
  },
  cardFooter: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.default,
  },
  dateText: {
    flex: 1,
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs.size,
  },
  pendingLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.sm,
  },
  pendingText: {
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.medium,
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
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing['2xl'],
  },
  emptyTitle: {
    marginTop: theme.spacing.md,
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    textAlign: 'center',
  },
  emptyDescription: {
    marginTop: theme.spacing.xs,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    lineHeight: 20,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
  },
  retryText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  loadingContent: {
    padding: theme.layout.compactPadding,
    gap: theme.spacing.md,
  },
});
