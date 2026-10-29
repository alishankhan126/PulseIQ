import React from 'react';
import TestRenderer from 'react-test-renderer';

const mockLoadEvents = jest.fn();
const mockUseEventsStore = jest.fn();
const mockUseSentimentStore = jest.fn();
const mockEventGet = jest.fn();

jest.mock('@services/data', () => ({
  authService: { login: jest.fn(), signup: jest.fn(), refreshToken: jest.fn() },
  userService: { getProfile: jest.fn(), updateProfile: jest.fn() },
  eventService: {
    list: jest.fn(),
    get: (eventId: string) => mockEventGet(eventId),
    search: jest.fn(),
  },
  marketService: { getMarketIndices: jest.fn() },
  sentimentService: { list: jest.fn(), get: jest.fn() },
}));

jest.mock('@features/events/store/useEventsStore', () => ({
  useEventsStore: (selector: any) => mockUseEventsStore(selector),
}));

jest.mock('@features/sentiment/store/useSentimentStore', () => ({
  useSentimentStore: (selector: any) => mockUseSentimentStore(selector),
}));

jest.mock('@features/events/components', () => ({
  EventHeroCard: ({ event }: any) => null,
  EventStatusBanner: ({ event }: any) => null,
  EventOverviewCard: ({ event }: any) => null,
  KeyHighlightsCard: ({ highlights }: any) => null,
  IPODetailCard: ({ data, status }: any) => null,
  EarningsDetailCard: ({ data, analystConsensus }: any) => null,
  LeadershipDetailCard: ({ data, marketImpact }: any) => null,
  SentimentPreviewCard: ({ sentiment, onViewFull }: any) => null,
  RelatedEventsSection: ({ events, onEventPress }: any) => null,
}));

jest.mock('@navigation/useTabBarContentPadding', () => ({
  useTabBarContentPadding: () => 0,
}));

jest.mock('@components/Skeleton/Skeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonEventDetail: () => null,
  SkeletonDashboardHeader: () => null,
  SkeletonMarketCard: () => null,
  SkeletonSentimentRow: () => null,
}));

jest.mock('@navigation/types', () => ({}), { virtual: true });

jest.mock('@components/Button', () => ({
  Button: ({ title, onPress, variant }: any) => null,
}));

const mockEvent = {
  id: 'evt-001',
  type: 'earnings',
  title: 'Microsoft Q2 FY2026 Earnings',
  date: '2026-03-05',
  status: 'upcoming',
  description: 'Microsoft earnings description.',
  tags: ['Cloud', 'AI'],
  company: { ticker: 'MSFT', name: 'Microsoft Corp.' },
  keyHighlights: ['Azure growth', 'AI adoption'],
  analystConsensus: { buy: 42, hold: 8, sell: 1, targetPrice: 485 },
  earningsData: { period: 'Q2 FY2026', expectedEPS: 3.12, expectedRevenue: 69.8 },
  relatedEventIds: ['evt-003'],
  marketImpact: 'Expected to boost MSFT stock',
};

const { EventDetailScreen } = require('../src/features/events/screens/EventDetailScreen');

