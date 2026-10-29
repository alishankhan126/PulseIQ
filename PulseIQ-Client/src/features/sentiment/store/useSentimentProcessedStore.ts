import { create } from 'zustand';

type SentimentProcessedState = {
  processedTickers: Record<string, true>;
  isProcessed: (ticker: string) => boolean;
  markProcessed: (ticker: string) => void;
};

export const useSentimentProcessedStore = create<SentimentProcessedState>((set, get) => ({
  processedTickers: {},

  isProcessed: ticker => Boolean(get().processedTickers[ticker.toUpperCase()]),

  markProcessed: ticker =>
    set(state => ({
      processedTickers: { ...state.processedTickers, [ticker.toUpperCase()]: true },
    })),
}));
