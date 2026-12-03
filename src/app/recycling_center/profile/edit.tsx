import React from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import ScreenHeader from "../../../components/collector/ScreenHeader";
import { Button, Card, Input } from "../../../components/ui";
import PreviewNotice from "../_components/PreviewNotice";
import { CENTRE_PREVIEW_DATA } from "../_components/preview-data";
import { theme } from "../../../theme/tokens";

export default function CentreProfileEditScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScreenHeader title="Edit facility profile" showBell={false} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <PreviewNotice />
        <Card variant="bordered" padding="lg" style={styles.formCard}>
          <Text style={styles.sectionTitle}>Facility details</Text>
          <Input
            label="Facility name"
            placeholder="Enter facility name"
            defaultValue={CENTRE_PREVIEW_DATA?.facility.name}
          />
          <Input
            label="Phone number"
            placeholder="Enter phone number"
            keyboardType="phone-pad"
            defaultValue={CENTRE_PREVIEW_DATA?.facility.phoneNumber}
          />
          <Input
            label="Address"
            placeholder="Enter facility address"
            defaultValue={CENTRE_PREVIEW_DATA?.facility.address}
          />
          <Input
            label="Opening hours"
            placeholder="Enter days and opening hours"
            defaultValue={CENTRE_PREVIEW_DATA?.facility.openingHours}
          />
          <Text style={styles.sectionTitle}>Accepted materials</Text>
          <Input
            label="Materials"
            placeholder="Enter accepted materials"
            defaultValue={CENTRE_PREVIEW_DATA?.facility.acceptedMaterials.join(", ")}
          />
          <Text style={styles.note}>
            This form is for preview only. Changes are not saved.
          </Text>
        </Card>
        <Button
          title="Save changes"
          onPress={() => undefined}
          variant="primary"
          size="md"
          fullWidth
          disabled
          hapticFeedback={false}
          style={styles.action}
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
  formCard: {
    marginHorizontal: theme.spacing.xl,
  },
  sectionTitle: {
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    marginBottom: theme.spacing.md,
  },
  note: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.regular,
  },
  action: {
    marginHorizontal: theme.spacing.xl,
    marginTop: theme.spacing.xl,
  },
});
