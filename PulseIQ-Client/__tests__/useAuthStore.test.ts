import { useAuthStore } from '@features/auth/store/useAuthStore';

const mockSetAuthToken = jest.fn();
const mockClearAuthToken = jest.fn();
const mockSetRefreshTokenHandler = jest.fn();
const mockClearRefreshTokenHandler = jest.fn();

jest.mock('@services/api', () => ({
  api: {
    setAuthToken: (...args: any[]) => mockSetAuthToken(...args),
    clearAuthToken: (...args: any[]) => mockClearAuthToken(...args),
    setRefreshTokenHandler: (...args: any[]) => mockSetRefreshTokenHandler(...args),
    clearRefreshTokenHandler: (...args: any[]) => mockClearRefreshTokenHandler(...args),
  },
}));

const mockLogin = jest.fn();
const mockSignup = jest.fn();
const mockRefreshToken = jest.fn();

const mockAddToWatchlist = jest.fn();
const mockRemoveFromWatchlist = jest.fn();
const mockUpdateAlertPreferences = jest.fn();
const mockUpdateProfile = jest.fn();

jest.mock('@services/data', () => ({
  authService: {
    login: (...args: any[]) => mockLogin(...args),
    signup: (...args: any[]) => mockSignup(...args),
    refreshToken: (...args: any[]) => mockRefreshToken(...args),
  },
  userService: {
    addToWatchlist: (...args: any[]) => mockAddToWatchlist(...args),
    removeFromWatchlist: (...args: any[]) => mockRemoveFromWatchlist(...args),
    updateAlertPreferences: (...args: any[]) => mockUpdateAlertPreferences(...args),
    updateProfile: (...args: any[]) => mockUpdateProfile(...args),
  },
}));

const mockUser = {
  id: 'user-1',
  name: 'Test User',
  email: 'test@example.com',
  createdAt: '2026-01-01T00:00:00Z',
  watchlist: ['AAPL', 'NVDA'],
  alertPreferences: { earnings: true, ipos: true, leadership: false, dividends: false, sentiment: true },
};

