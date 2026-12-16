import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Platform,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import * as ImagePicker from 'expo-image-picker';
import PostService, { UpdatePostDto } from '../../../../services/post.service';
import PickupLocationMap, { PickupLocation } from '../../../components/map/PickupLocationMap';
import { theme } from '../../../theme/tokens';

const CATEGORIES = [
  { id: 'PLASTIC', name: 'Plastique', icon: 'bottle-tonic-outline' },
  { id: 'ORGANIC', name: 'Organique', icon: 'leaf' },
  { id: 'GLASS', name: 'Verre', icon: 'bottle-wine-outline' },
  { id: 'METAL', name: 'Métal', icon: 'trash-can-outline' },
  { id: 'PAPER', name: 'Papier', icon: 'file-document-outline' },
  { id: 'TEXTILE', name: 'Textile', icon: 'tshirt-crew-outline' },
  { id: 'HAZARDOUS', name: 'Spécifique', icon: 'alert-outline' },
  { id: 'MIXED', name: 'Mélange', icon: 'recycle' },
];

interface UploadedImage {
  url: string;
  publicId: string;
}

export default function UpdatePostScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const postId = Number(id);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('ORGANIC');
  const [weight, setWeight] = useState(2.5);
  const [isSelling, setIsSelling] = useState(false);
  const [price, setPrice] = useState('');
  
  // Loading & Submission State
  const [isFetching, setIsFetching] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);

  // Image state
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [backendLocation, setBackendLocation] = useState<PickupLocation | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<PickupLocation | null>(null);

  // Fetch the existing post data on mount
  useEffect(() => {
    if (!postId || isNaN(postId)) {
      Alert.alert('Erreur', 'Identifiant d’annonce invalide.');
      router.back();
      return;
    }

    const fetchPost = async () => {
      try {
        const post = await PostService.getPostById(postId);
        
        // Pre-fill the form
        setTitle(post.title || '');
        setDescription(post.description || '');
        setCategory(post.category || 'ORGANIC');
        setWeight(post.quantity || 2.5);

        const savedLocation =
          typeof post.latitude === 'number' && typeof post.longitude === 'number'
            ? {
                latitude: post.latitude,
                longitude: post.longitude,
                address: post.address || post.location || null,
              }
            : null;
        setBackendLocation(savedLocation);
        setSelectedLocation(savedLocation);
        
        // Robust image mapping to prevent removal/crash bugs
        if (post.images && Array.isArray(post.images) && post.images.length > 0) {
          const mappedImages = post.images.map((img: any, index: number) => {
            const urlStr = typeof img === 'string' ? img : (img?.url || '');
            const pubId = typeof img === 'string' ? img : (img?.publicId || urlStr || `fallback-id-${index}`);
            return { url: urlStr, publicId: pubId };
          }).filter(img => img.url !== ''); // Ensure no empty URLs get through
          
          setImages(mappedImages);
        }

        if ((post.price ?? 0) > 0) {
          setIsSelling(true);
          setPrice(String(post.price));
        } else {
          setIsSelling(false);
        }

      } catch (error) {
        console.error('Failed to fetch post:', error);
        Alert.alert('Erreur', 'Impossible de charger l’annonce.');
        router.back();
      } finally {
        setIsFetching(false);
      }
    };

    fetchPost();
  }, [postId, router]);

  const uploadPickedImages = async (uris: string[]) => {
    setIsUploading(true);
    try {
      const results = await Promise.all(
        uris.map((uri) => PostService.uploadImage(uri))
      );
      setImages((prev) => [...prev, ...results]);
    } catch (error) {
      console.error('Image upload failed:', error);
      Alert.alert('Envoi impossible', 'Une ou plusieurs photos n’ont pas pu être envoyées.');
    } finally {
      setIsUploading(false);
    }
  };

  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Autorisation requise', 'Autorisez l’accès à vos photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.7,
    });

    if (!result.canceled) {
      await uploadPickedImages(result.assets.map((a) => a.uri));
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Autorisation requise', 'Autorisez l’accès à votre appareil photo.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.7,
    });

    if (!result.canceled) {
      await uploadPickedImages(result.assets.map((a) => a.uri));
    }
  };

  const removeImage = async (image: UploadedImage) => {
    // 1. Remove from UI state based on exact match
    setImages((prev) => prev.filter((img) => img.publicId !== image.publicId));
    
    // 2. Attempt to delete from Cloudinary if it's a new upload with a valid public ID
    try {
      if (!image.publicId.startsWith('http') && !image.publicId.startsWith('fallback')) {
        await PostService.deleteImage(image.publicId);
      }
    } catch (error) {
      console.error('Failed to delete image from Cloudinary:', error);
    }
  };

  const handleUpdate = async () => {
    if (title.trim().length < 3) {
      Alert.alert('Titre trop court', 'Le titre doit contenir au moins trois caractères.');
      return;
    }
    if (images.length === 0) {
      Alert.alert('Photo manquante', 'Ajoutez au moins une photo à votre annonce.');
      return;
    }
    const parsedPrice = Number(price);
    if (isSelling && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) {
      Alert.alert('Prix invalide', 'Saisissez un prix supérieur à zéro.');
      return;
    }

    setIsPublishing(true);
    try {
      const locationToSave = selectedLocation ?? backendLocation;
      const updateData: UpdatePostDto = {
        title: title.trim(),
        category,
        description: description.trim(),
        quantity: Number(weight),
        images: images.map((img) => img.url),
        price: isSelling ? parsedPrice : 0,
        ...(locationToSave
          ? {
              latitude: locationToSave.latitude,
              longitude: locationToSave.longitude,
              ...(locationToSave.address ? { address: locationToSave.address } : {}),
            }
          : {}),
      };

      await PostService.updatePost(postId, updateData);
      router.back();
    } catch (error) {
      console.error('Failed to update listing:', error);
      Alert.alert('Modification impossible', 'Une erreur est survenue. Réessayez.');
    } finally {
      setIsPublishing(false);
    }
  };

  // --- DELETE POST LOGIC ---
  const handleDeletePost = () => {
    Alert.alert(
      'Supprimer l’annonce',
      'Cette action ne peut pas être annulée.',
      [
        { text: 'Garder', style: 'cancel' },
        { 
          text: 'Supprimer', 
          style: 'destructive', 
          onPress: async () => {
            setIsPublishing(true);
            try {
              await PostService.deletePost(postId);
              // Navigate back to the Activity/Home screen after deletion
              await PostService.getMyPosts();
              router.back(); 
            } catch (error) {
              console.error('Failed to delete post:', error);
              Alert.alert('Erreur', 'Impossible de supprimer l’annonce. Réessayez.');
              setIsPublishing(false);
            }
          } 
        }
      ]
    );
  };

  if (isFetching) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={{ marginTop: theme.spacing.md, color: theme.colors.text.secondary }}>
          Chargement de l’annonce
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#EBFEF4]">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        {/* Header with Delete Button */}
        <View className="flex-row items-center justify-between px-4 py-3 border-b border-[#BDC9C1] bg-[#EBFEF4]">
          <View className="flex-row items-center">
            <TouchableOpacity onPress={() => router.back()} className="p-2 -ml-2">
              <MaterialIcons name="arrow-back" size={24} color="#087F5B" />
            </TouchableOpacity>
            <Text className="text-[22px] font-semibold text-[#172B2A] ml-2">Modifier l’annonce</Text>
          </View>
          
          <TouchableOpacity onPress={handleDeletePost} className="p-2 -mr-2">
            <MaterialCommunityIcons name="trash-can-outline" size={24} color="#d32f2f" />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          className="flex-1 px-4 pt-4"
        >
          {/* 1. Visuals */}
          <View className="mb-6">
            <Text className="text-[18px] font-semibold text-[#172B2A] mb-3">Photos</Text>

            {images.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3">
                <View className="flex-row gap-3">
                  {images.map((img) => (
                    <View key={img.publicId} className="relative">
                      <Image
                        source={{ uri: img.url }}
                        style={{ width: 80, height: 80, borderRadius: 14 }}
                      />
                      <TouchableOpacity
                        onPress={() => removeImage(img)}
                        className="absolute -top-2 -right-2 bg-white rounded-full p-0.5 shadow-sm border border-[#ECECEC]"
                      >
                        <MaterialIcons name="cancel" size={20} color="#d32f2f" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </ScrollView>
            )}

            <View className="flex-row gap-3">
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={takePhoto}
                disabled={isUploading}
                className="flex-1 bg-white border border-[#BDC9C1] rounded-[12px] p-4 items-center justify-center"
              >
                <View className="bg-white p-3 rounded-full mb-2 shadow-sm">
                  <MaterialIcons name="photo-camera" size={22} color="#087F5B" />
                </View>
                <Text className="text-[13px] font-medium text-[#087F5B]">Prendre une photo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={pickFromGallery}
                disabled={isUploading}
                className="flex-1 bg-white border border-[#BDC9C1] rounded-[12px] p-4 items-center justify-center"
              >
                <View className="bg-white p-3 rounded-full mb-2 shadow-sm">
                  <MaterialIcons name="photo-library" size={22} color="#087F5B" />
                </View>
                <Text className="text-[13px] font-medium text-[#087F5B]">Depuis la galerie</Text>
              </TouchableOpacity>
            </View>

            {isUploading && (
              <View className="flex-row items-center justify-center mt-3">
                <ActivityIndicator size="small" color="#087F5B" />
                <Text className="text-[12px] text-[#64756D] ml-2">Envoi des photos</Text>
              </View>
            )}
          </View>

          {/* 2. Title */}
          <View className="mb-6">
            <View className="flex-row justify-between items-end mb-3">
              <Text className="text-[18px] font-semibold text-[#172B2A]">Titre</Text>
              <View className="bg-[#e8f5e9] px-2 py-0.5 rounded">
                <Text className="text-[11px] font-medium text-[#087F5B]">Obligatoire</Text>
              </View>
            </View>
            <View className="bg-white rounded-[16px] p-3 border border-[#ECECEC]">
              <TextInput
                className="text-[15px] text-[#172B2A]"
                placeholder="Ex. bouteilles en plastique"
                placeholderTextColor="#8A8F87"
                value={title}
                onChangeText={setTitle}
              />
            </View>
          </View>

          {/* 3. Description */}
          <View className="mb-6">
            <Text className="text-[18px] font-semibold text-[#172B2A] mb-3">Description</Text>
            <View className="bg-white rounded-[16px] p-3 border border-[#ECECEC]">
              <TextInput
                className="text-[15px] text-[#172B2A]"
                placeholder="Précisions utiles (facultatif)"
                placeholderTextColor="#8A8F87"
                multiline
                numberOfLines={3}
                style={{ minHeight: 72, textAlignVertical: 'top' }}
                value={description}
                onChangeText={setDescription}
              />
            </View>
          </View>

          {/* 4. Material Type */}
          <View className="mb-6">
            <View className="flex-row justify-between items-end mb-3">
              <Text className="text-[18px] font-semibold text-[#172B2A]">Type de matière</Text>
              <View className="bg-[#e8f5e9] px-2 py-0.5 rounded">
                <Text className="text-[11px] font-medium text-[#087F5B]">Obligatoire</Text>
              </View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="overflow-visible">
              <View className="flex-row gap-3">
                {CATEGORIES.map((cat) => {
                  const isSelected = category === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => setCategory(cat.id)}
                      className="items-center"
                    >
                      <View className={`w-[60px] h-[60px] rounded-[18px] items-center justify-center mb-1 border
                        ${isSelected ? 'bg-[#f0f9f4] border-[#27ae60]' : 'bg-white border-[#ECECEC]'}`}
                      >
                        <MaterialCommunityIcons
                          name={cat.icon as any}
                          size={28}
                          color={isSelected ? '#087F5B' : '#3E4943'}
                        />
                      </View>
                      <Text className={`text-[12px] ${isSelected ? 'text-[#087F5B] font-semibold' : 'text-[#3E4943]'}`}>
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>

          {/* 5. Estimated Weight */}
          <View className="mb-6 bg-white p-4 rounded-[16px] border border-[#ECECEC]">
            <View className="items-center mb-2">
              <Text className="text-[12px] text-[#64756D] font-medium mb-1">Quantité estimée</Text>
              <View className="flex-row items-baseline">
                <Text className="text-[28px] font-bold text-[#006d37]">{weight.toFixed(1)}</Text>
                <Text className="text-[16px] text-[#64756D] ml-1">
                  {category === 'ORGANIC' || category === 'HAZARDOUS' ? 'L' : 'kg'}
                </Text>
              </View>
            </View>
            <Slider
              style={{ width: '100%', height: 40 }}
              minimumValue={0.5}
              maximumValue={10}
              step={0.5}
              value={weight}
              onValueChange={setWeight}
              minimumTrackTintColor="#27ae60"
              maximumTrackTintColor="#ECECEC"
              thumbTintColor="#ffffff"
            />
            <View className="flex-row justify-between px-1">
              <Text className="text-[11px] text-[#64756D]">
                0,5 {category === 'ORGANIC' || category === 'HAZARDOUS' ? 'L' : 'kg'}
              </Text>
              <Text className="text-[11px] text-[#64756D]">
                10+ {category === 'ORGANIC' || category === 'HAZARDOUS' ? 'L' : 'kg'}
              </Text>
            </View>
          </View>

          {/* 6. Listing Type */}
          <View className="mb-6">
            <Text className="text-[18px] font-semibold text-[#172B2A] mb-3">Type d’annonce</Text>
            <View className="flex-row bg-[#ECECEC] p-1 rounded-full h-12 mb-3">
              <TouchableOpacity
                onPress={() => setIsSelling(false)}
                className={`flex-1 flex-row items-center justify-center rounded-full ${!isSelling ? 'bg-white' : ''}`}
                style={!isSelling ? { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 } : undefined}
              >
                <MaterialIcons name="volunteer-activism" size={18} color={!isSelling ? '#006d37' : '#8A8F87'} />
                <Text className={`ml-2 text-[14px] ${!isSelling ? 'text-[#006d37] font-semibold' : 'text-[#8A8F87] font-medium'}`}>
                  Don
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setIsSelling(true)}
                className={`flex-1 flex-row items-center justify-center rounded-full ${isSelling ? 'bg-white' : ''}`}
                style={isSelling ? { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 } : undefined}
              >
                <MaterialIcons name="payments" size={18} color={isSelling ? '#006d37' : '#8A8F87'} />
                <Text className={`ml-2 text-[14px] ${isSelling ? 'text-[#006d37] font-semibold' : 'text-[#8A8F87] font-medium'}`}>
                  Vente
                </Text>
              </TouchableOpacity>
            </View>

            {isSelling && (
              <View className="bg-white rounded-[16px] p-4 border border-[#ECECEC]">
                <Text className="text-[12px] text-[#3E4943] mb-2">Prix demandé</Text>
                <View className="flex-row items-center border border-[#ECECEC] rounded-[12px] bg-[#FAFAFA] h-12 px-3">
                  <Text className="text-[16px] text-[#3E4943] font-semibold">DA</Text>
                  <TextInput
                    className="flex-1 text-[18px] font-semibold text-[#087F5B] ml-2 h-full"
                    placeholder="0"
                    placeholderTextColor="#8A8F87"
                    keyboardType="numeric"
                    value={price}
                    onChangeText={setPrice}
                  />
                </View>
              </View>
            )}
          </View>

          {/* 7. Pickup Location */}
          <View className="mb-6">
            <Text className="text-[18px] font-semibold text-[#172B2A] mb-3">Lieu de collecte</Text>
            <PickupLocationMap
              backendLocation={backendLocation}
              onLocationSelect={setSelectedLocation}
            />
          </View>
        </ScrollView>

        {/* Fixed Bottom Button */}
        <View className="absolute bottom-0 w-full bg-[#EBFEF4] px-4 py-3 border-t border-[#BDC9C1]" style={{ paddingBottom: Platform.OS === 'ios' ? 34 : 16 }}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleUpdate}
            disabled={isPublishing || isUploading}
            className="w-full bg-[#087F5B] rounded-[12px] h-12 flex-row justify-center items-center"
          >
            {isPublishing ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <MaterialCommunityIcons name="update" size={22} color="white" />
                <Text className="text-white text-[16px] font-semibold ml-2">Enregistrer les modifications</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}