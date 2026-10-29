import { loadItem, saveItem } from './storage';

const RECENT_EVENTS_KEY = '@pulseiq/recent_events';
const RECENT_SENTIMENT_KEY = '@pulseiq/recent_sentiment';
const MAX_RECENT = 20;

type RecentEvent = { eventId: string; viewedAt: number };
type RecentSentiment = { ticker: string; viewedAt: number };

export const getRecentEventIds = () =>
  loadItem<RecentEvent[]>(RECENT_EVENTS_KEY).then(items => items ?? []);

export const addRecentEvent = async (eventId: string) => {
  const items = (await loadItem<RecentEvent[]>(RECENT_EVENTS_KEY)) ?? [];
  const filtered = items.filter(i => i.eventId !== eventId);
  const updated = [{ eventId, viewedAt: Date.now() }, ...filtered].slice(0, MAX_RECENT);
  await saveItem(RECENT_EVENTS_KEY, updated);
};

export const getRecentSentimentTickers = () =>
  loadItem<RecentSentiment[]>(RECENT_SENTIMENT_KEY).then(items => items ?? []);

export const addRecentSentiment = async (ticker: string) => {
  const items = (await loadItem<RecentSentiment[]>(RECENT_SENTIMENT_KEY)) ?? [];
  const filtered = items.filter(i => i.ticker !== ticker);
  const updated = [{ ticker, viewedAt: Date.now() }, ...filtered].slice(0, MAX_RECENT);
  await saveItem(RECENT_SENTIMENT_KEY, updated);
};

export const clearRecentViews = async () => {
  await saveItem(RECENT_EVENTS_KEY, []);
  await saveItem(RECENT_SENTIMENT_KEY, []);
};
