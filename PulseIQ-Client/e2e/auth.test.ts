// @ts-nocheck
import { device, element, by, expect } from 'detox';

describe('Auth Flow', () => {
  beforeEach(async () => {
    await device.reloadReactNative();
  });

  it('should show onboarding on first launch', async () => {
    await expect(element(by.text('PulseIQ'))).toBeVisible();
  });

  it('should navigate to login from onboarding', async () => {
    await element(by.text('Get Started')).tap();
    await element(by.text('Sign In')).tap();
    await expect(element(by.text('Welcome back'))).toBeVisible();
  });

  it('should show validation errors on empty login', async () => {
    await element(by.text('Get Started')).tap();
    await element(by.text('Sign In')).tap();
    await element(by.text('Sign In')).tap();
    await expect(element(by.text('Email is required'))).toBeVisible();
  });
});
