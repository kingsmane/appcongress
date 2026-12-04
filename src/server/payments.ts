import crypto from 'crypto';

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a.toLowerCase());
  const bufB = Buffer.from(b.toLowerCase());
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getPaymentGatewayConfig() {
  const midtransServerKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();
  const stripeSecretKey = (process.env.STRIPE_SECRET_KEY || '').trim();
  return {
    midtransEnabled: midtransServerKey.length > 0,
    midtransIsProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
    stripeEnabled: stripeSecretKey.length > 0,
  };
}

// ============================================================================
// Midtrans Snap (IDR)
// ============================================================================

export async function createMidtransSnapTransaction(params: {
  orderId: string;
  grossAmountIDR: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  itemName: string;
  finishUrl: string;
}): Promise<{ token: string; redirectUrl: string }> {
  const serverKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();
  if (!serverKey) {
    throw new Error('MIDTRANS_SERVER_KEY is not configured.');
  }
  const isProd = process.env.MIDTRANS_IS_PRODUCTION === 'true';
  const endpoint = isProd
    ? 'https://app.midtrans.com/snap/v1/transactions'
    : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

  const authHeader = `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: authHeader,
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: params.orderId,
        gross_amount: Math.round(params.grossAmountIDR),
      },
      item_details: [
        {
          id: params.orderId,
          price: Math.round(params.grossAmountIDR),
          quantity: 1,
          name: params.itemName.slice(0, 50),
        },
      ],
      customer_details: {
        first_name: params.customerName,
        email: params.customerEmail,
        phone: params.customerPhone,
      },
      callbacks: {
        finish: params.finishUrl,
      },
    }),
  });

  const json = (await res.json()) as { token?: string; redirect_url?: string; error_messages?: string[] };
  if (!res.ok || !json.token || !json.redirect_url) {
    throw new Error(json.error_messages?.join('; ') || `Midtrans API error (${res.status})`);
  }

  return { token: json.token, redirectUrl: json.redirect_url };
}

export function verifyMidtransWebhookSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): boolean {
  const serverKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();
  if (!serverKey || !params.signatureKey) return false;
  const expected = crypto
    .createHash('sha512')
    .update(`${params.orderId}${params.statusCode}${params.grossAmount}${serverKey}`)
    .digest('hex');
  return timingSafeHexEqual(params.signatureKey, expected);
}

// ============================================================================
// Stripe Checkout (USD)
// ============================================================================

export async function createStripeCheckoutSession(params: {
  registrationNumber: string;
  amountUSD: number;
  customerEmail: string;
  itemName: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<{ sessionId: string; url: string }> {
  const secretKey = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!secretKey) {
    throw new Error('STRIPE_SECRET_KEY is not configured.');
  }

  const form = new URLSearchParams();
  form.set('mode', 'payment');
  form.set('client_reference_id', params.registrationNumber);
  form.set('customer_email', params.customerEmail);
  form.set('success_url', params.successUrl);
  form.set('cancel_url', params.cancelUrl);
  form.set('metadata[registrationNumber]', params.registrationNumber);
  form.set('line_items[0][quantity]', '1');
  form.set('line_items[0][price_data][currency]', 'usd');
  form.set('line_items[0][price_data][unit_amount]', String(Math.round(params.amountUSD * 100)));
  form.set('line_items[0][price_data][product_data][name]', params.itemName);

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });

  const json = (await res.json()) as { id?: string; url?: string; error?: { message?: string } };
  if (!res.ok || !json.id || !json.url) {
    throw new Error(json.error?.message || `Stripe API error (${res.status})`);
  }

  return { sessionId: json.id, url: json.url };
}

export function verifyStripeWebhookSignature(rawBody: string, signatureHeader: string | undefined): boolean {
  const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
  if (!webhookSecret || !signatureHeader) return false;

  const parts = signatureHeader.split(',').reduce<Record<string, string[]>>((acc, item) => {
    const [k, v] = item.split('=');
    if (k && v) {
      const key = k.trim();
      acc[key] = acc[key] || [];
      acc[key].push(v.trim());
    }
    return acc;
  }, {});

  const timestamp = parts.t?.[0];
  const signatures = parts.v1 || [];
  if (!timestamp || signatures.length === 0) return false;

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum) || Math.abs(Math.floor(Date.now() / 1000) - tsNum) > 300) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex');

  return signatures.some((sig) => timingSafeHexEqual(sig, expected));
}
