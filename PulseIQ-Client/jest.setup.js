jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: {
      View,
      createAnimatedComponent: Component => Component,
    },
    useSharedValue: jest.fn(init => ({ value: init })),
    useAnimatedStyle: jest.fn(cb => cb()),
    withTiming: jest.fn(v => v),
    withDelay: jest.fn((_d, v) => v),
    Easing: { out: jest.fn(() => jest.fn()) },
  };
});

jest.mock('react-native-safe-area-context', () => {
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }) => children,
    SafeAreaView: ({ children }) => children,
    useSafeAreaInsets: () => inset,
  };
});

jest.mock('@react-navigation/native', () => {
  return {
    NavigationContainer: ({ children }) => children,
    useNavigation: () => ({
      navigate: jest.fn(),
      goBack: jest.fn(),
      setOptions: jest.fn(),
      getParent: jest.fn(),
      getState: jest.fn(() => ({ type: 'tab' })),
    }),
    useRoute: () => ({ params: {} }),
  };
});

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

jest.mock('@react-native-community/netinfo', () => {
  return {
    addEventListener: jest.fn(() => jest.fn()),
    fetch: jest.fn(async () => ({
      isConnected: true,
      isInternetReachable: true,
      isWifiEnabled: true,
    })),
    useNetInfo: jest.fn(() => ({
      isConnected: true,
      isInternetReachable: true,
      type: 'wifi',
    })),
  };
});

jest.mock('react-native-encrypted-storage', () => ({
  setItem: jest.fn(async () => null),
  getItem: jest.fn(async () => null),
  removeItem: jest.fn(async () => null),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(async () => null),
  getItem: jest.fn(async () => null),
  removeItem: jest.fn(async () => null),
  getAllKeys: jest.fn(async () => []),
  multiGet: jest.fn(async () => []),
  multiSet: jest.fn(async () => null),
  multiRemove: jest.fn(async () => null),
}));

if (typeof globalThis.atob === 'undefined') {
  globalThis.atob = function (data) { return Buffer.from(data, 'base64').toString('binary'); };
}
