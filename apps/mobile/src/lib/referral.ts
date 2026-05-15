import { Platform } from 'react-native';

const REFERRAL_PARAM = 'ref';

function normalizeReferralCode(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
}

function getConfiguredAppBaseUrl(): string {
  const configured =
    process.env.EXPO_PUBLIC_APP_URL ||
    process.env.EXPO_PUBLIC_MOBILE_WEB_URL ||
    process.env.EXPO_PUBLIC_WEB_URL ||
    'http://localhost:8081';

  return configured.replace(/\/+$/, '');
}

export function buildReferralCode(uid: string): string {
  return normalizeReferralCode(uid.trim());
}

export function buildReferralLink(referralCode: string): string {
  const code = normalizeReferralCode(referralCode);
  let baseUrl = getConfiguredAppBaseUrl();

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location.origin) {
    baseUrl = window.location.origin;
  }

  const url = new URL(baseUrl);
  url.searchParams.set(REFERRAL_PARAM, code);
  return url.toString();
}

export function buildInviteMessage(referralLink: string): string {
  return `I'm using My Grad Card to create my graduation card and collect support. You can create yours here:\n\n${referralLink}`;
}

export function getReferralCodeFromUrl(rawUrl: string): string {
  try {
    const url = new URL(rawUrl);
    return normalizeReferralCode(url.searchParams.get(REFERRAL_PARAM) || '');
  } catch {
    return '';
  }
}

export function getReferralSourceUrl(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return window.location.href;
  }

  return '';
}
