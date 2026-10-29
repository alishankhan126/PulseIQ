import { STORAGE_KEYS } from '@config/constants';
import { useGlobalStore } from '@store/useGlobalStore';

const mockSaveItem = jest.fn();
const mockLoadItem = jest.fn();

jest.mock('@utils/storage', () => ({
  saveItem: (...args: any[]) => mockSaveItem(...args),
  loadItem: (...args: any[]) => mockLoadItem(...args),
  removeItem: jest.fn(),
}));

describe('useGlobalStore', () => {
  beforeEach(() => {
    useGlobalStore.setState({
      hasCompletedOnboarding: false,
      isLoading: false,
      themeOverride: null,
    });
    jest.clearAllMocks();
  });

  it('completeOnboarding sets the in-memory flag', () => {
    useGlobalStore.getState().completeOnboarding();
    expect(useGlobalStore.getState().hasCompletedOnboarding).toBe(true);
  });

  it('completeOnboarding persists ONBOARDING_COMPLETED so it survives relaunch', () => {
    mockSaveItem.mockResolvedValueOnce(undefined);

    useGlobalStore.getState().completeOnboarding();

    expect(mockSaveItem).toHaveBeenCalledWith(STORAGE_KEYS.ONBOARDING_COMPLETED, true);
  });

  it('hydrate restores a persisted completion flag', () => {
    useGlobalStore.getState().hydrate({ hasCompletedOnboarding: true });
    expect(useGlobalStore.getState().hasCompletedOnboarding).toBe(true);
  });

  it('hydrate with false keeps onboarding pending', () => {
    useGlobalStore.getState().hydrate({ hasCompletedOnboarding: false });
    expect(useGlobalStore.getState().hasCompletedOnboarding).toBe(false);
  });
});