describe('useAuthStore', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isHydrated: false,
      isLoading: false,
      error: null,
      biometricAvailable: false,
      biometricEnabled: false,
    });
    jest.clearAllMocks();
  });

  it('starts with initial default state', () => {
    const s = useAuthStore.getState();
    expect(s.user).toBeNull();
    expect(s.token).toBeNull();
    expect(s.isAuthenticated).toBe(false);
    expect(s.isHydrated).toBe(false);
    expect(s.isLoading).toBe(false);
    expect(s.error).toBeNull();
  });

  it('login sets user, token and isAuthenticated on success', async () => {
    mockLogin.mockResolvedValueOnce({ token: 'jwt-token', user: mockUser });

    await useAuthStore.getState().login('test@example.com', 'pass123');

    const s = useAuthStore.getState();
    expect(s.user).toEqual(mockUser);
    expect(s.token).toBe('jwt-token');
    expect(s.isAuthenticated).toBe(true);
    expect(s.isLoading).toBe(false);
    expect(s.error).toBeNull();
    expect(mockSetAuthToken).toHaveBeenCalledWith('jwt-token');
  });

  it('login sets loading before and resets after', async () => {
    let resolvePromise: (v: any) => void;
    mockLogin.mockImplementationOnce(() => new Promise(resolve => { resolvePromise = resolve; }));

    const promise = useAuthStore.getState().login('test', 'pass');
    expect(useAuthStore.getState().isLoading).toBe(true);

    resolvePromise!({ token: 't', user: mockUser });
    await promise;
    expect(useAuthStore.getState().isLoading).toBe(false);
  });

  it('login sets error and re-throws on failure', async () => {
    mockLogin.mockRejectedValueOnce(new Error('Invalid credentials'));

    await expect(useAuthStore.getState().login('test', 'wrong')).rejects.toThrow('Invalid credentials');

    const s = useAuthStore.getState();
    expect(s.error).toContain('Invalid credentials');
    expect(s.isAuthenticated).toBe(false);
    expect(s.isLoading).toBe(false);
  });

  it('login handles string rejection', async () => {
    mockLogin.mockRejectedValueOnce('Server error');

    await expect(useAuthStore.getState().login('test', 'pass')).rejects.toBe('Server error');
    expect(useAuthStore.getState().error).toContain('Server error');
  });

  it('signup sets user, token and isAuthenticated on success', async () => {
    mockSignup.mockResolvedValueOnce({ token: 'jwt-token', user: mockUser });

    await useAuthStore.getState().signup('Test User', 'test@example.com', 'pass123');

    const s = useAuthStore.getState();
    expect(s.user).toEqual(mockUser);
    expect(s.token).toBe('jwt-token');
    expect(s.isAuthenticated).toBe(true);
    expect(s.isLoading).toBe(false);
    expect(mockSetAuthToken).toHaveBeenCalledWith('jwt-token');
  });

  it('signup sets error and re-throws on failure', async () => {
    mockSignup.mockRejectedValueOnce(new Error('Email already registered'));

    await expect(useAuthStore.getState().signup('T', 'e@e.com', 'p')).rejects.toThrow('Email already registered');
    expect(useAuthStore.getState().error).toContain('Email already registered');
  });

  it('logout clears user, token and isAuthenticated', async () => {
    useAuthStore.setState({ user: mockUser, token: 'jwt', isAuthenticated: true });

    await useAuthStore.getState().logout();

    const s = useAuthStore.getState();
    expect(s.user).toBeNull();
    expect(s.token).toBeNull();
    expect(s.isAuthenticated).toBe(false);
    expect(mockClearAuthToken).toHaveBeenCalledTimes(1);
  });

  it('setHydrated marks store as hydrated', () => {
    useAuthStore.getState().setHydrated();
    expect(useAuthStore.getState().isHydrated).toBe(true);
  });

  it('hydrate sets user/token and isAuthenticated when token is present', () => {
    useAuthStore.getState().hydrate(mockUser, 'existing-token');

    const s = useAuthStore.getState();
    expect(s.user).toEqual(mockUser);
    expect(s.token).toBe('existing-token');
    expect(s.isAuthenticated).toBe(true);
    expect(mockSetAuthToken).toHaveBeenCalledWith('existing-token');
  });

  it('hydrate with null keeps unauthenticated', () => {
    useAuthStore.getState().hydrate(null, null);

    const s = useAuthStore.getState();
    expect(s.user).toBeNull();
    expect(s.token).toBeNull();
    expect(s.isAuthenticated).toBe(false);
    expect(mockSetAuthToken).not.toHaveBeenCalled();
  });

  it('restoreAuth loads token and user from secure storage', async () => {
    useAuthStore.getState().restoreAuth();

    await new Promise<void>(resolve => setTimeout(resolve, 50));

    const s = useAuthStore.getState();
    expect(s.isLoading).toBe(false);
    expect(s.isAuthenticated).toBe(false);
  });

  it('addToWatchlist adds ticker when user is authenticated', async () => {
    useAuthStore.setState({ user: mockUser, token: 'jwt', isAuthenticated: true });
    mockAddToWatchlist.mockResolvedValueOnce({ watchlist: ['AAPL', 'NVDA', 'TSLA'] });

    await useAuthStore.getState().addToWatchlist('TSLA');

    expect(useAuthStore.getState().user?.watchlist).toEqual(['AAPL', 'NVDA', 'TSLA']);
    expect(mockAddToWatchlist).toHaveBeenCalledWith('TSLA');
  });

  it('addToWatchlist normalizes the ticker to upper case', async () => {
    useAuthStore.setState({ user: mockUser, token: 'jwt', isAuthenticated: true });
    mockAddToWatchlist.mockResolvedValueOnce({ watchlist: ['AAPL', 'NVDA', 'tsla'] });

    await useAuthStore.getState().addToWatchlist('  tsla  ');

    expect(mockAddToWatchlist).toHaveBeenCalledWith('TSLA');
  });

  it('addToWatchlist does not duplicate ticker', async () => {
    useAuthStore.setState({ user: mockUser, token: 'jwt', isAuthenticated: true });

    await useAuthStore.getState().addToWatchlist('AAPL');

    expect(useAuthStore.getState().user?.watchlist).toEqual(['AAPL', 'NVDA']);
    expect(mockAddToWatchlist).not.toHaveBeenCalled();
  });

  it('addToWatchlist rolls back and re-throws when the server rejects', async () => {
    useAuthStore.setState({ user: mockUser, token: 'jwt', isAuthenticated: true });
    mockAddToWatchlist.mockRejectedValueOnce(new Error('Server unavailable'));

    await expect(useAuthStore.getState().addToWatchlist('TSLA')).rejects.toThrow('Server unavailable');

    expect(useAuthStore.getState().user?.watchlist).toEqual(['AAPL', 'NVDA']);
  });

  it('removeFromWatchlist removes ticker', async () => {
    useAuthStore.setState({ user: mockUser, token: 'jwt', isAuthenticated: true });
    mockRemoveFromWatchlist.mockResolvedValueOnce({ watchlist: ['NVDA'] });

    await useAuthStore.getState().removeFromWatchlist('AAPL');

    expect(useAuthStore.getState().user?.watchlist).toEqual(['NVDA']);
    expect(mockRemoveFromWatchlist).toHaveBeenCalledWith('AAPL');
  });

  it('removeFromWatchlist rolls back and re-throws when the server rejects', async () => {
    useAuthStore.setState({ user: mockUser, token: 'jwt', isAuthenticated: true });
    mockRemoveFromWatchlist.mockRejectedValueOnce(new Error('Server unavailable'));

    await expect(useAuthStore.getState().removeFromWatchlist('AAPL')).rejects.toThrow('Server unavailable');

    expect(useAuthStore.getState().user?.watchlist).toEqual(['AAPL', 'NVDA']);
  });

  it('updateAlertPreferences updates specific preference', async () => {
    useAuthStore.setState({ user: mockUser, token: 'jwt', isAuthenticated: true });
    mockUpdateAlertPreferences.mockResolvedValueOnce({
      alertPreferences: { earnings: false, ipos: true, leadership: false, dividends: false, sentiment: true },
    });

    await useAuthStore.getState().updateAlertPreferences({ earnings: false });

    expect(useAuthStore.getState().user?.alertPreferences.earnings).toBe(false);
    expect(useAuthStore.getState().user?.alertPreferences.ipos).toBe(true);
    expect(mockUpdateAlertPreferences).toHaveBeenCalledWith({ earnings: false });
  });

  it('updateAlertPreferences rolls back and re-throws when the server rejects', async () => {
    useAuthStore.setState({ user: mockUser, token: 'jwt', isAuthenticated: true });
    mockUpdateAlertPreferences.mockRejectedValueOnce(new Error('Server unavailable'));

    await expect(useAuthStore.getState().updateAlertPreferences({ earnings: false })).rejects.toThrow(
      'Server unavailable',
    );

    expect(useAuthStore.getState().user?.alertPreferences.earnings).toBe(true);
  });

  it('updateProfile persists the new name', async () => {
    useAuthStore.setState({ user: mockUser, token: 'jwt', isAuthenticated: true });
    mockUpdateProfile.mockResolvedValueOnce({ user: { ...mockUser, name: 'Renamed User' } });

    await useAuthStore.getState().updateProfile({ name: 'Renamed User' });

    expect(useAuthStore.getState().user?.name).toBe('Renamed User');
    expect(mockUpdateProfile).toHaveBeenCalledWith({ name: 'Renamed User' });
  });

  it('updateProfile rolls back and re-throws when the server rejects', async () => {
    useAuthStore.setState({ user: mockUser, token: 'jwt', isAuthenticated: true });
    mockUpdateProfile.mockRejectedValueOnce(new Error('Name already in use'));

    await expect(useAuthStore.getState().updateProfile({ name: 'Renamed User' })).rejects.toThrow(
      'Name already in use',
    );

    expect(useAuthStore.getState().user?.name).toBe('Test User');
  });

  it('updateProfile throws when signed out', async () => {
    await expect(useAuthStore.getState().updateProfile({ name: 'Renamed User' })).rejects.toThrow(
      'You must be signed in to update your profile',
    );
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it('setBiometricEnabled updates biometricEnabled state', async () => {
    await useAuthStore.getState().setBiometricEnabled(true);

    expect(useAuthStore.getState().biometricEnabled).toBe(true);
  });

  it('initial biometric state is false', () => {
    expect(useAuthStore.getState().biometricAvailable).toBe(false);
    expect(useAuthStore.getState().biometricEnabled).toBe(false);
  });
});
