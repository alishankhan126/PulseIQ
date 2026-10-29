import React from 'react';
import TestRenderer from 'react-test-renderer';

jest.mock('@store/useGlobalStore', () => ({
  useGlobalStore: jest.fn(),
}));

const mockUseGlobalStore = jest.requireMock('@store/useGlobalStore').useGlobalStore;

describe('useAppColorScheme', () => {
  function renderWithHook() {
    let hookResult: any;
    function TestComponent() {
      const { useAppColorScheme } = require('../src/hooks/useAppColorScheme');
      hookResult = useAppColorScheme();
      return null;
    }
    TestRenderer.act(() => { TestRenderer.create(<TestComponent />); });
    return hookResult;
  }

  it('returns theme override when set', () => {
    mockUseGlobalStore.mockImplementation((selector: any) =>
      selector({ themeOverride: 'dark' }),
    );
    expect(renderWithHook()).toBe('dark');
  });

  it('returns system scheme when no override', () => {
    mockUseGlobalStore.mockImplementation((selector: any) =>
      selector({ themeOverride: null }),
    );
    expect(renderWithHook()).toBe('light');
  });
});

describe('useIsDark', () => {
  function renderWithHook() {
    let hookResult: any;
    function TestComponent() {
      const { useIsDark } = require('../src/hooks/useAppColorScheme');
      hookResult = useIsDark();
      return null;
    }
    TestRenderer.act(() => { TestRenderer.create(<TestComponent />); });
    return hookResult;
  }

  it('returns false when no override', () => {
    mockUseGlobalStore.mockImplementation((selector: any) =>
      selector({ themeOverride: null }),
    );
    expect(renderWithHook()).toBe(false);
  });
});

describe('useKeyboard', () => {
  function renderWithHook() {
    let hookResult: any;
    function TestComponent() {
      const { useKeyboard } = require('../src/hooks/useKeyboard');
      hookResult = useKeyboard();
      return null;
    }
    TestRenderer.act(() => { TestRenderer.create(<TestComponent />); });
    return hookResult;
  }

  it('returns initial state with defaults', () => {
    const result = renderWithHook();
    expect(result).toEqual({ keyboardHeight: 0, isKeyboardVisible: false });
  });
});
