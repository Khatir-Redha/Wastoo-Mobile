import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import PickupService, { Pickup, PickupStatus } from '../../../../services/pickup.service';
import PostService, { Post } from '../../../../services/post.service';
import { useAuth } from '../../../../context/AuthProvider';
import { Image } from 'expo-image';
import { useToast } from '../../../components/ui';
import { theme } from '../../../theme/tokens';
import { normalizeImageUrl, getFallbackImageUrl } from '../../../utils/image-utils';
import { ScreenContainer, ScreenHeader, SectionContainer, ListContainer } from '../../../components/ui';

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

export default function CitizenRequestDetailScreen() {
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

  const handleValidateCompleted = async () => {
    if (!pickup) return;
    setActionLoading(true);
    try {
      const weightNum = pickup.collected_weight ?? 0;
      await PickupService.validateCompletedPickup(pickup.id, weightNum);
      showToast('Collecte validée', 'success');
      router.back();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Échec de la validation', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.emerald[500]} />
      </View>
    );
  }

  if (!pickup || !post) {
    return (
      <View style={styles.errorContainer}>
        <MaterialCommunityIcons name="truck-alert-outline" size={56} color={theme.colors.text.tertiary} />
        <Text style={styles.errorTitle}>Collecte introuvable</Text>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backButtonText}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const statusConfig = PICKUP_STATUS_CONFIG[pickup.status] || PICKUP_STATUS_CONFIG.PENDING;
  const postTitle = post.title || 'Unknown Post';
  const postCategory = post.category || 'Unknown';
  const unit = getQuantityUnit(post.category);
  const imageUrl = post.images?.[0]?.url?.trim()
    ? normalizeImageUrl(post.images[0].url).url
    : getFallbackImageUrl();
  const isOwner = user?.id === post.author_id;

  return (
    <ScreenContainer backgroundColor={theme.colors.canvas.secondary}>
      <ScreenHeader title={`Collecte #${pickup.id}`} showBack />

      <ListContainer>
        {/* Status Badge */}
        <View style={styles.statusSection}>
          <View style={[{ backgroundColor: statusConfig.bg }, styles.statusBadge]}>
            <MaterialCommunityIcons name={statusConfig.icon as any} size={20} color={statusConfig.text} />
            <Text style={{ color: statusConfig.text, ...styles.statusText }}>
              {statusConfig.label}
            </Text>
          </View>
          <Text style={styles.requestDate}>
            {new Date(pickup.createdAt).toLocaleDateString('fr-FR', {
              weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
            })}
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
                  <Text style={styles.metaText}>{postCategory.charAt(0) + postCategory.slice(1).toLowerCase()}</Text>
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

        {/* Pickup Schedule */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>SCHEDULE</Text>
          <View style={styles.scheduleRow}>
            <View style={styles.scheduleIcon}>
              <MaterialCommunityIcons name="calendar" size={16} color="#1E5631" />
            </View>
            <View>
              <Text style={styles.scheduleLabel}>Date</Text>
              <Text style={styles.scheduleValue}>
                {pickup.scheduled_date
                  ? new Date(pickup.scheduled_date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
                  : 'À confirmer'}
              </Text>
            </View>
          </View>
          {pickup.start_time && (
            <View style={styles.scheduleRow}>
              <View style={styles.scheduleIcon}>
                <MaterialCommunityIcons name="clock" size={16} color="#1E5631" />
              </View>
              <View>
                <Text style={styles.scheduleLabel}>Time Window</Text>
                <Text style={styles.scheduleValue}>
                  {pickup.start_time} – {pickup.end_time}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Owner Management Actions */}
        {isOwner && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>GESTION</Text>
            {pickup.status === PickupStatus.PENDING && (
              <TouchableOpacity
                onPress={handleCancelPickup}
                disabled={actionLoading}
                style={styles.cancelButton}
              >
                {actionLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.cancelButtonText}>Annuler la collecte</Text>
                )}
              </TouchableOpacity>
            )}
            {pickup.status === PickupStatus.IN_TRANSIT && (
              <TouchableOpacity
                onPress={handleValidateCompleted}
                disabled={actionLoading}
                style={styles.validateButton}
              >
                {actionLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.validateButtonText}>Valider la fin de la collecte</Text>
                )}
              </TouchableOpacity>
            )}
          </View>
        )}
      </ListContainer>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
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
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: theme.colors.canvas.primary,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border.default,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.text.primary,
  },
  headerSpacer: {
    width: 44,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 100,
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
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  scheduleIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E8F8EE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  scheduleLabel: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.secondary,
    marginTop: 4,
  },
  scheduleValue: {
    fontSize: 15,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.text.primary,
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    backgroundColor: theme.colors.error,
    borderRadius: theme.radius.md,
    minHeight: 52,
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  validateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    backgroundColor: theme.colors.emerald[500],
    borderRadius: theme.radius.md,
    minHeight: 52,
  },
  validateButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
});