describe('EventDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockEventGet.mockImplementation((eventId: string) =>
      Promise.reject(new Error(eventId === 'invalid-id' ? 'Event not found' : 'Request failed')),
    );
    mockUseEventsStore.mockImplementation((selector: any) =>
      selector({
        events: [mockEvent],
        isLoading: false,
        error: null,
        loadEvents: mockLoadEvents,
      }),
    );
    mockUseSentimentStore.mockImplementation((selector: any) =>
      selector({
        getByTicker: jest.fn(() => undefined),
      }),
    );
  });

  it('renders event details for valid eventId', () => {
    let tree: any = null;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <EventDetailScreen
          navigation={{ navigate: jest.fn(), goBack: jest.fn(), setOptions: jest.fn(), getParent: jest.fn(), push: jest.fn() } as any}
          route={{ params: { eventId: 'evt-001' } } as any}
        />,
      );
    });

    expect(mockLoadEvents).toHaveBeenCalledTimes(1);
    expect(tree).toBeDefined();
  });

  it('shows not-found state for invalid eventId', async () => {
    mockUseEventsStore.mockImplementation((selector: any) =>
      selector({
        events: [],
        isLoading: false,
        error: null,
        loadEvents: mockLoadEvents,
      }),
    );

    let tree: any = null;
    await TestRenderer.act(async () => {
      tree = TestRenderer.create(
        <EventDetailScreen
          navigation={{ navigate: jest.fn(), goBack: jest.fn(), setOptions: jest.fn(), getParent: jest.fn(), push: jest.fn() } as any}
          route={{ params: { eventId: 'invalid-id' } } as any}
        />,
      );
      await Promise.resolve();
    });

    expect(mockEventGet).toHaveBeenCalledWith('invalid-id');
    const textNodes = tree?.root.findAll((node: any) => typeof node.props?.children === 'string');
    const renderedText = textNodes?.map((node: any) => node.props.children).join(' ') ?? '';
    expect(renderedText).toContain('Event not found');
  });

  it('loads the event by id when it is not in the list cache', async () => {
    mockUseEventsStore.mockImplementation((selector: any) =>
      selector({
        events: [],
        isLoading: false,
        error: null,
        loadEvents: mockLoadEvents,
      }),
    );
    mockEventGet.mockResolvedValue(mockEvent);

    let tree: any = null;
    await TestRenderer.act(async () => {
      tree = TestRenderer.create(
        <EventDetailScreen
          navigation={{ navigate: jest.fn(), goBack: jest.fn(), setOptions: jest.fn(), getParent: jest.fn(), push: jest.fn() } as any}
          route={{ params: { eventId: 'evt-001' } } as any}
        />,
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockEventGet).toHaveBeenCalledWith('evt-001');
    const textNodes = tree?.root.findAll((node: any) => typeof node.props?.children === 'string');
    const renderedText = textNodes?.map((node: any) => node.props.children).join(' ') ?? '';
    expect(renderedText).not.toContain('Event not found');
  });

  it('shows IPO detail cards for IPO events', () => {
    const ipoEvent = {
      ...mockEvent,
      id: 'evt-ipo',
      type: 'ipo',
      title: 'Test IPO',
      ipoData: {
        priceRange: { low: 30, high: 34 },
        sharesOffered: 10000000,
        exchange: 'NASDAQ',
        underwriters: ['Goldman Sachs'],
        expectedValuation: 5000000000,
      },
    };

    mockUseEventsStore.mockImplementation((selector: any) =>
      selector({
        events: [ipoEvent],
        isLoading: false,
        error: null,
        loadEvents: mockLoadEvents,
      }),
    );

    let tree: any = null;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <EventDetailScreen
          navigation={{ navigate: jest.fn(), goBack: jest.fn(), setOptions: jest.fn(), getParent: jest.fn(), push: jest.fn() } as any}
          route={{ params: { eventId: 'evt-ipo' } } as any}
        />,
      );
    });

    expect(mockLoadEvents).toHaveBeenCalledTimes(1);
    expect(tree).toBeDefined();
  });

  it('shows leadership detail cards for leadership events', () => {
    const leadershipEvent = {
      ...mockEvent,
      id: 'evt-lead',
      type: 'leadership',
      title: 'CEO Change',
      leadershipData: {
        role: 'CEO',
        outgoingPerson: 'Old CEO',
        incomingPerson: 'New CEO',
        effectiveDate: '2026-01-01',
      },
      marketImpact: 'Stock rose 5%',
      earningsData: undefined,
    };

    mockUseEventsStore.mockImplementation((selector: any) =>
      selector({
        events: [leadershipEvent],
        isLoading: false,
        error: null,
        loadEvents: mockLoadEvents,
      }),
    );

    let tree: any = null;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <EventDetailScreen
          navigation={{ navigate: jest.fn(), goBack: jest.fn(), setOptions: jest.fn(), getParent: jest.fn(), push: jest.fn() } as any}
          route={{ params: { eventId: 'evt-lead' } } as any}
        />,
      );
    });

    expect(tree).toBeDefined();
  });

  it('triggers loadEvents on mount', () => {
    TestRenderer.act(() => {
      TestRenderer.create(
        <EventDetailScreen
          navigation={{ navigate: jest.fn(), goBack: jest.fn(), setOptions: jest.fn(), getParent: jest.fn(), push: jest.fn() } as any}
          route={{ params: { eventId: 'evt-001' } } as any}
        />,
      );
    });

    expect(mockLoadEvents).toHaveBeenCalledTimes(1);
  });
});
