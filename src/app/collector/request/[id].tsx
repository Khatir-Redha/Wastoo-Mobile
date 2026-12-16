import React, { useEffect, useState } from 'react';
import {
  View, Text, ActivityIndicator, TouchableOpacity, StyleSheet
} from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import PickupService, { getPickupCreatedAt, Pickup, PickupStatus } from '../../../../services/pickup.service';
import PostService, { Post } from '../../../../services/post.service';
import { theme } from '../../../theme/tokens';
import { ScreenContainer, ScreenHeader, ListContainer, useToast } from '../../../components/ui';
import { useAuth } from '../../../../context/AuthProvider';
import { normalizeImageUrl } from '../../../utils/image-utils';

const PICKUP_STATUS_CONFIG: Record<PickupStatus, { label: string; bg: string; text: string; icon: string }> = {
  PENDING: { label: 'En attente', bg: '#FFF8E1', text: '#F59E0B', icon: 'clock-outline' },
  REQUESTED: { label: 'Demandé', bg: '#E8F8EE', text: '#1E5631', icon: 'clipboard-outline' },
  ASSIGNED: { label: 'Assignée', bg: '#E8F8EE', text: '#087F5B', icon: 'truck-outline' },
  IN_TRANSIT: { label: 'En route', bg: '#FFF4E6', text: '#E67E22', icon: 'truck-fast-outline' },
  COLLECTED_PENDING_VERIFICATION: { label: 'En pesée', bg: '#F5F3FF', text: '#8B5CF6', icon: 'package-variant-closed' },
  COMPLETED: { label: 'Collectée', bg: '#E8F8EE', text: '#1E5631', icon: 'check-circle-outline' },
  CANCELED: { label: 'Annulée', bg: '#FEF2F2', text: '#EF4444', icon: 'cancel-outline' },
};

const getQuantityUnit = (category: string | undefined): string => {
  const liquidCategories = ['ORGANIC', 'HAZARDOUS'];
  return liquidCategories.includes(category || '') ? 'L' : 'kg';
};

