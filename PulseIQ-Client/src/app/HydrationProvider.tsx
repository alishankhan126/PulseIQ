import React, { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@features/auth/store/useAuthStore';
import { useGlobalStore } from '@store/useGlobalStore';
import { loadItem } from '@utils/storage';
import { STORAGE_KEYS } from '@config/constants';

export const HydrationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const restoreAuth = useAuthStore(state => state.restoreAuth);
  const setHydrated = useAuthStore(state => state.setHydrated);
  const hydrateGlobal = useGlobalStore(state => state.hydrate);

  useEffect(() => {
    const load = async () => {
      await restoreAuth();
      setHydrated();
      const storedTheme = await loadItem<'light' | 'dark' | null>(STORAGE_KEYS.THEME);
      hydrateGlobal({
        hasCompletedOnboarding: Boolean(await loadItem<boolean>(STORAGE_KEYS.ONBOARDING_COMPLETED)),
        themeOverride: storedTheme ?? null,
      });
      setReady(true);
    };

    load();
  }, [hydrateGlobal, restoreAuth, setHydrated]);

  if (!ready) {
    return (
      <SafeAreaView className="flex-1 bg-white dark:bg-zinc-950 items-center justify-center">
        <ActivityIndicator size="large" color="#6366F1" />
      </SafeAreaView>
    );
  }

  return <>{children}</>;
};