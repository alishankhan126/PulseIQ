import React, { useMemo } from 'react';
import { RefreshControl, StyleProp, View, ViewStyle } from 'react-native';
import { FlashList, ListRenderItem } from '@shopify/flash-list';

type AppScrollListProps = {
  children?: React.ReactNode;
  data?: Array<{ id?: string; key?: string } | unknown>;
  horizontal?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  showsVerticalScrollIndicator?: boolean;
  showsHorizontalScrollIndicator?: boolean;
  keyboardShouldPersistTaps?: 'never' | 'always' | 'handled';
  refreshing?: boolean;
  onRefresh?: () => void;
  testID?: string;
};

/**
 * FlashList wrapper. When only `children` are provided it wraps them as a
 * single virtualized item so every former ScrollView path gets FlashList
 * windowing without rewriting call sites into data/renderItem form.
 */
export const AppScrollList = ({
  children,
  data,
  horizontal,
  contentContainerStyle,
  style,
  showsVerticalScrollIndicator,
  showsHorizontalScrollIndicator,
  keyboardShouldPersistTaps,
  refreshing,
  onRefresh,
  testID,
}: AppScrollListProps) => {
  const single = useMemo(() => [{ id: 'content' }], []);
  const listData = (data?.length ? data : children ? single : []) as Array<Record<string, unknown>>;

  const renderItem: ListRenderItem<Record<string, unknown>> = ({ item }) => {
    if (item?.id === 'content') {
      return <View style={horizontal ? undefined : { flexGrow: 1 }}>{children}</View>;
    }
    return <View>{item as unknown as React.ReactNode}</View>;
  };

  return (
    <FlashList
      testID={testID}
      data={listData}
      horizontal={horizontal}
      keyExtractor={(item, index) => String(item?.id ?? item?.key ?? index)}
      renderItem={renderItem}
      style={style}
      contentContainerStyle={contentContainerStyle}
      showsVerticalScrollIndicator={showsVerticalScrollIndicator}
      showsHorizontalScrollIndicator={showsHorizontalScrollIndicator}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} />
        ) : undefined
      }
    />
  );
};
