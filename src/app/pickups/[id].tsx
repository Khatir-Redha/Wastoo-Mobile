import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  Image, 
  StyleSheet, 
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { usePickups } from '../../../hooks/usePickups';
import PickupService, { Pickup, PickupStatus } from '../../../services/pickup.service';
import PostService, { Post } from '../../../services/post.service';
import CancelPickupModal from '../../components/CancelPickupModal';
import { theme } from '../../theme/tokens';
import { ScreenContainer, ScreenHeader, useToast } from '../../components/ui';
import { normalizeImageUrl, getFallbackImageUrl } from '../../utils/image-utils';

const PICKUP_STATUS_CONFIG: Record<PickupStatus, { 
  label: string; 
  bg: string; 
  text: string;
  step: number;
} > = {
  PENDING: { label: 'En attente', bg: '#FFF8E1', text: '#F59E0B', step: 1 },
  REQUESTED: { label: 'Demandé', bg: '#E8F8EE', text: '#1E5631', step: 1 },
  ASSIGNED: { label: 'Confirmée', bg: '#E8F8EE', text: '#087F5B', step: 1 },
  IN_TRANSIT: { label: 'En route', bg: '#FFF4E6', text: '#E67E22', step: 2 },
  COLLECTED_PENDING_VERIFICATION: { label: 'En pesée', bg: '#F5F3FF', text: '#8B5CF6', step: 3 },
  COMPLETED: { label: 'Collectée', bg: '#E8F8EE', text: '#1E5631', step: 4 },
  CANCELED: { label: 'Annulée', bg: '#FEF2F2', text: '#EF4444', step: 0 },
};

const STEPS: {
  key: string;
  label: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
}[] = [
  { key: 'assigned', label: 'Planifiée', icon: 'calendar-check-outline' },
  { key: 'in_transit', label: 'En route', icon: 'truck-fast-outline' },
  { key: 'arrival', label: 'Pesée', icon: 'scale' },
  { key: 'completed', label: 'Terminée', icon: 'check' },
];

