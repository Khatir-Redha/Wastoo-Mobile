import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { SvgXml } from 'react-native-svg';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { theme } from '../../theme/tokens';
import NotificationBell from '../NotificationBell';

const LOGO_SIZE = 30;
const LOGO_HEIGHT = (LOGO_SIZE * 194) / 200;

/**
 * Exact Wastoo logo SVG asset (mobile/assets/icons/Wastoo_app_logo.svg),
 * embedded inline so Metro can resolve it without an SVG transformer.
 * Original proportions preserved via viewBox="0 0 200 194".
 */
const WASTOO_LOGO_SVG = `<svg width="200" height="194" viewBox="0 0 200 194" fill="none" xmlns="http://www.w3.org/2000/svg"><rect width="200" height="194" rx="43" fill="#087F5B"/><path d="M58.3001 80.6036C59.5692 85.9713 65.0784 102.189 67.6743 109.627L76.0391 91.8384C80.7983 89.4978 82.8174 89.6539 87.8651 92.4626C91.9032 94.7096 96.4702 104.634 98.2489 109.315C96.9028 112.02 93.2877 119.395 89.5957 127.26C85.9037 135.124 81.8079 140.003 80.2214 141.459C74.9142 147.95 66.7609 148.533 63.3477 148.013C50.368 144.268 48.2047 136.466 43.157 126.635C38.1093 116.805 31.331 95.5834 28.4466 87.1572C26.1391 80.4163 27.1006 75.6103 27.8697 74.0499C31.331 64.313 40.1765 63.023 44.1665 63.5952C54.983 65.9358 56.7136 73.8938 58.3001 80.6036Z" fill="white" stroke="white"/><path d="M168.34 92.4626C164.994 103.448 157.139 120.758 153.629 128.04L136.755 128.976L127.381 116.025C129.016 112.228 132.862 103.541 135.169 99.1724C138.053 93.711 139.928 86.8452 146.707 80.7596C153.485 74.674 163.725 75.2982 167.763 78.1069C170.993 80.3539 170.647 84.5566 170.07 86.377L168.34 92.4626Z" fill="white" stroke="white"/><path d="M92 123.5C78.4 127.5 70.3333 115.167 68 108.5L75.5 92.5C89.1 82.5 96.8333 99 99 108.5L92 123.5Z" fill="#42D6B0"/><path d="M145.12 125.543C151.235 126.417 154.446 125.387 155.36 124.451C154.639 125.803 153.37 129.194 150.601 135.062C147.832 140.929 141.995 144.84 139.784 145.984C130.843 150.197 120.459 148.481 113.104 138.338C105.748 128.196 106.614 126.947 101.854 117.741C97.0951 108.535 97.0951 104.166 92.1917 96.9878C87.2882 89.8099 83.25 90.2781 81.231 90.122C79.6157 89.9972 77.0967 91.3183 76.0391 91.8385C76.6159 90.4341 78.1158 86.814 79.5003 84.8167C81.231 82.32 88.2476 71.3801 99.5469 71.8653C110.552 72.338 112.107 76.4592 116.276 81.5398C119.256 85.1706 126.035 100.577 128.968 107.911C131.804 113.424 139.005 124.669 145.12 125.543Z" fill="url(#paint0_linear_16_12)"/><path d="M167.619 64.0633C172.569 57.3362 173.58 48.7713 173.387 45.0264C172.33 44.9744 169.378 44.964 166.032 45.3385C162.686 45.713 158.869 47.0549 157.379 47.6791C153.341 49.2395 148.149 52.5163 145.265 59.3821C142.38 66.2478 142.236 74.8301 142.524 76.2344C142.755 77.3579 143.774 76.9106 144.255 76.5465C145.684 75.5937 146.557 75.1375 148.149 74.3619C153.786 71.9778 161.015 73.0372 167.619 64.0633Z" fill="url(#paint1_linear_16_12)"/><defs><linearGradient id="paint0_linear_16_12" x1="92" y1="75.5" x2="122" y2="74.5" gradientUnits="userSpaceOnUse"><stop stop-color="#FDFCFC"/><stop offset="1" stop-color="#42D6B0"/></linearGradient><linearGradient id="paint1_linear_16_12" x1="168" y1="56.5" x2="155" y2="49.5" gradientUnits="userSpaceOnUse"><stop stop-color="#42D6B0"/><stop offset="1" stop-color="white"/></linearGradient></defs></svg>`;

export type ScreenHeaderVariant = 'default' | 'citizen';

interface ScreenHeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  showBell?: boolean;
  showLogo?: boolean;
  /**
   * 'citizen' is the shared header used by the Citizen root tabs:
   * Wastoo logo on the left, notification bell with unread badge on the
   * right, compact 12dp gutters and no back affordance.
   */
  variant?: ScreenHeaderVariant;
  onBack?: () => void;
  onBellPress?: () => void;
  onLogoPress?: () => void;
  style?: any;
  backgroundColor?: string;
}

/**
 * ScreenHeader provides a consistent header across all screens:
 * - Consistent height (theme.layout.headerHeight = 56)
 * - Consistent horizontal padding (theme.layout.screenPadding by default,
 *   theme.layout.compactPadding for the citizen variant)
 * - Consistent title typography
 * - Optional back button, Wastoo logo, notification bell with unread badge
 * - Safe area top inset is owned by the surrounding SafeAreaView
 */
export default function ScreenHeader({
  title,
  subtitle,
  showBack = true,
  showBell = true,
  showLogo = false,
  variant = 'default',
  onBack,
  onBellPress,
  onLogoPress,
  style,
  backgroundColor = theme.colors.canvas.primary,
}: ScreenHeaderProps) {
  const router = useRouter();

  const isCitizen = variant === 'citizen';
  const renderLogo = isCitizen || showLogo;
  const renderBack = !isCitizen && showBack;
  const paddingHorizontal = renderLogo
    ? theme.layout.compactPadding
    : theme.layout.screenPadding;

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      router.back();
    }
  };

  const handleLogoPress = () => {
    if (onLogoPress) {
      onLogoPress();
    } else {
      router.push('/citizen' as any);
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingHorizontal,
          backgroundColor,
        },
        style,
      ]}
    >
      {renderLogo ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Wastoo"
          onPress={handleLogoPress}
          style={styles.logoButton}
        >
          <SvgXml xml={WASTOO_LOGO_SVG} width={LOGO_SIZE} height={LOGO_HEIGHT} />
        </TouchableOpacity>
      ) : renderBack && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={handleBack}
          style={styles.backButton}
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={22}
            color={theme.colors.text.primary}
          />
        </TouchableOpacity>
      )}

      <View style={styles.titleContainer}>
        {title ? (
          <Text style={styles.title} numberOfLines={1} ellipsizeMode="tail">
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1} ellipsizeMode="tail">
            {subtitle}
          </Text>
        ) : null}
      </View>

      <View style={styles.rightContainer}>
        {showBell ? <NotificationBell /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: theme.spacing.xs,
    height: theme.layout.headerHeight,
  },
  logoButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  titleContainer: {
    flex: 1,
    justifyContent: 'center',
    marginHorizontal: theme.spacing.sm,
  },
  title: {
    fontSize: theme.typography.fontSize['2xl'].size,
    lineHeight: theme.typography.fontSize['2xl'].lineHeight,
    fontFamily: theme.typography.fontFamily.bold,
    color: theme.colors.text.primary,
  },
  subtitle: {
    fontSize: theme.typography.fontSize.sm.size,
    lineHeight: theme.typography.fontSize.sm.lineHeight,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.secondary,
  },
  rightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
