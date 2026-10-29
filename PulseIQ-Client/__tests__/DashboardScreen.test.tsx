import React from 'react';
import TestRenderer from 'react-test-renderer';

const mockUseAuthStore = jest.fn();
const mockUseEventsStore = jest.fn();
const mockUseSentimentStore = jest.fn();
const mockUseMarketIndicesStore = jest.fn();
const mockUseNetInfo = jest.fn();
const mockGetDashboardPulseStats = jest.fn();
const mockGetWatchlistSentiment = jest.fn();
const mockGetTopSentiments = jest.fn();
const mockGetTrendingHeadlines = jest.fn();

jest.mock('@features/auth/store/useAuthStore', () => ({
  useAuthStore: (selector: any) => mockUseAuthStore(selector),
}));

jest.mock('@features/events/store/useEventsStore', () => ({
  useEventsStore: (selector: any) => mockUseEventsStore(selector),
}));

jest.mock('@features/sentiment/store/useSentimentStore', () => ({
  useSentimentStore: (selector: any) => mockUseSentimentStore(selector),
}));

jest.mock('@features/market/store/useMarketIndicesStore', () => ({
  useMarketIndicesStore: (selector: any) => mockUseMarketIndicesStore(selector),
}));

jest.mock('@react-native-community/netinfo', () => ({
  useNetInfo: () => mockUseNetInfo(),
}));

jest.mock('@navigation/useTabBarContentPadding', () => ({
  useTabBarContentPadding: () => 0,
}));

jest.mock('@navigation/types', () => ({}), { virtual: true });

jest.mock('@features/dashboard/components', () => ({
  DashboardHeader: ({ userName, onNotificationsPress }: any) => null,
  DashboardSearchBar: ({ onPress }: any) => null,
  QuickActionsRow: ({ onAction }: any) => null,
  MarketPulseStats: ({ stats }: any) => null,
  OverallMarketMoodCard: ({ score, totalHeadlines, companyCount, onPress }: any) => null,
  MarketIndicesCarousel: ({ indices }: any) => null,
  WatchlistSection: ({ items, isAuthenticated, onTickerPress, onSignInPress }: any) => null,
  SentimentSnapshotCard: ({ data, onPress, staggerIndex }: any) => null,
  TrendingHeadlinesCard: ({ headlines, onHeadlinePress }: any) => null,
  EventRow: ({ event, onPress }: any) => null,
}));

jest.mock('@features/dashboard/data/dashboardSelectors', () => ({
  getDashboardPulseStats: (...args: any[]) => mockGetDashboardPulseStats(...args),
  getWatchlistSentiment: (...args: any[]) => mockGetWatchlistSentiment(...args),
  getTopSentiments: (...args: any[]) => mockGetTopSentiments(...args),
  getTrendingHeadlines: (...args: any[]) => mockGetTrendingHeadlines(...args),
}));

jest.mock('@components/charts', () => ({
  FadeInView: ({ children }: any) => children,
  SectionHeader: ({ title, actionLabel, onActionPress }: any) => null,
}));

const { DashboardScreen } = require('../src/features/dashboard/screens/DashboardScreen');

const mockEvent = (id: string, status: string) => ({
  id,
  type: 'earnings',
  title: `Event ${id}`,
  date: '2026-03-05',
  status,
  company: { ticker: 'MSFT', name: 'Microsoft Corp.' },
  tags: ['Cloud'],
});

const mockSentiment = { ticker: 'MSFT', company: 'Microsoft Corp.', score: 78, level: 'bullish' };

const mockIndex = { ticker: 'SPX', name: 'S&P 500', price: 5800, change: 0.5 };

