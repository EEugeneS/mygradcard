import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import ActivityScreen from '@/app/activity';
import { useAuth } from '@/hooks/use-auth';
import { getPaymentsByOwnerId } from '@/services/payment';
import { getStripePayoutStatus, startStripePayoutOnboarding } from '@/services/payout';
import { createUserProfile, getUserProfile } from '@/services/user';
import type { PaymentRecord } from '@/types/payment';

jest.mock('expo-linking', () => ({
  createURL: jest.fn(() => 'mygradcard://activity'),
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn().mockResolvedValue({ type: 'dismiss' }),
}));

jest.mock('@/hooks/use-auth', () => ({
  useAuth: jest.fn(),
}));

jest.mock('@/services/payment', () => ({
  getPaymentsByOwnerId: jest.fn(),
}));

jest.mock('@/services/payout', () => ({
  getStripePayoutStatus: jest.fn(),
  startStripePayoutOnboarding: jest.fn(),
}));

jest.mock('@/services/user', () => ({
  createUserProfile: jest.fn(),
  getUserProfile: jest.fn(),
}));

const mockUseAuth = useAuth as jest.Mock;
const mockGetPaymentsByOwnerId = getPaymentsByOwnerId as jest.Mock;
const mockGetStripePayoutStatus = getStripePayoutStatus as jest.Mock;
const mockStartStripePayoutOnboarding = startStripePayoutOnboarding as jest.Mock;
const mockGetUserProfile = getUserProfile as jest.Mock;
const mockCreateUserProfile = createUserProfile as jest.Mock;

function payment(overrides: Partial<PaymentRecord>): PaymentRecord {
  return {
    id: overrides.id || 'payment-1',
    paymentIntentId: overrides.paymentIntentId || 'pi_1',
    cardId: overrides.cardId || 'card-1',
    ownerId: overrides.ownerId || 'uid-1',
    donorName: overrides.donorName || 'Anonymous donor',
    amount: overrides.amount ?? 0,
    currency: overrides.currency || 'usd',
    status: overrides.status || 'succeeded',
    lastEventType: overrides.lastEventType ?? null,
    stripeEventId: overrides.stripeEventId ?? null,
    failureMessage: overrides.failureMessage ?? null,
    createdAt: overrides.createdAt || '2026-01-01T12:00:00.000Z',
    updatedAt: overrides.updatedAt || '2026-01-01T12:00:00.000Z',
    succeededAt: overrides.succeededAt ?? null,
    failedAt: overrides.failedAt ?? null,
  };
}

describe('ActivityScreen integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockUseAuth.mockReturnValue({
      user: { uid: 'uid-1', email: 'creator@example.com', getIdToken: jest.fn().mockResolvedValue('id-token-1') },
    });
    mockGetUserProfile.mockResolvedValue({
      uid: 'uid-1',
      email: 'creator@example.com',
      name: 'Creator Name',
    });
    mockCreateUserProfile.mockResolvedValue({
      uid: 'uid-1',
      email: 'creator@example.com',
    });
    mockGetPaymentsByOwnerId.mockResolvedValue([]);
    mockGetStripePayoutStatus.mockResolvedValue({
      connected: true,
      stripeAccountId: 'acct_1',
      payoutsEnabled: true,
      chargesEnabled: true,
      detailsSubmitted: true,
      requirementsCurrentlyDue: [],
      requirementsEventuallyDue: [],
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    mockStartStripePayoutOnboarding.mockResolvedValue({
      url: 'https://connect.stripe.com/setup/s/acct_1',
      stripeAccountId: 'acct_1',
    });
  });

  it('asks signed-out users to sign in first', () => {
    mockUseAuth.mockReturnValue({ user: null });

    render(<ActivityScreen />);

    expect(screen.getByText('Sign in from the Campaign tab to view donations and payouts.')).toBeTruthy();
    expect(screen.getByText('Go to Sign in')).toBeTruthy();
  });

  it('summarizes only successful payments and lists recent donations newest first', async () => {
    mockGetPaymentsByOwnerId.mockResolvedValue([
      payment({
        id: 'old-success',
        donorName: 'Older Donor',
        amount: 25,
        status: 'succeeded',
        createdAt: '2026-01-01T10:00:00.000Z',
      }),
      payment({
        id: 'failed-payment',
        donorName: 'Failed Donor',
        amount: 999,
        status: 'failed',
        createdAt: '2026-01-03T10:00:00.000Z',
      }),
      payment({
        id: 'new-success',
        donorName: 'Newest Donor',
        amount: 100,
        status: 'succeeded',
        createdAt: '2026-01-04T10:00:00.000Z',
      }),
    ]);

    render(<ActivityScreen />);

    expect(await screen.findByText('$125')).toBeTruthy();
    expect(screen.getByText('Total Raised')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
    expect(screen.getByText('Donors')).toBeTruthy();
    expect(screen.getByText('Newest Donor')).toBeTruthy();
    expect(screen.getByText('Older Donor')).toBeTruthy();
    expect(screen.queryByText('Failed Donor')).toBeNull();
  });

  it('loads more donations after the first page', async () => {
    const payments = Array.from({ length: 13 }, (_, index) =>
      payment({
        id: `payment-${index}`,
        donorName: `Donor ${index + 1}`,
        amount: 10,
        status: 'succeeded',
        createdAt: new Date(Date.UTC(2026, 0, 20 - index, 12)).toISOString(),
      })
    );
    mockGetPaymentsByOwnerId.mockResolvedValue(payments);

    render(<ActivityScreen />);

    expect(await screen.findByText('Donor 1')).toBeTruthy();
    expect(screen.queryByText('Donor 13')).toBeNull();

    fireEvent.press(screen.getByText('Load more'));

    expect(await screen.findByText('Donor 13')).toBeTruthy();
  });

  it('shows load errors without hiding the activity screen', async () => {
    mockGetPaymentsByOwnerId.mockRejectedValue(new Error('Failed to load payments.'));

    render(<ActivityScreen />);

    await waitFor(() => {
      expect(mockGetPaymentsByOwnerId).toHaveBeenCalledWith('uid-1');
    });

    expect(await screen.findByText('Failed to load payments.')).toBeTruthy();
    expect(screen.getByText('Recent Donations')).toBeTruthy();
  });

  it('starts Stripe payout onboarding from the payout details card', async () => {
    const WebBrowser = require('expo-web-browser');

    render(<ActivityScreen />);

    fireEvent.press(await screen.findByText('Set Up Payouts with Stripe'));

    await waitFor(() => {
      expect(mockStartStripePayoutOnboarding).toHaveBeenCalledWith({
        idToken: 'id-token-1',
        returnUrl: 'mygradcard://activity',
        refreshUrl: 'mygradcard://activity',
      });
      expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith('https://connect.stripe.com/setup/s/acct_1');
    });
  });
});
