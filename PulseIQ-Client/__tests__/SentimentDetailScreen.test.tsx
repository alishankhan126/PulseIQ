import React from 'react';
import TestRenderer from 'react-test-renderer';

const mockUseSentimentStore = jest.fn();
const mockUseSentimentProcessedStore = jest.fn();
const mockSentimentGet = jest.fn();

jest.mock('@services/data', () => ({
  authService: { login: jest.fn(), signup: jest.fn(), refreshToken: jest.fn() },
  userService: { getProfile: jest.fn(), updateProfile: jest.fn() },
  eventService: { list: jest.fn(), get: jest.fn(), search: jest.fn() },
  marketService: { getMarketIndices: jest.fn() },
  sentimentService: {
    list: jest.fn(),
    get: (ticker: string) => mockSentimentGet(ticker),
  },
}));

jest.mock('@features/sentiment/store/useSentimentStore', () => ({
  useSentimentStore: (selector: any) => mockUseSentimentStore(selector),
}));

jest.mock('@features/sentiment/store/useSentimentProcessedStore', () => ({
  useSentimentProcessedStore: (selector: any) => mockUseSentimentProcessedStore(selector),
}));

jest.mock('@features/sentiment/components', () => ({
  SentimentAIProcessing: ({ ticker, company, onSuccessStart, onComplete }: any) => null,
  SentimentDetailContent: ({ data }: any) => null,
}));

jest.mock('@navigation/types', () => ({}), { virtual: true });

jest.mock('@components/Skeleton/Skeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonEventDetail: () => null,
  SkeletonDashboardHeader: () => null,
  SkeletonMarketCard: () => null,
  SkeletonSentimentRow: () => null,
}));

jest.mock('@components/Button', () => ({
  Button: ({ title, onPress, variant }: any) => null,
}));

jest.mock('@theme/animation', () => ({
  AI_EXIT_MS: 300,
  EASE_OUT: { duration: 300 },
}));

const { SentimentDetailScreen } = require('../src/features/sentiment/screens/SentimentDetailScreen');

const mockData = {
  ticker: 'MSFT',
  company: 'Microsoft Corp.',
  score: 78,
  level: 'bullish',
  summary: 'Strong AI growth',
  headlines: ['Headline 1'],
  sourceBreakdown: { positive: 10, negative: 3, neutral: 7 },
};

describe('SentimentDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSentimentGet.mockImplementation((ticker: string) =>
      Promise.reject(new Error(`Sentiment data not found for ticker: ${ticker}`)),
    );
    mockUseSentimentStore.mockImplementation((selector: any) =>
      selector({
        sentiment: [mockData],
        isLoading: false,
        error: null,
        loadSentiment: jest.fn(),
        getByTicker: (t: string) => (t === mockData.ticker ? mockData : undefined),
      }),
    );
    mockUseSentimentProcessedStore.mockImplementation((selector: any) =>
      selector({
        processedTickers: [],
        isProcessed: () => false,
        markProcessed: jest.fn(),
      }),
    );
  });

  it('renders without crashing', () => {
    let tree: any = null;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <SentimentDetailScreen
          navigation={{ navigate: jest.fn(), setOptions: jest.fn(), goBack: jest.fn() } as any}
          route={{ params: { ticker: 'MSFT' } } as any}
        />,
      );
    });
    expect(tree).toBeDefined();
  });

  it('shows no-data state when ticker not found', async () => {
    mockUseSentimentStore.mockImplementation((selector: any) =>
      selector({
        sentiment: [],
        isLoading: false,
        error: null,
        loadSentiment: jest.fn(),
        getByTicker: () => undefined,
      }),
    );

    let tree: any = null;
    await TestRenderer.act(async () => {
      tree = TestRenderer.create(
        <SentimentDetailScreen
          navigation={{ navigate: jest.fn(), setOptions: jest.fn(), goBack: jest.fn() } as any}
          route={{ params: { ticker: 'UNKNOWN' } } as any}
        />,
      );
      await Promise.resolve();
    });

    expect(mockSentimentGet).toHaveBeenCalledWith('UNKNOWN');
    const textNodes = tree.root.findAll((node: any) => node.type === 'Text');
    const renderedText = textNodes.map((n: any) => String(n.props.children)).join(' ');
    expect(renderedText).toContain('Sentiment data not found for ticker: UNKNOWN');
  });

  it('shows content directly when already processed', () => {
    mockUseSentimentProcessedStore.mockImplementation((selector: any) =>
      selector({
        processedTickers: ['MSFT'],
        isProcessed: () => true,
        markProcessed: jest.fn(),
      }),
    );

    let tree: any = null;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <SentimentDetailScreen
          navigation={{ navigate: jest.fn(), setOptions: jest.fn(), goBack: jest.fn() } as any}
          route={{ params: { ticker: 'MSFT' } } as any}
        />,
      );
    });
    expect(tree).toBeDefined();
  });

  it('calls loadSentiment on mount', () => {
    const loadSentiment = jest.fn();
    mockUseSentimentStore.mockImplementation((selector: any) =>
      selector({
        sentiment: [mockData],
        isLoading: false,
        error: null,
        loadSentiment,
        getByTicker: () => mockData,
      }),
    );

    TestRenderer.act(() => {
      TestRenderer.create(
        <SentimentDetailScreen
          navigation={{ navigate: jest.fn(), setOptions: jest.fn(), goBack: jest.fn() } as any}
          route={{ params: { ticker: 'MSFT' } } as any}
        />,
      );
    });

    expect(loadSentiment).toHaveBeenCalledTimes(1);
  });
});
