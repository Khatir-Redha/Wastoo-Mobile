import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import PostService, { Post } from '../../../../services/post.service';
import { ScreenContainer, ScreenHeader } from '../../../components/ui';
import MarketplacePostCard from '../../../components/posts/MarketplacePostCard';
import { theme } from '../../../theme/tokens';

const PAGE_SIZE = 20;

type CategoryFilter =
  | 'ALL'
  | 'PLASTIC'
  | 'ORGANIC'
  | 'GLASS'
  | 'METAL'
  | 'PAPER'
  | 'TEXTILE'
  | 'HAZARDOUS'
  | 'MIXED';

type CitizenActivity = {
  postsCount: number;
  activePosts: number;
};

const CATEGORIES: { value: CategoryFilter; label: string; icon: string }[] = [
  { value: 'ALL', label: 'Toutes', icon: 'recycle' },
  { value: 'PLASTIC', label: 'Plastique', icon: 'bottle-soda-outline' },
  { value: 'PAPER', label: 'Papier', icon: 'file-document-outline' },
  { value: 'METAL', label: 'Métal', icon: 'trash-can-outline' },
  { value: 'GLASS', label: 'Verre', icon: 'bottle-wine-outline' },
  { value: 'ORGANIC', label: 'Organique', icon: 'leaf' },
  { value: 'TEXTILE', label: 'Textile', icon: 'tshirt-crew-outline' },
  { value: 'HAZARDOUS', label: 'Spécifique', icon: 'alert-outline' },
  { value: 'MIXED', label: 'Mélange', icon: 'recycle' },
];

