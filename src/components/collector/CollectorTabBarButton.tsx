import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../theme/tokens';

interface TabConfig {
  name: string;
  label: string;
  icon: string;
  iconLib: 'Feather' | 'MaterialCommunityIcons';
  href: string;
}

const TABS: TabConfig[] = [
  { name: 'map', label: 'Map', icon: 'map-marker-outline', iconLib: 'MaterialCommunityIcons', href: '/collector/map' },
  { name: 'requests', label: 'Requests', icon: 'clipboard-outline', iconLib: 'MaterialCommunityIcons', href: '/collector/requests' },
  { name: 'pickups', label: 'Pickups', icon: 'package-variant-closed', iconLib: 'MaterialCommunityIcons', href: '/collector/my-pickups' },
  { name: 'profile', label: 'Profile', icon: 'user', iconLib: 'Feather', href: '/collector/profile' },
];

export default function CollectorTabBarButton() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();

  const getCurrentRoute = (): string => {
    if (pathname.startsWith('/collector/map')) return 'map';
    if (pathname.startsWith('/collector/requests')) return 'requests';
    if (pathname.startsWith('/collector/my-pickups') || pathname.startsWith('/collector/pickup')) return 'pickups';
    if (pathname.startsWith('/collector/profile')) return 'profile';
    return 'map';
  };

  const currentRoute = getCurrentRoute();

  const handlePress = (href: string) => {
    if (pathname !== href) {
      router.push(href);
    }
  };

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={styles.tabBarInner}>
        {TABS.map((tab) => {
          const isFocused = currentRoute === tab.name;
          const IconComponent = tab.iconLib === 'Feather' ? Feather : MaterialCommunityIcons;
          const color = isFocused ? theme.colors.primary : theme.colors['on-surface-variant'];

          return (
            <TouchableOpacity
              key={tab.name}
              accessibilityRole="button"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: isFocused }}
              onPress={() => handlePress(tab.href)}
              style={styles.tabButton}
            >
              <IconComponent name={tab.icon as any} size={22} color={color} />
              <Text
                style={[
                  styles.tabLabel,
                  isFocused && styles.tabLabelFocused,
                ]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  tabBarInner: {
    width: '90%',
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.canvas.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius['2xl'],
    ...theme.shadows.lg,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  tabLabel: {
    fontSize: 10,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors['on-surface-variant'],
    marginTop: theme.spacing.xs,
  },
  tabLabelFocused: {
    color: theme.colors.primary,
    fontFamily: theme.typography.fontFamily.semiBold,
  },
});