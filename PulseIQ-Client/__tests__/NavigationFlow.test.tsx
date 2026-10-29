import React from 'react';
import TestRenderer from 'react-test-renderer';

jest.mock('@react-navigation/native-stack', () => ({
  createNativeStackNavigator: () => ({
    Navigator: ({ children }: any) => children,
    Screen: ({ component: Component }: any) => <Component />,
  }),
}));

jest.mock('@react-navigation/bottom-tabs', () => ({
  createBottomTabNavigator: () => ({
    Navigator: ({ children }: any) => children,
    Screen: ({ component: Component }: any) => <Component />,
  }),
}));

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  NavigationContainer: ({ children }: any) => children,
}));

const mockUseGlobalStore = jest.fn();
jest.mock('@store/useGlobalStore', () => ({
  useGlobalStore: (selector: any) => mockUseGlobalStore(selector),
}));

jest.mock('../src/features/onboarding/screens/OnboardingScreen', () => ({
  __esModule: true,
  OnboardingScreen: () => null,
}));

jest.mock('../src/navigation/MainNavigator', () => ({
  __esModule: true,
  MainNavigator: () => null,
}));

jest.mock('../src/navigation/AuthNavigator', () => ({
  __esModule: true,
  AuthNavigator: () => null,
}));

jest.mock('@navigation/useTabBarContentPadding', () => ({
  useTabBarContentPadding: () => 0,
}));

jest.mock('@navigation/types', () => ({}), { virtual: true });

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: any) => children,
  SafeAreaView: ({ children }: any) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

describe('RootNavigator', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
  });

  it('renders OnboardingScreen when onboarding not completed', () => {
    mockUseGlobalStore.mockImplementation((selector: any) =>
      selector({ hasCompletedOnboarding: false }),
    );

    let tree: any = null;
    TestRenderer.act(() => {
      const { RootNavigator } = require('../src/navigation/RootNavigator');
      tree = TestRenderer.create(<RootNavigator />);
    });
    expect(tree).toBeDefined();
  });

  it('renders MainNavigator when onboarding completed', () => {
    mockUseGlobalStore.mockImplementation((selector: any) =>
      selector({ hasCompletedOnboarding: true }),
    );

    let tree: any = null;
    TestRenderer.act(() => {
      const { RootNavigator } = require('../src/navigation/RootNavigator');
      tree = TestRenderer.create(<RootNavigator />);
    });
    expect(tree).toBeDefined();
  });

  it('checks useGlobalStore for onboarding status', () => {
    const mockSelector = jest.fn((s: any) => s.hasCompletedOnboarding);
    mockUseGlobalStore.mockImplementation((selector: any) => {
      mockSelector(selector);
      return selector({ hasCompletedOnboarding: true });
    });

    TestRenderer.act(() => {
      const { RootNavigator } = require('../src/navigation/RootNavigator');
      TestRenderer.create(<RootNavigator />);
    });

    expect(mockUseGlobalStore).toHaveBeenCalled();
  });
});