export default function CollectorRequestDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { showToast } = useToast();
  const { user } = useAuth();

  const [pickup, setPickup] = useState<Pickup | null>(null);
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const pickupId = Array.isArray(id) ? Number(id[0]) : Number(id);
        if (isNaN(pickupId)) return;
        const pickupData = await PickupService.getPickupById(pickupId);
        setPickup(pickupData);
        if (pickupData.post_id) {
          const postData = await PostService.getPostById(pickupData.post_id);
          setPost(postData);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    if (id) load();
  }, [id]);

  const handleCancelPickup = async () => {
    if (!pickup) return;
    setActionLoading(true);
    try {
      await PickupService.cancelPickup(pickup.id);
      showToast('Collecte annulée', 'success');
      router.back();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Échec de l\'annulation', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const isCollector = user?.id === pickup?.collector_id;

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.emerald[500]} />
      </View>
    );
  }

  if (!pickup || !post) {
    return (
      <ScreenContainer
        backgroundColor={theme.colors.canvas.secondary}
        contentContainerStyle={{ paddingHorizontal: 0 }}
      >
        <ScreenHeader
          title="Pickup not found"
          showBack={true}
          showBell={false}
          backgroundColor={theme.colors.canvas.secondary}
        />
        <View style={styles.errorContainer}>
          <MaterialCommunityIcons name="truck-alert-outline" size={56} color={theme.colors.text.tertiary} />
          <Text style={styles.errorTitle}>Pickup not found</Text>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  const statusConfig = PICKUP_STATUS_CONFIG[pickup.status] || PICKUP_STATUS_CONFIG.PENDING;
  const postTitle = post.title || 'Unknown Post';
  const postCategory = post.category || 'Unknown';
  const unit = getQuantityUnit(post.category);
  const createdAt = getPickupCreatedAt(pickup);
  const requestDate = createdAt && !Number.isNaN(new Date(createdAt).getTime())
    ? new Date(createdAt).toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'Date unavailable';
  const imageUrl = post.images?.[0]?.url?.trim()
    ? normalizeImageUrl(post.images[0].url).url
    : 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&q=80';

  return (
    <ScreenContainer
      backgroundColor={theme.colors.canvas.secondary}
      contentContainerStyle={{ paddingHorizontal: 0 }}
    >
      <ScreenHeader
        title={post.title ?? "Pickup Details"}
        showBack={true}
        showBell={true}
        backgroundColor={theme.colors.canvas.secondary}
      />

      <ListContainer contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
        {/* Status Badge */}
        <View style={styles.statusSection}>
          <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
            <MaterialCommunityIcons name={statusConfig.icon as any} size={20} color={statusConfig.text} />
            <Text style={{ color: statusConfig.text, ...styles.statusText }}>
              {statusConfig.label}
            </Text>
          </View>
          <Text style={styles.requestDate}>
            {requestDate}
          </Text>
        </View>

        {/* Waste Details */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>WASTE DETAILS</Text>
          <View style={styles.postContent}>
            <Image source={{ uri: imageUrl }} style={styles.postImage} resizeMode="cover" />
            <View style={styles.postInfo}>
              <Text style={styles.postTitle}>{postTitle}</Text>
              <View style={styles.postMeta}>
                <View style={styles.metaItem}>
                  <MaterialCommunityIcons name="scale" size={14} color={theme.colors.text.tertiary} />
                  <Text style={styles.metaText}>{pickup.collected_weight ?? post.quantity ?? 0} {unit}</Text>
                </View>
                <View style={styles.metaItem}>
                  <MaterialCommunityIcons name="tag" size={14} color={theme.colors.text.tertiary} />
                  <Text style={styles.metaText}>
                    {postCategory.charAt(0) + postCategory.slice(1).toLowerCase()}
                  </Text>
                </View>
                {post.address && (
                  <View style={styles.metaItem}>
                    <MaterialCommunityIcons name="map-marker" size={14} color={theme.colors.text.tertiary} />
                    <Text style={styles.metaText} numberOfLines={1}>{post.address}</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
          {post.description && (
            <Text style={styles.postDescription}>{post.description}</Text>
          )}
        </View>

        {/* Pickup Info */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>PICKUP DETAILS</Text>
          <View style={styles.pickupInfo}>
            <View style={styles.pickupRow}>
              <MaterialCommunityIcons name="truck-outline" size={18} color={theme.colors.emerald[600]} />
              <Text style={styles.pickupText}>Pickup #{pickup.id}</Text>
            </View>
            <View style={styles.pickupRow}>
              <MaterialCommunityIcons name="progress-check" size={18} color={theme.colors.emerald[600]} />
              <Text style={styles.pickupText}>
                Status: {statusConfig.label}
              </Text>
            </View>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actionsSection}>
          {isCollector && pickup.status === PickupStatus.PENDING && (
            <TouchableOpacity
              onPress={handleCancelPickup}
              disabled={actionLoading}
              style={[styles.withdrawButton, actionLoading && styles.buttonDisabled]}
            >
              {actionLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.withdrawButtonText}>Annuler</Text>
              )}
            </TouchableOpacity>
          )}
          {pickup.status === PickupStatus.COMPLETED && (
            <View style={styles.rejectedNotice}>
              <MaterialCommunityIcons name="information-outline" size={18} color={theme.colors.text.tertiary} />
              <Text style={styles.rejectedText}>
                Cette collecte a été complétée.
              </Text>
            </View>
          )}
          {pickup.status === PickupStatus.CANCELED && (
            <View style={styles.withdrawnNotice}>
              <MaterialCommunityIcons name="information-outline" size={18} color={theme.colors.text.tertiary} />
              <Text style={styles.withdrawnText}>
                Cette collecte a été annulée.
              </Text>
            </View>
          )}
        </View>
      </ListContainer>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.canvas.secondary,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: theme.colors.canvas.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorContainer: {
    flex: 1,
    backgroundColor: theme.colors.canvas.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  errorTitle: {
    marginTop: 16,
    color: theme.colors.forest[500],
    fontSize: 18,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  backButton: {
    marginTop: 24,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: theme.colors.emerald[500],
    borderRadius: theme.radius.full,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  scrollContent: {
    paddingHorizontal: theme.layout.compactPadding,
    paddingTop: 20,
    paddingBottom: 40,
  },
  listContent: {
    paddingHorizontal: theme.layout.compactPadding,
    paddingBottom: theme.layout.tabBarBottom,
  },
  statusSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    marginBottom: 8,
  },
  statusText: {
    fontSize: 15,
    fontFamily: theme.typography.fontFamily.bold,
  },
  requestDate: {
    color: theme.colors.text.tertiary,
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.medium,
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.xl,
    padding: 20,
    marginBottom: 16,
  },
  sectionLabel: {
    color: theme.colors.emerald[700],
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.bold,
    letterSpacing: 1,
    marginBottom: 16,
  },
  postContent: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  postImage: {
    width: 80,
    height: 80,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.canvas.tertiary,
  },
  postInfo: {
    marginLeft: 16,
    flex: 1,
  },
  postTitle: {
    fontFamily: theme.typography.fontFamily.bold,
    fontSize: 17,
    color: theme.colors.text.primary,
    marginBottom: 8,
  },
  postMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.secondary,
  },
  postDescription: {
    color: theme.colors.text.tertiary,
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.regular,
    lineHeight: 20,
  },
  pickupInfo: {
    gap: 12,
  },
  pickupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pickupText: {
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.primary,
  },
  actionsSection: {
    paddingHorizontal: 4,
    paddingTop: 8,
  },
  withdrawButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    backgroundColor: theme.colors.error[500],
    borderRadius: theme.radius.md,
  },
  withdrawButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  rejectedNotice: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: theme.radius.md,
  },
  rejectedText: {
    flex: 1,
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.regular,
    color: '#B91C1C',
    lineHeight: 19,
  },
  withdrawnNotice: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    backgroundColor: '#F4F4F4',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: theme.radius.md,
  },
  withdrawnText: {
    flex: 1,
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.regular,
    color: '#6B7280',
    lineHeight: 19,
  },
});
