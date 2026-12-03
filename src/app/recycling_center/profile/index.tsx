import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../../../context/AuthProvider";
import ScreenHeader from "../../../components/collector/ScreenHeader";
import { Button, Card } from "../../../components/ui";
import PreviewNotice from "../_components/PreviewNotice";
import { CENTRE_PREVIEW_DATA } from "../_components/preview-data";
import { theme } from "../../../theme/tokens";

export default function CentreProfileScreen() {
  const router = useRouter();
  const { logout, user } = useAuth();
  const profileFields = [
    ["Address", CENTRE_PREVIEW_DATA?.facility.address ?? "—"],
    ["Phone number", CENTRE_PREVIEW_DATA?.facility.phoneNumber ?? "—"],
    ["Opening hours", CENTRE_PREVIEW_DATA?.facility.openingHours ?? "—"],
  ];
  const accountFields = [
    ["Name", user?.name ?? "—"],
    ["Email", user?.email ?? "—"],
    ["Phone number", user?.phone ?? "—"],
  ];

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScreenHeader title="Facility profile" showBell={false} />
      <ScrollView contentContainerStyle={styles.content}>
        <PreviewNotice />
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Facility details</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit facility profile"
            onPress={() => router.push("/recycling_center/profile/edit")}
            hitSlop={theme.spacing.sm}
            style={styles.editButton}
          >
            <Text style={styles.editLabel}>Edit</Text>
          </Pressable>
        </View>
        <Card variant="bordered" padding="lg" style={styles.profileCard}>
          <View style={styles.titleRow}>
            <View style={styles.profileIcon}>
              <MaterialCommunityIcons
                name="office-building-outline"
                size={theme.componentSizes.icon.md}
                color={theme.colors.emerald[600]}
              />
            </View>
            <View style={styles.profileTitle}>
              <Text style={styles.facilityName}>
                {CENTRE_PREVIEW_DATA?.facility.name ?? "—"}
              </Text>
              <Text style={styles.statusText}>
                {CENTRE_PREVIEW_DATA ? "Development sample" : "Status unavailable"}
              </Text>
            </View>
          </View>
          {profileFields.map(([label, value]) => (
            <View key={label} style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>{label}</Text>
              <Text style={styles.fieldValue}>{value}</Text>
            </View>
          ))}
        </Card>

        <Text style={[styles.sectionTitle, styles.materialsHeading]}>
          Accepted materials
        </Text>
        <Card variant="bordered" padding="lg" style={styles.categoriesCard}>
          {CENTRE_PREVIEW_DATA ? (
            <View style={styles.materialList}>
              {CENTRE_PREVIEW_DATA.facility.acceptedMaterials.map((material) => (
                <View key={material} style={styles.materialChip}>
                  <Text style={styles.materialText}>{material}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.emptyCopy}>
              Accepted materials are not available in this preview.
            </Text>
          )}
        </Card>

        <Text style={[styles.sectionTitle, styles.accountHeading]}>
          Account
        </Text>
        <Card variant="bordered" padding="lg" style={styles.accountCard}>
          {accountFields.map(([label, value]) => (
            <View key={label} style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>{label}</Text>
              <Text style={styles.fieldValue}>{value}</Text>
            </View>
          ))}
        </Card>

        <Button
          title="Log out"
          onPress={logout}
          variant="secondary"
          size="md"
          fullWidth
          hapticFeedback={false}
          icon={
            <MaterialCommunityIcons
              name="logout"
              size={theme.componentSizes.icon.sm}
              color={theme.colors.error}
            />
          }
          style={styles.logoutButton}
          textStyle={styles.logoutLabel}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.canvas.secondary,
  },
  content: {
    paddingBottom: theme.spacing['4xl'],
  },
  profileCard: {
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing['2xl'],
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: theme.spacing.lg,
  },
  profileIcon: {
    width: theme.componentSizes.button.lg.height,
    height: theme.componentSizes.button.lg.height,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.mint[50],
    marginEnd: theme.spacing.md,
  },
  profileTitle: {
    flex: 1,
  },
  facilityName: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  statusText: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.regular,
    marginTop: theme.spacing.xs,
  },
  fieldRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
  },
  fieldLabel: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  fieldValue: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.regular,
    marginStart: theme.spacing.md,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.md,
  },
  materialsHeading: {
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  editButton: {
    minHeight: theme.componentSizes.button.sm.height,
    justifyContent: "center",
    paddingHorizontal: theme.spacing.sm,
  },
  editLabel: {
    color: theme.colors.emerald[600],
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  categoriesCard: {
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing['2xl'],
  },
  emptyCopy: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.regular,
  },
  materialList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
  materialChip: {
    backgroundColor: theme.colors.mint[50],
    borderRadius: theme.radius.full,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  materialText: {
    color: theme.colors.emerald[700],
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
  },
  accountHeading: {
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.md,
  },
  accountCard: {
    marginHorizontal: theme.spacing.xl,
  },
  logoutButton: {
    marginHorizontal: theme.spacing.xl,
    marginTop: theme.spacing['2xl'],
    borderColor: theme.colors.error,
  },
  logoutLabel: {
    color: theme.colors.error,
  },
});
