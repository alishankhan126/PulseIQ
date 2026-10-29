import { useContext, useMemo } from 'react';
import { Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Native iOS tab navigator does not set BottomTabBarHeightContext (see IOSTabNavigator). */
export const TAB_BAR_HEIGHT_FALLBACK = Platform.select({ ios: 49, android: 60, default: 56 }) ?? 56;

const DEFAULT_EXTRA = 16;

function isInsideTabNavigator(navigation: ReturnType<typeof useNavigation>): boolean {
  let nav: any = navigation;
  while (nav) {
    const state = nav.getState?.();
    if (state?.type === 'tab') return true;
    nav = nav.getParent?.();
  }
  return false;
}

/**
 * Bottom padding so scrollable / list content clears the tab bar.
 * Returns 0 on auth and other screens outside the main tab navigator.
 */
export function useTabBarContentPadding(extra = DEFAULT_EXTRA): number {
  const insets = useSafeAreaInsets();
  const contextHeight = useContext(BottomTabBarHeightContext);
  const navigation = useNavigation();

  const tabBarHeight = useMemo(() => {
    if (contextHeight !== undefined) return contextHeight;
    if (isInsideTabNavigator(navigation)) return TAB_BAR_HEIGHT_FALLBACK;
    return 0;
  }, [contextHeight, navigation]);

  return tabBarHeight + Math.max(insets.bottom, 12) + extra;
}

export function useTabBarContentPaddingStyle(extra = DEFAULT_EXTRA) {
  const paddingBottom = useTabBarContentPadding(extra);
  return useMemo(() => ({ paddingBottom }), [paddingBottom]);
}
