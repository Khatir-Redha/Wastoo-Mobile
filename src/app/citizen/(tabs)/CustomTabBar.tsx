import React from "react";
import { View, StyleSheet, Text, TouchableOpacity } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter, usePathname } from "expo-router";
import { theme } from "../../../theme/tokens";
import { usePendingRequestsSummary } from "@/hooks/usePendingRequestsSummary";

// Configuration keyed by route name
const TAB_CONFIG: Record<string, { label: string; icon: string; iconLib: "Feather" | "MaterialCommunityIcons" }> = {
  index: { label: "Accueil", icon: "storefront", iconLib: "MaterialCommunityIcons" },
  "my-posts": { label: "Annonces", icon: "package", iconLib: "Feather" },
  requests: { label: "Collectes", icon: "truck", iconLib: "MaterialCommunityIcons" },
  profile: { label: "Profil", icon: "account", iconLib: "MaterialCommunityIcons" },
};

export default function CustomTabBar() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { summary: pendingSummary } = usePendingRequestsSummary();
  const pendingCount = pendingSummary.total;

  // Determine focused tab from current pathname
  const getCurrentRouteName = (path: string): string => {
    if (path === '/citizen' || path === '/citizen/') return 'index';
    if (path.startsWith('/citizen/my-posts')) return 'my-posts';
    if (path.startsWith('/citizen/requests')) return 'requests';
    if (path.startsWith('/citizen/profile')) return 'profile';
    return 'index';
  };

  const focusedRoute = getCurrentRouteName(pathname);

  const openCreatePost = () => {
    router.push("/citizen/create-post");
  };

  return (
    <View
      style={[
        styles.tabBar,
        { paddingBottom: insets.bottom > 0 ? insets.bottom : 8 },
      ]}
    >
      <View style={styles.tabBarInner}>
        {/* Slot 0: Accueil */}
        <TabSlot
          routeName="index"
          isFocused={focusedRoute === "index"}
          showBadge={false}
        />
        {/* Slot 1: Annonces (My Posts) */}
        <TabSlot
          routeName="my-posts"
          isFocused={focusedRoute === "my-posts"}
          showBadge={pendingCount > 0}
          badgeCount={pendingCount}
        />
        {/* Slot 2: Plus button (center, elevated) - FAB floating above */}
        <View style={styles.fabSlot}>
          <View style={styles.fabWrapper}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Créer une annonce"
              onPress={openCreatePost}
              style={styles.plusButton}
            >
              <Feather name="plus" size={28} color={theme.colors.text.inverse} />
            </TouchableOpacity>
            <Text style={styles.fabLabel}>Créer</Text>
          </View>
        </View>
        {/* Slot 3: Collectes (Pickups) */}
        <TabSlot
          routeName="requests"
          isFocused={focusedRoute === "requests"}
          showBadge={false}
        />
        {/* Slot 4: Profil */}
        <TabSlot
          routeName="profile"
          isFocused={focusedRoute === "profile"}
          showBadge={false}
        />
      </View>
    </View>
  );
}

interface TabSlotProps {
  routeName: string;
  isFocused: boolean;
  showBadge?: boolean;
  badgeCount?: number;
}

function TabSlot({ routeName, isFocused, showBadge = false, badgeCount = 0 }: TabSlotProps) {
  const router = useRouter();
  const config = TAB_CONFIG[routeName];

  if (!config) return null;

  const color = isFocused ? theme.colors.primary : theme.colors['on-surface-variant'];
  const IconComponent = config.iconLib === "Feather" ? Feather : MaterialCommunityIcons;

  const handlePress = () => {
    if (isFocused) return;
    const path = routeName === "index" ? "/citizen" : `/citizen/${routeName}`;
    router.push(path as any);
  };

  const badgeStyle = showBadge
    ? [styles.badge, badgeCount > 9 ? styles.badgeLarge : {}]
    : [];

  const labelStyle = isFocused ? [styles.tabLabel, styles.tabLabelActive] : [styles.tabLabel];

  return (
    <View style={styles.tabSlot}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={config.label}
        accessibilityState={{ selected: isFocused }}
        onPress={handlePress}
        style={styles.tabButton}
      >
        <View style={styles.iconWrapper}>
          <IconComponent name={config.icon as any} size={22} color={color} />
          {showBadge && (
            <View style={badgeStyle}>
              <Text style={styles.badgeText}>
                {badgeCount > 9 ? "9+" : badgeCount}
              </Text>
            </View>
          )}
        </View>
        <Text style={labelStyle}>
          {config.label}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    width: '100%',
    backgroundColor: 'transparent',
  },
  
  tabBarInner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingTop: 16,
    paddingBottom: 16,
    minHeight: 72,
    maxHeight: 72,
    backgroundColor: theme.colors.canvas.primary,
    borderRadius: theme.radius['2xl'],
    ...theme.shadows.lg,
    elevation: 8,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    width: '90%',
    alignSelf: 'center',
  },
  
  tabSlot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  
  fabSlot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
    marginTop: -18,
  },
  
  fabWrapper: {
    alignItems: "center",
    gap: 4,
  },
  
  plusButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
    ...theme.shadows.lg,
    elevation: 10,
    zIndex: 1,
  },
  
  fabLabel: {
    fontSize: 9,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.text.inverse,
    marginTop: 4,
  },
  
  tabButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 40,
    paddingHorizontal: 8,
  },
  
  iconWrapper: {
    position: "relative",
    marginBottom: 4,
  },
  
  badge: {
    position: "absolute",
    top: -6,
    right: -6,
    minWidth: 20,
    height: 20,
    backgroundColor: theme.colors.error,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: theme.colors.canvas.primary,
  },
  
  badgeLarge: {
    minWidth: 24,
    paddingHorizontal: 6,
  },
  
  badgeText: {
    color: theme.colors.text.inverse,
    fontSize: 10,
    fontFamily: theme.typography.fontFamily.bold,
    lineHeight: 12,
  },
  
  tabLabel: {
    fontSize: 10,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors['on-surface-variant'],
    textAlign: "center",
  },
  
  tabLabelActive: {
    color: theme.colors.primary,
    fontFamily: theme.typography.fontFamily.bold,
  },
  
  tabBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.background,
  },
  
  tabBarContainerFull: {
    width: '100%',
    backgroundColor: theme.colors.background,
  },
});