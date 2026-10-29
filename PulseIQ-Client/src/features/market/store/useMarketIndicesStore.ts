import { create } from 'zustand';
import { MarketIndex } from '@/types/index';
import { CACHE_KEYS } from '@config/constants';
import { loadCachedData, saveCachedData } from '@services/cache';
import { marketService } from '@services/data';

export type MarketIndicesStoreState = {
  marketIndices: MarketIndex[];
  isLoading: boolean;
  error: string | null;
  loadMarketIndices: () => Promise<void>;
  refreshMarketIndices: () => Promise<void>;
};

const dedupeBySymbol = (rows: MarketIndex[]): MarketIndex[] => {
  const seen = new Set<string>();
  return rows.filter(row => {
    const key = String(row.symbol ?? '').toUpperCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const useMarketIndicesStore = create<MarketIndicesStoreState>(set => ({
  marketIndices: [],
  isLoading: false,
  error: null,

  loadMarketIndices: async () => {
    const cached = await loadCachedData<MarketIndex[]>(CACHE_KEYS.MARKET_INDICES);
    if (cached && cached.length > 0) {
      set({ marketIndices: dedupeBySymbol(cached), error: null });
    }

    set({ isLoading: true, error: null });

    try {
      const fresh = await marketService.getMarketIndices();
      set({ marketIndices: dedupeBySymbol(fresh), error: null });
      await saveCachedData(CACHE_KEYS.MARKET_INDICES, fresh);
    } catch (error) {
      const cachedFallback = await loadCachedData<MarketIndex[]>(CACHE_KEYS.MARKET_INDICES);
      if (cachedFallback && cachedFallback.length > 0) {
        set({ marketIndices: dedupeBySymbol(cachedFallback), error: 'Unable to refresh market indices. Showing cached data.' });
      } else {
        set({ marketIndices: [], error: String(error ?? 'Unable to load market indices') });
      }
    } finally {
      set({ isLoading: false });
    }
  },

  refreshMarketIndices: async () => {
    set({ isLoading: true, error: null });

    try {
      const fresh = await marketService.getMarketIndices();
      set({ marketIndices: dedupeBySymbol(fresh), error: null });
      await saveCachedData(CACHE_KEYS.MARKET_INDICES, fresh);
    } catch (error) {
      const cachedFallback = await loadCachedData<MarketIndex[]>(CACHE_KEYS.MARKET_INDICES);
      if (cachedFallback && cachedFallback.length > 0) {
        set({ marketIndices: dedupeBySymbol(cachedFallback), error: 'Unable to refresh market indices. Showing cached data.' });
      } else {
        set({ marketIndices: [], error: String(error ?? 'Unable to load market indices') });
      }
    } finally {
      set({ isLoading: false });
    }
  },
}));
