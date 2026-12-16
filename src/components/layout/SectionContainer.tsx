import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { theme } from '../../theme/tokens';

interface SectionContainerProps {
  children: React.ReactNode;
  title?: string;
  titleStyle?: TextStyle;
  style?: ViewStyle;
  paddingHorizontal?: number;
}

/**
 * SectionContainer provides a consistent section wrapper:
 * - Consistent horizontal padding (theme.layout.screenPadding by default)
 * - Consistent bottom margin (theme.layout.sectionGap)
 * - Optional title with consistent typography
 */
export function SectionContainer({
  children,
  title,
  titleStyle,
  style,
  paddingHorizontal = theme.layout.screenPadding,
}: SectionContainerProps) {
  return (
    <View
      style={[
        styles.section,
        { paddingHorizontal },
        style,
      ]}
    >
      {title && (
        <Text style={[styles.sectionTitle, titleStyle]}>
          {title}
        </Text>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: theme.layout.sectionGap,
  },
  sectionTitle: {
    fontSize: theme.typography.fontSize.lg.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.sm,
  },
});
