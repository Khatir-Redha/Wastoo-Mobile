import React from 'react';
import {
  View,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../../theme/tokens';

interface ScreenContainerProps {
  children: React.ReactNode;
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;
  scrollEnabled?: boolean;
  backgroundColor?: string;
}

/**
 * ScreenContainer provides consistent layout for all screens:
 * - SafeAreaView wrapper respecting status bar and bottom tab bar insets
 * - Consistent horizontal padding (theme.layout.screenPadding)
 * - Consistent background color
 * - Support for scrollable and non-scrollable layouts
 */
export function ScreenContainer({
  children,
  style,
  contentContainerStyle,
  scrollEnabled = true,
  backgroundColor = theme.colors.background,
}: ScreenContainerProps) {
  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor },
        style,
      ]}
    >
      <View style={[styles.content, contentContainerStyle]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.layout.screenPadding,
  },
});
