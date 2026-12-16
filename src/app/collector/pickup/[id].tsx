import React, { useEffect, useState } from 'react';
import {
  View, Text, ActivityIndicator, TouchableOpacity,
  StyleSheet
} from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import PickupService, { getPickupScheduledAt, Pickup, PickupStatus } from '../../../../services/pickup.service';
import PostService, { Post } from '../../../../services/post.service';
import { theme } from '../../../theme/tokens';
import { ScreenContainer, ScreenHeader, ListContainer, SectionContainer, Toast, ConfirmSheet } from '../../../components/ui';
import { normalizeImageUrl, getFallbackImageUrl } from '../../../utils/image-utils';
import { getPostQuantities } from '../../../utils/post-quantities';

// Timeline steps - updated with new statuses
const TIMELINE = [
  { key: 'PENDING',    label: 'Requested' },
  { key: 'ASSIGNED',  label: 'Assigned' },
  { key: 'IN_TRANSIT', label: 'In transit' },
  { key: 'COLLECTED_PENDING_VERIFICATION', label: 'Awaiting verification' },
  { key: 'COMPLETED', label: 'Completed' },
];

const getStatusStyle = (status: string) => {
  switch (status) {
    case 'PENDING':    return { bg: theme.colors.status.pending.bg, text: theme.colors.status.pending.text, label: 'Pending' };
    case 'ASSIGNED':   return { bg: theme.colors.emerald[50], text: theme.colors.emerald[800], label: 'Assigned' };
    case 'IN_TRANSIT': return { bg: theme.colors.mint[50], text: theme.colors.emerald[800], label: 'In transit' };
    case 'COLLECTED_PENDING_VERIFICATION': return { bg: theme.colors.status.pending.bg, text: theme.colors.status.pending.text, label: 'Awaiting verification' };
    case 'COMPLETED':  return { bg: theme.colors.emerald[50], text: theme.colors.emerald[800], label: 'Completed' };
    case 'CANCELED':   return { bg: theme.colors.errorContainer, text: theme.colors.onErrorContainer, label: 'Cancelled' };
    case 'REQUESTED':  return { bg: theme.colors.emerald[50], text: theme.colors.emerald[800], label: 'Requested' };
    default:           return { bg: theme.colors.surfaceContainer, text: theme.colors.text.secondary, label: status };
  }
};

