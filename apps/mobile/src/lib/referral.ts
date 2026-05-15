import { Platform } from 'react-native';

const REFERRAL_PARAM = 'ref';

function normalizeReferralCode(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
}

export function buildReferralCode(uid: string): string {
  return normalizeReferralCode(uid.trim());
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
