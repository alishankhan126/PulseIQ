import { create } from 'zustand';
import { SentimentData } from '@/types/index';
import { sentimentService } from '@services/data';
import { loadItem, saveItem } from '@utils/storage';
import { CACHE_KEYS } from '@config/constants';

const dedupeByTicker = (rows: SentimentData[]): SentimentData[] => {
  const seen = new Set<string>();
  return rows.filter(row => {
    const key = String(row.ticker ?? '').toUpperCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

interface SentimentState {
  sentiment: SentimentData[];
  isLoading: boolean;
  error: string | null;
  loadSentiment: () => Promise<void>;
  refreshSentiment: () => Promise<void>;
  getByTicker: (ticker: string) => SentimentData | undefined;
}

export const useSentimentStore = create<SentimentState>((set, get) => ({
  sentiment: [],
  isLoading: false,
  error: null,

  loadSentiment: async () => {
    if (get().sentiment.length > 0) {
      return;
    }
    await get().refreshSentiment();
  },

  refreshSentiment: async () => {
    set({ isLoading: true, error: null });

    try {
      const response = await sentimentService.list();
      const sentiment = dedupeByTicker(response.sentiment);
      set({ sentiment, error: null });
      await saveItem(CACHE_KEYS.SENTIMENT, sentiment);
    } catch (error) {
      const cached = await loadItem<SentimentData[]>(CACHE_KEYS.SENTIMENT);
      if (cached && cached.length > 0) {
        set({ sentiment: dedupeByTicker(cached), error: 'Unable to refresh sentiment. Showing cached data.' });
      } else {
        set({ sentiment: [], error: String(error ?? 'Unable to load sentiment') });
      }
    } finally {
      set({ isLoading: false });
    }
  },

  getByTicker: ticker => get().sentiment.find(item => item.ticker.toUpperCase() === ticker.toUpperCase()),
}));
