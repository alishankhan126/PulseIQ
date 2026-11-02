import { ComponentType } from 'react';
import { MainTabParamList } from './types';
import { DashboardStack } from './stacks/DashboardStack';
import { EventsStack } from './stacks/EventsStack';
import { SentimentStack } from './stacks/SentimentStack';
import { ProfileStack } from './stacks/ProfileStack';
import { t } from '@i18n/index';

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
    label: t('tabs.pulse'),
    ionicon: 'stats-chart',
    sfSymbol: 'chart.bar',
    sfSymbolFocused: 'chart.bar.fill',
  },
  {
    name: 'EventsTab',
    component: EventsStack,
    label: t('tabs.events'),
    ionicon: 'calendar',
    sfSymbol: 'calendar',
    sfSymbolFocused: 'calendar',
  },
  {
    name: 'SentimentTab',
    component: SentimentStack,
    label: t('tabs.sentiment'),
    ionicon: 'pulse',
    sfSymbol: 'waveform.path.ecg',
    sfSymbolFocused: 'waveform.path.ecg',
  },
  {
    name: 'ProfileTab',
    component: ProfileStack,
    label: t('tabs.account'),
    ionicon: 'person-circle',
    sfSymbol: 'person.circle',
    sfSymbolFocused: 'person.circle.fill',
  },
];
