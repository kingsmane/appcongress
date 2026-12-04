import type { Locale } from '../shared/types.js';

export function isEmailEnabled(): boolean {
  return Boolean((process.env.RESEND_API_KEY || '').trim());
}

async function sendResendEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ sent: boolean; id?: string; reason?: string }> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) {
    return { sent: false, reason: 'RESEND_API_KEY not configured' };
  }

  const from = (process.env.EMAIL_FROM || 'APPC 2026 Secretariat <noreply@appc2026.org>').trim();

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
    }),
  });

  const json = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!res.ok) {
    console.error('[Email Error]', res.status, json);
    return { sent: false, reason: json.message || `HTTP ${res.status}` };
  }

  return { sent: true, id: json.id };
}

export async function sendETicketEmail(params: {
  to: string;
  delegateName: string;
  registrationNumber: string;
  ticketId: string;
  qrPayload: string;
  categoryName: string;
  locale: Locale;
  portalUrl: string;
}) {
  const isId = params.locale === 'id';
  const subject = isId
    ? `[APPC 2026] E-Ticket Resmi Delegasi — ${params.registrationNumber}`
    : `[APPC 2026] Official Delegate E-Ticket — ${params.registrationNumber}`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #E4E1F2; border-radius: 8px; overflow: hidden;">
      <div style="background: #1B1550; color: #FFFFFF; padding: 24px 28px;">
        <div style="display: inline-block; background: #FDE449; color: #120D3A; font-weight: 700; font-size: 11px; padding: 3px 8px; border-radius: 3px; letter-spacing: 0.06em;">APPC 2026</div>
        <h1 style="margin: 10px 0 4px; font-size: 22px; font-weight: 600;">19th Asia-Pacific Pediatric Congress</h1>
        <p style="margin: 0; font-size: 13px; color: #C4BFE0;">14–17 October 2026 · Bali Nusa Dua Convention Center</p>
      </div>
      <div style="padding: 28px; color: #1B1550; line-height: 1.6;">
        <p style="margin-top: 0;">${isId ? 'Yth.' : 'Dear'} <strong>${params.delegateName}</strong>,</p>
        <p>${
          isId
            ? 'Pembayaran registrasi Anda telah terverifikasi (PAID). Berikut adalah rincian E-Ticket resmi Anda untuk proses check-in di BNDCC:'
            : 'Your congress registration payment has been verified (PAID). Below are your official E-Ticket credentials for check-in at BNDCC:'
        }</p>
        <div style="background: #F7F7FD; border: 1px solid #D8D4EB; border-radius: 6px; padding: 16px; margin: 18px 0; font-size: 14px;">
          <div><strong>${isId ? 'Nomor Registrasi' : 'Registration No.'}:</strong> <code>${params.registrationNumber}</code></div>
          <div><strong>${isId ? 'ID Tiket' : 'Ticket ID'}:</strong> <code>${params.ticketId}</code></div>
          <div><strong>${isId ? 'Kategori' : 'Category'}:</strong> ${params.categoryName}</div>
          <div style="margin-top: 10px; font-size: 11px; color: #332E4D; word-break: break-all;">
            <strong>HMAC-SHA256 Token:</strong><br/><code>${params.qrPayload}</code>
          </div>
        </div>
        <p>
          <a href="${params.portalUrl}/#/${params.locale}/registration" style="display: inline-block; background: #1B1550; color: #FFFFFF; text-decoration: none; padding: 12px 20px; border-radius: 5px; font-weight: 600; font-size: 14px;">
            ${isId ? 'Buka & Cetak E-Ticket QR' : 'View & Print QR E-Ticket'}
          </a>
        </p>
        <p style="font-size: 12px; color: #6B6291; margin-bottom: 0;">APPC 2026 Secretariat · secretariat@appc2026.org</p>
      </div>
    </div>
  `;

  return sendResendEmail({ to: params.to, subject, html });
}

export async function sendAbstractDecisionEmail(params: {
  to: string;
  authorName: string;
  abstractCode: string;
  title: string;
  status: string;
  score: number;
  comments: string;
}) {
  const subject = `[APPC 2026] Scientific Abstract Decision (${params.status}) — ${params.abstractCode}`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #E4E1F2; border-radius: 8px; overflow: hidden;">
      <div style="background: #1B1550; color: #FFFFFF; padding: 20px 28px;">
        <div style="display: inline-block; background: #FDE449; color: #120D3A; font-weight: 700; font-size: 11px; padding: 3px 8px; border-radius: 3px;">APPC 2026 SCIENTIFIC COMMITTEE</div>
        <h2 style="margin: 10px 0 0; font-size: 20px; font-weight: 600;">Abstract Review Decision</h2>
      </div>
      <div style="padding: 24px 28px; color: #1B1550; line-height: 1.6;">
        <p style="margin-top: 0;">Dear <strong>${params.authorName}</strong>,</p>
        <p>The Scientific Committee has completed peer review for your manuscript:</p>
        <div style="background: #F7F7FD; border: 1px solid #D8D4EB; border-radius: 6px; padding: 16px; margin: 16px 0; font-size: 14px;">
          <div><strong>Code:</strong> <code>${params.abstractCode}</code></div>
          <div><strong>Title:</strong> ${params.title}</div>
          <div><strong>Decision:</strong> <strong>${params.status}</strong> (Score: ${params.score}/100)</div>
          <div style="margin-top: 10px;"><strong>Reviewer Comments:</strong><br/>${params.comments}</div>
        </div>
        <p style="font-size: 12px; color: #6B6291; margin-bottom: 0;">APPC 2026 Scientific Secretariat · abstracts@appc2026.org</p>
      </div>
    </div>
  `;

  return sendResendEmail({ to: params.to, subject, html });
}
