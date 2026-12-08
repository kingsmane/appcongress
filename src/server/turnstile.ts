export function isTurnstileEnabled(): boolean {
  return Boolean((process.env.TURNSTILE_SECRET_KEY || '').trim());
}

/**
 * Verifies a Cloudflare Turnstile token server-side via siteverify.
 * When TURNSTILE_SECRET_KEY is not configured, returns { verified: true, mode: 'bypassed' }.
 * When configured, strictly enforces token validation.
 */
export async function verifyTurnstileToken(params: {
  token?: string;
  remoteIp?: string;
}): Promise<{ verified: boolean; mode: 'enforced' | 'bypassed'; error?: string }> {
  const secret = (process.env.TURNSTILE_SECRET_KEY || '').trim();
  if (!secret) {
    return { verified: true, mode: 'bypassed' };
  }
  if (!params.token || params.token.trim().length < 10) {
    return { verified: false, mode: 'enforced', error: 'Cloudflare Turnstile verification token is missing.' };
  }

  const form = new URLSearchParams();
  form.set('secret', secret);
  form.set('response', params.token.trim());
  if (params.remoteIp) form.set('remoteip', params.remoteIp);

  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });

  if (!res.ok) {
    return { verified: false, mode: 'enforced', error: `Turnstile siteverify HTTP ${res.status}` };
  }

  const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] };
  if (!data.success) {
    return {
      verified: false,
      mode: 'enforced',
      error: `Turnstile challenge failed (${data['error-codes']?.join(', ') || 'invalid-token'}).`,
    };
  }
  return { verified: true, mode: 'enforced' };
}
