import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import GamificationService, {
  Badge,
  UserBadge,
} from '../../../services/gamification.service';
import { ScreenContainer, ScreenHeader } from '../../components/ui';
import { theme } from '../../theme/tokens';
import { normalizeImageUrl } from '../../utils/image-utils';

function formatAwardedDate(value: string) {
  if (Number.isNaN(Date.parse(value))) return null;
  return new Date(value).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function GamificationScreen() {
  const [badges, setBadges] = useState<Badge[]>([]);
  const [userBadges, setUserBadges] = useState<UserBadge[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ownedCodes = useMemo(
    () => new Set(userBadges.map((badge) => badge.badge_code)),
    [userBadges],
  );
  const unlockedCount = badges.filter((badge) => ownedCodes.has(badge.code)).length;
  const progress = badges.length > 0 ? Math.min(unlockedCount / badges.length, 1) : 0;

  const fetchBadges = useCallback(async () => {
    try {
      setError(null);
      const response = await GamificationService.getBadges();
      setBadges(response.badges ?? []);
      setUserBadges(response.userBadges ?? []);
    } catch (reason) {
      console.error('Failed to load citizen badges:', reason);
      setError(reason instanceof Error ? reason.message : 'Impossible de charger vos badges.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void fetchBadges();
    }, [fetchBadges]),
  );

  const renderBadge = ({ item }: { item: Badge }) => {
    const unlocked = ownedCodes.has(item.code);
    const awarded = userBadges.find((badge) => badge.badge_code === item.code);
    const metric = item.criteria?.metric;
    const threshold = item.criteria?.threshold;
    const awardedDate = awarded?.awarded_at ? formatAwardedDate(awarded.awarded_at) : null;
    const iconUrl = item.icon_url?.trim()
      ? normalizeImageUrl(item.icon_url).url
      : null;

    return (
      <View style={styles.badgeRow}>
        <View style={[styles.badgeIcon, unlocked && styles.badgeIconUnlocked]}>
          {iconUrl ? (
            <Image
              source={{ uri: iconUrl }}
              style={[styles.badgeImage, !unlocked && styles.badgeImageLocked]}
              resizeMode="contain"
            />
          ) : (
            <MaterialCommunityIcons
              name={metric === 'pickups' ? 'truck-check-outline' : 'recycle'}
              size={24}
              color={unlocked ? theme.colors.primary : theme.colors.text.tertiary}
            />
          )}
        </View>
        <View style={styles.badgeBody}>
          <View style={styles.badgeTitleRow}>
            <Text style={styles.badgeName} numberOfLines={1}>{item.name}</Text>
            <Text style={[styles.badgeState, unlocked && styles.badgeStateUnlocked]}>
              {unlocked ? 'Obtenu' : 'À obtenir'}
            </Text>
          </View>
          <Text style={styles.badgeDescription} numberOfLines={2}>{item.description}</Text>
          <View style={styles.badgeMeta}>
            {typeof threshold === 'number' && metric ? (
              <Text style={styles.badgeThreshold}>
                {threshold}{' '}
                {metric === 'pickups'
                  ? `collecte${threshold === 1 ? '' : 's'}`
                  : `annonce${threshold === 1 ? '' : 's'}`}
              </Text>
            ) : null}
            {awardedDate ? (
              <Text style={styles.awardedDate}>Obtenu le {awardedDate}</Text>
            ) : null}
          </View>
        </View>
        {unlocked ? (
          <Feather name="check-circle" size={18} color={theme.colors.primary} />
        ) : null}
      </View>
    );
  };

  return (
    <ScreenContainer
      backgroundColor={theme.colors.background}
      contentContainerStyle={styles.screenContent}
    >
      <ScreenHeader
        title="Badges et impact"
        showBack
        showBell
        backgroundColor={theme.colors.background}
      />
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.stateText}>Chargement des badges</Text>
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={32}
            color={theme.colors.error}
          />
          <Text style={styles.stateTitle}>Impossible de charger les badges</Text>
          <Text style={styles.stateText}>{error}</Text>
          <Text
            onPress={() => {
              setLoading(true);
              void fetchBadges();
            }}
            style={styles.retryText}
            accessibilityRole="button"
          >
            Réessayer
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.progressCard}>
            <View style={styles.progressTextRow}>
              <View>
                <Text style={styles.progressTitle}>Votre progression</Text>
                <Text style={styles.progressCount}>
                  {unlockedCount} sur {badges.length} badges obtenus
                </Text>
              </View>
              <Text style={styles.progressPercent}>{Math.round(progress * 100)}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
            </View>
          </View>
          {badges.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons
                name="medal-outline"
                size={32}
                color={theme.colors.text.tertiary}
              />
              <Text style={styles.stateTitle}>Aucun badge disponible</Text>
              <Text style={styles.stateText}>
                Les badges apparaîtront ici lorsqu’ils seront proposés.
              </Text>
            </View>
          ) : (
            <FlatList
              data={badges}
              keyExtractor={(badge) => String(badge.code)}
              renderItem={renderBadge}
              contentContainerStyle={styles.badgeList}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => {
                    setRefreshing(true);
                    void fetchBadges();
                  }}
                  tintColor={theme.colors.primary}
                />
              }
            />
          )}
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingHorizontal: 0,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  stateTitle: {
    marginTop: theme.spacing.md,
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    textAlign: 'center',
  },
  stateText: {
    marginTop: theme.spacing.xs,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    lineHeight: 20,
    textAlign: 'center',
  },
  retryText: {
    marginTop: theme.spacing.md,
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  progressCard: {
    marginHorizontal: theme.layout.compactPadding,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.lg,
  },
  progressTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  progressTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  progressCount: {
    marginTop: theme.spacing.xs,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
  },
  progressPercent: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.xl.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  progressTrack: {
    height: 8,
    overflow: 'hidden',
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.surfaceContainer,
    borderRadius: theme.radius.sm,
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.sm,
  },
  badgeList: {
    paddingHorizontal: theme.layout.compactPadding,
    paddingBottom: theme.spacing['2xl'],
    gap: theme.spacing.sm,
  },
  badgeRow: {
    minHeight: 104,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.lg,
  },
  badgeIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surfaceContainer,
    borderRadius: theme.radius.md,
  },
  badgeIconUnlocked: {
    backgroundColor: theme.colors.emerald[50],
  },
  badgeImage: {
    width: 32,
    height: 32,
  },
  badgeImageLocked: {
    opacity: 0.55,
  },
  badgeBody: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  badgeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  badgeName: {
    flex: 1,
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  badgeState: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  badgeStateUnlocked: {
    color: theme.colors.primary,
  },
  badgeDescription: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    lineHeight: 18,
  },
  badgeMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  badgeThreshold: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs.size,
  },
  awardedDate: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs.size,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
});
