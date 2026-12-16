import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../../../../context/AuthProvider';
import PostService, { Post } from '../../../../services/post.service';
import PickupService, { Pickup, PickupStatus } from '../../../../services/pickup.service';
import { theme } from '../../../theme/tokens';
import { normalizeImageUrl } from '../../../utils/image-utils';
import { ScreenContainer, ScreenHeader } from '../../../components/ui';

type PostStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'DELETED';

const CATEGORY_LABELS: Record<string, string> = {
  PLASTIC: 'Plastique',
  PAPER: 'Papier et carton',
  METAL: 'Métal',
  GLASS: 'Verre',
  TEXTILE: 'Textile',
  ORGANIC: 'Organique',
  HAZARDOUS: 'Matière spécifique',
  MIXED: 'Mélange',
};

const POST_STATUS_CONFIG: Record<PostStatus, { label: string; background: string; color: string }> = {
  OPEN: {
    label: 'En ligne',
    background: theme.colors.emerald[50],
    color: theme.colors.emerald[800],
  },
  IN_PROGRESS: {
    label: 'Collecte en cours',
    background: theme.colors.tertiaryFixed,
    color: theme.colors.tertiary,
  },
  COMPLETED: {
    label: 'Terminée',
    background: theme.colors.surfaceContainer,
    color: theme.colors.text.secondary,
  },
  DELETED: {
    label: 'Supprimée',
    background: theme.colors.errorContainer,
    color: theme.colors.error,
  },
};

const PICKUP_STATUS_CONFIG: Record<
  PickupStatus,
  { label: string; background: string; color: string }
> = {
  PENDING: {
    label: 'En attente',
    background: theme.colors.tertiaryFixed,
    color: theme.colors.tertiary,
  },
  REQUESTED: {
    label: 'Demande reçue',
    background: theme.colors.emerald[50],
    color: theme.colors.emerald[800],
  },
  ASSIGNED: {
    label: 'Collecteur attribué',
    background: theme.colors.emerald[50],
    color: theme.colors.emerald[800],
  },
  IN_TRANSIT: {
    label: 'En route',
    background: theme.colors.mint[50],
    color: theme.colors.primary,
  },
  COLLECTED_PENDING_VERIFICATION: {
    label: 'À vérifier',
    background: theme.colors.surfaceContainerHigh,
    color: theme.colors.text.secondary,
  },
  COMPLETED: {
    label: 'Collectée',
    background: theme.colors.emerald[50],
    color: theme.colors.emerald[800],
  },
  CANCELED: {
    label: 'Annulée',
    background: theme.colors.errorContainer,
    color: theme.colors.error,
  },
};

function getPostStatus(post: Post): PostStatus {
  if (post.status === 'DELETED') return 'DELETED';
  if (post.status === 'COMPLETED') return 'COMPLETED';
  if ((post.reserved_quantity ?? 0) > 0 || (post.collected_quantity ?? 0) > 0) {
    return 'IN_PROGRESS';
  }
  return 'OPEN';
}

function getQuantityUnit(category?: string) {
  return category === 'ORGANIC' || category === 'HAZARDOUS' ? 'L' : 'kg';
}

function formatQuantity(value: number) {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(value);
}

