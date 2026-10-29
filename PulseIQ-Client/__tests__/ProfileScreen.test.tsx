import React from 'react';
import TestRenderer from 'react-test-renderer';

const mockUseAuthStore = jest.fn();
const mockFormatInitials = jest.fn();
const mockFormatDate = jest.fn();

jest.mock('@features/auth/store/useAuthStore', () => ({
  useAuthStore: (selector: any) => mockUseAuthStore(selector),
}));

jest.mock('@utils/formatters', () => ({
  formatInitials: (...args: any[]) => mockFormatInitials(...args),
  formatDate: (...args: any[]) => mockFormatDate(...args),
}));

jest.mock('@components/PressableScale', () => ({
  PressableScale: ({ children, onPress }: any) => null,
}));

jest.mock('@components/Card', () => ({
  Card: ({ children, className }: any) => null,
}));

jest.mock('@components/Button', () => ({
  Button: ({ title, onPress, fullWidth, size, variant }: any) => null,
}));

jest.mock('@navigation/useTabBarContentPadding', () => ({
  useTabBarContentPadding: () => 0,
}));

jest.mock('@navigation/types', () => ({}), { virtual: true });

const { ProfileScreen } = require('../src/features/profile/screens/ProfileScreen');

const defaultNavigate = jest.fn();

describe('ProfileScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFormatInitials.mockReturnValue('JD');
    mockFormatDate.mockReturnValue('January 2026');
  });

  describe('guest state', () => {
    beforeEach(() => {
      mockUseAuthStore.mockImplementation((selector: any) =>
        selector({ user: null, isAuthenticated: false, logout: jest.fn() }),
      );
    });

    it('renders without crashing', () => {
      let tree: any = null;
      TestRenderer.act(() => {
        tree = TestRenderer.create(
          <ProfileScreen navigation={{ navigate: defaultNavigate, setOptions: jest.fn() } as any} route={{} as any} />,
        );
      });
      expect(tree).toBeDefined();
    });
  });

  describe('authenticated state', () => {
    const mockUser = {
      name: 'John Doe',
      email: 'john@example.com',
      watchlist: ['MSFT', 'AAPL'],
      createdAt: '2026-01-15T00:00:00Z',
    };

    beforeEach(() => {
      mockUseAuthStore.mockImplementation((selector: any) =>
        selector({ user: mockUser, isAuthenticated: true, logout: jest.fn() }),
      );
    });

    it('renders without crashing', () => {
      let tree: any = null;
      TestRenderer.act(() => {
        tree = TestRenderer.create(
          <ProfileScreen navigation={{ navigate: defaultNavigate, setOptions: jest.fn() } as any} route={{} as any} />,
        );
      });
      expect(tree).toBeDefined();
    });

    it('calls formatInitials with user name', () => {
      TestRenderer.act(() => {
        TestRenderer.create(
          <ProfileScreen navigation={{ navigate: defaultNavigate, setOptions: jest.fn() } as any} route={{} as any} />,
        );
      });
      expect(mockFormatInitials).toHaveBeenCalledWith('John Doe');
    });

    it('calls formatDate with createdAt', () => {
      TestRenderer.act(() => {
        TestRenderer.create(
          <ProfileScreen navigation={{ navigate: defaultNavigate, setOptions: jest.fn() } as any} route={{} as any} />,
        );
      });
      expect(mockFormatDate).toHaveBeenCalledWith('2026-01-15T00:00:00Z', { month: 'long', year: 'numeric' });
    });
  });
});
