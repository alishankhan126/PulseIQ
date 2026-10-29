declare var global: any;

let mockNetInfoFetch: jest.Mock;

jest.mock('@react-native-community/netinfo', () => {
  mockNetInfoFetch = jest.fn();
  return { fetch: mockNetInfoFetch };
});

jest.mock('@config/env', () => ({
  env: { API_BASE_URL: 'https://api.test.com' },
}));

jest.mock('@config/constants', () => ({
  API_TIMEOUT: 15000,
}));

jest.mock('@services/analytics', () => ({
  analytics: {
    logEvent: jest.fn(),
    reportError: jest.fn(),
  },
}));

function mockAnalytics() {
  return require('@services/analytics').analytics;
}

describe('ApiClient', () => {
  beforeEach(() => {
    jest.resetModules();
  });

  describe('setAuthToken / clearAuthToken', () => {
    it('setAuthToken adds Bearer token to default headers', async () => {
      const { api } = require('../src/services/api');
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({}),
      });
      mockNetInfoFetch.mockResolvedValue({ isConnected: true, isInternetReachable: true });
      api.setAuthToken('tok-123');
      await api.get('/test');
      const headers = (global.fetch as jest.Mock).mock.calls[0][1].headers;
      expect(headers['Authorization']).toBe('Bearer tok-123');
    });

    it('clearAuthToken removes Authorization header', async () => {
      const { api } = require('../src/services/api');
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({}),
      });
      mockNetInfoFetch.mockResolvedValue({ isConnected: true, isInternetReachable: true });
      api.setAuthToken('tok-123');
      api.clearAuthToken();
      await api.get('/test');
      const headers = (global.fetch as jest.Mock).mock.calls[0][1].headers;
      expect(headers['Authorization']).toBeUndefined();
    });
  });

  describe('offline detection', () => {
    it('throws when isConnected is false', async () => {
      const { api } = require('../src/services/api');
      mockNetInfoFetch.mockResolvedValue({ isConnected: false, isInternetReachable: false });
      await expect(api.get('/test')).rejects.toThrow('No internet connection');
    });

    it('throws when isInternetReachable is false', async () => {
      const { api } = require('../src/services/api');
      mockNetInfoFetch.mockResolvedValue({ isConnected: true, isInternetReachable: false });
      await expect(api.get('/test')).rejects.toThrow('No internet connection');
    });

    it('reports offline error to analytics', async () => {
      const { api } = require('../src/services/api');
      mockNetInfoFetch.mockResolvedValue({ isConnected: false, isInternetReachable: false });
      try { await api.get('/test'); } catch {}
      expect(mockAnalytics().reportError).toHaveBeenCalled();
    });
  });

  describe('HTTP method shortcuts', () => {
    it('GET sends correct request and returns data', async () => {
      const { api } = require('../src/services/api');
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ data: 'ok' }),
      });
      mockNetInfoFetch.mockResolvedValue({ isConnected: true, isInternetReachable: true });
      const result = await api.get('/events', { 'X-Custom': 'val' });
      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.test.com/events',
        expect.objectContaining({ method: 'GET', headers: expect.objectContaining({ 'X-Custom': 'val' }) }),
      );
      expect(result).toEqual({ data: 'ok' });
    });

    it('POST sends correct request', async () => {
      const { api } = require('../src/services/api');
      global.fetch = jest.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) });
      mockNetInfoFetch.mockResolvedValue({ isConnected: true, isInternetReachable: true });
      await api.post('/auth/login', { email: 'a@b.com' });
      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.test.com/auth/login',
        expect.objectContaining({ method: 'POST', body: JSON.stringify({ email: 'a@b.com' }) }),
      );
    });

    it('PUT sends correct request', async () => {
      const { api } = require('../src/services/api');
      global.fetch = jest.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) });
      mockNetInfoFetch.mockResolvedValue({ isConnected: true, isInternetReachable: true });
      await api.put('/user/1', { name: 'updated' });
      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.test.com/user/1',
        expect.objectContaining({ method: 'PUT' }),
      );
    });

    it('PATCH sends correct request', async () => {
      const { api } = require('../src/services/api');
      global.fetch = jest.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) });
      mockNetInfoFetch.mockResolvedValue({ isConnected: true, isInternetReachable: true });
      await api.patch('/user/1', { name: 'patched' });
      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.test.com/user/1',
        expect.objectContaining({ method: 'PATCH' }),
      );
    });

    it('DELETE sends correct request', async () => {
      const { api } = require('../src/services/api');
      global.fetch = jest.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) });
      mockNetInfoFetch.mockResolvedValue({ isConnected: true, isInternetReachable: true });
      await api.delete('/user/1');
      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.test.com/user/1',
        expect.objectContaining({ method: 'DELETE' }),
      );
    });
  });

  describe('error handling', () => {
    it('throws server error message on non-ok response', async () => {
      const { api } = require('../src/services/api');
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: () => Promise.resolve({ message: 'Bad request' }),
      });
      mockNetInfoFetch.mockResolvedValue({ isConnected: true, isInternetReachable: true });
      await expect(api.get('/test')).rejects.toThrow('Bad request');
    });

    it('falls back to Request failed when no JSON body', async () => {
      const { api } = require('../src/services/api');
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.reject(new Error('parse error')),
      });
      mockNetInfoFetch.mockResolvedValue({ isConnected: true, isInternetReachable: true });
      await expect(api.get('/test')).rejects.toThrow('Request failed');
    });

    it('re-throws network errors', async () => {
      const { api } = require('../src/services/api');
      global.fetch = jest.fn().mockRejectedValue(new Error('Network request failed'));
      mockNetInfoFetch.mockResolvedValue({ isConnected: true, isInternetReachable: true });
      await expect(api.get('/test')).rejects.toThrow('Network request failed');
    });

    it('reports error to analytics', async () => {
      const { api } = require('../src/services/api');
      global.fetch = jest.fn().mockRejectedValue(new Error('fail'));
      mockNetInfoFetch.mockResolvedValue({ isConnected: true, isInternetReachable: true });
      try { await api.get('/test'); } catch {}
      expect(mockAnalytics().reportError).toHaveBeenCalled();
    });
  });

  describe('request logging', () => {
    it('logs api_request event on every request', async () => {
      const { api } = require('../src/services/api');
      global.fetch = jest.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) });
      mockNetInfoFetch.mockResolvedValue({ isConnected: true, isInternetReachable: true });
      await api.get('/test');
      expect(mockAnalytics().logEvent).toHaveBeenCalledWith('api_request', {
        endpoint: '/test',
        method: 'GET',
      });
    });
  });
});
