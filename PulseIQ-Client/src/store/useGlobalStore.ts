import { create } from 'zustand';

import { STORAGE_KEYS } from '@config/constants';
import { saveItem } from '@utils/storage';

interface GlobalState {
  hasCompletedOnboarding: boolean;
  isLoading: boolean;
  themeOverride: 'light' | 'dark' | null;
  completeOnboarding: () => void;
  setIsLoading: (loading: boolean) => void;
  setThemeOverride: (theme: 'light' | 'dark' | null) => void;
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
  setThemeOverride: theme => set({ themeOverride: theme }),
  hydrate: state => set(state),
}));