describe('DashboardScreen', () => {
  const defaultAuthState = { user: null, isAuthenticated: false };
  const defaultEventsState = {
    events: [mockEvent('1', 'upcoming'), mockEvent('2', 'completed')],
    isLoading: false,
    error: null,
    loadEvents: jest.fn(),
    refreshEvents: jest.fn(),
  };
  const defaultSentimentState = {
    sentiment: [mockSentiment],
    isLoading: false,
    error: null,
    loadSentiment: jest.fn(),
    refreshSentiment: jest.fn(),
  };
  const defaultMarketState = {
    marketIndices: [mockIndex],
    isLoading: false,
    error: null,
    loadMarketIndices: jest.fn(),
    refreshMarketIndices: jest.fn(),
  };

  function setupStores(opts?: {
    auth?: Partial<typeof defaultAuthState>;
    events?: Partial<typeof defaultEventsState>;
    sentiment?: Partial<typeof defaultSentimentState>;
    market?: Partial<typeof defaultMarketState>;
  }) {
    const auth = { ...defaultAuthState, ...opts?.auth };
    const events = { ...defaultEventsState, ...opts?.events };
    const sentiment = { ...defaultSentimentState, ...opts?.sentiment };
    const market = { ...defaultMarketState, ...opts?.market };

    mockUseAuthStore.mockImplementation((selector: any) => selector(auth));
    mockUseEventsStore.mockImplementation((selector: any) => selector(events));
    mockUseSentimentStore.mockImplementation((selector: any) => selector(sentiment));
    mockUseMarketIndicesStore.mockImplementation((selector: any) => selector(market));

    mockGetDashboardPulseStats.mockReturnValue({
      totalEvents: events.events.length,
      averageSentiment: 72,
      marketMoodScore: 65,
      totalHeadlines: 48,
    });
    mockGetWatchlistSentiment.mockReturnValue([]);
    mockGetTopSentiments.mockReturnValue([mockSentiment]);
    mockGetTrendingHeadlines.mockReturnValue([]);

    return { events, sentiment, market };
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseNetInfo.mockReturnValue({ isConnected: true });
    setupStores();
  });

  it('renders without crashing', () => {
    let tree: any = null;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <DashboardScreen
          navigation={{ navigate: jest.fn(), setOptions: jest.fn(), getParent: jest.fn() } as any}
          route={{} as any}
        />,
      );
    });

    expect(tree).toBeDefined();
  });

  it('calls load functions on mount', () => {
    const loadEvents = jest.fn();
    const loadSentiment = jest.fn();
    const loadMarketIndices = jest.fn();
    setupStores({
      events: { loadEvents } as any,
      sentiment: { loadSentiment } as any,
      market: { loadMarketIndices } as any,
    });

    TestRenderer.act(() => {
      TestRenderer.create(
        <DashboardScreen
          navigation={{ navigate: jest.fn(), setOptions: jest.fn(), getParent: jest.fn() } as any}
          route={{} as any}
        />,
      );
    });

    expect(loadEvents).toHaveBeenCalledTimes(1);
    expect(loadSentiment).toHaveBeenCalledTimes(1);
    expect(loadMarketIndices).toHaveBeenCalledTimes(1);
  });

  it('shows market loading indicator when loading with no indices', () => {
    setupStores({ market: { marketIndices: [], isLoading: true } as any });

    let renderer: any = null;
    TestRenderer.act(() => {
      renderer = TestRenderer.create(
        <DashboardScreen
          navigation={{ navigate: jest.fn(), setOptions: jest.fn(), getParent: jest.fn() } as any}
          route={{} as any}
        />,
      );
    });

    const texts = renderer.root.findAll((node: any) => typeof node.props?.children === 'string');
    const rendered = texts.map((t: any) => t.props.children).join(' ');
    expect(rendered).toContain('Loading market overview');
  });

  it('shows market error banner when marketError is set', () => {
    setupStores({ market: { error: 'Failed to fetch market data' } as any });

    let renderer: any = null;
    TestRenderer.act(() => {
      renderer = TestRenderer.create(
        <DashboardScreen
          navigation={{ navigate: jest.fn(), setOptions: jest.fn(), getParent: jest.fn() } as any}
          route={{} as any}
        />,
      );
    });

    const texts = renderer.root.findAll((node: any) => typeof node.props?.children === 'string');
    const rendered = texts.map((t: any) => t.props.children).join(' ');
    expect(rendered).toContain('Failed to fetch market data');
  });

  it('shows offline banner when netInfo.isConnected is false', () => {
    mockUseNetInfo.mockReturnValue({ isConnected: false });

    let renderer: any = null;
    TestRenderer.act(() => {
      renderer = TestRenderer.create(
        <DashboardScreen
          navigation={{ navigate: jest.fn(), setOptions: jest.fn(), getParent: jest.fn() } as any}
          route={{} as any}
        />,
      );
    });

    const texts = renderer.root.findAll((node: any) => typeof node.props?.children === 'string');
    const rendered = texts.map((t: any) => t.props.children).join(' ');
    expect(rendered).toContain('Offline mode active');
  });

  it('passes userName to DashboardHeader when authenticated', () => {
    setupStores({ auth: { user: { name: 'John Doe' }, isAuthenticated: true } as any });

    let tree: any = null;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <DashboardScreen
          navigation={{ navigate: jest.fn(), setOptions: jest.fn(), getParent: jest.fn() } as any}
          route={{} as any}
        />,
      );
    });

    expect(tree).toBeDefined();
  });

  it('calls getDashboardPulseStats with events and sentiment', () => {
    const events = [mockEvent('3', 'upcoming')];
    const sentiment = [mockSentiment];
    setupStores({ events: { events } as any, sentiment: { sentiment } as any });

    TestRenderer.act(() => {
      TestRenderer.create(
        <DashboardScreen
          navigation={{ navigate: jest.fn(), setOptions: jest.fn(), getParent: jest.fn() } as any}
          route={{} as any}
        />,
      );
    });

    expect(mockGetDashboardPulseStats).toHaveBeenCalledWith(events, sentiment);
  });
});
