import { create } from 'zustand';
import { User, AlertPreferences } from '@/types/index';
import { api } from '@services/api';
import { authService, userService } from '@services/data';
import { removeItem } from '@utils/storage';
import { secureSaveItem, secureLoadItem, secureRemoveItem } from '@utils/secureStorage';
import { STORAGE_KEYS, CACHE_KEYS, TOKEN_REFRESH_BUFFER } from '@config/constants';

let tokenRefreshTimer: ReturnType<typeof setTimeout> | null = null;

function decodeTokenPayload(token: string): Record<string, unknown> | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = (globalThis as any).atob(base64);
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function getTokenExpiry(token: string): number | null {
  const payload = decodeTokenPayload(token);
  if (!payload || typeof payload.exp !== 'number') return null;
  return payload.exp * 1000;
}

function isTokenExpired(token: string): boolean {
  const exp = getTokenExpiry(token);
  if (!exp) return false;
  return Date.now() >= exp;
}

function scheduleTokenRefresh(token: string, onRefresh: () => Promise<string | null>) {
  if (tokenRefreshTimer) clearTimeout(tokenRefreshTimer);
  const exp = getTokenExpiry(token);
  if (!exp) return;
  const delay = Math.max(0, exp - Date.now() - TOKEN_REFRESH_BUFFER);
  if (delay <= 0) {
    onRefresh();
    return;
  }
  tokenRefreshTimer = setTimeout(() => {
    onRefresh();
  }, delay);
}

function clearTokenRefreshTimer() {
  if (tokenRefreshTimer) {
    clearTimeout(tokenRefreshTimer);
    tokenRefreshTimer = null;
  }
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  isLoading: boolean;
  error: string | null;
  biometricAvailable: boolean;
  biometricEnabled: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setHydrated: () => void;
  hydrate: (user: User | null, token: string | null) => void;
  restoreAuth: () => Promise<void>;
  refreshToken: () => Promise<string | null>;
  addToWatchlist: (ticker: string) => Promise<void>;
  removeFromWatchlist: (ticker: string) => Promise<void>;
  updateAlertPreferences: (prefs: Partial<AlertPreferences>) => Promise<void>;
  updateProfile: (patch: { name?: string }) => Promise<void>;
  setBiometricEnabled: (enabled: boolean) => Promise<void>;
  setBiometricAvailable: (available: boolean) => void;
}