const formatScheduleDate = (value: string | null | undefined) => {
  if (!value || Number.isNaN(new Date(value).getTime())) return 'Schedule pending';
  return new Date(value).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

export default function CollectorPickupDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const [pickup, setPickup] = useState<Pickup | null>(null);
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [pendingAction, setPendingAction] = useState<'cancel' | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleConfirmCancel = () => {
    if (pendingAction === 'cancel') {
      doCancelPickup();
    }
    setConfirmVisible(false);
    setPendingAction(null);
  };

  const doCancelPickup = async () => {
    if (!pickup) return;
    setActionLoading(true);
    try {
      await PickupService.cancelPickup(pickup.id);
      showToast('Pickup cancelled');
      setPickup(prev => prev ? { ...prev, status: PickupStatus.CANCELED } : prev);
      // Navigate back after a moment
      setTimeout(() => router.back(), 1500);
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to cancel pickup';
      showToast(msg, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    const load = async () => {
      try {
        // Fetch all pickups and find by id (no single-pickup endpoint)
        const all: Pickup[] = await PickupService.getAllPickups();
        const found = all.find(p => p.id.toString() === id?.toString());
        if (found) {
          setPickup(found);
          const postData = await PostService.getPostById(found.post_id);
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

  const handleStartTransit = async () => {
    if (!pickup) return;
    setActionLoading(true);
    try {
      await PickupService.startTransit(pickup.id);
      showToast('Pickup started');
      setPickup(prev => prev ? { ...prev, status: PickupStatus.IN_TRANSIT } : prev);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err.message || 'Failed to start transit';
      showToast(msg, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReportCollection = () => {
    if (!pickup) return;
    router.push(`/collector/pickup/confirm?id=${pickup.id}`);
  };

  const handleCancel = () => {
    if (!pickup) return;
    setPendingAction('cancel');
    setConfirmVisible(true);
  };

  if (loading) {
    return (
      <ScreenContainer
        backgroundColor={theme.colors.canvas.secondary}
        contentContainerStyle={{ paddingHorizontal: 0 }}
      >
        <ScreenHeader
          title="Pickup Details"
          showBack={true}
          showBell={true}
          backgroundColor={theme.colors.canvas.secondary}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.emerald[500]} />
        </View>
      </ScreenContainer>
    );
  }

  if (!pickup) {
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
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="truck-alert-outline" size={56} color={theme.colors.text.tertiary} />
          <Text style={styles.emptyTitle}>Pickup not found</Text>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  const statusStyle = getStatusStyle(pickup.status);
  const currentStep = TIMELINE.findIndex(s => s.key === pickup.status);
  const progressRatio = Math.max(currentStep, 0) / (TIMELINE.length - 1);

  const imageUrl = post?.images?.[0]?.url?.trim()
    ? normalizeImageUrl(post.images[0].url).url
    : getFallbackImageUrl();
  const quantityUnit = getPostQuantities(post).unit;

  return (
    <ScreenContainer
      backgroundColor={theme.colors.canvas.secondary}
      contentContainerStyle={{ paddingHorizontal: 0 }}
    >
      <ScreenHeader
        title={post?.title || `Pickup #${pickup.id}`}
        showBack={true}
        showBell={true}
        backgroundColor={theme.colors.canvas.secondary}
      />

      <ListContainer showsVerticalScrollIndicator={false} contentContainerStyle={styles.listContent}>
        <View style={[styles.statusBanner, { backgroundColor: statusStyle.bg }]}>
          <View style={[styles.statusDot, { backgroundColor: statusStyle.text }]} />
          <Text style={[styles.statusText, { color: statusStyle.text }]}>{statusStyle.label}</Text>
        </View>
        {/* ── Timeline ── */}
        {pickup.status !== PickupStatus.CANCELED && pickup.status !== PickupStatus.COMPLETED && (
          <SectionContainer title="Progress" paddingHorizontal={0} style={styles.infoCard}>
            <View style={styles.timelineTrack}>
              <View style={styles.track} />
              <View
                style={{
                  position: 'absolute',
                  top: 3,
                  left: 4,
                  right: 4,
                  height: 1,
                  backgroundColor: theme.colors.primary,
                  borderRadius: 2,
                  width: `${progressRatio * 92}%`,
                }}
              />
              {TIMELINE.map((step, idx) => {
                const done = currentStep >= idx;
                return (
                  <View key={step.key} style={styles.timelineStep}>
                    <View style={[
                      styles.stepCircle,
                      done ? styles.stepCircleActive : styles.stepCircleInactive
                    ]}>
                      {done && <Feather name="check" size={12} color="white" />}
                    </View>
                    <Text style={[
                      styles.stepLabel,
                      done ? styles.stepLabelActive : styles.stepLabelInactive
                    ]}>
                      {step.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </SectionContainer>
        )}

        {pickup.status === PickupStatus.CANCELED && (
          <View style={[styles.canceledSection, styles.sectionCard]}>
            <Feather name="x-circle" size={22} color="#EF4444" />
            <Text style={styles.canceledText}>This pickup was cancelled.</Text>
          </View>
        )}

        {pickup.status === PickupStatus.COMPLETED && (
          <View style={[styles.completedSection, styles.sectionCard]}>
            <Feather name="check-circle" size={22} color="#1E5631" />
            <Text style={styles.completedText}>Pickup completed successfully</Text>
          </View>
        )}

        {/* ── Post / Waste Info ── */}
        <SectionContainer title="Waste details" paddingHorizontal={0} style={styles.infoCard}>
          {post ? (
            <View style={styles.postRow}>
              <Image source={{ uri: imageUrl }} style={styles.postImage} resizeMode="cover" />
              <View style={styles.postInfo}>
                <Text style={styles.postTitle} numberOfLines={2}>
                  {post.title || 'Untitled Post'}
                </Text>
                <Text style={styles.postCategory}>
                  {post.category}
                </Text>
                {post.address && (
                  <View style={styles.addressRow}>
                    <Feather name="map-pin" size={13} color="#8A8F87" />
                    <Text style={styles.addressText} numberOfLines={1}>
                      {post.address}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          ) : (
            <Text style={styles.postNotFound}>Unknown Post</Text>
          )}

          {post?.description && (
            <Text style={styles.postDescription}>{post.description}</Text>
          )}
        </SectionContainer>

        {/* ── Collected Quantity ── */}
        {pickup.collected_weight !== null && pickup.collected_weight !== undefined && (
          <SectionContainer title="Collected quantity" paddingHorizontal={0} style={styles.infoCard}>
            <View style={styles.quantityRow}>
              <MaterialCommunityIcons name="weight-kilogram" size={24} color={theme.colors.emerald[600]} />
              <View style={styles.quantityInfo}>
                <Text style={styles.quantityLabel}>Collected</Text>
                <Text style={styles.quantityValue}>{pickup.collected_weight} {quantityUnit}</Text>
              </View>
            </View>
          </SectionContainer>
        )}

        {/* ── Schedule ── */}
        <SectionContainer title="Schedule" paddingHorizontal={0} style={styles.infoCard}>
          <View style={styles.scheduleRow}>
            <View style={styles.scheduleIcon}>
              <Feather name="calendar" size={16} color="#1E5631" />
            </View>
            <View>
              <Text style={styles.scheduleLabel}>Date</Text>
              <Text style={styles.scheduleValue}>
                {formatScheduleDate(getPickupScheduledAt(pickup))}
              </Text>
            </View>
          </View>
          {pickup.start_time && (
            <View style={styles.scheduleRow}>
              <View style={styles.scheduleIcon}>
                <Feather name="clock" size={16} color="#1E5631" />
              </View>
              <View>
                <Text style={styles.scheduleLabel}>Time Window</Text>
                <Text style={styles.scheduleValue}>
                  {pickup.start_time} – {pickup.end_time}
                </Text>
              </View>
            </View>
          )}
        </SectionContainer>

        {/* ── Citizen Contact & Access ── */}
        <SectionContainer title="Contact" paddingHorizontal={0} style={styles.infoCard}>
          <View style={styles.contactRow}>
            <View style={styles.contactIcon}>
              <Feather name="phone" size={16} color="#1E5631" />
            </View>
            <View>
              <Text style={styles.contactLabel}>Contact Number</Text>
              <Text style={styles.contactValue}>
                {pickup.contact_number || 'Not provided'}
              </Text>
            </View>
          </View>

          <View style={styles.contactRow}>
            <View style={styles.contactIcon}>
              <Feather name="key" size={16} color="#1E5631" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.contactLabel}>Access Notes</Text>
              <Text style={styles.contactValue}>
                {pickup.access_notes || 'No access notes provided.'}
              </Text>
            </View>
          </View>
        </SectionContainer>
      </ListContainer>

      {/* ── Actions (collector-specific) ── */}
      <View style={styles.actionSection}>
        {pickup.status === PickupStatus.ASSIGNED && (
          <TouchableOpacity
            onPress={handleStartTransit}
            disabled={actionLoading}
            style={[
              styles.actionButton,
              actionLoading && styles.actionButtonInactive
            ]}
          >
            {actionLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <MaterialCommunityIcons name="truck-fast-outline" size={22} color="white" />
                <Text style={styles.actionButtonText}>Start Pickup</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {pickup.status === PickupStatus.IN_TRANSIT && (
          <TouchableOpacity
            onPress={handleReportCollection}
            style={styles.actionButtonCompleted}
          >
            <Feather name="check-square" size={22} color="white" />
            <Text style={styles.actionButtonText}>Report Quantity</Text>
          </TouchableOpacity>
        )}

        {pickup.status === PickupStatus.COLLECTED_PENDING_VERIFICATION && (
          <View style={styles.waitingContainer}>
            <MaterialCommunityIcons name="clock-alert-outline" size={20} color={theme.colors.warning[500]} />
            <Text style={styles.waitingText}>Waiting for supplier verification</Text>
          </View>
        )}

        {pickup.status === PickupStatus.COMPLETED && (
          <View style={styles.actionButtonReceipt}>
            <Feather name="check-circle" size={22} color={theme.colors.emerald[800]} />
            <Text style={styles.receiptText}>Collection complete</Text>
          </View>
        )}

        {(pickup.status === PickupStatus.PENDING || pickup.status === PickupStatus.REQUESTED) && (
          <View style={styles.actionButtonDisabled}>
            <Text style={styles.disabledActionText}>
              Request pending - await assignment
            </Text>
          </View>
        )}

        {pickup.status === PickupStatus.CANCELED && (
          <View style={styles.actionButtonDisabled}>
            <Text style={styles.disabledActionText}>
              Pickup was cancelled
            </Text>
          </View>
        )}

        {/* Cancel button for active pickups */}
        {(pickup.status === PickupStatus.ASSIGNED ||
          pickup.status === PickupStatus.IN_TRANSIT ||
          pickup.status === PickupStatus.COLLECTED_PENDING_VERIFICATION) && (
          <TouchableOpacity
            onPress={handleCancel}
            disabled={actionLoading}
            style={styles.cancelButton}
          >
            <MaterialCommunityIcons name="cancel" size={20} color={theme.colors.error} />
            <Text style={styles.cancelButtonText}>Cancel Pickup</Text>
          </TouchableOpacity>
        )}
      </View>

      {toast && <Toast visible={true} message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <ConfirmSheet
        visible={confirmVisible}
        onClose={() => { setConfirmVisible(false); setPendingAction(null); }}
        title="Cancel Pickup"
        message="Are you sure you want to cancel this pickup? The reserved quantity will be released and the supplier can accept other requests."
        confirmText="Yes, Cancel"
        cancelText="No, Keep It"
        onConfirm={handleConfirmCancel}
        onCancel={() => { setConfirmVisible(false); setPendingAction(null); }}
        loading={actionLoading}
        variant="destructive"
        icon="alert-circle-outline"
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.canvas.secondary,
  },
  sectionCard: {
    backgroundColor: theme.colors.canvas.primary,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
  },
  infoCard: {
    backgroundColor: theme.colors.canvas.primary,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    marginBottom: theme.spacing.md,
  },
  listContent: {
    paddingHorizontal: theme.layout.compactPadding,
    paddingBottom: theme.layout.tabBarBottom + theme.spacing.md,
  },
  statusBanner: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.sm,
    marginBottom: theme.spacing.md,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: theme.radius.full,
  },
  statusText: {
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: theme.typography.fontFamily.bold,
    color: '#1E5631',
    letterSpacing: 1,
    marginBottom: 12,
  },
  timelineSection: {
    backgroundColor: theme.colors.canvas.primary,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
  },
  timelineLabel: {
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.md,
  },
  timelineTrack: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 40,
  },
  track: {
    position: 'absolute',
    top: 3,
    left: 4,
    right: 4,
    height: 1,
    backgroundColor: '#EAEAEA',
    borderRadius: 2,
  },
  timelineStep: {
    alignItems: 'center',
    flex: 1,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
  },
  stepCircleActive: {
    backgroundColor: theme.colors.primary,
  },
  stepCircleInactive: {
    backgroundColor: theme.colors.border.default,
  },
  stepLabel: {
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.medium,
    textAlign: 'center',
    marginTop: theme.spacing.xs,
  },
  stepLabelActive: {
    color: theme.colors.emerald[800],
  },
  stepLabelInactive: {
    color: theme.colors.text.tertiary,
  },
  canceledSection: {
    backgroundColor: theme.colors.errorContainer,
    borderWidth: 1,
    borderColor: theme.colors.errorContainer,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  canceledText: {
    color: theme.colors.onErrorContainer,
    fontFamily: theme.typography.fontFamily.medium,
    fontSize: theme.typography.fontSize.base.size,
    flex: 1,
  },
  completedSection: {
    backgroundColor: theme.colors.emerald[50],
    borderWidth: 1,
    borderColor: theme.colors.emerald[100],
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  completedText: {
    color: theme.colors.emerald[800],
    fontFamily: theme.typography.fontFamily.medium,
    fontSize: theme.typography.fontSize.base.size,
    flex: 1,
  },
  postRow: {
    flexDirection: 'row',
    marginBottom: theme.spacing.md,
  },
  postImage: {
    width: 72,
    height: 72,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.canvas.tertiary,
    marginRight: theme.spacing.md,
  },
  postInfo: {
    flex: 1,
  },
  postTitle: {
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.xs,
  },
  postCategory: {
    fontSize: theme.typography.fontSize.sm.size,
    color: theme.colors.text.secondary,
    marginBottom: theme.spacing.xs,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },
  addressText: {
    fontSize: theme.typography.fontSize.sm.size,
    color: theme.colors.text.secondary,
    marginLeft: theme.spacing.sm,
    flex: 1,
  },
  postNotFound: {
    fontSize: theme.typography.fontSize.base.size,
    color: theme.colors.text.secondary,
  },
  postDescription: {
    fontSize: 14,
    color: theme.colors.text.tertiary,
    lineHeight: 20,
    marginTop: 8,
  },
  quantityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  quantityInfo: {
    flex: 1,
  },
  quantityLabel: {
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.tertiary,
  },
  quantityValue: {
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.text.primary,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.md,
  },
  scheduleIcon: {
    width: 36,
    height: 36,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.emerald[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  scheduleLabel: {
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.secondary,
    marginTop: theme.spacing.xs,
  },
  scheduleValue: {
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.text.primary,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  contactIcon: {
    width: 36,
    height: 36,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.emerald[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  contactLabel: {
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.secondary,
  },
  contactValue: {
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.primary,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.text.primary,
    marginTop: 16,
  },
  backButton: {
    marginTop: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  actionSection: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.canvas.primary,
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.default,
  },
  actionButton: {
    height: 48,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  actionButtonCompleted: {
    height: 48,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  actionButtonReceipt: {
    height: 48,
    backgroundColor: theme.colors.emerald[50],
    borderRadius: theme.radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border.default,
    marginBottom: theme.spacing.sm,
  },
  actionButtonDisabled: {
    backgroundColor: theme.colors.text.tertiary,
    height: 48,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waitingContainer: {
    height: 48,
    backgroundColor: theme.colors.status.pending.bg,
    borderRadius: theme.radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  waitingText: {
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.status.pending.text,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  receiptText: {
    color: theme.colors.emerald[800],
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  actionButtonInactive: {
    opacity: 0.7,
  },
  disabledActionText: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.medium,
    textAlign: 'center',
  },
  cancelButton: {
    height: 44,
    backgroundColor: theme.colors.errorContainer,
    borderRadius: theme.radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.errorContainer,
    marginTop: theme.spacing.sm,
  },
  cancelButtonText: {
    color: theme.colors.onErrorContainer,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
});