export default function PickupDetailsScreen() {
  const { id, returnTo, returnFilter } = useLocalSearchParams();
  const router = useRouter();
  const { cancelPickup } = usePickups();
  const { showToast } = useToast();

  const [pickup, setPickup] = useState<Pickup | null>(null);
  const [post, setPost] = useState<Post | null>(null);
  const [fetchLoading, setFetchLoading] = useState(true);

  const [cancelModalVisible, setCancelModalVisible] = useState(false);

  const handleBack = () => {
    if (returnTo === '/citizen/requests') {
      const filter =
        returnFilter === 'in_progress' || returnFilter === 'completed'
          ? returnFilter
          : 'all';
      router.replace(`/citizen/requests?filter=${filter}`);
      return;
    }
    router.back();
  };

  useEffect(() => {
    const fetchData = async () => {
      const pickupId = typeof id === "string" ? Number(id) : NaN;
      if (!Number.isSafeInteger(pickupId) || pickupId <= 0) {
        setFetchLoading(false);
        return;
      }

      try {
        const foundPickup = await PickupService.getPickupById(pickupId);
        setPickup(foundPickup);
        const postData = await PostService.getPostById(foundPickup.post_id);
        setPost(postData);
      } catch (err) {
        console.error(err);
      } finally {
        setFetchLoading(false);
      }
    };
    if (id) fetchData();
  }, [id]);

  const handleCancelConfirm = async (reason: string, notes: string) => {
    setCancelModalVisible(false);
    try {
      await cancelPickup(Number(id));
      showToast('Collecte annulée', 'success');
      handleBack();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err.message || 'Échec de l\'annulation';
      showToast(msg, 'error');
    }
  };

  if (fetchLoading) {
    return (
      <ScreenContainer
        backgroundColor={theme.colors.background}
        contentContainerStyle={{ paddingHorizontal: 0 }}
      >
        <ScreenHeader title="Détails de la collecte" showBell={false} onBack={handleBack} />
        <View style={styles.redesignedLoading}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text style={styles.redesignedLoadingText}>Chargement de la collecte…</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (!pickup || !post) {
    return (
      <ScreenContainer
        backgroundColor={theme.colors.background}
        contentContainerStyle={{ paddingHorizontal: 0 }}
      >
        <ScreenHeader title="Détails de la collecte" showBell={false} onBack={handleBack} />
        <View style={styles.redesignedUnavailable}>
          <MaterialCommunityIcons name="alert-circle-outline" size={28} color={theme.colors.text.tertiary} />
          <Text style={styles.redesignedUnavailableTitle}>Collecte indisponible</Text>
          <Text style={styles.redesignedUnavailableText}>
            Cette collecte ne peut pas être affichée pour le moment.
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  const statusConfig = PICKUP_STATUS_CONFIG[pickup.status] || PICKUP_STATUS_CONFIG.PENDING;
  const currentStep = statusConfig.step;
  const isPickupClosed =
    pickup.status === PickupStatus.COMPLETED || pickup.status === PickupStatus.CANCELED;

  // Get post image
  let rawUrl: string | undefined;
  if (post.images?.[0]) {
    const img = post.images[0];
    rawUrl = typeof img === 'string' ? img : (img as any)?.url;
  }
  const imageUrl = rawUrl ? normalizeImageUrl(rawUrl).url || getFallbackImageUrl() : getFallbackImageUrl();

  const formatDateTime = (dateString?: string, startTime?: string, endTime?: string) => {
    const timeRange = [startTime, endTime].filter(Boolean).join(' – ');
    if (!dateString) return timeRange || 'À confirmer';
    const day = new Date(dateString).toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    return timeRange ? `${day} · ${timeRange}` : day;
  };

  return (
    <ScreenContainer
      backgroundColor={theme.colors.background}
      contentContainerStyle={{ paddingHorizontal: 0 }}
    >
      <ScreenHeader
        title="Détails de la collecte"
        showBack
        showBell={false}
        onBack={handleBack}
        backgroundColor={theme.colors.background}
      />

      <ScrollView
        style={styles.redesignedScrollView}
        contentContainerStyle={styles.redesignedScrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.redesignedStatusCard}>
          <View style={styles.redesignedStatusHeader}>
            <Text style={styles.redesignedPickupId}>Collecte #{pickup.id}</Text>
            <View style={[styles.redesignedStatusPill, { backgroundColor: statusConfig.bg }]}>
              <View style={[styles.redesignedStatusDot, { backgroundColor: statusConfig.text }]} />
              <Text style={[styles.redesignedStatusPillText, { color: statusConfig.text }]}>
                {statusConfig.label}
              </Text>
            </View>
          </View>
          <Text style={styles.redesignedStatusTitle} numberOfLines={2}>
            {post.title || `Collecte #${pickup.id}`}
          </Text>
          <View style={styles.redesignedScheduleRow}>
            <MaterialCommunityIcons name="calendar-blank-outline" size={18} color={theme.colors.primary} />
            <Text style={styles.redesignedScheduleValue}>
              {formatDateTime(pickup.scheduled_date, pickup.start_time, pickup.end_time)}
            </Text>
          </View>
          {pickup.status === PickupStatus.CANCELED && pickup.cancel_reason ? (
            <Text style={styles.redesignedCancelReason}>{pickup.cancel_reason}</Text>
          ) : null}
          {currentStep > 0 ? (
            <View style={styles.redesignedProgress}>
              <View style={styles.redesignedProgressTrack}>
                <View
                  style={[
                    styles.redesignedProgressFill,
                    { width: `${Math.max(0, (currentStep - 1) / (STEPS.length - 1)) * 100}%` },
                  ]}
                />
              </View>
              <View style={styles.redesignedProgressSteps}>
                {STEPS.map((step, index) => {
                  const stepNumber = index + 1;
                  const isComplete = stepNumber < currentStep;
                  const isCurrent = stepNumber === currentStep;
                  return (
                    <View key={step.key} style={styles.redesignedProgressStep}>
                      <View
                        style={[
                          styles.redesignedProgressDot,
                          (isComplete || isCurrent) && styles.redesignedProgressDotActive,
                        ]}
                      >
                        <MaterialCommunityIcons
                          name={isComplete ? 'check' : step.icon}
                          size={13}
                          color={(isComplete || isCurrent) ? theme.colors.onPrimary : theme.colors.text.tertiary}
                        />
                      </View>
                      <Text
                        style={[
                          styles.redesignedProgressLabel,
                          (isComplete || isCurrent) && styles.redesignedProgressLabelActive,
                        ]}
                      >
                        {step.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>

        <View style={styles.redesignedSection}>
          <Text style={styles.redesignedSectionTitle}>Annonce associée</Text>
          <TouchableOpacity
            onPress={() => router.push(`/citizen/${post.id}`)}
            style={styles.redesignedPostLink}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            <Image source={{ uri: imageUrl }} style={styles.redesignedPostImage} resizeMode="cover" />
            <View style={styles.redesignedPostInfo}>
              <Text style={styles.redesignedCategory}>{post.category || 'Matière recyclable'}</Text>
              <Text style={styles.redesignedPostTitle} numberOfLines={2}>
                {post.title || 'Annonce sans titre'}
              </Text>
              <Text style={styles.redesignedPostMeta}>
                Annonce #{post.id}{post.quantity != null ? ` · Total annoncé : ${post.quantity} kg` : ''}
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color={theme.colors.text.tertiary} />
          </TouchableOpacity>

          <View style={styles.redesignedFacts}>
            <View style={styles.redesignedFact}>
              <Text style={styles.redesignedInfoLabel}>Poids de ce passage</Text>
              <Text style={styles.redesignedFactValue}>
                {pickup.collected_weight != null
                  ? `${pickup.collected_weight} kg`
                    : 'À confirmer'}
              </Text>
            </View>
            <View style={styles.redesignedFactDivider} />
            <View style={styles.redesignedFact}>
              <Text style={styles.redesignedInfoLabel}>Matière</Text>
              <Text style={styles.redesignedFactValue} numberOfLines={2}>
                {post.category || 'Non renseignée'}
              </Text>
            </View>
          </View>
          {post.description?.trim() ? (
            <Text style={styles.redesignedDescription}>{post.description}</Text>
          ) : null}
        </View>

        <View style={styles.redesignedSection}>
          <Text style={styles.redesignedSectionTitle}>Organisation</Text>
          <View style={styles.redesignedInfoRow}>
            <MaterialCommunityIcons name="map-marker-outline" size={20} color={theme.colors.primary} />
            <View style={styles.redesignedInfoContent}>
              <Text style={styles.redesignedInfoLabel}>Adresse de collecte</Text>
              <Text style={styles.redesignedInfoValue}>
                {post.address || 'Adresse non renseignée'}
              </Text>
            </View>
          </View>
          <View style={styles.redesignedInfoRow}>
            <MaterialCommunityIcons name="calendar-blank-outline" size={20} color={theme.colors.primary} />
            <View style={styles.redesignedInfoContent}>
              <Text style={styles.redesignedInfoLabel}>Créneau</Text>
              <Text style={styles.redesignedInfoValue}>
                {formatDateTime(pickup.scheduled_date, pickup.start_time, pickup.end_time)}
              </Text>
            </View>
          </View>
          {pickup.access_notes?.trim() ? (
            <View style={styles.redesignedInfoRow}>
              <MaterialCommunityIcons name="door-open" size={20} color={theme.colors.primary} />
              <View style={styles.redesignedInfoContent}>
                <Text style={styles.redesignedInfoLabel}>Consignes d’accès</Text>
                <Text style={styles.redesignedInfoValue}>{pickup.access_notes}</Text>
              </View>
            </View>
          ) : null}
        </View>

        <View style={styles.redesignedSection}>
          <Text style={styles.redesignedSectionTitle}>Collecteur</Text>
          <View style={styles.redesignedInfoRow}>
            <MaterialCommunityIcons name="account-outline" size={20} color={theme.colors.primary} />
            <View style={styles.redesignedInfoContent}>
              <Text style={styles.redesignedInfoLabel}>Affectation</Text>
              <Text style={styles.redesignedInfoValue}>
                {pickup.collector_id ? `Collecteur #${pickup.collector_id}` : 'En attente d’un collecteur'}
              </Text>
            </View>
          </View>
        </View>

        {!isPickupClosed ? (
          <View style={styles.redesignedActions}>
            <TouchableOpacity
              onPress={() => showToast('Demande de modification du créneau ouverte')}
              style={styles.redesignedActionButton}
              activeOpacity={0.9}
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="calendar-edit" size={20} color={theme.colors.primary} />
              <Text style={styles.redesignedActionButtonText}>Modifier le créneau ou l’adresse</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setCancelModalVisible(true)}
              style={styles.redesignedCancelButton}
              activeOpacity={0.9}
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="cancel" size={16} color={theme.colors.error} />
              <Text style={styles.redesignedCancelButtonText}>Annuler cette collecte</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>

      <CancelPickupModal
        visible={cancelModalVisible}
        onClose={() => setCancelModalVisible(false)}
        onConfirm={handleCancelConfirm}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  
  loadingContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  loadingText: {
    fontSize: 16,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.onSurfaceVariant,
  },
  
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.background,
  },
  
  errorText: {
    fontSize: 16,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.onSurfaceVariant,
  },
  
  // Fixed Header
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 56,
    paddingTop: 0,
    backgroundColor: theme.colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 50,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.outline + '20',
  },
  
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  
  headerBackButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  headerTitle: {
    fontSize: 16,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onSurface,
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
  
  // Scroll View
  scrollView: {
    flex: 1,
  },
  
  scrollContent: {
    flexGrow: 1,
    paddingTop: 56 + 16,
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  
  section: {
    marginBottom: 20,
  },
  
  // Status Banner
  statusBanner: {
    backgroundColor: theme.colors.surfaceContainerLowest,
    borderRadius: 24,
    padding: 20,
    shadowColor: theme.colors.shadowDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    position: 'relative',
    overflow: 'hidden',
  },
  
  statusBannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  
  statusBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  
  statusPillText: {
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  
  insuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: theme.colors.surfaceContainerLow,
  },
  
  insuredText: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.onSurfaceVariant,
  },
  
  statusMain: {
    marginTop: 4,
  },
  
  statusMainLabel: {
    fontSize: 26,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onSurface,
  },
  
  statusDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  
  statusDateText: {
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.primary,
  },
  
  // Stepper
  stepperContainer: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 0,
    backgroundColor: theme.colors.surfaceContainerLow + 'B3',
    borderRadius: 16,
    padding: 16,
  },
  
  stepperTrackContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
    paddingHorizontal: 8,
    position: 'relative',
  },
  
  stepperTrackBackground: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: 8,
    height: 2,
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: 1,
    zIndex: -1,
  },
  
  stepperTrackProgress: {
    position: 'absolute',
    left: 24,
    top: 8,
    height: 2,
    backgroundColor: theme.colors.primaryContainer,
    borderRadius: 1,
    zIndex: 0,
  },
  
  stepperSteps: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 1,
    paddingHorizontal: 8,
  },
  
  stepperStep: {
    flex: 1,
    alignItems: 'center',
  },
  
  stepperCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: theme.colors.surfaceVariant,
  },
  
  stepperCircleCompleted: {
    backgroundColor: theme.colors.primaryContainer,
    borderColor: theme.colors.primaryContainer,
  },
  
  stepperCircleCurrent: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primaryFixedDim + '66',
    borderWidth: 4,
  },
  
  stepperCircleUpcoming: {
    backgroundColor: theme.colors.surfaceVariant,
    borderColor: theme.colors.surfaceVariant,
  },
  
  stepperLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    zIndex: 1,
    paddingHorizontal: 8,
  },
  
  stepperLabelWrapper: {
    flex: 1,
    alignItems: 'center',
  },
  
  stepperLabel: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.onSurfaceVariant,
    textAlign: 'center',
  },
  
  stepperLabelActive: {
    color: theme.colors.primary,
  },
  
  stepperSublabel: {
    fontSize: 8,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.outline,
    textAlign: 'center',
    marginTop: 1,
    lineHeight: 10,
  },
  
  stepperSublabelCompleted: {
    color: theme.colors.primaryContainer,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  
  stepperSublabelCurrent: {
    color: theme.colors.primaryContainer,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  
  stepperSublabelUpcoming: {
    color: theme.colors.outline,
  },
  
  // Collector Card
  collectorCard: {
    backgroundColor: theme.colors.surfaceContainerLowest,
    borderRadius: 24,
    padding: 20,
    shadowColor: theme.colors.shadowDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  
  collectorHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  
  collectorAvatarWrapper: {
    position: 'relative',
    flexShrink: 0,
  },
  
  collectorAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  
  collectorAvatarPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: theme.colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  verifiedBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.colors.shadowDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  
  collectorInfo: {
    flex: 1,
    minWidth: 0,
  },
  
  collectorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  
  collectorName: {
    fontSize: 18,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onSurface,
  },
  
  agreeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: theme.colors.primaryFixedDim + '30',
  },
  
  agreeText: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.primary,
  },
  
  collectorSubtitle: {
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.onSurfaceVariant,
    marginTop: 2,
  },
  
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: theme.colors.tertiaryFixed + '40',
  },
  
  ratingValue: {
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.tertiary,
  },
  
  ratingCount: {
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.onSurfaceVariant,
  },
  
  // Vehicle Info
  vehicleInfo: {
    marginTop: 16,
    padding: 12,
    borderRadius: 16,
    backgroundColor: theme.colors.surfaceContainerLow,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  
  vehicleIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: theme.colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  vehicleDetails: {
    flex: 1,
  },
  
  vehicleLabel: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  
  vehicleValue: {
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.onSurface,
  },
  
  // Contact CTAs
  contactCTAs: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  
  contactButtonPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.primary,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  
  contactButtonSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.secondaryContainer,
  },
  
  contactButtonText: {
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onPrimary,
  },
  
  contactButtonTextSecondary: {
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onSecondaryContainer,
  },
  
  // Material Card
  materialCard: {
    backgroundColor: theme.colors.surfaceContainerLowest,
    borderRadius: 24,
    padding: 20,
    shadowColor: theme.colors.shadowDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  
  materialCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  
  materialCardTitle: {
    fontSize: 18,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onSurface,
  },
  
  donationBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: theme.colors.surfaceContainer,
  },
  
  donationText: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.primary,
  },
  
  parentPostCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 16,
    backgroundColor: theme.colors.surfaceContainerLow,
  },
  
  parentPostImage: {
    width: 56,
    height: 56,
    borderRadius: 12,
  },
  
  parentPostInfo: {
    flex: 1,
    minWidth: 0,
  },
  
  parentPostCategory: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  
  parentPostTitle: {
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onSurface,
    marginTop: 1,
  },
  
  parentPostMeta: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.onSurfaceVariant,
    marginTop: 1,
  },
  
  specGrid: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  
  specItem: {
    flex: 1,
    padding: 12,
    borderRadius: 16,
    backgroundColor: theme.colors.surface,
  },
  
  specIconWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    color: theme.colors.secondary,
    marginBottom: 8,
  },
  
  specContent: {
    gap: 2,
  },
  
  specLabel: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.onSurfaceVariant,
  },
  
  specValue: {
    fontSize: 18,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.primary,
  },
  
  specValueSub: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.onSurfaceVariant,
  },
  
  packagingInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginTop: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: theme.colors.surfaceContainerLow,
  },
  
  packagingContent: {
    flex: 1,
  },
  
  packagingTitle: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onSurfaceVariant,
  },
  
  packagingDesc: {
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.onSurface,
    marginTop: 2,
    lineHeight: 18,
  },
  
  // Location Card
  locationCard: {
    backgroundColor: theme.colors.surfaceContainerLowest,
    borderRadius: 24,
    padding: 20,
    shadowColor: theme.colors.shadowDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  
  locationCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  
  locationCardTitle: {
    fontSize: 18,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onSurface,
  },
  
  locationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: theme.colors.primary + '1A',
  },
  
  locationBadgeText: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.primary,
  },
  
  mapPreview: {
    width: '100%',
    height: 160,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: theme.colors.shadowDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  
  mapImage: {
    width: '100%',
    height: '100%',
  },
  
  mapOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: theme.colors.primary + '1A',
    pointerEvents: 'none',
  },
  
  mapPin: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -100 }, { translateY: -50 }],
    alignItems: 'center',
  },
  
  mapPinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: theme.colors.primary,
    shadowColor: theme.colors.shadowDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  
  mapPinText: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.onPrimary,
  },
  
  mapPinTriangle: {
    width: 6,
    height: 6,
    backgroundColor: theme.colors.primary,
    transform: [{ rotate: '45deg' }],
    marginTop: -3,
    shadowColor: theme.colors.shadowDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  
  addressInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginTop: 16,
  },
  
  addressIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 2,
  },
  
  addressContent: {
    flex: 1,
    minWidth: 0,
  },
  
  addressStreet: {
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onSurface,
  },
  
  addressCity: {
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.onSurfaceVariant,
    marginTop: 1,
  },
  
  accessInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginTop: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: theme.colors.surfaceContainerLow,
  },
  
  accessContent: {
    flex: 1,
  },
  
  accessTitle: {
    fontSize: 11,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.onSurfaceVariant,
  },
  
  accessDesc: {
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.onSurface,
    marginTop: 2,
    lineHeight: 18,
  },
  
  // Actions Section
  actionsSection: {
    flexDirection: 'column',
    gap: 10,
    paddingHorizontal: 0,
  },
  
  actionButtonOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: 26,
    backgroundColor: theme.colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  
  actionButtonOutlineText: {
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.primary,
  },
  
  actionButtonTextOnly: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  
  actionButtonTextOnlyText: {
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.error,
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
  redesignedUnavailable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.layout.screenPadding,
    gap: theme.spacing.md,
  },
  redesignedUnavailableTitle: {
    color: theme.colors.text.primary,
    fontSize: 18,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  redesignedUnavailableText: {
    color: theme.colors.text.secondary,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: theme.typography.fontFamily.regular,
    textAlign: 'center',
  },
  redesignedScrollView: {
    flex: 1,
  },
  redesignedScrollContent: {
    flexGrow: 1,
    gap: theme.spacing.md,
    paddingHorizontal: theme.layout.screenPadding,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.xl,
  },
  redesignedStatusCard: {
    padding: theme.spacing.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
  },
  redesignedStatusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  redesignedPickupId: {
    color: theme.colors.text.tertiary,
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.medium,
  },
  redesignedStatusPill: {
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
  redesignedStatusPillText: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  redesignedStatusTitle: {
    marginTop: theme.spacing.md,
    color: theme.colors.text.primary,
    fontSize: 24,
    lineHeight: 30,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  redesignedScheduleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  redesignedScheduleValue: {
    flex: 1,
    color: theme.colors.text.secondary,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: theme.typography.fontFamily.medium,
  },
  redesignedCancelReason: {
    marginTop: theme.spacing.md,
    color: theme.colors.text.secondary,
    fontSize: 13,
    lineHeight: 18,
    fontFamily: theme.typography.fontFamily.regular,
  },
  redesignedProgress: {
    marginTop: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.default,
  },
  redesignedProgressTrack: {
    position: 'absolute',
    top: 27,
    left: 30,
    right: 30,
    height: 2,
    backgroundColor: theme.colors.surfaceVariant,
  },
  redesignedProgressFill: {
    height: 2,
    backgroundColor: theme.colors.primary,
  },
  redesignedProgressSteps: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  redesignedProgressStep: {
    flex: 1,
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  redesignedProgressDot: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surfaceContainerHigh,
  },
  redesignedProgressDotActive: {
    backgroundColor: theme.colors.primary,
  },
  redesignedProgressLabel: {
    color: theme.colors.text.tertiary,
    fontSize: 10,
    lineHeight: 14,
    fontFamily: theme.typography.fontFamily.medium,
    textAlign: 'center',
  },
  redesignedProgressLabelActive: {
    color: theme.colors.primary,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  redesignedSection: {
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
  },
  redesignedSectionTitle: {
    color: theme.colors.text.primary,
    fontSize: 16,
    lineHeight: 22,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  redesignedInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.md,
  },
  redesignedInfoContent: {
    flex: 1,
    minWidth: 0,
    gap: theme.spacing.xs,
  },
  redesignedInfoLabel: {
    color: theme.colors.text.tertiary,
    fontSize: 12,
    lineHeight: 16,
    fontFamily: theme.typography.fontFamily.medium,
  },
  redesignedInfoValue: {
    color: theme.colors.text.primary,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: theme.typography.fontFamily.medium,
  },
  redesignedPostLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.sm,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceContainerLow,
  },
  redesignedPostImage: {
    width: 64,
    height: 64,
    flexShrink: 0,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceContainerHigh,
  },
  redesignedPostInfo: {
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
  redesignedPostTitle: {
    color: theme.colors.text.primary,
    fontSize: 14,
    lineHeight: 18,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  redesignedPostMeta: {
    color: theme.colors.text.tertiary,
    fontSize: 12,
    lineHeight: 16,
    fontFamily: theme.typography.fontFamily.regular,
  },
  redesignedFacts: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceContainerLow,
  },
  redesignedFact: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  redesignedFactDivider: {
    width: 1,
    backgroundColor: theme.colors.border.default,
  },
  redesignedFactValue: {
    color: theme.colors.primary,
    fontSize: 16,
    lineHeight: 22,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  redesignedDescription: {
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.default,
    color: theme.colors.text.secondary,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: theme.typography.fontFamily.regular,
  },
  redesignedActions: {
    gap: theme.spacing.sm,
    paddingTop: theme.spacing.xs,
  },
  redesignedActionButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.canvas.primary,
  },
  redesignedActionButtonText: {
    color: theme.colors.primary,
    fontSize: 14,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  redesignedCancelButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
  },
  redesignedCancelButtonText: {
    color: theme.colors.error,
    fontSize: 13,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
});