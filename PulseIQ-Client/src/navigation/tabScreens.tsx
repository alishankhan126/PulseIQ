import { ComponentType } from 'react';
import { MainTabParamList } from './types';
import { DashboardStack } from './stacks/DashboardStack';
import { EventsStack } from './stacks/EventsStack';
import { SentimentStack } from './stacks/SentimentStack';
import { ProfileStack } from './stacks/ProfileStack';

export type TabScreenConfig = {
  name: keyof MainTabParamList;
  component: ComponentType;
  label: string;
  ionicon: string;
  sfSymbol: string;
  sfSymbolFocused: string;
};

export const TAB_SCREENS: TabScreenConfig[] = [
  {
    name: 'DashboardTab',
    component: DashboardStack,
    label: 'Pulse',
    ionicon: 'stats-chart',
    sfSymbol: 'chart.bar',
    sfSymbolFocused: 'chart.bar.fill',
  },
  {
    name: 'EventsTab',
    component: EventsStack,
    label: 'Events',
    ionicon: 'calendar',
    sfSymbol: 'calendar',
    sfSymbolFocused: 'calendar',
  },
  {
    name: 'SentimentTab',
    component: SentimentStack,
    label: 'Sentiment',
    ionicon: 'pulse',
    sfSymbol: 'waveform.path.ecg',
    sfSymbolFocused: 'waveform.path.ecg',
  },
  {
    name: 'ProfileTab',
    component: ProfileStack,
    label: 'Account',
    ionicon: 'person-circle',
    sfSymbol: 'person.circle',
    sfSymbolFocused: 'person.circle.fill',
  },
];
