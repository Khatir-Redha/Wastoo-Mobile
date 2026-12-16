import React from 'react';
import {
  ScrollView,
  RefreshControl,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { theme } from '../../theme/tokens';

interface ListContainerProps {
  children: React.ReactNode;
  style?: ViewStyle;
  contentContainerStyle?: any;
  refreshControl?: any;
  showsVerticalScrollIndicator?: boolean;
  showsHorizontalScrollIndicator?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
  tintColor?: string;
}

/**
 * ListContainer provides a consistent scrollable list:
 * - Consistent content padding (screenPadding horizontal, tabBarBottom bottom)
 * - Supports pull-to-refresh
 * - Supports both vertical and horizontal scrolling
 */
export function ListContainer({
  children,
  style,
  contentContainerStyle,
  refreshControl,
  showsVerticalScrollIndicator = true,
  showsHorizontalScrollIndicator = false,
  onRefresh,
  refreshing,
  tintColor = theme.colors.emerald[500],
}: ListContainerProps) {
  return (
    <ScrollView
      style={[styles.container, style]}
      contentContainerStyle={[
        styles.contentContainer,
        contentContainerStyle,
      ]}
      refreshControl={
        refreshControl || (onRefresh ? (
          <RefreshControl
            refreshing={refreshing ?? false}
            onRefresh={onRefresh}
            tintColor={tintColor}
          />
        ) : undefined)
      }
      showsVerticalScrollIndicator={showsVerticalScrollIndicator}
      showsHorizontalScrollIndicator={showsHorizontalScrollIndicator}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  contentContainer: {
    paddingHorizontal: theme.layout.screenPadding,
    paddingBottom: theme.layout.tabBarBottom,
  },
});
