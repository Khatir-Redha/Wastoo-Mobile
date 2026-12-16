import React, { useState, useEffect, useCallback } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { Swipeable } from 'react-native-gesture-handler';
import { isAxiosError } from 'axios';
import { useAuth } from '../../../context/AuthProvider';
import api from '../../../lib/api';
import { ScreenContainer, ScreenHeader } from '../../components/ui';
import { theme } from '../../theme/tokens';

type NotificationItem = {
  id: number;
  type: string;
  title: string;
  body: string;
  actionUrl?: string | null;
  read: boolean;
  metadata?: unknown;
  created_at: string;
};

type NotificationListResponse = {
  notification: NotificationItem[];
  count: number;
};

const isNotificationItem = (value: unknown): value is NotificationItem => {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'number' &&
    Number.isSafeInteger(item.id) &&
    typeof item.type === 'string' &&
    typeof item.title === 'string' &&
    typeof item.body === 'string' &&
    typeof item.read === 'boolean' &&
    typeof item.created_at === 'string'
  );
};

const TYPE_MAPPING: Record<string, { icon: keyof typeof Feather.glyphMap }> = {
  PICKUP: { icon: 'truck' },
  WALLET: { icon: 'dollar-sign' },
  BADGE: { icon: 'award' },
  CHALLENGE: { icon: 'target' },
  MARKETPLACE: { icon: 'shopping-bag' },
  CHARITY: { icon: 'heart' },
  SYSTEM: { icon: 'info' },
  ADMIN: { icon: 'shield' },
  BADGE_AWARDED: { icon: 'award' },
};

type NotificationFilter =
  | 'ALL'
  | 'SYSTEM'
  | 'PICKUP'
  | 'WALLET'
  | 'BADGE_AWARDED'
  | 'CHALLENGE'
  | 'MARKETPLACE'
  | 'CHARITY'
  | 'ADMIN';

const NOTIFICATION_FILTERS: NotificationFilter[] = [
  'ALL',
  'SYSTEM',
  'PICKUP',
  'WALLET',
  'BADGE_AWARDED',
  'CHALLENGE',
  'MARKETPLACE',
  'CHARITY',
  'ADMIN',
];

const FILTER_LABELS: Record<NotificationFilter, string> = {
  ALL: 'All',
  SYSTEM: 'System',
  PICKUP: 'Pickup',
  WALLET: 'Wallet',
  BADGE_AWARDED: 'Badges',
  CHALLENGE: 'Challenges',
  MARKETPLACE: 'Marketplace',
  CHARITY: 'Charity',
  ADMIN: 'Admin',
};

