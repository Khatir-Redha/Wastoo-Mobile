import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getPostQuantities } from '../../../utils/post-quantities';
import { theme } from '../../../theme/tokens';
import { LoadingScreen } from '../../../components/ui/LoadingScreen';
import PostService, { Post } from '../../../../services/post.service';
import PickupService, { Pickup, PickupStatus } from '../../../../services/pickup.service';
import { ScreenContainer, ScreenHeader, SectionContainer, ListContainer, useToast } from '../../../components/ui';
import { normalizeImageUrl } from '../../../utils/image-utils';

const PICKUP_STATUS_CONFIG: Record<PickupStatus, { label: string; bg: string; text: string }> = {
  PENDING: { label: 'En attente', bg: theme.colors.status.pending.bg, text: theme.colors.status.pending.text },
  REQUESTED: { label: 'Demandé', bg: theme.colors.emerald[50], text: theme.colors.emerald[800] },
  ASSIGNED: { label: 'Assignée', bg: theme.colors.emerald[50], text: theme.colors.emerald[800] },
  IN_TRANSIT: { label: 'En route', bg: theme.colors.mint[50], text: theme.colors.emerald[800] },
  COLLECTED_PENDING_VERIFICATION: { label: 'En pesée', bg: theme.colors.status.pending.bg, text: theme.colors.status.pending.text },
  COMPLETED: { label: 'Collectée', bg: theme.colors.emerald[50], text: theme.colors.emerald[800] },
  CANCELED: { label: 'Annulée', bg: theme.colors.errorContainer, text: theme.colors.onErrorContainer },
};