const registerRefreshHandler = () => {
  api.setRefreshTokenHandler(async () => {
    const { refreshToken } = useAuthStore.getState();
    return refreshToken();
  });
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isHydrated: false,
  isLoading: false,
  error: null,
  biometricAvailable: false,
  biometricEnabled: false,

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.login(email, password);
      api.setAuthToken(response.token);
      await secureSaveItem(STORAGE_KEYS.AUTH_TOKEN, response.token);
      await secureSaveItem(STORAGE_KEYS.USER, response.user);
      set({ user: response.user, token: response.token, isAuthenticated: true });
      registerRefreshHandler();
      scheduleTokenRefresh(response.token, () => get().refreshToken());
    } catch (error) {
      set({ error: String(error ?? 'Login failed') });
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  signup: async (name, email, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.signup(name, email, password);
      api.setAuthToken(response.token);
      await secureSaveItem(STORAGE_KEYS.AUTH_TOKEN, response.token);
      await secureSaveItem(STORAGE_KEYS.USER, response.user);
      set({ user: response.user, token: response.token, isAuthenticated: true });
      registerRefreshHandler();
      scheduleTokenRefresh(response.token, () => get().refreshToken());
    } catch (error) {
      set({ error: String(error ?? 'Signup failed') });
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  logout: async () => {
    clearTokenRefreshTimer();
    api.clearRefreshTokenHandler();
    api.clearAuthToken();
    await secureRemoveItem(STORAGE_KEYS.AUTH_TOKEN);
    await secureRemoveItem(STORAGE_KEYS.USER);
    await removeItem(CACHE_KEYS.EVENTS);
    await removeItem(CACHE_KEYS.SENTIMENT);
    set({ user: null, token: null, isAuthenticated: false });
  },

  setHydrated: () => set({ isHydrated: true }),

  hydrate: (user, token) => {
    if (token) {
      api.setAuthToken(token);
    }
    set({ user, token, isAuthenticated: Boolean(user && token) });
  },

  restoreAuth: async () => {
    set({ isLoading: true, error: null });
    try {
      const token = await secureLoadItem<string>(STORAGE_KEYS.AUTH_TOKEN);
      const user = await secureLoadItem<User>(STORAGE_KEYS.USER);
      const biometricEnabled = await secureLoadItem<boolean>(STORAGE_KEYS.BIOMETRIC_ENABLED);
      set({ biometricEnabled: Boolean(biometricEnabled) });
      if (token && user) {
        if (isTokenExpired(token)) {
          const newToken = await authService.refreshToken(token).then(r => r.token).catch(() => null);
          if (newToken) {
            api.setAuthToken(newToken);
            await secureSaveItem(STORAGE_KEYS.AUTH_TOKEN, newToken);
            set({ user, token: newToken, isAuthenticated: true });
            registerRefreshHandler();
            scheduleTokenRefresh(newToken, () => get().refreshToken());
            set({ isLoading: false });
            return;
          }
          await secureRemoveItem(STORAGE_KEYS.AUTH_TOKEN);
          await secureRemoveItem(STORAGE_KEYS.USER);
          set({ user: null, token: null, isAuthenticated: false });
          set({ isLoading: false });
          return;
        }
        api.setAuthToken(token);
        set({ user, token, isAuthenticated: true });
        registerRefreshHandler();
        scheduleTokenRefresh(token, () => get().refreshToken());
      }
    } catch {
      // ignore restore failure and continue without auth
    } finally {
      set({ isLoading: false });
    }
  },

  refreshToken: async () => {
    const { token } = get();
    if (!token) return null;
    try {
      const response = await authService.refreshToken(token);
      api.setAuthToken(response.token);
      await secureSaveItem(STORAGE_KEYS.AUTH_TOKEN, response.token);
      await secureSaveItem(STORAGE_KEYS.USER, response.user);
      set({ user: response.user, token: response.token });
      scheduleTokenRefresh(response.token, () => get().refreshToken());
      return response.token;
    } catch {
      api.clearAuthToken();
      await secureRemoveItem(STORAGE_KEYS.AUTH_TOKEN);
      await secureRemoveItem(STORAGE_KEYS.USER);
      clearTokenRefreshTimer();
      set({ user: null, token: null, isAuthenticated: false });
      return null;
    }
  },

  addToWatchlist: async (ticker: string) => {
    const { user, token } = get();
    if (!user || !token) return;

    const normalized = ticker.trim().toUpperCase();
    const previous = user.watchlist;
    if (previous.includes(normalized)) return;

    const optimistic: User = { ...user, watchlist: [...previous, normalized] };
    set({ user: optimistic });
    await secureSaveItem(STORAGE_KEYS.USER, optimistic);

    try {
      const { watchlist } = await userService.addToWatchlist(normalized);
      const synced: User = { ...user, watchlist };
      set({ user: synced });
      await secureSaveItem(STORAGE_KEYS.USER, synced);
    } catch (error) {
      const rolledBack: User = { ...user, watchlist: previous };
      set({ user: rolledBack });
      await secureSaveItem(STORAGE_KEYS.USER, rolledBack);
      throw error;
    }
  },

  removeFromWatchlist: async (ticker: string) => {
    const { user, token } = get();
    if (!user || !token) return;

    const normalized = ticker.trim().toUpperCase();
    const previous = user.watchlist;
    const next = previous.filter(t => t !== normalized);
    if (next.length === previous.length) return;

    const optimistic: User = { ...user, watchlist: next };
    set({ user: optimistic });
    await secureSaveItem(STORAGE_KEYS.USER, optimistic);

    try {
      const { watchlist } = await userService.removeFromWatchlist(normalized);
      const synced: User = { ...user, watchlist };
      set({ user: synced });
      await secureSaveItem(STORAGE_KEYS.USER, synced);
    } catch (error) {
      const rolledBack: User = { ...user, watchlist: previous };
      set({ user: rolledBack });
      await secureSaveItem(STORAGE_KEYS.USER, rolledBack);
      throw error;
    }
  },

  updateAlertPreferences: async (prefs: Partial<AlertPreferences>) => {
    const { user, token } = get();
    if (!user || !token) return;

    const previous = user.alertPreferences;
    const optimistic: User = { ...user, alertPreferences: { ...previous, ...prefs } };
    set({ user: optimistic });
    await secureSaveItem(STORAGE_KEYS.USER, optimistic);

    try {
      const { alertPreferences } = await userService.updateAlertPreferences(prefs);
      const synced: User = { ...user, alertPreferences: { ...previous, ...alertPreferences } };
      set({ user: synced });
      await secureSaveItem(STORAGE_KEYS.USER, synced);
    } catch (error) {
      const rolledBack: User = { ...user, alertPreferences: previous };
      set({ user: rolledBack });
      await secureSaveItem(STORAGE_KEYS.USER, rolledBack);
      throw error;
    }
  },

  updateProfile: async (patch: { name?: string }) => {
    const { user, token } = get();
    if (!user || !token) throw new Error('You must be signed in to update your profile');
    if (patch.name === undefined) throw new Error('Nothing to update');

    const previous: User = user;
    const optimistic: User = { ...user, ...(patch.name !== undefined ? { name: patch.name.trim() } : {}) };
    set({ user: optimistic });
    await secureSaveItem(STORAGE_KEYS.USER, optimistic);

    try {
      const response = await userService.updateProfile(patch);
      set({ user: response.user });
      await secureSaveItem(STORAGE_KEYS.USER, response.user);
    } catch (error) {
      set({ user: previous });
      await secureSaveItem(STORAGE_KEYS.USER, previous);
      throw error;
    }
  },

  setBiometricEnabled: async (enabled: boolean) => {
    await secureSaveItem(STORAGE_KEYS.BIOMETRIC_ENABLED, enabled);
    set({ biometricEnabled: enabled });
  },

  setBiometricAvailable: (available: boolean) => {
    set({ biometricAvailable: available });
  },

}));
