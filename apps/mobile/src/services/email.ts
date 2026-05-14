type SendEmailParams = {
  cardId: string;
  idToken: string;
  recipients: string[];
  subject: string;
  text: string;
  html?: string;
};

export async function sendCampaignEmails(params: SendEmailParams): Promise<{ ok: boolean; error?: string }> {
  const webUrl = process.env.EXPO_PUBLIC_WEB_URL || process.env.WEB_URL || 'http://localhost:3000';
  const { idToken, ...body } = params;

  try {
    const res = await fetch(`${webUrl}/api/send-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return { ok: false, error: data?.error || `Status ${res.status}` };
    }

    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network error' };
  }
}
