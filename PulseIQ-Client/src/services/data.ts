import { api } from '@services/api';
import {
  AlertPreferences,
  FinancialEvent,
  MarketHistoryResponse,
  MarketIndex,
  MarketRange,
  SentimentData,
  User,
} from '@/types/index';
import { PAGINATION, SLOW_API_TIMEOUT } from '@config/constants';

export interface AuthResponse {
  token: string;
  user: User;
}

export interface UserResponse {
  user: User;
}

export interface WatchlistResponse {
  watchlist: string[];
}

export interface AlertPreferencesResponse {
  alertPreferences: AlertPreferences;
}

export interface EventsResponse {
  events: FinancialEvent[];
}

export interface SentimentResponse {
  sentiment: SentimentData[];
}

export interface ForgotPasswordResponse {
  message: string;
  resetCode?: string;
}

export interface ResetPasswordResponse {
  message: string;
}

export const authService = {
  login: (email: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { email, password }),

  signup: (name: string, email: string, password: string) =>
    api.post<AuthResponse>('/auth/signup', { name, email, password }),

  refreshToken: (token: string) => api.post<AuthResponse>('/auth/refresh', { token }),

  requestResetPassword: (email: string) =>
    api.post<ForgotPasswordResponse>('/auth/forgot-password', { email }),

  resetPassword: (email: string, code: string, password: string) =>
    api.post<ResetPasswordResponse>('/auth/reset-password', { email, code, password }),
};

export const userService = {
  getProfile: () => api.get<UserResponse>('/me'),

  updateProfile: (patch: { name?: string; avatar?: string | null }) =>
    api.patch<UserResponse>('/me', patch),

  getWatchlist: () => api.get<WatchlistResponse>('/me/watchlist'),

  addToWatchlist: (ticker: string) =>
    api.post<WatchlistResponse>('/me/watchlist', { ticker }),

  removeFromWatchlist: (ticker: string) =>
    api.delete<WatchlistResponse>(`/me/watchlist/${encodeURIComponent(ticker)}`),

  getAlertPreferences: () => api.get<AlertPreferencesResponse>('/me/alert-preferences'),

  updateAlertPreferences: (preferences: Partial<AlertPreferences>) =>
    api.patch<AlertPreferencesResponse>('/me/alert-preferences', preferences),
};

export const eventService = {
  list: (page = PAGINATION.DEFAULT_PAGE, perPage = PAGINATION.DEFAULT_PER_PAGE) =>
    api.get<EventsResponse>(`/events?page=${page}&perPage=${perPage}`),
  get: (eventId: string) => api.get<FinancialEvent>(`/events/${eventId}`),
  search: (query: string) => api.get<EventsResponse>(`/events/search?q=${encodeURIComponent(query)}`),
};

export const marketService = {
  getMarketIndices: async () => {
    const response = await api.get<MarketIndex[]>('/market/indices', undefined, SLOW_API_TIMEOUT);
    return response;
  },
  getHistory: (symbol: string, range: MarketRange = '5d') =>
    api.get<MarketHistoryResponse>(`/market/history/${encodeURIComponent(symbol)}?range=${range}`),
};

export const sentimentService = {
  list: () => api.get<SentimentResponse>('/sentiment', undefined, SLOW_API_TIMEOUT),
  get: (ticker: string) =>
    api.get<SentimentData>(`/sentiment/${encodeURIComponent(ticker)}`, undefined, SLOW_API_TIMEOUT),
};
