export type PayoutStatusResponse = {
  connected: boolean;
  stripeAccountId?: string;
  payoutsEnabled: boolean;
  chargesEnabled: boolean;
  detailsSubmitted: boolean;
  requirementsCurrentlyDue: string[];
  requirementsEventuallyDue: string[];
  updatedAt?: string;
};

type StartStripeOnboardingParams = {
  idToken: string;
  returnUrl: string;
  refreshUrl: string;
};

function getWebUrl(): string {
  return (process.env.EXPO_PUBLIC_WEB_URL || process.env.WEB_URL || 'http://localhost:3000').replace(/\/+$/, '');
}

async function readApiJson<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : `Status ${response.status}`);
  }

  return data as T;
}

export async function startStripePayoutOnboarding(
  params: StartStripeOnboardingParams
): Promise<{ url: string; stripeAccountId: string }> {
  const response = await fetch(`${getWebUrl()}/api/payouts/connect-account`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.idToken}`,
    },
    body: JSON.stringify({
      returnUrl: params.returnUrl,
      refreshUrl: params.refreshUrl,
    }),
  });

  return readApiJson<{ url: string; stripeAccountId: string }>(response);
}

export async function getStripePayoutStatus(idToken: string): Promise<PayoutStatusResponse> {
  const response = await fetch(`${getWebUrl()}/api/payouts/status`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });

  return readApiJson<PayoutStatusResponse>(response);
}
