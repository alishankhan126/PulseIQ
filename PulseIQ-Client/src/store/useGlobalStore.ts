import { create } from 'zustand';
import { Appearance } from 'react-native';

import { STORAGE_KEYS } from '@config/constants';
import { saveItem } from '@utils/storage';

type ThemeChoice = 'light' | 'dark' | null; // null = follow system

interface GlobalState {
  hasCompletedOnboarding: boolean;
  isLoading: boolean;
  themeOverride: ThemeChoice;
  completeOnboarding: () => void;
  setIsLoading: (loading: boolean) => void;
  setThemeOverride: (theme: ThemeChoice) => void;
  hydrate: (state: Partial<Pick<GlobalState, 'hasCompletedOnboarding' | 'themeOverride'>>) => void;
}

export const useGlobalStore = create<GlobalState>(set => ({
  hasCompletedOnboarding: false,
  isLoading: false,
  themeOverride: null,
  completeOnboarding: () => {
    set({ hasCompletedOnboarding: true });
    // Persist so HydrationProvider sees it on the next launch (was state-only,
    // which made onboarding reappear every launch).
    void saveItem(STORAGE_KEYS.ONBOARDING_COMPLETED, true);
  },
  setIsLoading: loading => set({ isLoading: loading }),
  setThemeOverride: theme => {
    // Appearance.setColorScheme ('unspecified' = follow system) is what every
    // useColorScheme() consumer — including NativeWind's dark: classes — actually
    // reads, so the override has to be applied there too, not just held in the store.
    Appearance.setColorScheme(theme ?? 'unspecified');
    void saveItem(STORAGE_KEYS.THEME, theme);
    set({ themeOverride: theme });
  },
  hydrate: state => set(state),
}));