function formatDate(value?: string) {
  if (!value || Number.isNaN(Date.parse(value))) return null;
  return new Date(value).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function getErrorMessage(reason: unknown) {
  return reason instanceof Error ? reason.message : 'Une erreur est survenue.';
}

export default function CitizenPostDetailScreen() {
  const { id, section } = useLocalSearchParams<{ id: string; section?: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { width: screenWidth } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const hasLoaded = useRef(false);

  const [post, setPost] = useState<Post | null>(null);
  const [pickups, setPickups] = useState<Pickup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [pickupSectionY, setPickupSectionY] = useState(0);
  const [imageIndex, setImageIndex] = useState(0);

  const refreshAll = useCallback(async () => {
    const postId = Number(id);
    if (!id || !Number.isInteger(postId)) {
      setLoadError('Identifiant d’annonce invalide.');
      setPost(null);
      setPickups([]);
      setIsLoading(false);
      return false;
    }

    try {
      setLoadError(null);
      const [postResult, pickupResult] = await Promise.all([
        PostService.getPostById(postId)
          .then((value) => ({ value }))
          .catch((error: unknown) => ({ error })),
        PickupService.getAllPickups()
          .then((value) => ({ value }))
          .catch((error: unknown) => ({ error })),
      ]);
      if ('error' in postResult) throw postResult.error;
      setPost(postResult.value);
      if ('error' in pickupResult) {
        console.error('Failed to load linked pickups:', pickupResult.error);
        setPickups([]);
        setLoadError(`Impossible de charger les collectes liées. ${getErrorMessage(pickupResult.error)}`);
      } else {
        setPickups(pickupResult.value.filter((pickup) => pickup.post_id === postId));
      }
      setImageIndex(0);
      return !('error' in pickupResult);
    } catch (reason) {
      console.error('Failed to load announcement details:', reason);
      setLoadError(getErrorMessage(reason));
      return false;
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      if (!hasLoaded.current) setIsLoading(true);
      void refreshAll().then(() => {
        hasLoaded.current = true;
      });
    }, [refreshAll]),
  );

  const isOwner = user?.id === post?.author_id;
  const postStatus = post ? getPostStatus(post) : 'OPEN';
  const postStatusInfo = POST_STATUS_CONFIG[postStatus];
  const total = post?.quantity ?? 0;
  const rawReserved = post?.reserved_quantity ?? 0;
  const rawCollected = post?.collected_quantity ?? 0;
  const reserved = Math.max(0, rawReserved);
  const collected = Math.max(0, rawCollected);
  const stockNeedsReview = rawReserved < 0 || rawCollected > total;
  const available = Math.max(
    0,
    post?.available_quantity ?? total - reserved - collected,
  );
  const unit = getQuantityUnit(post?.category);
  const location = post?.address?.trim() || post?.location?.trim() || null;
  const hasCoordinates =
    post?.latitude !== null &&
    post?.latitude !== undefined &&
    post?.longitude !== null &&
    post?.longitude !== undefined;
  const imageUrls =
    post?.images
      ?.map((image) => image?.url?.trim())
      .filter((image): image is string => Boolean(image))
      .map((image) => normalizeImageUrl(image).url) ?? [];

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    if (section === 'requests' && !isLoading && isOwner) {
      scrollRef.current?.scrollTo({ y: pickupSectionY, animated: true });
    }
  }, [section, isLoading, isOwner, pickupSectionY]);

  const handleCancelPickup = (pickup: Pickup) => {
    Alert.alert(
      'Annuler la collecte',
      `Annuler la collecte #${pickup.id} pour « ${post?.title ?? 'cette annonce'} » ?`,
      [
        { text: 'Garder', style: 'cancel' },
        {
          text: 'Annuler la collecte',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                await PickupService.cancelPickup(pickup.id);
                await refreshAll();
              } catch (reason) {
                Alert.alert('Erreur', getErrorMessage(reason));
              }
            })();
          },
        },
      ],
    );
  };

  const handleValidatePickup = (pickup: Pickup) => {
    Alert.alert(
      'Valider la collecte',
      `Confirmer la collecte #${pickup.id} ?`,
      [
        { text: 'Retour', style: 'cancel' },
        {
          text: 'Valider',
          onPress: () => {
            void (async () => {
              try {
                await PickupService.validateCompletedPickup(pickup.id);
                await refreshAll();
              } catch (reason) {
                Alert.alert('Erreur', getErrorMessage(reason));
              }
            })();
          },
        },
      ],
    );
  };

  const handleDeletePost = () => {
    if (!post) return;
    Alert.alert(
      'Supprimer l’annonce',
      'Cette action supprimera votre annonce.',
      [
        { text: 'Garder', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            void PostService.deletePost(post.id)
              .then(() => router.back())
              .catch((reason: unknown) => Alert.alert('Erreur', getErrorMessage(reason)));
          },
        },
      ],
    );
  };

  const handleShare = () => {
    if (!post) return;
    void Share.share({
      message: [post.title, location].filter(Boolean).join('\n'),
    }).catch((reason: unknown) => {
      console.error('Failed to open share sheet:', reason);
      Alert.alert('Partage indisponible', getErrorMessage(reason));
    });
  };

  const retryLoad = () => {
    setIsLoading(true);
    void refreshAll();
  };

  if (isLoading) {
    return (
      <ScreenContainer backgroundColor={theme.colors.background}>
        <ScreenHeader
          title="Détails de l’annonce"
          showBack
          showBell
          backgroundColor={theme.colors.background}
        />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Chargement des détails</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (!post) {
    return (
      <ScreenContainer backgroundColor={theme.colors.background}>
        <ScreenHeader
          title="Détails de l’annonce"
          showBack
          showBell
          backgroundColor={theme.colors.background}
        />
        <View style={styles.centered}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={36}
            color={theme.colors.error}
          />
          <Text style={styles.emptyTitle}>Annonce introuvable</Text>
          <Text style={styles.emptyDescription}>
            {loadError ?? 'Cette annonce n’est pas accessible.'}
          </Text>
          <TouchableOpacity onPress={retryLoad} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  const postCategory =
    CATEGORY_LABELS[post.category ?? ''] ?? 'Matière recyclable';
  const postDate = formatDate(post.createdAt);
  const price =
    typeof post.price === 'number' && post.price > 0
      ? new Intl.NumberFormat('fr-DZ', {
          style: 'currency',
          currency: 'DZD',
          maximumFractionDigits: 0,
        }).format(post.price)
      : null;

  return (
    <ScreenContainer
      backgroundColor={theme.colors.background}
      contentContainerStyle={styles.screenContent}
    >
      <ScreenHeader
        title="Détails de l’annonce"
        showBack
        showBell
        backgroundColor={theme.colors.background}
      />
      <ScrollView
        ref={scrollRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {loadError ? (
          <View style={styles.inlineError}>
            <Text style={styles.inlineErrorText}>{loadError}</Text>
            <TouchableOpacity onPress={handleRefresh} accessibilityRole="button">
              <Text style={styles.inlineRetry}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {isOwner ? (
          <View style={styles.ownerActions}>
            <Text style={styles.ownerLabel}>Votre annonce</Text>
            <View style={styles.actionButtons}>
              <TouchableOpacity
                onPress={handleShare}
                style={styles.iconButton}
                accessibilityRole="button"
                accessibilityLabel="Partager l’annonce"
              >
                <MaterialCommunityIcons
                  name="share-variant-outline"
                  size={20}
                  color={theme.colors.text.secondary}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push(`/citizen/${post.id}/update-post`)}
                style={styles.editButton}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="pencil-outline" size={17} color={theme.colors.primary} />
                <Text style={styles.editButtonText}>Modifier</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowMenu((visible) => !visible)}
                style={styles.iconButton}
                accessibilityRole="button"
                accessibilityLabel="Plus d’actions"
              >
                <MaterialCommunityIcons
                  name="dots-vertical"
                  size={20}
                  color={theme.colors.text.secondary}
                />
              </TouchableOpacity>
            </View>
            {showMenu ? (
              <TouchableOpacity
                onPress={() => {
                  setShowMenu(false);
                  handleDeletePost();
                }}
                style={styles.deleteMenu}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="delete-outline" size={18} color={theme.colors.error} />
                <Text style={styles.deleteMenuText}>Supprimer</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        {imageUrls.length > 0 ? (
          <View style={styles.imageGallery}>
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(event) => {
                const width = event.nativeEvent.layoutMeasurement.width;
                if (width > 0) {
                  setImageIndex(Math.round(event.nativeEvent.contentOffset.x / width));
                }
              }}
            >
              {imageUrls.map((uri, index) => (
                <Image
                  key={`${uri}-${index}`}
                  source={{ uri }}
                  style={[styles.heroImage, { width: screenWidth - 2 * theme.layout.compactPadding }]}
                  resizeMode="cover"
                />
              ))}
            </ScrollView>
            {imageUrls.length > 1 ? (
              <Text style={styles.imageCount}>{imageIndex + 1} / {imageUrls.length}</Text>
            ) : null}
          </View>
        ) : (
          <View style={styles.imagePlaceholder}>
            <MaterialCommunityIcons name="recycle" size={36} color={theme.colors.text.tertiary} />
            <Text style={styles.placeholderText}>Aucune photo</Text>
          </View>
        )}

        <View style={styles.overview}>
          <View style={styles.metaLine}>
            <View style={styles.categoryMark}>
              <View style={styles.categoryDot} />
              <Text style={styles.categoryLabel}>{postCategory}</Text>
            </View>
            <View style={[styles.statusTag, { backgroundColor: postStatusInfo.background }]}>
              <Text style={[styles.statusTagText, { color: postStatusInfo.color }]}>
                {postStatusInfo.label}
              </Text>
            </View>
          </View>
          <Text style={styles.title}>{post.title?.trim() || 'Annonce sans titre'}</Text>
          <View style={styles.overviewMeta}>
            {postDate ? (
              <Text style={styles.mutedText}>Publié le {postDate}</Text>
            ) : null}
            <Text style={styles.offerText}>{price ? `À vendre · ${price}` : 'À donner'}</Text>
          </View>
        </View>

        <View style={styles.quantityCard}>
          <View style={styles.quantityPrimary}>
            <Text style={styles.sectionLabel}>Quantité disponible</Text>
            <Text style={styles.availableValue}>
              {formatQuantity(available)} <Text style={styles.unitText}>{unit}</Text>
            </Text>
          </View>
          <View style={styles.quantitySecondary}>
            <View style={styles.quantityItem}>
              <Text style={styles.quantityLabel}>Total</Text>
              <Text style={styles.quantityValue}>{formatQuantity(total)} {unit}</Text>
            </View>
            {isOwner ? (
              <>
                <View style={styles.quantityDivider} />
                <View style={styles.quantityItem}>
                  <Text style={styles.quantityLabel}>Réservé</Text>
                  <Text style={styles.quantityValue}>
                    {rawReserved < 0 ? 'À vérifier' : `${formatQuantity(reserved)} ${unit}`}
                  </Text>
                </View>
                <View style={styles.quantityDivider} />
                <View style={styles.quantityItem}>
                  <Text style={styles.quantityLabel}>Collecté</Text>
                  <Text style={styles.quantityValue}>{formatQuantity(collected)} {unit}</Text>
                </View>
              </>
            ) : null}
          </View>
        </View>
        {stockNeedsReview ? (
          <View style={styles.stockWarning}>
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={18}
              color={theme.colors.tertiary}
            />
            <Text style={styles.stockWarningText}>
              Le détail du stock contient des valeurs à vérifier.
            </Text>
          </View>
        ) : null}

        {post.description?.trim() ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.description}>{post.description.trim()}</Text>
          </View>
        ) : null}

        {location || hasCoordinates ? (
          <View style={styles.sectionCard}>
            <View style={styles.sectionTitleRow}>
              <MaterialCommunityIcons
                name="map-marker-outline"
                size={19}
                color={theme.colors.primary}
              />
              <Text style={styles.sectionTitle}>Lieu de collecte</Text>
            </View>
            {location ? <Text style={styles.locationText}>{location}</Text> : null}
            {hasCoordinates ? (
              <View style={styles.coordinatesRow}>
                <MaterialCommunityIcons
                  name="crosshairs-gps"
                  size={17}
                  color={theme.colors.text.secondary}
                />
                <Text style={styles.coordinatesText}>
                  {Number(post.latitude).toFixed(5)}, {Number(post.longitude).toFixed(5)}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {isOwner ? (
          <View
            style={styles.pickupsSection}
            onLayout={(event) => setPickupSectionY(event.nativeEvent.layout.y)}
          >
            <View style={styles.pickupsHeading}>
              <Text style={styles.sectionTitle}>Collectes liées</Text>
              <Text style={styles.pickupCount}>
                {pickups.length} collecte{pickups.length === 1 ? '' : 's'}
              </Text>
            </View>
            {pickups.length === 0 ? (
              <View style={styles.emptyPickup}>
                <MaterialCommunityIcons
                  name="truck-outline"
                  size={26}
                  color={theme.colors.text.tertiary}
                />
                <Text style={styles.emptyPickupTitle}>Aucune collecte liée</Text>
                <Text style={styles.emptyPickupText}>
                  Les collectes de cette annonce apparaîtront ici.
                </Text>
              </View>
            ) : (
              pickups.map((pickup) => {
                const config = PICKUP_STATUS_CONFIG[pickup.status];
                const collectorName =
                  pickup.post?.collector_name ?? pickup.post?.collector?.name;
                const scheduledDate = formatDate(pickup.scheduled_date);
                const pickupAddress = pickup.post?.address?.trim() || location;

                return (
                  <View key={pickup.id} style={styles.pickupCard}>
                    <View style={styles.pickupCardHeader}>
                      <Text style={styles.pickupId}>Collecte #{pickup.id}</Text>
                      <View style={[styles.pickupStatus, { backgroundColor: config.background }]}>
                        <Text style={[styles.pickupStatusText, { color: config.color }]}>
                          {config.label}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.pickupMeta}>
                      {typeof pickup.collected_weight === 'number' ? (
                        <View style={styles.pickupMetaRow}>
                          <MaterialCommunityIcons name="scale" size={16} color={theme.colors.text.secondary} />
                          <Text style={styles.pickupMetaText}>
                            {formatQuantity(pickup.collected_weight)} kg collectés
                          </Text>
                        </View>
                      ) : null}
                      {scheduledDate ? (
                        <View style={styles.pickupMetaRow}>
                          <MaterialCommunityIcons name="calendar-outline" size={16} color={theme.colors.text.secondary} />
                          <Text style={styles.pickupMetaText}>
                            {scheduledDate}
                            {pickup.start_time ? ` · ${pickup.start_time}` : ''}
                            {pickup.end_time ? `–${pickup.end_time}` : ''}
                          </Text>
                        </View>
                      ) : null}
                      {pickupAddress ? (
                        <View style={styles.pickupMetaRow}>
                          <MaterialCommunityIcons name="map-marker-outline" size={16} color={theme.colors.text.secondary} />
                          <Text style={styles.pickupMetaText} numberOfLines={2}>{pickupAddress}</Text>
                        </View>
                      ) : null}
                      {collectorName ? (
                        <View style={styles.pickupMetaRow}>
                          <MaterialCommunityIcons name="account-outline" size={16} color={theme.colors.text.secondary} />
                          <Text style={styles.pickupMetaText}>{collectorName}</Text>
                        </View>
                      ) : null}
                      {!collectorName && pickup.collector_id ? (
                        <Text style={styles.pickupMetaText}>Collecteur attribué</Text>
                      ) : null}
                    </View>

                    {pickup.status === PickupStatus.PENDING ||
                    pickup.status === PickupStatus.IN_TRANSIT ? (
                      <TouchableOpacity
                        onPress={() =>
                          pickup.status === PickupStatus.PENDING
                            ? handleCancelPickup(pickup)
                            : handleValidatePickup(pickup)
                        }
                        style={[
                          styles.pickupAction,
                          pickup.status === PickupStatus.IN_TRANSIT && styles.pickupActionPrimary,
                        ]}
                        accessibilityRole="button"
                      >
                        <Text
                          style={[
                            styles.pickupActionText,
                            pickup.status === PickupStatus.IN_TRANSIT &&
                              styles.pickupActionTextPrimary,
                          ]}
                        >
                          {pickup.status === PickupStatus.PENDING
                            ? 'Annuler la collecte'
                            : 'Valider la collecte'}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                );
              })
            )}
          </View>
        ) : null}
      </ScrollView>
    </ScreenContainer>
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
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.xl,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  loadingText: {
    marginTop: theme.spacing.md,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
  },
  emptyTitle: {
    marginTop: theme.spacing.md,
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  emptyDescription: {
    marginTop: theme.spacing.xs,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    lineHeight: 20,
    textAlign: 'center',
  },
  primaryButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
  },
  primaryButtonText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  inlineError: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.errorContainer,
    borderRadius: theme.radius.md,
  },
  inlineErrorText: {
    flex: 1,
    color: theme.colors.error,
    fontSize: theme.typography.fontSize.sm.size,
  },
  inlineRetry: {
    color: theme.colors.error,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  ownerActions: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  ownerLabel: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.md,
  },
  editButton: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.md,
  },
  editButtonText: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  deleteMenu: {
    position: 'absolute',
    zIndex: 2,
    right: 0,
    top: 44,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.md,
  },
  deleteMenuText: {
    color: theme.colors.error,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  imageGallery: {
    height: 208,
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
    backgroundColor: theme.colors.surfaceContainer,
    borderRadius: theme.radius.lg,
  },
  heroImage: {
    width: 340,
    height: '100%',
  },
  imageCount: {
    position: 'absolute',
    right: theme.spacing.sm,
    bottom: theme.spacing.sm,
    overflow: 'hidden',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    color: theme.colors.text.inverse,
    backgroundColor: theme.colors.forest[500],
    borderRadius: theme.radius.sm,
    fontSize: theme.typography.fontSize.xs.size,
  },
  imagePlaceholder: {
    height: 156,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    backgroundColor: theme.colors.surfaceContainer,
    borderRadius: theme.radius.lg,
  },
  placeholderText: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
  },
  overview: {
    marginBottom: theme.spacing.md,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  categoryMark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  categoryDot: {
    width: 8,
    height: 8,
    backgroundColor: theme.colors.mint[500],
    borderRadius: 4,
  },
  categoryLabel: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  statusTag: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.sm,
  },
  statusTagText: {
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  title: {
    marginTop: theme.spacing.sm,
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize['2xl'].size,
    lineHeight: theme.typography.fontSize['2xl'].lineHeight,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  overviewMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  mutedText: {
    flex: 1,
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
  },
  offerText: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  quantityCard: {
    marginBottom: theme.spacing.md,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.lg,
  },
  stockWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: -theme.spacing.sm,
    marginBottom: theme.spacing.md,
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.tertiaryFixed,
    borderRadius: theme.radius.md,
  },
  stockWarningText: {
    flex: 1,
    color: theme.colors.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
    lineHeight: 18,
  },
  quantityPrimary: {
    paddingBottom: theme.spacing.md,
  },
  sectionLabel: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
  },
  availableValue: {
    marginTop: theme.spacing.xs,
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize['2xl'].size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  unitText: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.regular,
  },
  quantitySecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.default,
  },
  quantityItem: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  quantityLabel: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs.size,
  },
  quantityValue: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  quantityDivider: {
    width: 1,
    height: 32,
    marginHorizontal: theme.spacing.sm,
    backgroundColor: theme.colors.border.default,
  },
  sectionCard: {
    marginBottom: theme.spacing.md,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.lg,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  description: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.base.size,
    lineHeight: 22,
  },
  locationText: {
    marginBottom: theme.spacing.sm,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.base.size,
    lineHeight: 20,
  },
  coordinatesRow: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    backgroundColor: theme.colors.surfaceContainer,
    borderRadius: theme.radius.md,
  },
  coordinatesText: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
  },
  pickupsSection: {
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.lg,
  },
  pickupsHeading: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  pickupCount: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
  },
  emptyPickup: {
    alignItems: 'center',
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.lg,
  },
  emptyPickupTitle: {
    marginTop: theme.spacing.sm,
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  emptyPickupText: {
    marginTop: theme.spacing.xs,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    textAlign: 'center',
  },
  pickupCard: {
    marginBottom: theme.spacing.sm,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.lg,
  },
  pickupCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  pickupId: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  pickupStatus: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.sm,
  },
  pickupStatusText: {
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  pickupMeta: {
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  pickupMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  pickupMetaText: {
    flex: 1,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.sm.size,
    lineHeight: 18,
  },
  pickupAction: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.md,
  },
  pickupActionPrimary: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  pickupActionText: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  pickupActionTextPrimary: {
    color: theme.colors.text.inverse,
  },
});
