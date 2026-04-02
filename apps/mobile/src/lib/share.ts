const DEFAULT_SHARE_BASE_DOMAIN = 'example.com';

function normalizeShareDomain(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return DEFAULT_SHARE_BASE_DOMAIN;
  }

  const withoutProtocol = trimmed.replace(/^https?:\/\//i, '');
  const withoutTrailingSlash = withoutProtocol.replace(/\/+$/, '');
  const firstPathSeparator = withoutTrailingSlash.indexOf('/');
  const domain =
    firstPathSeparator >= 0 ? withoutTrailingSlash.slice(0, firstPathSeparator) : withoutTrailingSlash;

  return domain || DEFAULT_SHARE_BASE_DOMAIN;
}

export function buildShareLink(slug: string): string {
  const configuredDomain =
    process.env.EXPO_PUBLIC_SHARE_BASE_DOMAIN?.trim() ||
    process.env.EXPO_PUBLIC_SHARE_BASE_URL?.trim() ||
    DEFAULT_SHARE_BASE_DOMAIN;

  const domain = normalizeShareDomain(configuredDomain);
  return `https://${domain}/card/${encodeURIComponent(slug)}`;
}

export function buildShareMessage(shareLink: string): string {
  const link = shareLink.trim();
  return `Hi! I am fundraising and would really appreciate your support.\n\n${link}`;
}
