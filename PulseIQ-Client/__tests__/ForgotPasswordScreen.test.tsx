import React from 'react';
import TestRenderer from 'react-test-renderer';
import { Alert } from 'react-native';

const mockRequestReset = jest.fn();
const mockResetPassword = jest.fn();

jest.mock('@services/data', () => ({
  authService: {
    login: jest.fn(),
    signup: jest.fn(),
    refreshToken: jest.fn(),
    requestResetPassword: (email: string) => mockRequestReset(email),
    resetPassword: (email: string, code: string, password: string) =>
      mockResetPassword(email, code, password),
  },
  userService: { getProfile: jest.fn(), updateProfile: jest.fn() },
  eventService: { list: jest.fn(), get: jest.fn(), search: jest.fn() },
  marketService: { getMarketIndices: jest.fn() },
  sentimentService: { list: jest.fn(), get: jest.fn() },
}));

jest.mock('@components/Input', () => {
  const ReactLib = require('react');
  return {
    Input: ({ label, onChangeText, value, error }: any) =>
      ReactLib.createElement('MockInput', { label, onChangeText, value, error }),
  };
});

jest.mock('@components/Button', () => {
  const ReactLib = require('react');
  return {
    Button: ({ title, onPress, loading }: any) =>
      ReactLib.createElement('MockButton', { title, onPress, loading }),
  };
});

jest.mock('@navigation/types', () => ({}), { virtual: true });

const { ForgotPasswordScreen } = require('../src/features/auth/screens/ForgotPasswordScreen');

const renderScreen = () => {
  const navigation = { navigate: jest.fn(), goBack: jest.fn() };
  let tree: any = null;
  TestRenderer.act(() => {
    tree = TestRenderer.create(<ForgotPasswordScreen navigation={navigation as any} route={{} as any} />);
  });
  return { tree, navigation };
};

const findInput = (tree: any, label: string) =>
  tree.root.find((n: any) => n.type === 'MockInput' && n.props.label === label);

const findButton = (tree: any, title: string) => tree.root.findByProps({ title });

const typeInto = (tree: any, label: string, value: string) => {
  TestRenderer.act(() => {
    findInput(tree, label).props.onChangeText(value);
  });
};

const press = async (tree: any, title: string) => {
  await TestRenderer.act(async () => {
    await findButton(tree, title).props.onPress();
  });
};

const inputExists = (tree: any, label: string) =>
  tree.root.findAll((n: any) => n.type === 'MockInput' && n.props.label === label).length > 0;

describe('ForgotPasswordScreen', () => {
  let alertSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });

  afterEach(() => {
    alertSpy.mockRestore();
  });

  it('renders the request step first', () => {
    const { tree } = renderScreen();
    expect(inputExists(tree, 'Email')).toBe(true);
    expect(inputExists(tree, 'Reset code (6 digits)')).toBe(false);
    expect(findButton(tree, 'Send Reset Code')).toBeDefined();
  });

  it('rejects an invalid email without calling the API', async () => {
    const { tree } = renderScreen();
    await press(tree, 'Send Reset Code');
    expect(mockRequestReset).not.toHaveBeenCalled();
    expect(findInput(tree, 'Email').props.error).toBe('Enter a valid email address');
  });

  it('advances to the code step with the dev code when the API returns one', async () => {
    mockRequestReset.mockResolvedValueOnce({ message: 'issued', resetCode: '123456' });

    const { tree } = renderScreen();
    typeInto(tree, 'Email', 'user@example.com');
    await press(tree, 'Send Reset Code');

    expect(mockRequestReset).toHaveBeenCalledWith('user@example.com');
    expect(inputExists(tree, 'Reset code (6 digits)')).toBe(true);
    expect(inputExists(tree, 'New password')).toBe(true);
    expect(JSON.stringify(tree.toJSON())).toContain('123456');
  });

  it('shows an alert when the request fails', async () => {
    mockRequestReset.mockRejectedValueOnce(new Error('boom'));

    const { tree } = renderScreen();
    typeInto(tree, 'Email', 'user@example.com');
    await press(tree, 'Send Reset Code');

    expect(alertSpy).toHaveBeenCalledWith('Request failed', 'boom');
    expect(inputExists(tree, 'Email')).toBe(true);
  });

  const startResetStep = async (tree: any) => {
    mockRequestReset.mockResolvedValueOnce({ message: 'issued', resetCode: '123456' });
    typeInto(tree, 'Email', 'user@example.com');
    await press(tree, 'Send Reset Code');
    typeInto(tree, 'Reset code (6 digits)', '123456');
    typeInto(tree, 'New password', 'hunter22!!');
    typeInto(tree, 'Confirm new password', 'hunter22!!');
  };

  it('validates the code length, password length, and password match', async () => {
    const { tree } = renderScreen();
    await startResetStep(tree);

    typeInto(tree, 'Reset code (6 digits)', '123');
    await press(tree, 'Reset Password');
    expect(mockResetPassword).not.toHaveBeenCalled();
    expect(findInput(tree, 'Reset code (6 digits)').props.error).toBe('Enter the 6-digit reset code');

    typeInto(tree, 'Reset code (6 digits)', '123456');
    typeInto(tree, 'Confirm new password', 'different!!');
    await press(tree, 'Reset Password');
    expect(mockResetPassword).not.toHaveBeenCalled();
    expect(findInput(tree, 'Reset code (6 digits)').props.error).toBe('Passwords do not match');
  });

  it('resets the password and returns to sign-in on success', async () => {
    mockResetPassword.mockResolvedValueOnce({ message: 'ok' });

    const { tree, navigation } = renderScreen();
    await startResetStep(tree);
    await press(tree, 'Reset Password');

    expect(mockResetPassword).toHaveBeenCalledWith('user@example.com', '123456', 'hunter22!!');
    expect(alertSpy).toHaveBeenCalledWith('Password updated', 'Sign in with your new password.', [
      expect.objectContaining({ text: 'OK' }),
    ]);

    const [, , buttons] = alertSpy.mock.calls[0];
    TestRenderer.act(() => {
      buttons[0].onPress();
    });
    expect(navigation.goBack).toHaveBeenCalled();
  });

  it('shows an alert when the reset API fails', async () => {
    mockResetPassword.mockRejectedValueOnce(new Error('Invalid or expired reset code'));

    const { tree } = renderScreen();
    await startResetStep(tree);
    await press(tree, 'Reset Password');

    expect(alertSpy).toHaveBeenCalledWith('Reset failed', 'Invalid or expired reset code');
  });

  it('can step back to the email request', async () => {
    const { tree } = renderScreen();
    await startResetStep(tree);

    await press(tree, 'Use a different email');
    expect(inputExists(tree, 'Email')).toBe(true);
    expect(inputExists(tree, 'Reset code (6 digits)')).toBe(false);
    expect(JSON.stringify(tree.toJSON())).not.toContain('123456');
  });
});
