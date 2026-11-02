import { NavigatorScreenParams } from '@react-navigation/native';
import { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps } from '@react-navigation/native';

export type RootStackParamList = {
  Onboarding: undefined;
  Main: NavigatorScreenParams<MainTabParamList>;
  Auth: NavigatorScreenParams<AuthStackParamList>;
};

export type AuthStackParamList = {
  Login: { redirect?: keyof MainTabParamList } | undefined;
  Signup: undefined;
  ForgotPassword: undefined;
};

export type MainTabParamList = {
  DashboardTab: NavigatorScreenParams<DashboardStackParamList>;
  EventsTab: NavigatorScreenParams<EventsStackParamList>;
  SentimentTab: NavigatorScreenParams<SentimentStackParamList>;
  ProfileTab: NavigatorScreenParams<ProfileStackParamList>;
};

export type DashboardStackParamList = {
  Dashboard: undefined;
  EventDetail: { eventId: string };
  MarketDetail: { symbol: string; name?: string };
};

export type EventsStackParamList = {
  Events: { filterType?: string; status?: 'upcoming' | 'completed' | 'all' } | undefined;
  EventDetail: { eventId: string };
};

export type SentimentStackParamList = {
  Sentiment: { filter?: 'all' | 'bullish' | 'bearish' } | undefined;
  SentimentDetail: { ticker: string };
};

export type ProfileStackParamList = {
  Profile: undefined;
  Settings: undefined;
  EditProfile: undefined;
  AlertPreferences: undefined;
  PrivacyPolicy: undefined;
  TermsOfService: undefined;
  Licenses: undefined;
};

export type RootStackNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export type DashboardScreenProps = CompositeScreenProps<
  NativeStackScreenProps<DashboardStackParamList, 'Dashboard'>,
  CompositeScreenProps<
    BottomTabScreenProps<MainTabParamList>,
    NativeStackScreenProps<RootStackParamList>
  >
>;

export type EventsScreenProps = CompositeScreenProps<
  NativeStackScreenProps<EventsStackParamList, 'Events'>,
  NativeStackScreenProps<RootStackParamList>
>;

export type EventDetailScreenProps = CompositeScreenProps<
  NativeStackScreenProps<EventsStackParamList | DashboardStackParamList, 'EventDetail'>,
  CompositeScreenProps<
    BottomTabScreenProps<MainTabParamList>,
    NativeStackScreenProps<RootStackParamList>
  >
>;

export type SentimentScreenProps = NativeStackScreenProps<SentimentStackParamList, 'Sentiment'>;

export type SentimentDetailScreenProps = NativeStackScreenProps<
  SentimentStackParamList,
  'SentimentDetail'
>;

export type MarketIndexDetailScreenProps = NativeStackScreenProps<
  DashboardStackParamList,
  'MarketDetail'
>;

export type ProfileScreenProps = CompositeScreenProps<
  NativeStackScreenProps<ProfileStackParamList, 'Profile'>,
  CompositeScreenProps<
    BottomTabScreenProps<MainTabParamList>,
    NativeStackScreenProps<RootStackParamList>
  >
>;

export type SettingsScreenProps = NativeStackScreenProps<ProfileStackParamList, 'Settings'>;
export type LoginScreenProps = NativeStackScreenProps<AuthStackParamList, 'Login'>;
export type SignupScreenProps = NativeStackScreenProps<AuthStackParamList, 'Signup'>;
export type ForgotPasswordScreenProps = NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>;
export type OnboardingScreenProps = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;