const getRelativeTime = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) return 'Just now';
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays}d ago`;
  
  return date.toLocaleDateString();
};

export default function NotificationCenterScreen() {
  const router = useRouter();
  const { authState, user } = useAuth();
  
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<NotificationFilter>('ALL');
  const [fetchError, setFetchError] = useState<string | null>(null);
  
  // Note: Backend currently returns a hardcoded `take: 10` and doesn't accept pagination params.
  // The infinite scroll UI is implemented here, but will not fetch further until backend supports it.
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  
  useEffect(() => {
    console.info('[Notifications] SCREEN_MOUNTED');
    console.info('[Notifications] INITIALIZATION_STARTED');
    return () => console.info('[Notifications] SCREEN_UNMOUNTED');
  }, []);

  useFocusEffect(
    useCallback(() => {
      console.info('[Notifications] SCREEN_FOCUSED');
      return () => console.info('[Notifications] SCREEN_BLURRED');
    }, []),
  );

  useEffect(() => {
    console.info('[Notifications] AUTH_STATE', {
      authState,
      role: user?.role ?? null,
      profileAvailable: Boolean(user),
    });
  }, [authState, user]);

  const fetchNotifications = useCallback(async (isRefresh = false) => {
    const endpoint = '/notification';
    const startedAt = Date.now();
    console.info('[Notifications] API_REQUEST_STARTED', { endpoint });
    setFetchError(null);
    try {
      if (isRefresh) {
        setPage(1);
      }
      
      const response = await api.get('/notification', { params: { page: isRefresh ? 1 : page } });
      const body = response.data as Partial<NotificationListResponse> | null;
      if (!body || !Array.isArray(body.notification)) {
        throw new Error('Notification response did not contain a notification list.');
      }
      const list = body.notification.filter(isNotificationItem);
      const invalidItemCount = body.notification.length - list.length;
      console.info('[Notifications] API_REQUEST_SUCCESS', {
        endpoint,
        status: response.status,
        durationMs: Date.now() - startedAt,
        responseKeys: Object.keys(body),
        notificationCount: list.length,
        invalidItemCount,
        totalCount: typeof body.count === 'number' ? body.count : null,
        authorizationHeaderPresent: Boolean(
          response.config.headers.get('Authorization'),
        ),
      });
      if (invalidItemCount > 0) {
        console.warn('[Notifications] Invalid notification payloads omitted', {
          invalidItemCount,
        });
      }
      
      if (isRefresh) {
        setNotifications(list);
      } else {
        setNotifications(prev => [...prev, ...list]);
      }
      
      setHasMore(false); 
      console.info('[Notifications] INITIALIZATION_COMPLETED');
      
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load notifications.';
      setFetchError(message);
      console.error('[Notifications] INITIALIZATION_FAILED', {
        message,
        stack: error instanceof Error ? error.stack : undefined,
      });
      console.error('[Notifications] API_REQUEST_FAILED', {
        endpoint,
        status: isAxiosError(error) ? error.response?.status : undefined,
        responseKeys:
          isAxiosError(error) &&
          typeof error.response?.data === 'object' &&
          error.response.data !== null
            ? Object.keys(error.response.data)
            : [],
        durationMs: Date.now() - startedAt,
        message,
        stack: error instanceof Error ? error.stack : undefined,
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page]);

  useEffect(() => {
    void fetchNotifications(true);
  }, [fetchNotifications]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchNotifications(true);
  };

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      setPage(prev => prev + 1);
      fetchNotifications();
    }
  };

  const handleMarkAllRead = async () => {
    const endpoint = '/notification/read-all';
    const startedAt = Date.now();
    console.info('[Notifications] API_REQUEST_STARTED', { endpoint });
    try {
      // Optimistic update
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      const response = await api.patch(endpoint);
      console.info('[Notifications] API_REQUEST_SUCCESS', {
        endpoint,
        status: response.status,
        durationMs: Date.now() - startedAt,
      });
    } catch (error) {
      console.error('[Notifications] API_REQUEST_FAILED', {
        endpoint,
        status: isAxiosError(error) ? error.response?.status : undefined,
        durationMs: Date.now() - startedAt,
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      // Revert optimistic update on failure could be handled here
    }
  };

  const resolveDestination = (item: NotificationItem): string | null => {
    const actionUrl = item.actionUrl?.trim();
    if (actionUrl) {
      const routeRoot = actionUrl.split(/[/?#]/)[1];
      const supportedRoots = new Set([
        'citizen',
        'collector',
        'notifications',
        'pickups',
      ]);
      if (
        actionUrl.startsWith('/') &&
        !actionUrl.startsWith('//') &&
        !actionUrl.split('/').includes('..') &&
        routeRoot &&
        supportedRoots.has(routeRoot)
      ) {
        return actionUrl;
      }
      console.warn('[Notifications] Invalid notification destination', {
        notificationId: item.id,
        type: item.type,
        actionUrl,
      });
      return null;
    }

    if (item.type === 'PICKUP') return '/pickups';
    if (item.type === 'BADGE_AWARDED' && user?.role === 'CITIZEN') {
      return '/citizen/gamification';
    }
    return null;
  };

  const handleNotificationPress = async (item: NotificationItem) => {
    if (!Number.isSafeInteger(item.id) || item.id <= 0) {
      console.warn('[Notifications] Invalid notification payload', {
        type: item.type,
        hasId: Number.isSafeInteger(item.id),
      });
      return;
    }

    if (!item.read) {
      setNotifications(prev => 
        prev.map(n => n.id === item.id ? { ...n, read: true } : n)
      );
      const endpoint = `/notification/${item.id}/read`;
      const startedAt = Date.now();
      console.info('[Notifications] API_REQUEST_STARTED', { endpoint });
      try {
        const response = await api.patch(endpoint);
        console.info('[Notifications] API_REQUEST_SUCCESS', {
          endpoint,
          status: response.status,
          durationMs: Date.now() - startedAt,
        });
      } catch (error) {
        console.error('[Notifications] API_REQUEST_FAILED', {
          endpoint,
          status: isAxiosError(error) ? error.response?.status : undefined,
          durationMs: Date.now() - startedAt,
          message: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack : undefined,
        });
      }
    }

    const targetRoute = resolveDestination(item);
    if (targetRoute) {
      console.info('[Notifications] NAVIGATION_STARTED', {
        notificationId: item.id,
        type: item.type,
      });
      console.info('[Notifications] TARGET_ROUTE', targetRoute);
      router.push(targetRoute as any);
    } else {
      console.info('[Notifications] No destination available for notification', {
        notificationId: item.id,
        type: item.type,
        hasActionUrl: Boolean(item.actionUrl),
        hasMetadata: Boolean(item.metadata),
      });
    }
  };

  const handleDelete = async (id: number) => {
    // Optimistically remove from list
    setNotifications(prev => prev.filter(n => n.id !== id));
    const endpoint = `/notification/${id}`;
    const startedAt = Date.now();
    console.info('[Notifications] API_REQUEST_STARTED', { endpoint });
    try {
      const response = await api.delete(endpoint);
      console.info('[Notifications] API_REQUEST_SUCCESS', {
        endpoint,
        status: response.status,
        durationMs: Date.now() - startedAt,
      });
    } catch (error) {
      console.error('[Notifications] API_REQUEST_FAILED', {
        endpoint,
        status: isAxiosError(error) ? error.response?.status : undefined,
        durationMs: Date.now() - startedAt,
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
    }
  };

  const renderRightActions = (id: number) => {
    return (
      <Pressable
        onPress={() => handleDelete(id)}
        accessibilityRole="button"
        accessibilityLabel="Delete notification"
        style={styles.deleteAction}
      >
        <Feather name="trash-2" size={20} color={theme.colors.text.inverse} />
      </Pressable>
    );
  };

  const renderNotificationItem = ({ item }: { item: NotificationItem }) => {
    const config = TYPE_MAPPING[item.type] || { icon: 'bell' };
    
    return (
      <Swipeable renderRightActions={() => renderRightActions(item.id)}>
        <Pressable
          onPress={() => handleNotificationPress(item)}
          accessibilityRole="button"
          accessibilityLabel={`${item.title}. ${item.body}. ${getRelativeTime(item.created_at)}`}
          accessibilityHint={!item.read ? 'Opens this unread notification and marks it as read' : undefined}
          android_ripple={{ color: theme.colors.surfaceContainerLow }}
          style={styles.notificationCard}
        >
          <View style={styles.notificationRow}>
            <View style={styles.iconContainer}>
              <Feather name={config.icon} size={20} color={theme.colors.primary} />
            </View>
            <View style={styles.notificationContent}>
              <View style={styles.titleRow}>
                <Text
                  style={[styles.notificationTitle, !item.read && styles.unreadTitle]}
                  numberOfLines={2}
                >
                  {item.title}
                </Text>
                {!item.read ? <View style={styles.unreadIndicator} /> : null}
                <Text style={styles.timeText}>
                  {getRelativeTime(item.created_at)}
                </Text>
              </View>
              <Text style={styles.notificationBody} numberOfLines={3}>
                {item.body}
              </Text>
            </View>
          </View>
        </Pressable>
      </Swipeable>
    );
  };

  const filteredNotifications = activeFilter === 'ALL' 
    ? notifications 
    : notifications.filter(n => n.type === activeFilter);

  return (
    <ScreenContainer
      backgroundColor={theme.colors.background}
      contentContainerStyle={styles.screenContent}
    >
      <ScreenHeader
        title="Notifications"
        showBell={false}
        backgroundColor={theme.colors.background}
      />

      {notifications.some(n => !n.read) ? (
        <View style={styles.actionRow}>
          <Pressable
            onPress={handleMarkAllRead}
            accessibilityRole="button"
            style={styles.markAllReadButton}
          >
            <Text style={styles.markAllReadText}>Mark all read</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.filterSection}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={NOTIFICATION_FILTERS}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.filterContent}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => setActiveFilter(item)}
              accessibilityRole="button"
              accessibilityState={{ selected: activeFilter === item }}
              style={[
                styles.filterButton,
                activeFilter === item && styles.filterButtonActive,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  activeFilter === item && styles.filterTextActive,
                ]}
              >
                {FILTER_LABELS[item]}
              </Text>
            </Pressable>
          )}
        />
      </View>

      {loading && page === 1 ? (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : (
        <FlatList
          style={styles.list}
          data={filteredNotifications}
          keyExtractor={(item, index) => item.id?.toString() || index.toString()}
          renderItem={renderNotificationItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={theme.colors.primary}
            />
          }
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={() =>
            hasMore ? (
              <ActivityIndicator
                size="small"
                color={theme.colors.primary}
                style={styles.footerLoader}
              />
            ) : null
          }
          ListEmptyComponent={() => (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <Feather
                  name={fetchError ? 'alert-circle' : 'bell-off'}
                  size={22}
                  color={theme.colors.text.tertiary}
                />
              </View>
              <Text style={styles.emptyTitle}>
                {fetchError ? 'Could not load notifications' : 'No notifications yet'}
              </Text>
              <Text style={styles.emptyDescription}>
                {fetchError ||
                  "When you get updates about pickups, rewards, or system alerts, they'll show up here."}
              </Text>
              {fetchError ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setLoading(true);
                    void fetchNotifications(true);
                  }}
                  style={styles.retryButton}
                >
                  <Text style={styles.retryText}>Retry</Text>
                </Pressable>
              ) : null}
            </View>
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingHorizontal: 0,
  },
  actionRow: {
    alignItems: 'flex-end',
    paddingHorizontal: theme.layout.compactPadding,
  },
  markAllReadButton: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.radius.sm,
  },
  markAllReadText: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  filterSection: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border.default,
  },
  filterContent: {
    gap: theme.spacing.sm,
    paddingHorizontal: theme.layout.compactPadding,
    paddingVertical: theme.spacing.sm,
  },
  filterButton: {
    minHeight: 36,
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
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  filterTextActive: {
    color: theme.colors.text.inverse,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: theme.layout.compactPadding,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.lg,
  },
  notificationCard: {
    marginBottom: theme.spacing.sm,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.lg,
  },
  notificationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.md,
  },
  iconContainer: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surfaceContainerLow,
    borderRadius: theme.radius.md,
  },
  notificationContent: {
    flex: 1,
    minWidth: 0,
    gap: theme.spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
  },
  notificationTitle: {
    flex: 1,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.base.size,
    lineHeight: theme.typography.fontSize.base.lineHeight,
    fontFamily: theme.typography.fontFamily.medium,
  },
  unreadTitle: {
    color: theme.colors.text.primary,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  unreadIndicator: {
    width: 8,
    height: 8,
    marginTop: 6,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.full,
  },
  timeText: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs.size,
    lineHeight: theme.typography.fontSize.xs.lineHeight,
    fontFamily: theme.typography.fontFamily.regular,
  },
  notificationBody: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.base.size,
    lineHeight: theme.typography.fontSize.base.lineHeight,
    fontFamily: theme.typography.fontFamily.regular,
  },
  deleteAction: {
    width: 64,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm,
    backgroundColor: theme.colors.error,
    borderRadius: theme.radius.md,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xl,
  },
  emptyIconContainer: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.emerald[50],
    borderRadius: theme.radius.md,
  },
  emptyTitle: {
    marginTop: theme.spacing.md,
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.lg.size,
    lineHeight: theme.typography.fontSize.lg.lineHeight,
    fontFamily: theme.typography.fontFamily.semiBold,
    textAlign: 'center',
  },
  emptyDescription: {
    marginTop: theme.spacing.sm,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.base.size,
    lineHeight: theme.typography.fontSize.base.lineHeight,
    fontFamily: theme.typography.fontFamily.regular,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: 40,
    justifyContent: 'center',
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
  },
  retryText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  footerLoader: {
    marginVertical: theme.spacing.md,
  },
});
