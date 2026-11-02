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

jest.mock('@notifee/react-native', () => {
  const AuthorizationStatus = { DENIED: 0, AUTHORIZED: 1, PROVISIONAL: 2, EPHEMERAL: 3 };
  return {
    __esModule: true,
    default: {
      requestPermission: jest.fn(async () => ({ authorizationStatus: AuthorizationStatus.AUTHORIZED })),
      getNotificationSettings: jest.fn(async () => ({ authorizationStatus: AuthorizationStatus.AUTHORIZED })),
      createChannel: jest.fn(async () => 'pulseiq-alerts'),
      displayNotification: jest.fn(async () => 'notification-id'),
    },
    AndroidImportance: { MIN: 1, LOW: 2, DEFAULT: 3, HIGH: 4, MAX: 5 },
    AuthorizationStatus,
  };
});

jest.mock('react-native-biometrics', () => {
  const instance = {
    isSensorAvailable: jest.fn(async () => ({ available: true, biometryType: 'FaceID' })),
    simplePrompt: jest.fn(async () => ({ success: true })),
  };
  return { __esModule: true, default: jest.fn(() => instance) };
});

jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(async () => null),
  getItem: jest.fn(async () => null),
  removeItem: jest.fn(async () => null),
  getAllKeys: jest.fn(async () => []),
  multiGet: jest.fn(async () => []),
  multiSet: jest.fn(async () => null),
  multiRemove: jest.fn(async () => null),
}));

const testRenderer = require('react-test-renderer');
const activeRenderers = new Set();
const createRenderer = testRenderer.create.bind(testRenderer);
testRenderer.create = (...args) => {
  const renderer = createRenderer(...args);
  activeRenderers.add(renderer);
  return renderer;
};

afterEach(() => {
  testRenderer.act(() => {
    for (const renderer of activeRenderers) {
      renderer.unmount();
    }
  });
  activeRenderers.clear();
});

if (typeof globalThis.atob === 'undefined') {
  globalThis.atob = function (data) { return Buffer.from(data, 'base64').toString('binary'); };
}
