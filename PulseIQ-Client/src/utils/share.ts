import { Share, Platform } from 'react-native';

type EventShare = {
  type: 'event';
  title: string;
  eventId: string;
  companyName?: string;
};

type SentimentShare = {
  type: 'sentiment';
  ticker: string;
  score?: number;
};

type Shareable = EventShare | SentimentShare;

const DEEP_LINK_BASE = Platform.OS === 'ios' ? 'https://pulseiq.app' : 'pulseiq://';

export const shareContent = async (data: Shareable) => {
  const { message, url } = buildContent(data);
  try {
    await Share.share({ message: `${message}\n\n${url}` });
  } catch {
    // user cancelled
  }
};

function buildContent(data: Shareable) {
  switch (data.type) {
    case 'event': {
      const url = `${DEEP_LINK_BASE}/events/${data.eventId}`;
      const tagline = data.companyName ? ` on ${data.companyName}` : '';
      return { message: `Check out this financial event${tagline}: ${data.title}`, url };
    }
    case 'sentiment': {
      const url = `${DEEP_LINK_BASE}/sentiment/${data.ticker}`;
      const scoreText = data.score !== undefined ? ` (Score: ${data.score}/100)` : '';
      return { message: `Sentiment analysis for $${data.ticker}${scoreText}`, url };
    }
  }
}
