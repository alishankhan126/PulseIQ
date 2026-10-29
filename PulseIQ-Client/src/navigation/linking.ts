import type { LinkingOptions } from '@react-navigation/native';
import type { RootStackParamList } from './types';

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['pulseiq://', 'https://pulseiq.app'],
  config: {
    screens: {
      Onboarding: 'onboarding',
      Auth: {
        screens: {
          Login: 'auth/login',
          Signup: 'auth/signup',
          ForgotPassword: 'auth/forgot-password',
        },
      },
      Main: {
        screens: {
          DashboardTab: {
            screens: {
              Dashboard: 'dashboard',
            },
          },
          EventsTab: {
            screens: {
              Events: 'events',
              EventDetail: 'events/:eventId',
            },
          },
          SentimentTab: {
            screens: {
              Sentiment: 'sentiment',
              SentimentDetail: 'sentiment/:ticker',
            },
          },
          ProfileTab: {
            screens: {
              Profile: 'profile',
              Settings: 'profile/settings',
              EditProfile: 'profile/edit',
              AlertPreferences: 'profile/alerts',
              PrivacyPolicy: 'privacy',
              TermsOfService: 'terms',
            },
          },
        },
      },
    },
  },
};