export default function CitizenHomeScreen() {
  const router = useRouter();

  const [posts, setPosts] = useState<Post[]>([]);
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activity, setActivity] = useState<CitizenActivity | null>(null);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState<string | null>(null);

  const fetchPosts = useCallback(async (isRefresh = false, targetPage = 1) => {
    try {
      setLoadError(null);
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoadingMore(true);
      }

      const response = await PostService.getAllPosts({
        ...(category !== 'ALL' && { category }),
        status: 'OPEN',
        page: targetPage,
        limit: PAGE_SIZE,
      });

      setPosts((current) => isRefresh ? response.data : [...current, ...response.data]);
      setPage(response.meta.page);
      setHasMore(response.meta.page < response.meta.totalPages);
    } catch (error) {
      console.error('Failed to load marketplace announcements:', error);
      setLoadError(
        error instanceof Error ? error.message : 'Impossible de charger les annonces.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [category]);

  const loadActivity = useCallback(async () => {
    setActivityLoading(true);
    setActivityError(null);
    try {
      const myPosts = await PostService.getMyPosts();
      setActivity({
        postsCount: myPosts.length,
        activePosts: myPosts.filter((post) => post.status === 'OPEN').length,
      });
    } catch (error) {
      console.error('Failed to load citizen activity:', error);
      setActivityError(
        error instanceof Error ? error.message : 'Impossible de charger votre activité.',
      );
    } finally {
      setActivityLoading(false);
    }
  }, []);

  useEffect(() => {
    setPosts([]);
    setPage(1);
    setLoading(true);
    void fetchPosts(true, 1);
  }, [fetchPosts]);

  useEffect(() => {
    void loadActivity();
  }, [loadActivity]);

  const onRefresh = useCallback(() => {
    void fetchPosts(true, 1);
    void loadActivity();
  }, [fetchPosts, loadActivity]);

  const onLoadMore = useCallback(() => {
    if (!hasMore || loadingMore || loading) return;
    void fetchPosts(false, page + 1);
  }, [fetchPosts, hasMore, loading, loadingMore, page]);

  const visiblePosts = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return posts;
    return posts.filter((post) =>
      [
        post.title,
        post.description,
        post.address,
        post.location,
        post.author?.name,
      ]
        .filter((value): value is string => Boolean(value))
        .some((value) => value.toLocaleLowerCase().includes(term)),
    );
  }, [posts, search]);

  const isInitialLoad = loading && posts.length === 0;

  const listHeader = (
    <View>
      <View style={styles.intro}>
        <Text style={styles.introTitle}>Des matières à faire circuler</Text>
        <Text style={styles.introDescription}>
          Parcourez les annonces ouvertes ou proposez vos matières au réemploi.
        </Text>
        <View style={styles.quickActions}>
          <TouchableOpacity
            onPress={() => router.push('/citizen/create-post')}
            style={styles.primaryAction}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="plus" size={18} color={theme.colors.text.inverse} />
            <Text style={styles.primaryActionText}>Déposer une annonce</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push('/citizen/requests')}
            style={styles.secondaryAction}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="truck-outline" size={18} color={theme.colors.primary} />
            <Text style={styles.secondaryActionText}>Mes collectes</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.activityCard}>
        <View style={styles.activityMain}>
          <Text style={styles.activityLabel}>Vos annonces</Text>
          {activityLoading ? (
            <ActivityIndicator size="small" color={theme.colors.primary} />
          ) : activity ? (
            <Text style={styles.activityValue}>{activity.postsCount}</Text>
          ) : (
            <TouchableOpacity onPress={() => void loadActivity()} accessibilityRole="button">
              <Text style={styles.activityRetry}>Réessayer</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.activityDivider} />
        <View style={styles.activityPosts}>
          <Text style={styles.activityCount}>
            {activityLoading ? '—' : activity?.activePosts ?? 0}
          </Text>
          <Text style={styles.activityCaption}>actives</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/citizen/profile')}
          style={styles.activityArrow}
          accessibilityRole="button"
          accessibilityLabel="Voir votre profil"
        >
          <MaterialCommunityIcons name="chevron-right" size={22} color={theme.colors.text.secondary} />
        </TouchableOpacity>
      </View>
      {activityError ? (
        <Text style={styles.activityError} accessibilityRole="alert">{activityError}</Text>
      ) : null}

      <View style={styles.searchSection}>
        <View style={styles.searchBox}>
          <MaterialCommunityIcons name="magnify" size={20} color={theme.colors.text.secondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Matière, titre ou adresse"
            placeholderTextColor={theme.colors.text.tertiary}
            style={styles.searchInput}
            returnKeyType="search"
            accessibilityLabel="Rechercher une annonce"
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
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categories}
      >
        {CATEGORIES.map((item) => {
          const selected = category === item.value;
          return (
            <TouchableOpacity
              key={item.value}
              onPress={() => setCategory(item.value)}
              style={[styles.categoryButton, selected && styles.categoryButtonSelected]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              <MaterialCommunityIcons
                name={item.icon as keyof typeof MaterialCommunityIcons.glyphMap}
                size={17}
                color={selected ? theme.colors.text.inverse : theme.colors.text.secondary}
              />
              <Text style={[styles.categoryText, selected && styles.categoryTextSelected]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.listHeading}>
        <Text style={styles.listTitle}>Annonces disponibles</Text>
        <Text style={styles.listCount}>{visiblePosts.length}</Text>
      </View>
    </View>
  );

  return (
    <ScreenContainer
      backgroundColor={theme.colors.background}
      contentContainerStyle={styles.screenContent}
    >
      <ScreenHeader
        title="Accueil"
        variant="citizen"
        showBell
        backgroundColor={theme.colors.background}
      />

      {isInitialLoad ? (
        <View style={styles.loadingContent}>
          <View style={styles.skeletonTitle} />
          <View style={styles.skeletonActions} />
          <View style={styles.skeletonActivity} />
          <View style={styles.skeletonSearch} />
          <View style={styles.skeletonCard} />
          <View style={styles.skeletonCard} />
        </View>
      ) : (
        <FlatList
          data={visiblePosts}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <MarketplacePostCard
              post={item}
              onViewDetails={() => router.push(`/citizen/${item.id}`)}
            />
          )}
          ListHeaderComponent={listHeader}
          contentContainerStyle={styles.listContent}
          refreshing={refreshing}
          onRefresh={onRefresh}
          onEndReached={onLoadMore}
          onEndReachedThreshold={0.45}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <MaterialCommunityIcons
                name={loadError ? 'alert-circle-outline' : 'recycle'}
                size={32}
                color={loadError ? theme.colors.error : theme.colors.text.tertiary}
              />
              <Text style={styles.emptyTitle}>
                {loadError
                  ? 'Les annonces ne sont pas disponibles'
                  : search.trim()
                    ? 'Aucun résultat dans les annonces chargées'
                    : 'Aucune annonce disponible'}
              </Text>
              <Text style={styles.emptyDescription}>
                {loadError
                  ? loadError
                  : search.trim() && hasMore
                    ? 'Chargez la suite pour poursuivre la recherche.'
                    : search.trim()
                      ? 'Essayez un autre mot-clé ou une autre matière.'
                      : 'Les nouvelles annonces apparaîtront ici.'}
              </Text>
              {loadError ? (
                <TouchableOpacity onPress={onRefresh} style={styles.retryButton}>
                  <Text style={styles.retryText}>Réessayer</Text>
                </TouchableOpacity>
              ) : search.trim() && hasMore ? (
                <TouchableOpacity onPress={onLoadMore} style={styles.retryButton}>
                  <Text style={styles.retryText}>Charger plus d’annonces</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          }
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator
                color={theme.colors.primary}
                style={styles.loadingMore}
              />
            ) : loadError && visiblePosts.length > 0 ? (
              <TouchableOpacity onPress={onLoadMore} style={styles.inlineError}>
                <Text style={styles.inlineErrorText}>Erreur de chargement · Réessayer</Text>
              </TouchableOpacity>
            ) : null
          }
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingHorizontal: 0,
  },
  intro: {
    paddingHorizontal: theme.layout.compactPadding,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
  },
  introTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize['3xl'].size,
    lineHeight: theme.typography.fontSize['3xl'].lineHeight,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  introDescription: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.base.size,
    lineHeight: 20,
    marginTop: theme.spacing.xs,
  },
  quickActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  primaryAction: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
  },
  primaryActionText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  secondaryAction: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    backgroundColor: theme.colors.canvas.primary,
  },
  secondaryActionText: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  activityCard: {
    marginHorizontal: theme.layout.compactPadding,
    marginBottom: theme.spacing.md,
    padding: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.canvas.primary,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
  },
  activityMain: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  activityLabel: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
  },
  activityValue: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize['2xl'].size,
    lineHeight: theme.typography.fontSize['2xl'].lineHeight,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  activityRetry: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  activityDivider: {
    width: 1,
    height: 40,
    backgroundColor: theme.colors.border.default,
    marginHorizontal: theme.spacing.md,
  },
  activityPosts: {
    minWidth: 88,
    alignItems: 'flex-start',
  },
  activityCount: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.xl.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  activityCaption: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs.size,
  },
  activityArrow: {
    width: 32,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityError: {
    color: theme.colors.error,
    marginHorizontal: theme.layout.compactPadding,
    marginTop: -theme.spacing.sm,
    marginBottom: theme.spacing.sm,
    fontSize: theme.typography.fontSize.sm.size,
  },
  searchSection: {
    paddingHorizontal: theme.layout.compactPadding,
    marginBottom: theme.spacing.md,
  },
  searchBox: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.canvas.primary,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.regular,
  },
  clearButton: {
    width: 28,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categories: {
    paddingHorizontal: theme.layout.compactPadding,
    paddingBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  categoryButton: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.canvas.primary,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
  },
  categoryButtonSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  categoryText: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  categoryTextSelected: {
    color: theme.colors.text.inverse,
  },
  listHeading: {
    paddingHorizontal: theme.layout.compactPadding,
    marginBottom: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: theme.spacing.sm,
  },
  listTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.xl.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  listCount: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
  },
  listContent: {
    paddingHorizontal: theme.layout.compactPadding,
    paddingBottom: theme.layout.tabBarBottom,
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
    marginTop: theme.spacing.md,
    minHeight: 40,
    paddingHorizontal: theme.spacing.md,
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
  },
  retryText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  loadingMore: {
    paddingVertical: theme.spacing.md,
  },
  inlineError: {
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
  },
  inlineErrorText: {
    color: theme.colors.error,
    fontSize: theme.typography.fontSize.sm.size,
  },
  loadingContent: {
    padding: theme.layout.compactPadding,
    gap: theme.spacing.md,
  },
  skeletonTitle: {
    height: 72,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceContainer,
  },
  skeletonActions: {
    height: 44,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceContainer,
  },
  skeletonActivity: {
    height: 80,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surfaceContainer,
  },
  skeletonSearch: {
    height: 44,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceContainer,
  },
  skeletonCard: {
    height: 136,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surfaceContainer,
  },
});
