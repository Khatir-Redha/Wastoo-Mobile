import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useAuth } from '../../../../context/AuthProvider';
import PostService from '../../../../services/post.service';
import { ScreenContainer, ScreenHeader } from '../../../components/ui';
import EditProfileModal from '../../../components/profile/EditProfileModal';
import { theme } from '../../../theme/tokens';
import { normalizeImageUrl } from '../../../utils/image-utils';

type ProfileStats = {
  totalPosts: number;
  activePosts: number;
};

export default function ProfileScreen() {
  const { logout, user } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [editVisible, setEditVisible] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      setStatsError(null);
      const posts = await PostService.getMyPosts();
      setStats({
        totalPosts: posts.length,
        activePosts: posts.filter((post) => post.status === 'OPEN').length,
      });
    } catch (reason) {
      console.error('Failed to load profile activity:', reason);
      setStatsError(
        reason instanceof Error ? reason.message : 'Impossible de charger votre activité.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const avatarUrl = user?.photo ? normalizeImageUrl(user.photo).url : undefined;
  const initials = user?.name?.trim().charAt(0).toLocaleUpperCase() || 'W';

  return (
    <ScreenContainer
      backgroundColor={theme.colors.background}
      contentContainerStyle={styles.screenContent}
    >
      <ScreenHeader
        title="Mon profil"
        variant="citizen"
        showBell
        backgroundColor={theme.colors.background}
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.identity}>
          <View style={styles.avatar}>
            {avatarUrl && !avatarFailed ? (
              <Image
                source={{ uri: avatarUrl }}
                style={styles.avatarImage}
                contentFit="cover"
                onError={() => setAvatarFailed(true)}
              />
            ) : (
              <Text style={styles.avatarInitial}>{initials}</Text>
            )}
          </View>
          <View style={styles.identityText}>
            <Text style={styles.name} numberOfLines={1}>
              {user?.name?.trim() || 'Profil citoyen'}
            </Text>
            {user?.email ? (
              <Text style={styles.secondaryInfo} numberOfLines={1}>{user.email}</Text>
            ) : null}
            {user?.phone ? (
              <Text style={styles.secondaryInfo} numberOfLines={1}>{user.phone}</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.activitySection}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Votre activité</Text>
            {loading ? <ActivityIndicator size="small" color={theme.colors.primary} /> : null}
          </View>
          <View style={styles.statsCard}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{stats ? stats.totalPosts : '—'}</Text>
              <Text style={styles.statLabel}>annonces publiées</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{stats ? stats.activePosts : '—'}</Text>
              <Text style={styles.statLabel}>en ligne</Text>
            </View>
          </View>
          {statsError ? (
            <View style={styles.statsError}>
              <Text style={styles.statsErrorText}>{statsError}</Text>
              <Pressable onPress={() => void loadStats()} accessibilityRole="button">
                <Text style={styles.retryText}>Réessayer</Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Compte</Text>
          <View style={styles.menu}>
            <MenuItem
              icon="account-edit-outline"
              title="Modifier le profil"
              subtitle="Nom et téléphone"
              onPress={() => setEditVisible(true)}
            />
            <MenuItem
              icon="bell-outline"
              title="Notifications"
              subtitle="Vos alertes et mises à jour"
              onPress={() => router.push('/notifications')}
            />
            <MenuItem
              icon="medal-outline"
              title="Badges et impact"
              subtitle="Vos récompenses de recyclage"
              onPress={() => router.push('/citizen/gamification')}
              last
            />
          </View>
        </View>

        <Pressable
          onPress={logout}
          style={styles.logoutButton}
          accessibilityRole="button"
        >
          <MaterialCommunityIcons name="logout" size={20} color={theme.colors.error} />
          <Text style={styles.logoutText}>Se déconnecter</Text>
        </Pressable>
      </ScrollView>

      <EditProfileModal
        visible={editVisible}
        onClose={() => setEditVisible(false)}
      />
    </ScreenContainer>
  );
}

function MenuItem({
  icon,
  title,
  subtitle,
  onPress,
  last = false,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.menuItem, !last && styles.menuItemBorder]}
      accessibilityRole="button"
    >
      <View style={styles.menuIcon}>
        <MaterialCommunityIcons name={icon} size={20} color={theme.colors.primary} />
      </View>
      <View style={styles.menuCopy}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSubtitle}>{subtitle}</Text>
      </View>
      <Feather name="chevron-right" size={20} color={theme.colors.text.tertiary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingHorizontal: 0,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: theme.layout.compactPadding,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.layout.tabBarBottom,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.lg,
  },
  avatar: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: theme.colors.emerald[50],
    borderRadius: theme.radius.full,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarInitial: {
    color: theme.colors.emerald[800],
    fontSize: theme.typography.fontSize['2xl'].size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  identityText: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  name: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.xl.size,
    lineHeight: theme.typography.fontSize.xl.lineHeight,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  secondaryInfo: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
  },
  activitySection: {
    marginTop: theme.spacing.lg,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  statsCard: {
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.lg,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  statValue: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize['2xl'].size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  statLabel: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: theme.colors.border.default,
  },
  statsError: {
    marginTop: theme.spacing.sm,
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  statsErrorText: {
    color: theme.colors.error,
    fontSize: theme.typography.fontSize.sm.size,
    textAlign: 'center',
  },
  retryText: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  section: {
    marginTop: theme.spacing.lg,
  },
  menu: {
    marginTop: theme.spacing.sm,
    overflow: 'hidden',
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.lg,
  },
  menuItem: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border.default,
  },
  menuIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surfaceContainerLow,
    borderRadius: theme.radius.md,
  },
  menuCopy: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  menuTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  menuSubtitle: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
  },
  logoutButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.lg,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.md,
  },
  logoutText: {
    color: theme.colors.error,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
});
