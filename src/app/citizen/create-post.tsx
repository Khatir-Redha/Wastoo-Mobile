import React, { useCallback, useEffect, useState } from "react";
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
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { MaterialIcons, MaterialCommunityIcons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import * as ImagePicker from "expo-image-picker";
import PostService, { CreatePostDto } from "../../../services/post.service";
import PickupLocationMap, {
  PickupLocation,
} from "../../components/map/PickupLocationMap";
import { theme } from "@/theme/tokens";
import { ScreenContainer, ScreenHeader, ListContainer } from "@/components/ui";

const CATEGORIES = [
  { id: "PLASTIC", name: "Plastique", icon: "bottle-tonic-outline" },
  { id: "ORGANIC", name: "Organique", icon: "leaf" },
  { id: "GLASS", name: "Verre", icon: "bottle-wine-outline" },
  { id: "METAL", name: "Métal", icon: "trash-can-outline" },
  { id: "PAPER", name: "Papier", icon: "file-document-outline" },
  { id: "TEXTILE", name: "Textile", icon: "tshirt-crew-outline" },
  { id: "HAZARDOUS", name: "Spécifique", icon: "alert-outline" },
  { id: "MIXED", name: "Mélange", icon: "recycle" },
];

interface UploadedImage {
  url: string;
  publicId: string;
}

export default function CreatePostScreen() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("ORGANIC");
  const [weight, setWeight] = useState(2.5);
  const [isSelling, setIsSelling] = useState(false);
  const [price, setPrice] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);

  const [images, setImages] = useState<UploadedImage[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const [backendLocation] = useState<PickupLocation | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<PickupLocation | null>(null);

  useEffect(() => {
    console.info("[CreatePost] SCREEN_MOUNTED");

    return () => {
      console.info("[CreatePost] SCREEN_UNMOUNTED");
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      return () => console.info("[CreatePost] SCREEN_BLURRED");
    }, []),
  );

  const uploadPickedImages = async (uris: string[]) => {
    setIsUploading(true);
    try {
      const results = await Promise.all(
        uris.map((uri) => PostService.uploadImage(uri)),
      );
      setImages((prev) => [...prev, ...results]);
    } catch (error) {
      console.error("[Post publish][image-upload] Upload request failed:", error);
      Alert.alert("Envoi impossible", "Une ou plusieurs photos n’ont pas pu être envoyées.");
    } finally {
      setIsUploading(false);
    }
  };

  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Autorisation requise", "Autorisez l’accès à vos photos.");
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
    if (status !== "granted") {
      Alert.alert("Autorisation requise", "Autorisez l’accès à votre appareil photo.");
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
    setImages((prev) => prev.filter((img) => img.publicId !== image.publicId));
    try {
      await PostService.deleteImage(image.publicId);
    } catch (error) {
      console.error("Failed to delete image from Cloudinary:", error);
    }
  };

  const handlePublish = async () => {
    if (!title.trim()) {
      Alert.alert("Titre manquant", "Ajoutez un titre à votre annonce.");
      return;
    }
    if (title.trim().length < 3) {
      Alert.alert("Titre trop court", "Le titre doit contenir au moins trois caractères.");
      return;
    }
    if (!category) {
      Alert.alert("Matière manquante", "Sélectionnez une catégorie de matière.");
      return;
    }
    if (images.length === 0) {
      Alert.alert("Photo manquante", "Ajoutez au moins une photo.");
      return;
    }
    const parsedPrice = Number(price);
    if (isSelling && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) {
      Alert.alert("Prix invalide", "Saisissez un prix supérieur à zéro.");
      return;
    }
    if (
      !selectedLocation ||
      typeof selectedLocation.latitude !== "number" ||
      typeof selectedLocation.longitude !== "number" ||
      !isFinite(selectedLocation.latitude) ||
      !isFinite(selectedLocation.longitude)
    ) {
      Alert.alert(
        "Lieu requis",
        "Sélectionnez un lieu de collecte sur la carte avant de publier."
      );
      return;
    }

    setIsPublishing(true);
    try {
      const postData: CreatePostDto = {
        title: title.trim(),
        category,
        quantity: Number(weight) || 1,
        price: isSelling ? parsedPrice : 0,
        images: images.map((img) => img.url),
        latitude: selectedLocation.latitude,
        longitude: selectedLocation.longitude,
        ...(selectedLocation.address && { address: selectedLocation.address }),
      };

      if (description.trim().length >= 3) {
        postData.description = description.trim();
      }

      await PostService.createPost(postData);
      router.back();
    } catch (error: any) {
      console.error("[Post publish][create-request] Failed to create listing:", error?.response?.data || error);
      const serverMessage = error?.response?.data?.message;
      const errorMsg = Array.isArray(serverMessage)
        ? serverMessage.join("\n")
        : (serverMessage || "Une erreur est survenue. Réessayez.");
      Alert.alert("Publication impossible", errorMsg);
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <ScreenContainer backgroundColor={theme.colors.canvas.secondary}>
      <ScreenHeader title="Créer une annonce" showBack />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >

        <ListContainer>
          <View className="mb-6">
            <Text className="text-[18px] font-semibold text-[#172B2A] mb-3">
              Photos
            </Text>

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
                        className="absolute -top-2 -right-2 bg-white rounded-full p-0.5 shadow-sm"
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
                className="flex-1 bg-white border border-[#E2ECE6] rounded-[12px] p-4 items-center justify-center"
              >
                <View className="bg-white p-3 rounded-full mb-2 shadow-sm">
                  <MaterialIcons name="photo-camera" size={24} color="#27ae60" />
                </View>
                <Text className="text-[13px] font-medium text-[#087F5B]">Prendre une photo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={pickFromGallery}
                disabled={isUploading}
                className="flex-1 bg-white border border-[#E2ECE6] rounded-[12px] p-4 items-center justify-center"
              >
                <View className="bg-white p-3 rounded-full mb-2 shadow-sm">
                  <MaterialIcons name="photo-library" size={24} color="#27ae60" />
                </View>
                <Text className="text-[13px] font-medium text-[#087F5B]">Depuis la galerie</Text>
              </TouchableOpacity>
            </View>

            {isUploading && (
              <View className="flex-row items-center justify-center mt-3">
                <ActivityIndicator size="small" color="#27ae60" />
                <Text className="text-[12px] text-[#64756D] ml-2">Envoi des photos</Text>
              </View>
            )}
          </View>

          <View className="mb-6">
            <View className="flex-row justify-between items-end mb-3">
              <Text className="text-[18px] font-semibold text-[#172B2A]">Titre</Text>
              <View className="bg-[#e8f5e9] px-2 py-0.5 rounded">
                <Text className="text-[11px] font-medium text-[#087F5B]">Obligatoire</Text>
              </View>
            </View>
            <View className="bg-white rounded-[16px] p-3 border border-[#E2ECE6]">
              <TextInput
                className="text-[15px] text-[#172B2A]"
                placeholder="Ex. bouteilles en plastique"
                placeholderTextColor="#64756D"
                value={title}
                onChangeText={setTitle}
              />
            </View>
          </View>

          <View className="mb-6">
            <Text className="text-[18px] font-semibold text-[#172B2A] mb-3">
              Description
            </Text>
            <View className="bg-white rounded-[16px] p-3 border border-[#E2ECE6]">
              <TextInput
                className="text-[15px] text-[#172B2A]"
                placeholder="Précisions utiles (facultatif)"
                placeholderTextColor="#64756D"
                multiline
                numberOfLines={3}
                style={{ minHeight: 72, textAlignVertical: "top" }}
                value={description}
                onChangeText={setDescription}
              />
            </View>
          </View>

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
                      <View
                        className={`w-[60px] h-[60px] rounded-[18px] items-center justify-center mb-1 border
                        ${isSelected ? "bg-[#f0f9f4] border-[#27ae60]" : "bg-white border-[#E2ECE6]"}`}
                      >
                        <MaterialCommunityIcons
                          name={cat.icon as any}
                          size={28}
                          color={isSelected ? "#087F5B" : "#3d4a3f"}
                        />
                      </View>
                      <Text className={`text-[12px] ${isSelected ? "text-[#087F5B] font-semibold" : "text-[#3d4a3f]"}`}>
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>

          <View className="mb-6 bg-white p-4 rounded-[16px] border border-[#E2ECE6]">
            <View className="items-center mb-2">
              <Text className="text-[12px] text-[#64756D] font-medium mb-1">
                Quantité estimée
              </Text>
              <View className="flex-row items-baseline">
                <Text className="text-[28px] font-bold text-[#087F5B]">{weight.toFixed(1)}</Text>
                <Text className="text-[16px] text-[#64756D] ml-1">
                  {category === "ORGANIC" || category === "HAZARDOUS" ? "L" : "kg"}
                </Text>
              </View>
            </View>
            <Slider
              style={{ width: "100%", height: 40 }}
              minimumValue={0.5}
              maximumValue={10}
              step={0.5}
              value={weight}
              onValueChange={setWeight}
              minimumTrackTintColor="#27ae60"
              maximumTrackTintColor="#E2ECE6"
              thumbTintColor="#ffffff"
            />
            <View className="flex-row justify-between px-1">
              <Text className="text-[11px] text-[#64756D]">
                0,5 {category === "ORGANIC" || category === "HAZARDOUS" ? "L" : "kg"}
              </Text>
              <Text className="text-[11px] text-[#64756D]">
                10+ {category === "ORGANIC" || category === "HAZARDOUS" ? "L" : "kg"}
              </Text>
            </View>
          </View>

          <View className="mb-6">
            <Text className="text-[18px] font-semibold text-[#172B2A] mb-3">
              Type d’annonce
            </Text>
            <View className="flex-row bg-[#E2ECE6] p-1 rounded-full h-12 mb-3">
              <TouchableOpacity
                onPress={() => setIsSelling(false)}
                className={`flex-1 flex-row items-center justify-center rounded-full ${!isSelling ? "bg-white" : ""}`}
                style={
                  !isSelling
                    ? {
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 1 },
                        shadowOpacity: 0.05,
                        shadowRadius: 2,
                        elevation: 1,
                      }
                    : undefined
                }
              >
                <MaterialIcons
                  name="volunteer-activism"
                  size={18}
                  color={!isSelling ? "#087F5B" : "#64756D"}
                />
                <Text
                  className={`ml-2 text-[14px] ${!isSelling ? "text-[#087F5B] font-semibold" : "text-[#64756D] font-medium"}`}
                >
                  Don
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setIsSelling(true)}
                className={`flex-1 flex-row items-center justify-center rounded-full ${isSelling ? "bg-white" : ""}`}
                style={
                  isSelling
                    ? {
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 1 },
                        shadowOpacity: 0.05,
                        shadowRadius: 2,
                        elevation: 1,
                      }
                    : undefined
                }
              >
                <MaterialIcons
                  name="payments"
                  size={18}
                  color={isSelling ? "#087F5B" : "#64756D"}
                />
                <Text
                  className={`ml-2 text-[14px] ${isSelling ? "text-[#087F5B] font-semibold" : "text-[#64756D] font-medium"}`}
                >
                  Vente
                </Text>
              </TouchableOpacity>
            </View>

            {isSelling && (
              <View className="bg-white rounded-[16px] p-4 border border-[#E2ECE6]">
                <Text className="text-[12px] text-[#3d4a3f] mb-2">Prix demandé</Text>
                <View className="flex-row items-center border border-[#E2ECE6] rounded-[12px] bg-[#F6FAF7] h-12 px-3">
                  <Text className="text-[16px] text-[#3d4a3f] font-semibold">DA</Text>
                  <TextInput
                    className="flex-1 text-[18px] font-semibold text-[#087F5B] ml-2 h-full"
                    placeholder="0"
                    placeholderTextColor="#64756D"
                    keyboardType="numeric"
                    value={price}
                    onChangeText={setPrice}
                  />
                </View>
              </View>
            )}
          </View>

          <View className="mb-6">
            <PickupLocationMap
              backendLocation={backendLocation}
              onLocationSelect={setSelectedLocation}
            />
          </View>
        </ListContainer>

        <View
          className="absolute bottom-0 w-full bg-[#EBFEF4] px-4 py-3 border-t border-[#E2ECE6]"
          style={{ paddingBottom: Platform.OS === "ios" ? 34 : 16 }}
        >
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handlePublish}
            disabled={isPublishing || isUploading}
            className="w-full bg-[#087F5B] rounded-[12px] h-12 flex-row justify-center items-center"
          >
            {isPublishing ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <MaterialIcons name="publish" size={22} color="white" />
                <Text className="text-white text-[16px] font-semibold ml-2">
                  Publier l’annonce
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}