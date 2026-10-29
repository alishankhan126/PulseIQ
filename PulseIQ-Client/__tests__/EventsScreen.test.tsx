import React from 'react';
import TestRenderer from 'react-test-renderer';

const mockLoadEvents = jest.fn();
const mockRefreshEvents = jest.fn();
const mockUseEventsStore = jest.fn();

jest.mock('@features/events/store/useEventsStore', () => ({
  useEventsStore: (selector: any) => mockUseEventsStore(selector),
}));

jest.mock('@features/events/constants', () => ({
  EVENT_TYPE_ICON: { ipo: 'rocket-outline' },
  STATUS_STYLE: { upcoming: { bg: '#E0E7FF', text: '#3730A3' } },
  SENTIMENT_BADGE: {},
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
  SkeletonSentimentRow: () => null,
}));

jest.mock('@navigation/useTabBarContentPadding', () => ({
  useTabBarContentPadding: () => 0,
}));

jest.mock('@navigation/types', () => ({}), { virtual: true });

const { EventsScreen } = require('../src/features/events/screens/EventsScreen');

describe('EventsScreen', () => {
  beforeEach(() => {
    mockLoadEvents.mockClear();
    mockRefreshEvents.mockClear();
    mockUseEventsStore.mockClear();
    mockUseEventsStore.mockImplementation((selector) =>
      selector({
        events: [
          {
            id: 'event-1',
            title: 'Acme IPO Launch',
            description: 'Acme Corp announced a new IPO.',
            date: '2026-07-15',
            company: { ticker: 'ACME', name: 'Acme Corporation' },
            type: 'ipo',
            status: 'upcoming',
            tags: [],
          },
        ],
        isLoading: false,
        error: null,
        loadEvents: mockLoadEvents,
        refreshEvents: mockRefreshEvents,
      }),
    );
  });

  it('renders event list and triggers loadEvents on mount', () => {
    let tree: any = null;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <EventsScreen navigation={{ navigate: jest.fn(), goBack: jest.fn(), setOptions: jest.fn(), getParent: jest.fn() } as any} route={{ params: {} } as any} />,
      );
    });

    expect(mockLoadEvents).toHaveBeenCalledTimes(1);
    const textNodes = tree?.root.findAll((node: any) => typeof node.props?.children === 'string');
    const renderedText = textNodes?.map((node: any) => node.props.children).join(' ') ?? '';
    expect(renderedText).toContain('Financial Events');
    expect(renderedText).toContain('ACME');
  });

  it('renders error banner when there is an error', () => {
    mockUseEventsStore.mockImplementation((selector) =>
      selector({
        events: [],
        isLoading: false,
        error: 'Network error',
        loadEvents: mockLoadEvents,
        refreshEvents: mockRefreshEvents,
      }),
    );

    let tree: any = null;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <EventsScreen navigation={{ navigate: jest.fn(), goBack: jest.fn(), setOptions: jest.fn(), getParent: jest.fn() } as any} route={{ params: {} } as any} />,
      );
    });

    expect(mockLoadEvents).toHaveBeenCalledTimes(1);
    expect(mockRefreshEvents).not.toHaveBeenCalled();
    const textNodes = tree?.root.findAll((node: any) => typeof node.props?.children === 'string');
    const renderedText = textNodes?.map((node: any) => node.props.children).join(' ') ?? '';
    expect(renderedText).toContain('Unable to load events');
    expect(renderedText).toContain('Network error');
  });

  it('shows a loading state while the initial event feed is being fetched', () => {
    mockUseEventsStore.mockImplementation((selector) =>
      selector({
        events: [],
        isLoading: true,
        error: null,
        loadEvents: mockLoadEvents,
        refreshEvents: mockRefreshEvents,
      }),
    );

    let tree: any = null;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <EventsScreen navigation={{ navigate: jest.fn(), goBack: jest.fn(), setOptions: jest.fn(), getParent: jest.fn() } as any} route={{ params: {} } as any} />,
      );
    });

    const skeletonCards = tree?.root.findAll((node: any) => node.props?.testID === 'skeleton-card');
    expect(skeletonCards.length).toBeGreaterThan(0);
  });
});
