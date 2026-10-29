import React from 'react';
import TestRenderer from 'react-test-renderer';

const mockLoadSentiment = jest.fn();
const mockRefreshSentiment = jest.fn();
const mockUseSentimentStore = jest.fn();

jest.mock('@features/sentiment/store/useSentimentStore', () => ({
  useSentimentStore: (selector: any) => mockUseSentimentStore(selector),
}));

jest.mock('@features/sentiment/constants', () => ({
  LEVEL_META: {
    positive: { label: 'Bullish', icon: 'trending-up-outline', color: '#16A34A', bg: '#DCFCE7' },
    negative: { label: 'Bearish', icon: 'trending-down-outline', color: '#DC2626', bg: '#FEE2E2' },
    very_positive: { label: 'Very Bullish', icon: 'rocket-outline', color: '#16A34A', bg: '#DCFCE7' },
    very_negative: { label: 'Very Bearish', icon: 'arrow-down-outline', color: '#DC2626', bg: '#FEE2E2' },
  },
  getLevelFromScore: (score: number) => (score >= 60 ? 'positive' : 'negative'),
  AI_PROCESSING_STEPS: [{ label: 'Step 1' }, { label: 'Step 2' }],
}));

jest.mock('@components/Skeleton/Skeleton', () => ({
  Skeleton: ({ width, height }: any) => {
    const React = require('react');
    const { View } = require('react-native');
    return <View style={{ width, height }} testID="skeleton" />;
  },
  SkeletonCard: () => {
    const React = require('react');
    const { View } = require('react-native');
    return <View testID="skeleton-card" />;
  },
  SkeletonEventDetail: () => null,
  SkeletonDashboardHeader: () => null,
  SkeletonMarketCard: () => null,
  SkeletonSentimentRow: () => {
    const React = require('react');
    const { View } = require('react-native');
    return <View testID="skeleton-sentiment-row" />;
  },
}));

jest.mock('@navigation/useTabBarContentPadding', () => ({
  useTabBarContentPadding: () => 0,
}));

jest.mock('@navigation/types', () => ({}), { virtual: true });

const { SentimentScreen } = require('../src/features/sentiment/screens/SentimentScreen');

describe('SentimentScreen', () => {
  beforeEach(() => {
    mockLoadSentiment.mockClear();
    mockRefreshSentiment.mockClear();
    mockUseSentimentStore.mockClear();
    mockUseSentimentStore.mockImplementation((selector) =>
      selector({
        sentiment: [
          {
            ticker: 'ACME',
            company: 'Acme Corporation',
            score: 72,
            level: 'positive',
            change24h: 3.4,
            newsCount: 14,
          },
        ],
        isLoading: false,
        error: null,
        loadSentiment: mockLoadSentiment,
        refreshSentiment: mockRefreshSentiment,
        getByTicker: jest.fn(() => undefined),
      }),
    );
  });

  it('renders sentiment list and triggers loadSentiment on mount', () => {
    let tree: any = null;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <SentimentScreen navigation={{ navigate: jest.fn(), goBack: jest.fn(), setOptions: jest.fn(), getParent: jest.fn() } as any} route={{ params: {} } as any} />,
      );
    });

    expect(mockLoadSentiment).toHaveBeenCalledTimes(1);
    const textNodes = tree?.root.findAll((node: any) => typeof node.props?.children === 'string');
    const renderedText = textNodes?.map((node: any) => node.props.children).join(' ') ?? '';
    expect(renderedText).toContain('Sentiment Analysis');
    expect(renderedText).toContain('ACME');
  });

  it('shows error state when sentiment fails loading', () => {
    mockUseSentimentStore.mockImplementation((selector) =>
      selector({
        sentiment: [],
        isLoading: false,
        error: 'Failed to fetch sentiment',
        loadSentiment: mockLoadSentiment,
        refreshSentiment: mockRefreshSentiment,
        getByTicker: jest.fn(() => undefined),
      }),
    );

    let tree: any = null;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <SentimentScreen navigation={{ navigate: jest.fn(), goBack: jest.fn(), setOptions: jest.fn(), getParent: jest.fn() } as any} route={{ params: {} } as any} />,
      );
    });

    expect(mockLoadSentiment).toHaveBeenCalledTimes(1);
    const textNodes = tree?.root.findAll((node: any) => typeof node.props?.children === 'string');
    const renderedText = textNodes?.map((node: any) => node.props.children).join(' ') ?? '';
    expect(renderedText).toContain('Unable to load sentiment');
    expect(renderedText).toContain('Failed to fetch sentiment');
  });

  it('shows a loading state while the sentiment feed is being fetched', () => {
    mockUseSentimentStore.mockImplementation((selector) =>
      selector({
        sentiment: [],
        isLoading: true,
        error: null,
        loadSentiment: mockLoadSentiment,
        refreshSentiment: mockRefreshSentiment,
        getByTicker: jest.fn(() => undefined),
      }),
    );

    let tree: any = null;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <SentimentScreen navigation={{ navigate: jest.fn(), goBack: jest.fn(), setOptions: jest.fn(), getParent: jest.fn() } as any} route={{ params: {} } as any} />,
      );
    });

    const skeletonEls = tree?.root.findAll((node: any) =>
      node.props?.testID === 'skeleton' || node.props?.testID === 'skeleton-sentiment-row',
    );
    expect(skeletonEls.length).toBeGreaterThan(0);
  });
});
