import React from 'react';
import TestRenderer from 'react-test-renderer';

// --- Validator pure function tests ---

const { isValidEmail, isValidPassword, isValidName, getPasswordStrength } = require('../src/utils/validators');

describe('isValidEmail', () => {
  it('accepts valid emails', () => {
    expect(isValidEmail('user@example.com')).toBe(true);
    expect(isValidEmail('a.b@domain.co')).toBe(true);
    expect(isValidEmail('user+tag@test.org')).toBe(true);
  });

  it('rejects invalid emails', () => {
    expect(isValidEmail('')).toBe(false);
    expect(isValidEmail('notanemail')).toBe(false);
    expect(isValidEmail('@domain.com')).toBe(false);
    expect(isValidEmail('user@')).toBe(false);
  });

  it('trims whitespace before validation', () => {
    expect(isValidEmail('  user@example.com  ')).toBe(true);
  });
});

describe('isValidPassword', () => {
  it('accepts 8+ character passwords', () => {
    expect(isValidPassword('12345678')).toBe(true);
    expect(isValidPassword('a'.repeat(20))).toBe(true);
  });

  it('rejects passwords shorter than 8 characters', () => {
    expect(isValidPassword('')).toBe(false);
    expect(isValidPassword('1234567')).toBe(false);
  });
});

describe('isValidName', () => {
  it('accepts names with 2+ characters', () => {
    expect(isValidName('Jo')).toBe(true);
    expect(isValidName('John Doe')).toBe(true);
  });

  it('rejects names shorter than 2 characters', () => {
    expect(isValidName('')).toBe(false);
    expect(isValidName('J')).toBe(false);
  });

  it('trims whitespace before validation', () => {
    expect(isValidName('  A  ')).toBe(false);
    expect(isValidName('  John  ')).toBe(true);
  });
});

describe('getPasswordStrength', () => {
  it('returns weak for simple passwords', () => {
    expect(getPasswordStrength('12345678')).toBe('weak');
    expect(getPasswordStrength('abcdefgh')).toBe('weak');
  });

  it('returns fair for medium complexity', () => {
    expect(getPasswordStrength('Abcdefg1')).toBe('fair');
    expect(getPasswordStrength('Abcdefgh1')).toBe('fair');
  });

  it('returns strong for high complexity', () => {
    expect(getPasswordStrength('Abcd!234')).toBe('strong');
    expect(getPasswordStrength('Str0ng!Pass')).toBe('strong');
  });
});

// --- LoginScreen form validation tests ---

jest.mock('@features/auth/store/useAuthStore', () => ({
  useAuthStore: jest.fn(),
}));

jest.mock('@components/Input', () => ({
  Input: ({ label, error, value, onChangeText, ...rest }: any) => null,
}));

jest.mock('@components/Button', () => ({
  Button: ({ title, onPress, loading, ...rest }: any) => null,
}));

jest.mock('@components/PressableScale', () => ({
  PressableScale: ({ children, onPress, ...rest }: any) => null,
}));

jest.mock('@navigation/types', () => ({}), { virtual: true });

const mockUseAuthStore = jest.requireMock('@features/auth/store/useAuthStore').useAuthStore;

describe('LoginScreen form validation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuthStore.mockImplementation((selector: any) =>
      selector({ login: jest.fn(), error: null, isLoading: false }),
    );
  });

  it('renders without crashing', () => {
    const { LoginScreen } = require('../src/features/auth/screens/LoginScreen');
    let tree: any = null;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <LoginScreen
          navigation={{ navigate: jest.fn(), goBack: jest.fn(), getParent: () => ({ goBack: jest.fn() }) } as any}
          route={{} as any}
        />,
      );
    });
    expect(tree).toBeDefined();
  });
});

describe('SignupScreen form validation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuthStore.mockImplementation((selector: any) =>
      selector({ signup: jest.fn(), error: null, isLoading: false }),
    );
  });

  it('renders without crashing', () => {
    const { SignupScreen } = require('../src/features/auth/screens/SignupScreen');
    let tree: any = null;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <SignupScreen
          navigation={{ navigate: jest.fn(), goBack: jest.fn(), getParent: () => ({ goBack: jest.fn() }) } as any}
          route={{} as any}
        />,
      );
    });
    expect(tree).toBeDefined();
  });
});


