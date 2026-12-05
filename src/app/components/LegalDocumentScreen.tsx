import React from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { theme } from "../../theme/tokens";

export type LegalSection = {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  groups?: { title: string; bullets: string[] }[];
};

type Props = {
  title: string;
  description: string;
  updatedAt: string;
  effectiveAt: string;
  sections: LegalSection[];
  notice?: string;
  otherDocument: { route: "/privacy" | "/terms"; label: string };
};

export function LegalDocumentScreen({
  title,
  description,
  updatedAt,
  effectiveAt,
  sections,
  notice,
  otherDocument,
}: Props) {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="العودة"
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/auth")
          }
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        >
          <MaterialIcons
            name="arrow-forward"
            size={20}
            color={theme.colors.emerald[700]}
          />
          <Text style={styles.backLabel}>العودة</Text>
        </Pressable>
        <Text style={styles.brand}>Wastoo</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={styles.badge}>
            <MaterialIcons
              name="verified-user"
              size={16}
              color={theme.colors.emerald[700]}
            />
            <Text style={styles.badgeText}>وثائق واسو</Text>
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{description}</Text>
          <View style={styles.dates}>
            <Text style={styles.dateText}>
              آخر تحديث: <Text style={styles.dateValue}>{updatedAt}</Text>
            </Text>
            <Text style={styles.dateText}>
              تاريخ السريان: <Text style={styles.dateValue}>{effectiveAt}</Text>
            </Text>
          </View>
        </View>

        {sections.map((section, index) => (
          <View key={section.title} style={styles.section}>
            <View style={styles.sectionHeading}>
              <View style={styles.sectionNumber}>
                <Text style={styles.sectionNumberText}>{index + 1}</Text>
              </View>
              <Text style={styles.sectionTitle}>{section.title}</Text>
            </View>
            {section.paragraphs?.map((paragraph, paragraphIndex) => (
              <Text key={paragraphIndex} style={styles.paragraph}>
                {paragraph}
              </Text>
            ))}
            {section.bullets ? (
              <View style={styles.bulletList}>
                {section.bullets.map((bullet, bulletIndex) => (
                  <View key={bulletIndex} style={styles.bulletRow}>
                    <View style={styles.bullet} />
                    <Text style={styles.bulletText}>{bullet}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            {section.groups?.map((group) => (
              <View key={group.title} style={styles.group}>
                <Text style={styles.groupTitle}>{group.title}</Text>
                <View style={styles.bulletList}>
                  {group.bullets.map((bullet, bulletIndex) => (
                    <View key={bulletIndex} style={styles.bulletRow}>
                      <View style={styles.bullet} />
                      <Text style={styles.bulletText}>{bullet}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>
        ))}

        {notice ? (
          <View style={styles.notice}>
            <Text style={styles.noticeTitle}>تنبيه</Text>
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}

        <View style={styles.footer}>
          <Text style={styles.footerText}>© 2026 واسو لتبادل خدمات إعادة التدوير</Text>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push(otherDocument.route)}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Text style={styles.footerLink}>{otherDocument.label}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F6F8F6",
  },
  header: {
    minHeight: 56,
    paddingHorizontal: theme.spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.colors.canvas.primary,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border.light,
  },
  backButton: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  backLabel: {
    color: theme.colors.emerald[700],
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    writingDirection: "rtl",
  },
  brand: {
    color: theme.colors.forest[500],
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.bold,
  },
  scroll: {
    flex: 1,
  },
  content: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing["4xl"],
    gap: theme.spacing.md,
  },
  hero: {
    padding: theme.spacing.xl,
    marginBottom: theme.spacing.xs,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
  },
  badge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: theme.spacing.md,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.emerald[50],
  },
  badgeText: {
    color: theme.colors.emerald[700],
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    writingDirection: "rtl",
  },
  title: {
    color: theme.colors.forest[500],
    fontSize: theme.typography.fontSize["3xl"].size,
    lineHeight: 34,
    fontFamily: theme.typography.fontFamily.bold,
    textAlign: "right",
    writingDirection: "rtl",
  },
  description: {
    marginTop: theme.spacing.sm,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.md.size,
    lineHeight: 27,
    fontFamily: theme.typography.fontFamily.regular,
    textAlign: "right",
    writingDirection: "rtl",
  },
  dates: {
    marginTop: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
    gap: theme.spacing.xs,
  },
  dateText: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.sm.size,
    lineHeight: 22,
    fontFamily: theme.typography.fontFamily.regular,
    textAlign: "right",
    writingDirection: "rtl",
  },
  dateValue: {
    color: theme.colors.text.primary,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  section: {
    padding: theme.spacing.xl,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  sectionNumber: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.emerald[50],
  },
  sectionNumberText: {
    color: theme.colors.emerald[700],
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.bold,
  },
  sectionTitle: {
    flex: 1,
    color: theme.colors.forest[500],
    fontSize: theme.typography.fontSize.lg.size,
    lineHeight: 26,
    fontFamily: theme.typography.fontFamily.bold,
    textAlign: "right",
    writingDirection: "rtl",
  },
  paragraph: {
    marginTop: theme.spacing.sm,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.md.size,
    lineHeight: 27,
    fontFamily: theme.typography.fontFamily.regular,
    textAlign: "right",
    writingDirection: "rtl",
  },
  bulletList: {
    marginTop: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing.sm,
  },
  bullet: {
    width: 6,
    height: 6,
    marginTop: 9,
    borderRadius: 3,
    backgroundColor: theme.colors.emerald[500],
  },
  bulletText: {
    flex: 1,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.md.size,
    lineHeight: 25,
    fontFamily: theme.typography.fontFamily.regular,
    textAlign: "right",
    writingDirection: "rtl",
  },
  group: {
    marginTop: theme.spacing.md,
  },
  groupTitle: {
    marginBottom: theme.spacing.xs,
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSize.md.size,
    fontFamily: theme.typography.fontFamily.bold,
    textAlign: "right",
    writingDirection: "rtl",
  },
  notice: {
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: theme.radius.md,
    backgroundColor: "#FFFBEB",
  },
  noticeTitle: {
    marginBottom: theme.spacing.xs,
    color: "#92400E",
    fontSize: theme.typography.fontSize.md.size,
    fontFamily: theme.typography.fontFamily.bold,
    textAlign: "right",
    writingDirection: "rtl",
  },
  noticeText: {
    color: "#78350F",
    fontSize: theme.typography.fontSize.sm.size,
    lineHeight: 24,
    fontFamily: theme.typography.fontFamily.regular,
    textAlign: "right",
    writingDirection: "rtl",
  },
  footer: {
    alignItems: "center",
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.lg,
  },
  footerText: {
    color: theme.colors.text.tertiary,
    fontSize: theme.typography.fontSize.xs.size,
    fontFamily: theme.typography.fontFamily.regular,
    textAlign: "center",
    writingDirection: "rtl",
  },
  footerLink: {
    color: theme.colors.emerald[700],
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    textAlign: "center",
    writingDirection: "rtl",
  },
  pressed: {
    opacity: 0.65,
  },
});
