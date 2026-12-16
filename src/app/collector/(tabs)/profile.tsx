import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useAuth } from '../../../../context/AuthProvider';
import { theme } from '../../../theme/tokens';
import { Card, ScreenContainer, ScreenHeader } from '../../../components/ui';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import EditProfileModal from '../../../components/profile/EditProfileModal';
import { normalizeImageUrl } from '../../../utils/image-utils';

export default function CollectorProfileScreen() {
  const { logout, user } = useAuth();
  const router = useRouter();
  const [editVisible, setEditVisible] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const getInitials = (name?: string) => {
    if (!name) return 'C';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name[0].toUpperCase();
  };
  const avatarUrl = user?.photo ? normalizeImageUrl(user.photo).url : undefined;

  return (
    <ScreenContainer
      backgroundColor={theme.colors.canvas.secondary}
      contentContainerStyle={{ paddingHorizontal: 0 }}
    >
      <ScreenHeader
        title="Profile"
        variant="citizen"
        showBell
        backgroundColor={theme.colors.canvas.secondary}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Card variant="bordered" padding="md" style={styles.profileCard}>
          <View style={styles.profileSummary}>
            <View style={styles.avatar}>
              {avatarUrl && !avatarFailed ? (
                <Image
                  source={{ uri: avatarUrl }}
                  style={styles.avatarImage}
                  contentFit="cover"
                  onError={() => setAvatarFailed(true)}
                />
              ) : (
                <Text style={styles.avatarText}>{getInitials(user?.name)}</Text>
              )}
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.name} numberOfLines={1}>{user?.name || 'Collector'}</Text>
              {user?.email ? <Text style={styles.infoText} numberOfLines={1}>{user.email}</Text> : null}
              {user?.phone ? <Text style={styles.infoText} numberOfLines={1}>{user.phone}</Text> : null}
              <Text style={styles.roleText}>Collector account</Text>
            </View>
          </View>
        </Card>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.menuCard}>
            <SettingRow
              icon="account-edit-outline"
              title="Edit profile"
              subtitle="Name and phone"
              onPress={() => setEditVisible(true)}
            />
            <SettingRow
              icon="bell-outline"
              title="Notifications"
              subtitle="Pickup updates and alerts"
              onPress={() => router.push('/notifications')}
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
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>
      </ScrollView>
      <EditProfileModal
        visible={editVisible}
        onClose={() => setEditVisible(false)}
      />
    </ScreenContainer>
  );
}

function SettingRow({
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
      style={[styles.settingRow, !last && styles.settingRowBorder]}
      accessibilityRole="button"
    >
      <View style={styles.settingIcon}>
        <MaterialCommunityIcons name={icon} size={20} color={theme.colors.primary} />
      </View>
      <View style={styles.settingCopy}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingSubtitle}>{subtitle}</Text>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={theme.colors.text.tertiary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: theme.layout.compactPadding,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.layout.tabBarBottom,
  },
  profileCard: {
    marginBottom: theme.spacing.xl,
  },
  profileSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  profileInfo: {
    flex: 1,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.emerald[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    fontSize: theme.typography.fontSize['2xl'].size,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.emerald[800],
  },
  name: {
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.xs,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.emerald[50],
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.full,
    marginTop: theme.spacing.sm,
  },
  roleText: {
    color: theme.colors.emerald[700],
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
    marginTop: theme.spacing.sm,
  },
  infoText: {
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.text.tertiary,
    marginTop: theme.spacing.xs,
  },
  section: {
    marginBottom: theme.spacing.xl,
  },
  sectionTitle: {
    marginBottom: theme.spacing.sm,
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.xl.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  menuCard: {
    overflow: 'hidden',
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.lg,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: 76,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  settingRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border.light,
  },
  settingIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.emerald[50],
  },
  settingCopy: {
    flex: 1,
  },
  settingTitle: {
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.primary,
  },
  settingSubtitle: {
    marginTop: theme.spacing.xs,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.text.tertiary,
  },
  logoutButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.lg,
  },
  logoutText: {
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.error,
  },
});
