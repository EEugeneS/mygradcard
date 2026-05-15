const DEFAULT_SHARE_BASE_DOMAIN = 'example.com';
const LOCAL_DEV_SHARE_BASE_URL = 'http://localhost:3000';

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

function resolveShareBaseUrl(): string {
  const configuredBaseUrl = process.env.EXPO_PUBLIC_SHARE_BASE_URL?.trim();
  if (configuredBaseUrl) {
    return configuredBaseUrl.replace(/\/+$/, '');
  }

  const configuredDomain = process.env.EXPO_PUBLIC_SHARE_BASE_DOMAIN?.trim();
  const resolvedDomain =
    process.env.NODE_ENV !== 'production' && (!configuredDomain || configuredDomain === DEFAULT_SHARE_BASE_DOMAIN)
      ? 'localhost:3000'
      : configuredDomain || DEFAULT_SHARE_BASE_DOMAIN;
  const domain = normalizeShareDomain(resolvedDomain);

  if (domain.startsWith('localhost') || domain.startsWith('127.0.0.1')) {
    return `http://${domain}`;
  }

  return `https://${domain}`;
}

export function buildShareLink(slug: string): string {
  const baseUrl = resolveShareBaseUrl();
  return `${baseUrl}/card/${encodeURIComponent(slug)}`;
}

export function buildShareMessage(
  shareLink: string,
  params: { name?: string; school?: string } = {}
): string {
  const link = shareLink.trim();
  const text = buildShareText(params);

  return `${text}\n\n${link}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildShareEmailHtml(
  shareLink: string,
  params: { name?: string; school?: string } = {}
): string {
  const text = escapeHtml(buildShareText(params));
  const link = escapeHtml(shareLink.trim());

  return `<p>${text}</p><p><a href="${link}">${link}</a></p>`;
}

export function buildShareText(params: { name?: string; school?: string } = {}): string {
  const school = params.school?.trim() || 'my school';

  return `Hey! I'm graduating from ${school}! Take a look at my graduation card here and help me celebrate graduation. Please help by sharing this link too. Thank you so much for your support all these years!`;
}

export function buildShareTitle(params: { name?: string } = {}): string {
  const name = params.name?.trim();
  return name ? `${name}'s graduation card` : 'Graduation card';
}
