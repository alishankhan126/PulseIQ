import { create } from 'zustand';
import { FinancialEvent } from '@/types/index';
import { eventService } from '@services/data';
import { loadItem, saveItem } from '@utils/storage';
import { CACHE_KEYS } from '@config/constants';

const dedupeById = (rows: FinancialEvent[]): FinancialEvent[] => {
  const seen = new Set<string>();
  return rows.filter(row => {
    const key = String(row.id ?? '');
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

interface EventsState {
  events: FinancialEvent[];
  isLoading: boolean;
  error: string | null;
  loadEvents: () => Promise<void>;
  refreshEvents: () => Promise<void>;
}

export const useEventsStore = create<EventsState>((set, get) => ({
  events: [],
  isLoading: false,
  error: null,

  loadEvents: async () => {
    if (get().events.length > 0) {
      return;
    }
    await get().refreshEvents();
  },

  refreshEvents: async () => {
    set({ isLoading: true, error: null });

    try {
      const response = await eventService.list();
      const events = dedupeById(response.events);
      set({ events, error: null });
      await saveItem(CACHE_KEYS.EVENTS, events);
    } catch (error) {
      const cachedEvents = await loadItem<FinancialEvent[]>(CACHE_KEYS.EVENTS);
      if (cachedEvents && cachedEvents.length > 0) {
        set({ events: dedupeById(cachedEvents), error: 'Unable to refresh events. Showing cached data.' });
      } else {
        set({ events: [], error: String(error ?? 'Unable to load events') });
      }
    } finally {
      set({ isLoading: false });
    }
  },
}));
