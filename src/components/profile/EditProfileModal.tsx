import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { isAxiosError } from "axios";
import { useAuth } from "../../../context/AuthProvider";
import { Button, Input, useToast } from "../ui";
import { theme } from "../../theme/tokens";

interface EditProfileModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function EditProfileModal({
  visible,
  onClose,
}: EditProfileModalProps) {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setName(user?.name ?? "");
    setPhone(user?.phone ?? "");
    setError(null);
  }, [user?.name, user?.phone, visible]);

  const saveProfile = async () => {
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError("Le nom doit contenir au moins deux caractères");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const trimmedPhone = phone.trim();
      await updateProfile({
        name: trimmedName,
        ...(trimmedPhone ? { phone: trimmedPhone } : {}),
      });
      onClose();
      showToast("Profil mis à jour", "success");
    } catch (reason) {
      const responseMessage = isAxiosError(reason)
        ? reason.response?.data?.message
        : undefined;
      const message =
        typeof responseMessage === "string"
          ? responseMessage
          : reason instanceof Error
            ? reason.message
            : "Impossible de mettre à jour votre profil";
      setError(message);
      showToast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.overlay}
      >
        <View style={styles.card}>
          <Text style={styles.title}>Modifier le profil</Text>
          <Input
            label="Nom"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            returnKeyType="next"
          />
          <Input
            label="Téléphone"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            autoComplete="tel"
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <View style={styles.actions}>
            <Button
              title="Annuler"
              variant="ghost"
              size="md"
              disabled={saving}
              onPress={onClose}
            />
            <Button
              title="Enregistrer"
              size="md"
              loading={saving}
              onPress={() => void saveProfile()}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    padding: theme.layout.screenPadding,
    backgroundColor: theme.colors.overlay,
  },
  card: {
    backgroundColor: theme.colors.canvas.primary,
    borderRadius: theme.radius.xl,
    padding: theme.layout.cardPadding,
  },
  title: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.xl.size,
    fontFamily: theme.typography.fontFamily.bold,
    marginBottom: theme.spacing.lg,
  },
  error: {
    color: theme.colors.error,
    fontSize: theme.typography.fontSize.sm.size,
    marginBottom: theme.spacing.md,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: theme.spacing.sm,
  },
});