export default function CollectorPostDetailScreen() {
  const { id } = useLocalSearchParams();
  const { showToast } = useToast();

  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickups, setPickups] = useState<Pickup[]>([]);

  useEffect(() => {
    const loadPost = async () => {
      if (!id) return;
      try {
        const postData = await PostService.getPostById(Number(id));
        setPost(postData);
        const allPickups = await PickupService.getAllPickups();
        const postPickups = allPickups.filter(p => p.post_id === Number(id));
        setPickups(postPickups);
      } catch (e) {
        console.error(e);
        setError('Failed to load post details');
      } finally {
        setLoading(false);
      }
    };
    loadPost();
  }, [id]);

  const quantities = getPostQuantities(post);
  const unit = quantities.unit;
  const isQuantityUnavailable = quantities.available === null;
  const availableForRequest = quantities.available ?? 0;
  const totalForDisplay = quantities.total ?? 0;

  const handleRequestPickup = async (pickup: Pickup) => {
    if (!post) return;
    const qty = Number(pickup.post?.quantity ?? 0);
    if (isNaN(qty) || qty <= 0) {
      showToast('Unable to request - quantity information is not available.', 'error');
      return;
    }
    try {
      setSubmitting(true);
      await PickupService.requestPickup(pickup.id, qty);
      showToast('Demande envoyée au fournisseur.', 'success');
      await refreshData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to request pickup', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const refreshData = async () => {
    try {
      const allPickups = await PickupService.getAllPickups();
      setPickups(allPickups.filter(p => p.post_id === Number(id)));
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return <LoadingScreen message="Loading post details..." />;
  }

  if (error || !post) {
    return (
      <ScreenContainer
        backgroundColor={theme.colors.canvas.secondary}
        contentContainerStyle={{ paddingHorizontal: 0 }}
      >
        <ScreenHeader
          title={error || 'Post not found'}
          showBack={true}
          showBell={false}
          backgroundColor={theme.colors.canvas.secondary}
        />
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="alert-outline" size={64} color={theme.colors.text.tertiary} />
          <Text style={styles.emptyTitle}>{error || 'Post not found'}</Text>
          <Text style={styles.emptyDesc}>Unable to load post details.</Text>
        </View>
      </ScreenContainer>
    );
  }

  const imageUrl = post.images?.[0]?.url?.trim()
    ? normalizeImageUrl(post.images[0].url).url
    : null;

  return (
    <ScreenContainer
      backgroundColor={theme.colors.canvas.secondary}
      contentContainerStyle={{ paddingHorizontal: 0 }}
    >
      <ScreenHeader
        title={post?.title ?? 'Post details'}
        showBack={true}
        showBell={true}
        backgroundColor={theme.colors.canvas.secondary}
      />
      <ListContainer contentContainerStyle={styles.listContent}>
        <View style={styles.imageSection}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.postImage} resizeMode="cover" />
          ) : (
            <View style={styles.imagePlaceholder}>
              <MaterialCommunityIcons name="recycle" size={48} color={theme.colors.emerald[600]} />
            </View>
          )}
        </View>
        <SectionContainer title={undefined} paddingHorizontal={0} style={styles.infoCard}>
          <Text style={styles.postTitle}>{post.title}</Text>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <MaterialCommunityIcons name="tag" size={14} color={theme.colors.text.tertiary} />
              <Text style={styles.metaText}>{post.category || 'Unknown'}</Text>
            </View>
            <View style={styles.metaItem}>
              <MaterialCommunityIcons name="package-variant" size={14} color={theme.colors.emerald[600]} />
              {isQuantityUnavailable ? (
                <Text style={[styles.metaText, { color: theme.colors.text.tertiary }]}>Quantity unavailable</Text>
              ) : availableForRequest === 0 ? (
                <Text style={[styles.metaText, { color: theme.colors.text.tertiary }]}>Fully reserved</Text>
              ) : (
                <Text style={[styles.metaText, { color: theme.colors.emerald[600] }]}>
                  {availableForRequest.toLocaleString()} / {totalForDisplay.toLocaleString()} {unit} available
                </Text>
              )}
            </View>
          </View>
          {post.description && (
            <Text style={styles.description}>{post.description}</Text>
          )}
        </SectionContainer>
        {pickups.length > 0 ? (
          <SectionContainer title="Related pickups" paddingHorizontal={0}>
            {pickups.map(pickup => {
              const statusConfig = PICKUP_STATUS_CONFIG[pickup.status] || PICKUP_STATUS_CONFIG.PENDING;
              const hasCollector = !!pickup.collector_id;
              return (
                <View key={pickup.id} style={styles.pickupCard}>
                  <View style={styles.pickupHeader}>
                    <Text style={styles.pickupTitle}>Collecte #{pickup.id}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
                      <Text style={[styles.statusText, { color: statusConfig.text }]}>{statusConfig.label}</Text>
                    </View>
                  </View>
                  <View style={styles.pickupMetaRow}>
                    <View style={styles.pickupQuantity}>
                      <MaterialCommunityIcons name="scale" size={16} color={theme.colors.text.secondary} />
                      <Text style={styles.pickupMetaText}>
                        {pickup.collected_weight != null
                          ? `${pickup.collected_weight} ${unit} collected`
                          : 'Quantity not reported'}
                      </Text>
                    </View>
                    <Text style={styles.pickupMetaText}>{hasCollector ? 'Collecteur assigné' : 'Aucun collecteur'}</Text>
                  </View>
                  {!hasCollector && pickup.status === PickupStatus.PENDING && (
                    <TouchableOpacity
                      onPress={() => handleRequestPickup(pickup)}
                      disabled={submitting}
                      style={[styles.requestButton, submitting && styles.requestButtonDisabled]}
                    >
                      <Text style={styles.requestButtonText}>Demander cette collecte</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </SectionContainer>
        ) : (
          <SectionContainer title="Related pickups" paddingHorizontal={0}>
            <View style={styles.disabledSection}>
              <MaterialCommunityIcons name="truck-outline" size={24} color={theme.colors.text.tertiary} />
              <Text style={styles.disabledText}>Aucune collecte liée à cette annonce.</Text>
              <Text style={styles.disabledDesc}>Une collecte doit être planifiée par le fournisseur avant de pouvoir être demandée.</Text>
            </View>
          </SectionContainer>
        )}
      </ListContainer>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.canvas.secondary },
  contentContainer: { paddingBottom: theme.layout.tabBarBottom },
  listContent: {
    paddingHorizontal: theme.layout.compactPadding,
    paddingBottom: theme.layout.tabBarBottom,
  },
  imageSection: { marginBottom: theme.spacing.md },
  postImage: { width: '100%', height: 200, borderRadius: theme.radius.lg, backgroundColor: theme.colors.canvas.tertiary },
  imagePlaceholder: { width: '100%', height: 200, borderRadius: theme.radius.lg, backgroundColor: theme.colors.emerald[50], alignItems: 'center', justifyContent: 'center' },
  infoCard: {
    backgroundColor: theme.colors.canvas.primary,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
  },
  infoSection: { paddingHorizontal: theme.layout.screenPadding, marginBottom: theme.spacing.xl },
  postTitle: { fontSize: theme.typography.fontSize['2xl'].size, fontFamily: theme.typography.fontFamily.bold, color: theme.colors.text.primary, marginBottom: theme.spacing.md },
  metaRow: { flexDirection: 'row', gap: theme.spacing.lg, marginBottom: theme.spacing.md },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: theme.typography.fontSize.md.size, fontFamily: theme.typography.fontFamily.medium, color: theme.colors.text.secondary },
  description: { fontSize: theme.typography.fontSize.base.size, fontFamily: theme.typography.fontFamily.regular, color: theme.colors.text.secondary, lineHeight: 20 },
  section: { paddingHorizontal: theme.layout.screenPadding, marginBottom: theme.spacing.xl },
  sectionTitle: { fontSize: theme.typography.fontSize.lg.size, fontFamily: theme.typography.fontFamily.semiBold, color: theme.colors.text.primary, marginBottom: theme.spacing.md },
  inputSection: { marginBottom: theme.spacing.lg },
  inputLabel: { fontSize: theme.typography.fontSize.sm.size, fontFamily: theme.typography.fontFamily.medium, color: theme.colors.text.primary, marginBottom: theme.spacing.xs },
  quantityInput: { height: 48, paddingHorizontal: theme.spacing.md, borderWidth: 1, borderColor: theme.colors.border.default, borderRadius: theme.radius.md, fontSize: theme.typography.fontSize.base.size, backgroundColor: theme.colors.canvas.primary },
  messageInput: { height: 80, paddingHorizontal: theme.spacing.md, paddingTop: theme.spacing.sm, borderWidth: 1, borderColor: theme.colors.border.default, borderRadius: theme.radius.md, fontSize: theme.typography.fontSize.base.size, backgroundColor: theme.colors.canvas.primary, textAlignVertical: 'top' },
  statusContainer: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: theme.spacing.md, backgroundColor: theme.colors.canvas.primary, borderRadius: theme.radius.md, marginBottom: theme.spacing.md },
  pendingText: { fontSize: theme.typography.fontSize.md.size, fontFamily: theme.typography.fontFamily.medium, color: theme.colors.text.primary },
  disabledSection: { padding: theme.spacing.lg, backgroundColor: theme.colors.canvas.secondary, borderRadius: theme.radius.md, alignItems: 'center' },
  disabledText: { fontSize: theme.typography.fontSize.lg.size, fontFamily: theme.typography.fontFamily.semiBold, color: theme.colors.text.tertiary, marginTop: theme.spacing.sm },
  disabledDesc: { fontSize: theme.typography.fontSize.sm.size, color: theme.colors.text.tertiary, marginTop: theme.spacing.xs, textAlign: 'center' },
  quantityBreakdown: { backgroundColor: theme.colors.emerald[50], borderRadius: theme.radius.md, padding: theme.spacing.md, marginBottom: theme.spacing.lg, gap: 4 },
  breakdownLabel: { fontSize: theme.typography.fontSize.sm.size, fontFamily: theme.typography.fontFamily.medium, color: theme.colors.text.secondary },
  submitButton: { height: 48, backgroundColor: theme.colors.emerald[500], borderRadius: theme.radius.md, alignItems: 'center', justifyContent: 'center' },
  submitButtonDisabled: { backgroundColor: theme.colors.text.tertiary },
  submitText: { fontSize: theme.typography.fontSize.base.size, fontFamily: theme.typography.fontFamily.semiBold, color: theme.colors.text.inverse },
  withdrawButton: { height: 48, backgroundColor: theme.colors.error[500], borderRadius: theme.radius.md, alignItems: 'center', justifyContent: 'center' },
  withdrawText: { fontSize: theme.typography.fontSize.base.size, fontFamily: theme.typography.fontFamily.semiBold, color: theme.colors.text.inverse },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: theme.spacing.xl, paddingTop: 60 },
  emptyTitle: { fontSize: theme.typography.fontSize['2xl'].size, fontFamily: theme.typography.fontFamily.bold, color: theme.colors.text.primary, marginTop: theme.spacing.lg, textAlign: 'center' },
  emptyDesc: { fontSize: theme.typography.fontSize.base.size, color: theme.colors.text.secondary, marginTop: theme.spacing.sm, textAlign: 'center', lineHeight: 20 },
  errorText: { color: theme.colors.error[500], fontSize: theme.typography.fontSize.sm.size, fontFamily: theme.typography.fontFamily.medium, marginTop: theme.spacing.xs, textAlign: 'center' },
  pickupCard: {
    backgroundColor: theme.colors.canvas.primary,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    marginBottom: theme.spacing.sm,
  },
  pickupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  pickupTitle: {
    flex: 1,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.text.primary,
  },
  statusBadge: {
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  statusText: {
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  pickupMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  pickupQuantity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  pickupMetaText: {
    fontSize: theme.typography.fontSize.sm.size,
    color: theme.colors.text.secondary,
  },
  requestButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
  },
  requestButtonDisabled: {
    backgroundColor: theme.colors.text.tertiary,
  },
  requestButtonText: {
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.text.inverse,
  },
});
