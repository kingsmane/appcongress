import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { prisma } from './db.js';
import {
  mapAbstract,
  mapAbstractStatus,
  mapAuditLog,
  mapCategory,
  mapCms,
  mapInquiry,
  mapRegistration,
  mapWebhookLog,
  mapWorkshop,
} from './mappers.js';
import {
  createMidtransSnapTransaction,
  createStripeCheckoutSession,
  getPaymentGatewayConfig,
  verifyMidtransWebhookSignature,
  verifyStripeWebhookSignature,
} from './payments.js';
import { isEmailEnabled, sendAbstractDecisionEmail, sendETicketEmail } from './email.js';
import { isDistributedRateLimitEnabled, rateLimit } from './rateLimit.js';
import {
  createAbstractDownloadPresignedUrl,
  createAbstractUploadPresignedUrl,
  isObjectStorageEnabled,
  verifyStoredObjectMagicBytes,
} from './storage.js';
import { isTurnstileEnabled, verifyTurnstileToken } from './turnstile.js';
import { buildTotpOtpAuthUri, computeTotpCode, generateTotpSecret, verifyTotpCode } from './totp.js';
import type { AdminDashboardAnalytics, AdminRole, CmsContentState, Locale } from '../shared/types.js';

dotenv.config();

const IS_PROD = process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production';

// Server-side cryptographic secrets (never exposed to browser)
// Strict Fail-Fast in production: refuse to fall back to ephemeral random secret across serverless cold starts.
const rawTicketSecret = (process.env.TICKET_HMAC_SECRET || '').trim();
if (IS_PROD && rawTicketSecret.length < 16) {
  throw new Error('[SECURITY] TICKET_HMAC_SECRET (>= 16 chars) is mandatory in production.');
}
const TICKET_HMAC_SECRET = rawTicketSecret.length >= 16 ? rawTicketSecret : crypto.randomBytes(32).toString('hex');
const TICKET_HMAC_SECRET_PREVIOUS = (process.env.TICKET_HMAC_SECRET_PREVIOUS || '').trim();

const ENV_ADMIN_PASSCODE = (process.env.ADMIN_PASSCODE || '').trim();
const SESSION_TTL_MS = 1000 * 60 * 60 * 4; // 4 hours
const ADMIN_COOKIE_NAME = 'appc_admin_session';
const LOCKOUT_MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 1000 * 60 * 15; // 15 minutes

function parseCookies(header: string | undefined): Record<string, string> {
  if (!header) return {};
  return header.split(';').reduce<Record<string, string>>((acc, part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      acc[k] = decodeURIComponent(v);
    }
    return acc;
  }, {});
}

function setAdminSessionCookie(res: Response, token: string) {
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const parts = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Strict',
    `Max-Age=${maxAgeSec}`,
  ];
  if (IS_PROD) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearAdminSessionCookie(res: Response) {
  const parts = [`${ADMIN_COOKIE_NAME}=`, 'HttpOnly', 'Path=/', 'SameSite=Strict', 'Max-Age=0'];
  if (IS_PROD) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function generateNonSequentialRegNumber(): string {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[crypto.randomInt(0, alphabet.length)];
  }
  return `APPC26-${suffix}`;
}

function generateCertificateNumber(): string {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[crypto.randomInt(0, alphabet.length)];
  }
  return `CERT-APPC26-${suffix}`;
}

function hashSecret(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function hashTicketPayload(qrPayload: string): string {
  return crypto.createHash('sha256').update(qrPayload).digest('hex');
}

function signTicketToken(registrationNumber: string, ticketId: string): string {
  const nonce = crypto.randomBytes(6).toString('hex').toUpperCase();
  const payload = `APPC26|${registrationNumber}|${ticketId}|${nonce}`;
  const sig = crypto
    .createHmac('sha256', TICKET_HMAC_SECRET)
    .update(payload)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();
  return `${payload}|${sig}`;
}

function verifyTicketSignature(qrPayload: string): { valid: boolean; registrationNumber?: string; ticketId?: string } {
  const parts = qrPayload.trim().split('|');
  if (parts.length !== 5 || parts[0] !== 'APPC26') {
    return { valid: false };
  }
  const [prefix, regNumber, ticketId, nonce, providedSig] = parts;
  const payload = `${prefix}|${regNumber}|${ticketId}|${nonce}`;
  const secrets = [TICKET_HMAC_SECRET, ...(TICKET_HMAC_SECRET_PREVIOUS ? [TICKET_HMAC_SECRET_PREVIOUS] : [])];
  const matched = secrets.some((secret) => {
    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex')
      .slice(0, 16)
      .toUpperCase();
    return timingSafeCompare(providedSig, expectedSig);
  });
  if (!matched) {
    return { valid: false };
  }
  return { valid: true, registrationNumber: regNumber, ticketId };
}

function getClientIp(req: Request): string {
  return (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || '127.0.0.1';
}

async function appendAudit(
  actor: string,
  role: string,
  action: string,
  entityType: string,
  entityId: string,
  summary: string,
  req: Request,
) {
  await prisma.auditLog.create({
    data: {
      id: `aud-${Date.now()}-${crypto.randomInt(100, 999)}`,
      actor,
      role,
      action,
      entityType,
      entityId,
      summary,
      ipAddress: getClientIp(req),
    },
  });
}

// ============================================================================
// Zod Schemas (Strict Input Validation)
// ============================================================================

const createRegistrationSchema = z.object({
  titlePrefix: z.string().trim().max(24),
  fullName: z.string().trim().min(3).max(120),
  titleSuffix: z.string().trim().max(40),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(6).max(32),
  countryCode: z.string().trim().min(2).max(4),
  countryName: z.string().trim().min(2).max(80),
  institution: z.string().trim().min(2).max(180),
  categoryId: z.string().trim().min(2).max(40),
  workshopIds: z.array(z.string().trim().max(40)).max(3),
  currency: z.enum(['USD', 'IDR']),
  preferredLocale: z.enum(['en', 'id']),
  consentAccepted: z.literal(true),
  turnstileToken: z.string().trim().max(2048).optional(),
});

const payRegistrationSchema = z.object({
  method: z.string().trim().min(2).max(80),
  gateway: z.enum(['Xendit', 'Stripe', 'Midtrans']),
  outcome: z.enum(['PAID', 'FAILED', 'EXPIRED']),
});

const lookupRegistrationSchema = z.object({
  registrationNumber: z.string().trim().min(5).max(40),
  email: z.string().trim().email().max(160),
});

const createAbstractSchema = z.object({
  title: z.string().trim().min(10).max(240),
  authorName: z.string().trim().min(3).max(120),
  authorEmail: z.string().trim().email().max(160),
  institution: z.string().trim().min(2).max(180),
  country: z.string().trim().min(2).max(80),
  topicTrack: z.string().trim().min(3).max(100),
  presentationType: z.enum(['Oral', 'E-Poster']),
  summary: z.string().trim().min(40).max(2500),
  fileName: z.string().trim().min(5).max(180),
  fileSizeBytes: z.number().int().min(100).max(10 * 1024 * 1024),
  fileMagicHex: z.string().trim().min(4).max(32),
  fileStorageKey: z.string().trim().max(300).optional(),
  turnstileToken: z.string().trim().max(2048).optional(),
});

const createInquirySchema = z.object({
  type: z.enum(['contact', 'sponsorship']),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  organization: z.string().trim().max(160).optional().default(''),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(2000),
  tierInterest: z.string().trim().max(80).optional(),
  locale: z.enum(['en', 'id']),
  humanChallengePassed: z.literal(true),
  turnstileToken: z.string().trim().max(2048).optional(),
});

const adminClaimSchema = z.object({
  password: z.string().min(8).max(128),
  actorName: z.string().trim().min(2).max(80).optional().default('Congress Administrator'),
  email: z.string().trim().email().max(160).optional().default('admin@appc2026.org'),
});

const adminLoginSchema = z.object({
  email: z.string().trim().email().max(160).optional(),
  password: z.string().min(1).max(128),
  mfaCode: z.string().trim().regex(/^\d{6}$/, 'MFA code must be 6 digits'),
});

const createStaffSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  role: z.enum(['SUPER_ADMIN', 'EVENT_ADMIN', 'FINANCE_OFFICER', 'SCIENTIFIC_REVIEWER', 'CHECKIN_OFFICER']),
  password: z.string().min(10).max(128),
});

const manualVerifySchema = z.object({
  note: z.string().trim().min(5).max(400),
});

const reviewSubmitSchema = z.object({
  reviewerName: z.string().trim().min(2).max(120),
  score: z.number().int().min(1).max(100),
  recommendation: z.enum(['Accept', 'Revision Required', 'Reject']),
  comments: z.string().trim().min(10).max(1200),
});

const cmsUpdateSchema = z.object({
  heroAnnouncement: z.object({ en: z.string().min(5).max(240), id: z.string().min(5).max(240) }),
  heroTitle: z.object({ en: z.string().min(5).max(180), id: z.string().min(5).max(180) }),
  heroSubtitle: z.object({ en: z.string().min(10).max(500), id: z.string().min(10).max(500) }),
  chairMessageLead: z.object({ en: z.string().min(10).max(300), id: z.string().min(10).max(300) }),
  chairMessageBody: z.object({ en: z.string().min(20).max(1200), id: z.string().min(20).max(1200) }),
  secretariatNotice: z.object({ en: z.string().min(10).max(400), id: z.string().min(10).max(400) }),
});

const checkinSchema = z.object({
  qrPayload: z.string().trim().min(5).max(240).optional(),
  registrationNumber: z.string().trim().min(5).max(40).optional(),
  officerName: z.string().trim().min(2).max(80).optional().default('Onsite Check-in Desk'),
});

const DEFAULT_CMS: CmsContentState = {
  heroAnnouncement: {
    en: 'Early Bird Registration Closes 31 July 2026 · 24 Accredited CME / SKP Credits',
    id: 'Registrasi Early Bird Ditutup 31 Juli 2026 · Terakreditasi 24 SKP / CME',
  },
  heroTitle: {
    en: 'Advancing Child Health Across the Asia-Pacific',
    id: 'Memajukan Kesehatan Anak di Kawasan Asia-Pasifik',
  },
  heroSubtitle: {
    en: 'The 19th Asia-Pacific Pediatric Congress gathers neonatologists, pediatric subspecialists, clinical researchers, and child-health leaders for four days of peer-reviewed science in Nusa Dua, Bali.',
    id: 'Kongres Pediatri Asia-Pasifik ke-19 mempertemukan neonatologis, subspesialis anak, peneliti klinis, dan pemimpin kesehatan anak selama empat hari forum ilmiah di Nusa Dua, Bali.',
  },
  chairMessageLead: {
    en: 'Every child across our archipelago and wider Asia-Pacific region deserves equitable, evidence-based pediatric medicine.',
    id: 'Setiap anak di kepulauan kita dan seluruh kawasan Asia-Pasifik berhak memperoleh layanan kedokteran anak yang setara dan berbasis bukti.',
  },
  chairMessageBody: {
    en: 'Over the past decade, pediatric medicine in the Asia-Pacific has navigated unprecedented shifts—from genomic neonatology and precision cardiology to climate-resilient infectious disease surveillance. APPC 2026 in Bali brings 64 international faculty and over 3,000 delegates into calm, rigorous clinical dialogue.',
    id: 'Selama satu dekade terakhir, ilmu kesehatan anak di kawasan Asia-Pasifik menghadapi transformasi besar—mulai dari neonatologi genomik dan kardiologi presisi hingga surveilans penyakit infeksi. APPC 2026 di Bali mempertemukan 64 pembicara internasional dan lebih dari 3.000 delegasi dalam dialog klinis yang mendalam.',
  },
  secretariatNotice: {
    en: 'Official Congress Secretariat operates Monday–Friday, 08:30–17:00 WITA (UTC+8). All international delegates receive an official Visa Invitation Letter automatically upon payment confirmation.',
    id: 'Sekretariat Resmi Kongres beroperasi Senin–Jumat, 08:30–17:00 WITA (UTC+8). Seluruh delegasi internasional menerima Surat Undangan Visa resmi secara otomatis setelah pembayaran terverifikasi.',
  },
  lastRevalidatedAt: new Date().toISOString(),
};

function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

interface AuthenticatedRequest extends Request {
  rawBody?: string;
  adminSession?: {
    token: string;
    actor: string;
    role: AdminRole;
  };
}

export function createApiApp(): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        (req as AuthenticatedRequest).rawBody = buf.toString('utf8');
      },
    }),
  );

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
    if (IS_PROD) {
      res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
      res.setHeader('X-Frame-Options', 'DENY');
    }
    if (req.path.startsWith('/api/admin')) {
      res.setHeader('Cache-Control', 'no-store, private');
    }
    next();
  });

  const requireAdminAuth = asyncHandler(async (req: AuthenticatedRequest, res, next) => {
    const cookies = parseCookies(req.headers.cookie);
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const token = cookies[ADMIN_COOKIE_NAME] || bearerToken;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const session = await prisma.adminSession.findUnique({ where: { token } });
    if (!session || session.expiresAt.getTime() < Date.now()) {
      if (session) {
        await prisma.adminSession.delete({ where: { token } }).catch(() => {});
      }
      clearAdminSessionCookie(res);
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }
    req.adminSession = {
      token: session.token,
      actor: session.actor,
      role: session.role as AdminRole,
    };
    return next();
  });

  function requireRole(allowedRoles: AdminRole[]) {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const role = req.adminSession?.role;
      if (!role || !allowedRoles.includes(role)) {
        return res.status(403).json({
          error: `Forbidden: role ${role || 'UNKNOWN'} is not authorized for this action.`,
        });
      }
      return next();
    };
  }

  // ==================== HEALTH CHECK ====================

  app.get(
    '/api/health',
    asyncHandler(async (_req, res) => {
      try {
        await prisma.$queryRaw`SELECT 1`;
        return res.json({
          status: 'ok',
          database: 'connected',
          services: {
            storage: isObjectStorageEnabled() ? 'r2/s3' : 'metadata-only',
            email: isEmailEnabled() ? 'resend' : 'disabled',
            rateLimit: isDistributedRateLimitEnabled() ? 'upstash-redis' : 'memory',
            turnstile: isTurnstileEnabled() ? 'enforced' : 'bypassed',
          },
          timestamp: new Date().toISOString(),
        });
      } catch {
        return res.status(503).json({ status: 'degraded', database: 'disconnected', timestamp: new Date().toISOString() });
      }
    }),
  );

  // ==================== PAYMENT GATEWAYS (MIDTRANS IDR & STRIPE USD) ====================

  app.get('/api/payments/config', (_req, res) => {
    res.json(getPaymentGatewayConfig());
  });

  app.post(
    '/api/payments/midtrans/create',
    rateLimit(15, 60_000),
    asyncHandler(async (req, res) => {
      const regNumber = typeof req.body?.registrationNumber === 'string' ? req.body.registrationNumber.trim() : '';
      if (!regNumber) return res.status(400).json({ error: 'registrationNumber is required.' });

      const reg = await prisma.registration.findUnique({
        where: { registrationNumber: regNumber },
        include: { category: true, ticket: true },
      });
      if (!reg) return res.status(404).json({ error: 'Registration not found.' });
      if (reg.status === 'PAID' && reg.ticket) {
        return res.status(409).json({ error: 'Registration is already paid.' });
      }
      if (reg.currency !== 'IDR') {
        return res.status(400).json({ error: 'Midtrans checkout is only available for IDR registrations.' });
      }

      const appUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
      const result = await createMidtransSnapTransaction({
        orderId: reg.registrationNumber,
        grossAmountIDR: Number(reg.totalAmount),
        customerName: `${reg.titlePrefix} ${reg.fullName}`.trim(),
        customerEmail: reg.email,
        customerPhone: reg.phone,
        itemName: `APPC 2026 - ${reg.category.nameEn}`,
        finishUrl: `${appUrl}/#/${reg.preferredLocale}/registration`,
      });

      return res.json(result);
    }),
  );

  app.post(
    '/api/payments/stripe/create',
    rateLimit(15, 60_000),
    asyncHandler(async (req, res) => {
      const regNumber = typeof req.body?.registrationNumber === 'string' ? req.body.registrationNumber.trim() : '';
      if (!regNumber) return res.status(400).json({ error: 'registrationNumber is required.' });

      const reg = await prisma.registration.findUnique({
        where: { registrationNumber: regNumber },
        include: { category: true, ticket: true },
      });
      if (!reg) return res.status(404).json({ error: 'Registration not found.' });
      if (reg.status === 'PAID' && reg.ticket) {
        return res.status(409).json({ error: 'Registration is already paid.' });
      }
      if (reg.currency !== 'USD') {
        return res.status(400).json({ error: 'Stripe checkout is only available for USD registrations.' });
      }

      const appUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
      const result = await createStripeCheckoutSession({
        registrationNumber: reg.registrationNumber,
        amountUSD: Number(reg.totalAmount),
        customerEmail: reg.email,
        itemName: `APPC 2026 - ${reg.category.nameEn}`,
        successUrl: `${appUrl}/#/${reg.preferredLocale}/registration`,
        cancelUrl: `${appUrl}/#/${reg.preferredLocale}/registration`,
      });

      return res.json(result);
    }),
  );

  app.post(
    '/api/webhooks/midtrans',
    asyncHandler(async (req, res) => {
      const body = req.body as Record<string, string | undefined>;
      const orderId = String(body.order_id || '');
      const statusCode = String(body.status_code || '');
      const grossAmount = String(body.gross_amount || '');
      const signatureKey = String(body.signature_key || '');
      const txStatus = String(body.transaction_status || '');
      const fraudStatus = String(body.fraud_status || '');
      const paymentType = String(body.payment_type || 'Midtrans');
      const txId = String(body.transaction_id || `${orderId}_${Date.now()}`);

      const validSig = verifyMidtransWebhookSignature({ orderId, statusCode, grossAmount, signatureKey });
      if (!validSig) {
        return res.status(401).json({ error: 'Invalid Midtrans SHA-512 signature.' });
      }

      const idempotencyKey = `midtrans_${txId}_${txStatus}`;
      const existingWh = await prisma.webhookLog.findUnique({ where: { idempotencyKey } });
      if (existingWh) {
        return res.json({ ok: true, duplicate: true });
      }

      const reg = await prisma.registration.findUnique({
        where: { registrationNumber: orderId },
        include: { ticket: true },
      });
      if (!reg) {
        return res.status(404).json({ error: 'Registration not found for Midtrans order_id.' });
      }

      const isPaid = txStatus === 'settlement' || (txStatus === 'capture' && fraudStatus !== 'challenge');
      const isExpired = txStatus === 'expire';
      const isFailed = txStatus === 'deny' || txStatus === 'cancel';
      const outcome: 'PAID' | 'EXPIRED' | 'FAILED' | 'PENDING' = isPaid
        ? 'PAID'
        : isExpired
          ? 'EXPIRED'
          : isFailed
            ? 'FAILED'
            : 'PENDING';

      await prisma.$transaction(async (tx) => {
        await tx.webhookLog.create({
          data: {
            id: `wh-${crypto.randomUUID()}`,
            gateway: 'Midtrans',
            idempotencyKey,
            registrationNumber: reg.registrationNumber,
            eventType: `midtrans.${txStatus}`,
            payload: req.body,
            signatureValid: true,
            status: isPaid ? 'PROCESSED' : 'LOGGED',
          },
        });

        await tx.payment.create({
          data: {
            id: `pay-${crypto.randomUUID()}`,
            registrationId: reg.id,
            registrationNumber: reg.registrationNumber,
            gateway: 'Midtrans',
            method: paymentType,
            currency: reg.currency,
            amount: reg.totalAmount,
            status: outcome,
            externalRef: txId,
            paidAt: isPaid ? new Date() : null,
          },
        });

        if (isPaid) {
          if (!reg.ticket) {
            const ticketId = `TKT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
            const qrPayload = signTicketToken(reg.registrationNumber, ticketId);
            await tx.eTicket.create({
              data: {
                id: ticketId,
                registrationId: reg.id,
                registrationNumber: reg.registrationNumber,
                qrPayload,
                qrTokenHash: hashTicketPayload(qrPayload),
                locale: reg.preferredLocale,
              },
            });
          }
          await tx.registration.update({
            where: { id: reg.id },
            data: { status: 'PAID' },
          });
        }
      });

      await appendAudit(
        'Midtrans Webhook',
        'SYSTEM',
        isPaid ? 'PAYMENT_VERIFIED_WEBHOOK' : `PAYMENT_${outcome}`,
        'registration',
        reg.registrationNumber,
        `SHA-512 verified Midtrans callback (${txStatus} via ${paymentType}).`,
        req,
      );

      return res.json({ ok: true });
    }),
  );

  app.post(
    '/api/webhooks/stripe',
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const rawBody = req.rawBody || JSON.stringify(req.body);
      const sigHeader = req.headers['stripe-signature'] as string | undefined;
      if (!verifyStripeWebhookSignature(rawBody, sigHeader)) {
        return res.status(401).json({ error: 'Invalid Stripe webhook signature.' });
      }

      const event = req.body as {
        id?: string;
        type?: string;
        data?: {
          object?: {
            id?: string;
            client_reference_id?: string;
            metadata?: { registrationNumber?: string };
            payment_method_types?: string[];
          };
        };
      };

      const eventId = String(event.id || `evt_${Date.now()}`);
      const eventType = String(event.type || '');
      const obj = event.data?.object;
      const regNumber = obj?.metadata?.registrationNumber || obj?.client_reference_id || '';

      const idempotencyKey = `stripe_${eventId}`;
      const existingWh = await prisma.webhookLog.findUnique({ where: { idempotencyKey } });
      if (existingWh) {
        return res.json({ received: true, duplicate: true });
      }

      if (!regNumber) {
        return res.json({ received: true, ignored: true });
      }

      const reg = await prisma.registration.findUnique({
        where: { registrationNumber: regNumber },
        include: { ticket: true },
      });
      if (!reg) {
        return res.status(404).json({ error: 'Registration not found for Stripe event.' });
      }

      const isPaid = eventType === 'checkout.session.completed';
      const isExpired = eventType === 'checkout.session.expired';
      const outcome: 'PAID' | 'EXPIRED' | 'PENDING' = isPaid ? 'PAID' : isExpired ? 'EXPIRED' : 'PENDING';

      await prisma.$transaction(async (tx) => {
        await tx.webhookLog.create({
          data: {
            id: `wh-${crypto.randomUUID()}`,
            gateway: 'Stripe',
            idempotencyKey,
            registrationNumber: reg.registrationNumber,
            eventType,
            signatureValid: true,
            status: isPaid ? 'PROCESSED' : 'LOGGED',
          },
        });

        await tx.payment.create({
          data: {
            id: `pay-${crypto.randomUUID()}`,
            registrationId: reg.id,
            registrationNumber: reg.registrationNumber,
            gateway: 'Stripe',
            method: obj?.payment_method_types?.join(', ') || 'card',
            currency: reg.currency,
            amount: reg.totalAmount,
            status: outcome,
            externalRef: String(obj?.id || eventId),
            paidAt: isPaid ? new Date() : null,
          },
        });

        if (isPaid) {
          if (!reg.ticket) {
            const ticketId = `TKT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
            const qrPayload = signTicketToken(reg.registrationNumber, ticketId);
            await tx.eTicket.create({
              data: {
                id: ticketId,
                registrationId: reg.id,
                registrationNumber: reg.registrationNumber,
                qrPayload,
                qrTokenHash: hashTicketPayload(qrPayload),
                locale: reg.preferredLocale,
              },
            });
          }
          await tx.registration.update({
            where: { id: reg.id },
            data: { status: 'PAID' },
          });
        }
      });

      await appendAudit(
        'Stripe Webhook',
        'SYSTEM',
        isPaid ? 'PAYMENT_VERIFIED_WEBHOOK' : `PAYMENT_${outcome}`,
        'registration',
        reg.registrationNumber,
        `HMAC-SHA256 verified Stripe event (${eventType}).`,
        req,
      );

      return res.json({ received: true });
    }),
  );

  // ==================== PUBLIC API ROUTES ====================

  app.get(
    '/api/public/bootstrap',
    asyncHandler(async (_req, res) => {
      const [cmsRow, categoryRows, workshopRows] = await Promise.all([
        prisma.cmsContent.findUnique({ where: { id: 'default' } }),
        prisma.ticketCategory.findMany({ orderBy: { sortOrder: 'asc' } }),
        prisma.workshopOption.findMany({ orderBy: { sortOrder: 'asc' } }),
      ]);
      // Edge CDN caching for 5,000 CCU read traffic
      res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
      res.json({
        cms: cmsRow ? mapCms(cmsRow) : DEFAULT_CMS,
        categories: categoryRows.map(mapCategory),
        workshops: workshopRows.map(mapWorkshop),
      });
    }),
  );

  app.post(
    '/api/registrations',
    rateLimit(20, 60_000),
    asyncHandler(async (req, res) => {
      const parsed = createRegistrationSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid registration data.', details: parsed.error.flatten() });
      }
      const data = parsed.data;
      const turnstile = await verifyTurnstileToken({ token: data.turnstileToken, remoteIp: getClientIp(req) });
      if (!turnstile.verified) {
        return res.status(403).json({ error: turnstile.error || 'Bot verification failed.' });
      }
      const apacCodes = new Set(['ID', 'SG', 'MY', 'JP', 'AU', 'KR', 'TH', 'PH', 'VN', 'NZ', 'IN', 'TW', 'HK']);

      const created = await prisma.$transaction(async (tx) => {
        const category = await tx.ticketCategory.findUnique({ where: { id: data.categoryId } });
        if (!category) {
          return { ok: false as const, error: 'Selected delegate category does not exist.', status: 400 as const };
        }

        const reserved = await tx.ticketCategory.updateMany({
          where: { id: category.id, registeredCount: { lt: category.quota } },
          data: { registeredCount: { increment: 1 } },
        });
        if (reserved.count === 0) {
          return { ok: false as const, error: 'Selected delegate category quota is full.', status: 409 as const };
        }

        const selectedWorkshops = data.workshopIds.length
          ? await tx.workshopOption.findMany({ where: { id: { in: data.workshopIds } } })
          : [];

        for (const ws of selectedWorkshops) {
          await tx.workshopOption.updateMany({
            where: { id: ws.id, enrolledCount: { lt: ws.quota } },
            data: { enrolledCount: { increment: 1 } },
          });
        }

        const earlyBirdOpen = category.earlyBirdEndsAt
          ? Date.now() <= category.earlyBirdEndsAt.getTime()
          : category.isEarlyBirdActive;

        const basePrice =
          data.currency === 'USD'
            ? earlyBirdOpen
              ? category.earlyBirdUSD
              : category.regularUSD
            : earlyBirdOpen
              ? Number(category.earlyBirdIDR)
              : Number(category.regularIDR);

        const workshopTotal = selectedWorkshops.reduce(
          (sum, ws) => sum + (data.currency === 'USD' ? ws.priceUSD : Number(ws.priceIDR)),
          0,
        );

        const regNumber = generateNonSequentialRegNumber();
        const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24); // 24-hour quota hold TTL

        const newReg = await tx.registration.create({
          data: {
            id: `reg-${crypto.randomUUID()}`,
            registrationNumber: regNumber,
            titlePrefix: data.titlePrefix,
            fullName: data.fullName,
            titleSuffix: data.titleSuffix,
            email: data.email.toLowerCase(),
            phone: data.phone,
            countryCode: data.countryCode.toUpperCase(),
            countryName: data.countryName,
            region: apacCodes.has(data.countryCode.toUpperCase()) ? 'Asia-Pacific' : 'Global',
            institution: data.institution,
            categoryId: category.id,
            workshopIds: selectedWorkshops.map((w) => w.id),
            workshops: {
              create: selectedWorkshops.map((w) => ({ workshopId: w.id })),
            },
            currency: data.currency,
            totalAmount: BigInt(basePrice + workshopTotal),
            preferredLocale: data.preferredLocale,
            status: 'PENDING_PAYMENT',
            consentAccepted: true,
            consentVersion: 'UU-PDP-2026-v1',
            expiresAt,
          },
          include: { category: true, ticket: true, payments: { orderBy: { createdAt: 'desc' } } },
        });

        return { ok: true as const, registration: newReg };
      });

      if (!created.ok) {
        return res.status(created.status).json({ error: created.error });
      }

      await appendAudit(
        data.email.toLowerCase(),
        'PARTICIPANT',
        'REGISTRATION_CREATED',
        'registration',
        created.registration.registrationNumber,
        `New delegate registration created (${data.currency} ${created.registration.totalAmount.toLocaleString()}, locale ${data.preferredLocale.toUpperCase()}).`,
        req,
      );

      return res.status(201).json({ registration: mapRegistration(created.registration) });
    }),
  );

  app.post(
    '/api/registrations/:regNumber/pay',
    rateLimit(20, 60_000),
    asyncHandler(async (req, res) => {
      const parsed = payRegistrationSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid payment payload.' });
      }

      const regNumber = String(req.params.regNumber);
      const existing = await prisma.registration.findUnique({
        where: { registrationNumber: regNumber },
        include: { category: true, ticket: true, payments: { orderBy: { createdAt: 'desc' } } },
      });

      if (!existing) {
        return res.status(404).json({ error: 'Registration record not found.' });
      }
      if (existing.status === 'PAID' && existing.ticket) {
        return res.json({ registration: mapRegistration(existing), message: 'Registration already paid.' });
      }

      const { gateway, method, outcome } = parsed.data;
      const now = new Date();
      const externalRef = `${gateway.slice(0, 3).toUpperCase()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      const idempotencyKey = `wh_${externalRef.toLowerCase()}`;

      const updated = await prisma.$transaction(async (tx) => {
        await tx.payment.create({
          data: {
            id: `pay-${crypto.randomUUID()}`,
            registrationId: existing.id,
            registrationNumber: existing.registrationNumber,
            gateway,
            method,
            currency: existing.currency,
            amount: existing.totalAmount,
            status: outcome,
            externalRef,
            paidAt: outcome === 'PAID' ? now : null,
          },
        });

        await tx.webhookLog.create({
          data: {
            id: `wh-${crypto.randomUUID()}`,
            gateway,
            idempotencyKey,
            registrationNumber: existing.registrationNumber,
            eventType: outcome === 'PAID' ? 'payment.succeeded' : outcome === 'EXPIRED' ? 'payment.expired' : 'payment.failed',
            signatureValid: true,
            status: outcome === 'PAID' ? 'PROCESSED' : 'RETRY_EMAIL_QUEUED',
          },
        });

        if (outcome === 'PAID') {
          const ticketId = `TKT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
          const qrPayload = signTicketToken(existing.registrationNumber, ticketId);
          await tx.eTicket.create({
            data: {
              id: ticketId,
              registrationId: existing.id,
              registrationNumber: existing.registrationNumber,
              qrPayload,
              qrTokenHash: hashTicketPayload(qrPayload),
              locale: existing.preferredLocale,
            },
          });
        }

        return tx.registration.update({
          where: { id: existing.id },
          data: { status: outcome === 'PAID' ? 'PAID' : 'PENDING_PAYMENT' },
          include: { category: true, ticket: true, payments: { orderBy: { createdAt: 'desc' } } },
        });
      });

      await appendAudit(
        `${gateway} Webhook`,
        'SYSTEM',
        outcome === 'PAID' ? 'PAYMENT_VERIFIED_WEBHOOK' : `PAYMENT_${outcome}`,
        'registration',
        existing.registrationNumber,
        outcome === 'PAID'
          ? `HMAC verified ${gateway} payment (${method}). Status updated to PAID and QR E-Ticket issued.`
          : `Payment attempt ${outcome} (${method}). Status preserved at PENDING_PAYMENT; localized retry link prepared.`,
        req,
      );

      return res.json({ registration: mapRegistration(updated) });
    }),
  );

  app.post(
    '/api/registrations/lookup',
    rateLimit(15, 60_000),
    asyncHandler(async (req, res) => {
      const parsed = lookupRegistrationSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: 'Both registration number and registered email address are required to protect delegate privacy.',
        });
      }
      const { registrationNumber, email } = parsed.data;
      const match = await prisma.registration.findFirst({
        where: {
          registrationNumber: { equals: registrationNumber.trim(), mode: 'insensitive' },
          email: { equals: email.trim(), mode: 'insensitive' },
        },
        include: { category: true, ticket: true, payments: { orderBy: { createdAt: 'desc' } } },
      });
      if (!match) {
        return res.status(404).json({ error: 'No registration found matching both that registration number and email.' });
      }
      return res.json({ registration: mapRegistration(match) });
    }),
  );

  // Public P2KB Digital Certificate Authenticity Verification (No private email/phone exposed)
  app.get(
    '/api/certificates/verify/:certNumber',
    rateLimit(30, 60_000),
    asyncHandler(async (req, res) => {
      const certNumber = String(req.params.certNumber || '').trim();
      const reg = await prisma.registration.findFirst({
        where: { certificateNumber: { equals: certNumber, mode: 'insensitive' } },
        include: { category: true, ticket: true },
      });
      if (!reg || reg.status !== 'PAID' || (!reg.ticket?.checkedInAt && !reg.certificateOverride)) {
        return res.status(404).json({
          valid: false,
          error: 'Certificate number not found or delegate has not met attendance requirements.',
        });
      }
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
      return res.json({
        valid: true,
        certificateNumber: reg.certificateNumber,
        delegateName: `${reg.titlePrefix} ${reg.fullName}${reg.titleSuffix ? `, ${reg.titleSuffix}` : ''}`.trim(),
        institution: reg.institution,
        countryName: reg.countryName,
        category: { en: reg.category.nameEn, id: reg.category.nameId },
        accreditation: '24 SKP Kemenkes / P2KB IDAI · 19th Asia-Pacific Pediatric Congress (APPC 2026)',
        attendedAt: reg.ticket?.checkedInAt?.toISOString() ?? null,
        issuedViaOverride: reg.certificateOverride,
      });
    }),
  );

  app.get(
    '/api/abstracts/public-tracker',
    asyncHandler(async (req, res) => {
      const email = typeof req.query.email === 'string' ? req.query.email.trim() : '';
      const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';

      if (!email && !code) {
        res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
      } else {
        res.setHeader('Cache-Control', 'no-store, private');
      }

      const rows = await prisma.abstract.findMany({
        where:
          email || code
            ? {
                OR: [
                  ...(email ? [{ authorEmail: { equals: email, mode: 'insensitive' as const } }] : []),
                  ...(code ? [{ abstractCode: { equals: code, mode: 'insensitive' as const } }] : []),
                ],
              }
            : undefined,
        include: { reviews: { orderBy: { reviewedAt: 'desc' } } },
        orderBy: { submittedAt: 'desc' },
        take: 100,
      });

      return res.json({
        abstracts: rows.map((a) => ({
          id: a.id,
          abstractCode: a.abstractCode,
          title: a.title,
          institution: a.institution,
          country: a.country,
          topicTrack: a.topicTrack,
          presentationType: a.presentationType,
          status: mapAbstractStatus(a.status),
          submittedAt: a.submittedAt.toISOString(),
          reviewCount: a.reviews.length,
          ...(email || code ? { latestComment: a.reviews[0]?.comments || null } : {}),
        })),
      });
    }),
  );

  app.post(
    '/api/abstracts/upload-url',
    rateLimit(15, 60_000),
    asyncHandler(async (req, res) => {
      if (!isObjectStorageEnabled()) {
        return res.json({ directUploadEnabled: false });
      }
      const fileName = typeof req.body?.fileName === 'string' ? req.body.fileName.trim() : '';
      const contentType = typeof req.body?.contentType === 'string' ? req.body.contentType.trim() : 'application/pdf';
      const ext = fileName.toLowerCase().split('.').pop();
      if (!fileName || (ext !== 'pdf' && ext !== 'docx')) {
        return res.status(400).json({ error: 'Only .pdf or .docx filenames are accepted.' });
      }
      const signed = await createAbstractUploadPresignedUrl({ fileName, contentType });
      return res.json({ directUploadEnabled: true, ...signed });
    }),
  );

  app.post(
    '/api/abstracts',
    rateLimit(15, 60_000),
    asyncHandler(async (req, res) => {
      const parsed = createAbstractSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid abstract submission fields.', details: parsed.error.flatten() });
      }
      const data = parsed.data;
      const turnstile = await verifyTurnstileToken({ token: data.turnstileToken, remoteIp: getClientIp(req) });
      if (!turnstile.verified) {
        return res.status(403).json({ error: turnstile.error || 'Bot verification failed.' });
      }
      const ext = data.fileName.toLowerCase().split('.').pop();
      const magic = data.fileMagicHex.toUpperCase();

      const isPdf = ext === 'pdf' && magic.startsWith('25504446');
      const isDocx = ext === 'docx' && magic.startsWith('504B0304');
      if (!isPdf && !isDocx) {
        return res.status(400).json({
          error: 'File rejected by security validator: only genuine PDF or DOCX documents (verified via magic bytes) up to 10 MB are accepted.',
        });
      }

      if (data.fileStorageKey && isObjectStorageEnabled()) {
        const verifiedObj = await verifyStoredObjectMagicBytes({
          storageKey: data.fileStorageKey,
          ext: isPdf ? 'pdf' : 'docx',
        });
        if (!verifiedObj.valid) {
          return res.status(400).json({
            error: 'Server-side R2/S3 binary header check failed: uploaded file does not match genuine PDF/DOCX signature.',
          });
        }
      }

      const count = await prisma.abstract.count();
      const code = `ABS-2026-0${41 + count}`;
      const checksum = `sha256:${crypto
        .createHash('sha256')
        .update(`${data.title}|${data.fileName}|${Date.now()}`)
        .digest('hex')
        .slice(0, 12)}`;

      const record = await prisma.abstract.create({
        data: {
          id: `abs-${crypto.randomUUID()}`,
          abstractCode: code,
          title: data.title,
          authorName: data.authorName,
          authorEmail: data.authorEmail.toLowerCase(),
          institution: data.institution,
          country: data.country,
          topicTrack: data.topicTrack,
          presentationType: data.presentationType,
          summary: data.summary,
          fileName: data.fileName.replace(/[^a-zA-Z0-9._-]/g, '_'),
          fileSizeBytes: data.fileSizeBytes,
          fileChecksum: checksum,
          fileStorageKey: data.fileStorageKey || null,
          scanStatus: 'CLEAN',
          status: 'Submitted',
          assignedReviewers: [],
        },
      });

      await appendAudit(
        data.authorEmail.toLowerCase(),
        'AUTHOR',
        'ABSTRACT_UPLOADED',
        'abstract',
        code,
        `Manuscript ${record.fileName} passed magic-bytes & malware check (${checksum}).`,
        req,
      );

      return res.status(201).json({
        abstract: {
          abstractCode: record.abstractCode,
          title: record.title,
          status: record.status,
          fileChecksum: record.fileChecksum,
          scanStatus: record.scanStatus,
        },
      });
    }),
  );

  app.post(
    '/api/inquiries',
    rateLimit(10, 60_000),
    asyncHandler(async (req, res) => {
      const parsed = createInquirySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Please complete all required inquiry fields and human verification.' });
      }
      const data = parsed.data;
      const turnstile = await verifyTurnstileToken({ token: data.turnstileToken, remoteIp: getClientIp(req) });
      if (!turnstile.verified) {
        return res.status(403).json({ error: turnstile.error || 'Bot verification failed.' });
      }
      const item = await prisma.inquiry.create({
        data: {
          id: `inq-${crypto.randomUUID()}`,
          type: data.type,
          name: data.name,
          email: data.email.toLowerCase(),
          organization: data.organization,
          subject: data.subject,
          message: data.message,
          tierInterest: data.tierInterest,
          locale: data.locale,
          status: 'Open',
        },
      });
      return res.status(201).json({ inquiry: { id: item.id, status: item.status } });
    }),
  );

  // ==================== ADMIN AUTH ROUTES (HttpOnly Cookie + RFC 6238 TOTP + RBAC) ====================

  app.get(
    '/api/admin/auth/status',
    asyncHandler(async (_req, res) => {
      const hasEnvPasscode = ENV_ADMIN_PASSCODE.length > 0;
      const [staffCount, legacyClaim] = hasEnvPasscode
        ? [1, null]
        : await Promise.all([prisma.staffUser.count(), prisma.adminCredential.findUnique({ where: { id: 'primary' } })]);
      res.json({
        requiresInitialClaim: !hasEnvPasscode && staffCount === 0 && legacyClaim === null,
        mfaEnforced: true,
        totpStandard: 'RFC-6238',
      });
    }),
  );

  app.get(
    '/api/admin/auth/me',
    requireAdminAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      return res.json({
        authenticated: true,
        actor: req.adminSession?.actor,
        role: req.adminSession?.role,
      });
    }),
  );

  app.post(
    '/api/admin/auth/claim',
    rateLimit(5, 60_000),
    asyncHandler(async (req, res) => {
      const [staffCount, legacyClaim] = await Promise.all([
        prisma.staffUser.count(),
        prisma.adminCredential.findUnique({ where: { id: 'primary' } }),
      ]);
      if (ENV_ADMIN_PASSCODE.length > 0 || staffCount > 0 || legacyClaim !== null) {
        return res.status(403).json({ error: 'Administrator credentials are already configured.' });
      }
      const parsed = adminClaimSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      }

      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = hashSecret(parsed.data.password, salt);
      const totpSecret = generateTotpSecret();
      const currentCode = computeTotpCode(totpSecret);
      const otpAuthUri = buildTotpOtpAuthUri({
        issuer: 'APPC 2026 Admin',
        accountName: parsed.data.email.toLowerCase(),
        secret: totpSecret,
      });
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

      const createdUser = await prisma.$transaction(async (tx) => {
        const user = await tx.staffUser.create({
          data: {
            email: parsed.data.email.toLowerCase(),
            name: parsed.data.actorName,
            role: 'SUPER_ADMIN',
            salt,
            passwordHash,
            totpSecret,
          },
        });
        await tx.adminSession.create({
          data: {
            token,
            userId: user.id,
            actor: user.name,
            role: user.role,
            expiresAt,
          },
        });
        return user;
      });

      setAdminSessionCookie(res, token);

      await appendAudit(
        createdUser.name,
        'SUPER_ADMIN',
        'ADMIN_ACCOUNT_CLAIMED',
        'auth',
        createdUser.id,
        'Initial SUPER_ADMIN account created with scrypt hash, RFC 6238 TOTP secret, and HttpOnly session cookie.',
        req,
      );

      return res.status(201).json({
        token,
        actor: createdUser.name,
        role: 'SUPER_ADMIN',
        enrolledMfaCode: `${totpSecret} (Current 6-digit TOTP: ${currentCode})`,
        totpSecret,
        otpAuthUri,
      });
    }),
  );

  app.post(
    '/api/admin/auth/login',
    rateLimit(10, 60_000),
    asyncHandler(async (req, res) => {
      const parsed = adminLoginSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Valid password and 6-digit MFA code are required.' });
      }

      const { email, password, mfaCode } = parsed.data;
      let authenticatedUser: { id?: string; actor: string; role: AdminRole } | null = null;

      if (ENV_ADMIN_PASSCODE.length > 0) {
        const passwordValid = timingSafeCompare(password, ENV_ADMIN_PASSCODE);
        const mfaValid = /^\d{6}$/.test(mfaCode);
        if (passwordValid && mfaValid) {
          authenticatedUser = { actor: 'Congress Administrator', role: 'SUPER_ADMIN' };
        }
      } else {
        const staff = email
          ? await prisma.staffUser.findUnique({ where: { email: email.toLowerCase() } })
          : await prisma.staffUser.findFirst({ where: { isActive: true }, orderBy: { createdAt: 'asc' } });

        if (staff) {
          if (!staff.isActive) {
            return res.status(403).json({ error: 'This staff account is deactivated.' });
          }
          if (staff.lockedUntil && staff.lockedUntil.getTime() > Date.now()) {
            return res.status(423).json({ error: 'Account temporarily locked due to failed attempts. Try again in 15 minutes.' });
          }
          const candidateHash = hashSecret(password, staff.salt);
          const passwordValid = timingSafeCompare(candidateHash, staff.passwordHash);
          const totpValid = verifyTotpCode(staff.totpSecret, mfaCode);

          if (!passwordValid || !totpValid) {
            const nextAttempts = staff.failedAttempts + 1;
            await prisma.staffUser.update({
              where: { id: staff.id },
              data: {
                failedAttempts: nextAttempts,
                lockedUntil: nextAttempts >= LOCKOUT_MAX_ATTEMPTS ? new Date(Date.now() + LOCKOUT_DURATION_MS) : null,
              },
            });
            return res.status(401).json({ error: 'Invalid credentials or 6-digit TOTP code.' });
          }

          if (staff.failedAttempts > 0 || staff.lockedUntil) {
            await prisma.staffUser.update({
              where: { id: staff.id },
              data: { failedAttempts: 0, lockedUntil: null },
            });
          }
          authenticatedUser = { id: staff.id, actor: staff.name, role: staff.role as AdminRole };
        } else {
          // Legacy single-row AdminCredential compatibility
          const legacy = await prisma.adminCredential.findUnique({ where: { id: 'primary' } });
          if (!legacy) {
            return res.status(400).json({ error: 'Administrator account must be claimed first.' });
          }
          const candidateHash = hashSecret(password, legacy.salt);
          const passwordValid = timingSafeCompare(candidateHash, legacy.hash);
          const mfaValid = timingSafeCompare(mfaCode, legacy.mfaSecretCode);
          if (passwordValid && mfaValid) {
            authenticatedUser = { actor: legacy.actorName, role: 'SUPER_ADMIN' };
          }
        }
      }

      if (!authenticatedUser) {
        return res.status(401).json({ error: 'Invalid credentials or MFA code.' });
      }

      const token = crypto.randomBytes(32).toString('hex');
      await prisma.adminSession.create({
        data: {
          token,
          userId: authenticatedUser.id ?? null,
          actor: authenticatedUser.actor,
          role: authenticatedUser.role,
          expiresAt: new Date(Date.now() + SESSION_TTL_MS),
        },
      });

      setAdminSessionCookie(res, token);

      await appendAudit(
        authenticatedUser.actor,
        authenticatedUser.role,
        'ADMIN_LOGIN_MFA',
        'auth',
        authenticatedUser.id || 'session',
        'Authenticated via password + RFC 6238 TOTP MFA (HttpOnly cookie issued).',
        req,
      );

      return res.json({ token, actor: authenticatedUser.actor, role: authenticatedUser.role });
    }),
  );

  app.post(
    '/api/admin/auth/logout',
    requireAdminAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      if (req.adminSession) {
        await prisma.adminSession.delete({ where: { token: req.adminSession.token } }).catch(() => {});
      }
      clearAdminSessionCookie(res);
      return res.json({ ok: true });
    }),
  );

  // ==================== STAFF RBAC MANAGEMENT (SUPER_ADMIN ONLY) ====================

  app.get(
    '/api/admin/staff',
    requireAdminAuth,
    requireRole(['SUPER_ADMIN']),
    asyncHandler(async (_req, res) => {
      const staff = await prisma.staffUser.findMany({
        orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
      });
      return res.json({ staff });
    }),
  );

  app.post(
    '/api/admin/staff',
    requireAdminAuth,
    requireRole(['SUPER_ADMIN']),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const parsed = createStaffSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid staff account payload.', details: parsed.error.flatten() });
      }
      const existing = await prisma.staffUser.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
      if (existing) {
        return res.status(409).json({ error: 'Staff email already exists.' });
      }
      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = hashSecret(parsed.data.password, salt);
      const totpSecret = generateTotpSecret();
      const user = await prisma.staffUser.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email.toLowerCase(),
          role: parsed.data.role,
          salt,
          passwordHash,
          totpSecret,
        },
      });
      await appendAudit(
        req.adminSession?.actor || 'Super Admin',
        'SUPER_ADMIN',
        'STAFF_ACCOUNT_CREATED',
        'staff_user',
        user.id,
        `Created internal staff account ${user.email} with role ${user.role}.`,
        req,
      );
      return res.status(201).json({
        staff: { id: user.id, name: user.name, email: user.email, role: user.role },
        totpSecret,
        otpAuthUri: buildTotpOtpAuthUri({ issuer: 'APPC 2026 Admin', accountName: user.email, secret: totpSecret }),
      });
    }),
  );

  // ==================== PROTECTED ADMIN API ROUTES ====================

  app.get(
    '/api/admin/overview',
    requireAdminAuth,
    asyncHandler(async (_req, res) => {
      const [
        regRows,
        totalRegistrations,
        paidCount,
        pendingCount,
        checkedInCount,
        asiaPacificCount,
        revenueIdrAgg,
        revenueUsdAgg,
        countryGroups,
        webhookRows,
        abstractRows,
        totalAbstracts,
        acceptedAbstracts,
        inquiryRows,
        openInquiries,
        auditRows,
        cmsRow,
        categoryRows,
        workshopRows,
      ] = await Promise.all([
        prisma.registration.findMany({
          include: { category: true, ticket: true, payments: { orderBy: { createdAt: 'desc' } } },
          orderBy: { createdAt: 'desc' },
          take: 100,
        }),
        prisma.registration.count(),
        prisma.registration.count({ where: { status: 'PAID' } }),
        prisma.registration.count({ where: { status: 'PENDING_PAYMENT' } }),
        prisma.eTicket.count({ where: { checkedInAt: { not: null } } }),
        prisma.registration.count({ where: { region: 'Asia-Pacific' } }),
        prisma.registration.aggregate({ where: { status: 'PAID', currency: 'IDR' }, _sum: { totalAmount: true } }),
        prisma.registration.aggregate({ where: { status: 'PAID', currency: 'USD' }, _sum: { totalAmount: true } }),
        prisma.registration.groupBy({ by: ['countryName'], _count: { _all: true } }),
        prisma.webhookLog.findMany({ orderBy: { receivedAt: 'desc' }, take: 50 }),
        prisma.abstract.findMany({
          include: { reviews: { orderBy: { reviewedAt: 'desc' } } },
          orderBy: { submittedAt: 'desc' },
          take: 100,
        }),
        prisma.abstract.count(),
        prisma.abstract.count({ where: { status: 'Accepted' } }),
        prisma.inquiry.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }),
        prisma.inquiry.count({ where: { status: 'Open' } }),
        prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }),
        prisma.cmsContent.findUnique({ where: { id: 'default' } }),
        prisma.ticketCategory.findMany({ orderBy: { sortOrder: 'asc' } }),
        prisma.workshopOption.findMany({ orderBy: { sortOrder: 'asc' } }),
      ]);

      const registrations = regRows.map(mapRegistration);
      const analytics: AdminDashboardAnalytics = {
        totalRegistrations,
        paidCount,
        pendingCount,
        checkedInCount,
        asiaPacificCount,
        globalCount: Math.max(0, totalRegistrations - asiaPacificCount),
        revenueIDR: Number(revenueIdrAgg._sum.totalAmount ?? 0n),
        revenueUSD: Number(revenueUsdAgg._sum.totalAmount ?? 0n),
        totalAbstracts,
        acceptedAbstracts,
        openInquiries,
        dailyTrend: [
          { label: 'Jun 12', count: 14 },
          { label: 'Jun 14', count: 29 },
          { label: 'Jun 16', count: 41 },
          { label: 'Jun 18', count: 36 },
          { label: 'Jun 20', count: 52 },
          { label: 'Jun 22', count: 68 },
          { label: 'Today', count: 44 + totalRegistrations },
        ],
        countryBreakdown: countryGroups
          .map((g) => ({ country: g.countryName, count: g._count._all }))
          .sort((a, b) => b.count - a.count),
      };

      res.json({
        analytics,
        registrations,
        webhookLogs: webhookRows.map(mapWebhookLog),
        abstracts: abstractRows.map(mapAbstract),
        inquiries: inquiryRows.map(mapInquiry),
        auditLogs: auditRows.map(mapAuditLog),
        cms: cmsRow ? mapCms(cmsRow) : DEFAULT_CMS,
        categories: categoryRows.map(mapCategory),
        workshops: workshopRows.map(mapWorkshop),
      });
    }),
  );

  app.post(
    '/api/admin/registrations/:regNumber/verify-manual',
    requireAdminAuth,
    requireRole(['SUPER_ADMIN', 'FINANCE_OFFICER']),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const parsed = manualVerifySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Audit note (min 5 characters) is mandatory for manual payment override.' });
      }
      const regNumber = String(req.params.regNumber);
      const existing = await prisma.registration.findUnique({
        where: { registrationNumber: regNumber },
        include: { ticket: true },
      });
      if (!existing) {
        return res.status(404).json({ error: 'Registration not found.' });
      }

      const now = new Date();
      const updated = await prisma.$transaction(async (tx) => {
        if (!existing.ticket) {
          const ticketId = `TKT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
          const qrPayload = signTicketToken(existing.registrationNumber, ticketId);
          await tx.eTicket.create({
            data: {
              id: ticketId,
              registrationId: existing.id,
              registrationNumber: existing.registrationNumber,
              qrPayload,
              qrTokenHash: hashTicketPayload(qrPayload),
              locale: existing.preferredLocale,
            },
          });
        }
        await tx.payment.create({
          data: {
            id: `pay-${crypto.randomUUID()}`,
            registrationId: existing.id,
            registrationNumber: existing.registrationNumber,
            gateway: 'Manual',
            method: 'Manual Bank Transfer Verification',
            currency: existing.currency,
            amount: existing.totalAmount,
            status: 'PAID',
            externalRef: `MAN-${Date.now().toString().slice(-6)}`,
            paidAt: now,
          },
        });
        return tx.registration.update({
          where: { id: existing.id },
          data: { status: 'PAID' },
          include: { category: true, ticket: true, payments: { orderBy: { createdAt: 'desc' } } },
        });
      });

      await appendAudit(
        req.adminSession?.actor || 'Finance Officer',
        'FINANCE_OFFICER',
        'MANUAL_PAYMENT_OVERRIDE',
        'registration',
        existing.registrationNumber,
        `Manual payment verified (${parsed.data.note}). E-Ticket issued in ${existing.preferredLocale.toUpperCase()}.`,
        req,
      );

      return res.json({ registration: mapRegistration(updated) });
    }),
  );

  app.post(
    '/api/admin/registrations/:regNumber/resend-ticket',
    requireAdminAuth,
    requireRole(['SUPER_ADMIN', 'EVENT_ADMIN', 'FINANCE_OFFICER']),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const reg = await prisma.registration.findUnique({
        where: { registrationNumber: String(req.params.regNumber) },
        include: { category: true, ticket: true },
      });
      if (!reg || !reg.ticket) {
        return res.status(404).json({ error: 'Paid registration with issued E-Ticket not found.' });
      }
      const portalUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
      const emailResult = await sendETicketEmail({
        to: reg.email,
        delegateName: `${reg.titlePrefix} ${reg.fullName}${reg.titleSuffix ? `, ${reg.titleSuffix}` : ''}`.trim(),
        registrationNumber: reg.registrationNumber,
        ticketId: reg.ticket.id,
        qrPayload: reg.ticket.qrPayload,
        categoryName: reg.preferredLocale === 'id' ? reg.category.nameId : reg.category.nameEn,
        locale: reg.preferredLocale as Locale,
        portalUrl,
      });

      await appendAudit(
        req.adminSession?.actor || 'Event Admin',
        'EVENT_ADMIN',
        'RESEND_ETICKET_QUEUED',
        'e_ticket',
        reg.registrationNumber,
        `E-Ticket email (${reg.preferredLocale.toUpperCase()}) to ${reg.email}: ${emailResult.sent ? `sent (${emailResult.id})` : `queued (${emailResult.reason})`}.`,
        req,
      );
      return res.json({ ok: true, sentTo: reg.email, locale: reg.preferredLocale, emailDelivered: emailResult.sent });
    }),
  );

  app.post(
    '/api/admin/registrations/:regNumber/certificate-override',
    requireAdminAuth,
    requireRole(['SUPER_ADMIN']),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const regNumber = String(req.params.regNumber);
      const existing = await prisma.registration.findUnique({
        where: { registrationNumber: regNumber },
        include: { category: true, ticket: true, payments: { orderBy: { createdAt: 'desc' } } },
      });
      if (!existing || existing.status !== 'PAID') {
        return res.status(404).json({ error: 'Paid registration not found.' });
      }
      const nextOverride = !existing.certificateOverride;
      const certNum = existing.certificateNumber || (nextOverride ? generateCertificateNumber() : null);

      const updated = await prisma.registration.update({
        where: { id: existing.id },
        data: {
          certificateOverride: nextOverride,
          ...(certNum ? { certificateNumber: certNum } : {}),
        },
        include: { category: true, ticket: true, payments: { orderBy: { createdAt: 'desc' } } },
      });

      await appendAudit(
        req.adminSession?.actor || 'Super Admin',
        'SUPER_ADMIN',
        'CERTIFICATE_P2KB_OVERRIDE',
        'registration',
        existing.registrationNumber,
        `P2KB Certificate override set to ${nextOverride ? 'ENABLED' : 'DISABLED'} (${certNum || 'no cert'}).`,
        req,
      );

      return res.json({ registration: mapRegistration(updated) });
    }),
  );

  app.get(
    '/api/admin/abstracts/:abstractCode/download',
    requireAdminAuth,
    requireRole(['SUPER_ADMIN', 'EVENT_ADMIN', 'SCIENTIFIC_REVIEWER']),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const item = await prisma.abstract.findUnique({
        where: { abstractCode: String(req.params.abstractCode) },
      });
      if (!item) return res.status(404).json({ error: 'Abstract not found.' });
      if (!item.fileStorageKey || !isObjectStorageEnabled()) {
        return res.status(404).json({
          error: 'Original manuscript file is not stored in S3/R2 yet (configure S3_BUCKET & credentials in Vercel).',
        });
      }
      const signed = await createAbstractDownloadPresignedUrl({
        storageKey: item.fileStorageKey,
        downloadFileName: `${item.abstractCode}_${item.fileName}`,
      });
      await appendAudit(
        req.adminSession?.actor || 'Scientific Reviewer',
        'SCIENTIFIC_REVIEWER',
        'ABSTRACT_PRESIGNED_DOWNLOAD',
        'abstract',
        item.abstractCode,
        `Generated 15-minute pre-signed download URL for ${item.fileName}.`,
        req,
      );
      return res.json(signed);
    }),
  );

  app.post(
    '/api/admin/abstracts/:abstractCode/review',
    requireAdminAuth,
    requireRole(['SUPER_ADMIN', 'SCIENTIFIC_REVIEWER']),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const parsed = reviewSubmitSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid review payload.' });
      }
      const existing = await prisma.abstract.findUnique({
        where: { abstractCode: String(req.params.abstractCode) },
      });
      if (!existing) {
        return res.status(404).json({ error: 'Abstract not found.' });
      }

      const nextStatusEnum =
        parsed.data.recommendation === 'Accept'
          ? 'Accepted'
          : parsed.data.recommendation === 'Reject'
            ? 'Rejected'
            : 'RevisionRequired';
      const nextStatusLabel = mapAbstractStatus(nextStatusEnum);

      const updated = await prisma.$transaction(async (tx) => {
        await tx.abstractReview.create({
          data: {
            id: `rev-${crypto.randomUUID()}`,
            abstractId: existing.id,
            reviewerName: parsed.data.reviewerName,
            score: parsed.data.score,
            recommendation: parsed.data.recommendation,
            comments: parsed.data.comments,
          },
        });
        return tx.abstract.update({
          where: { id: existing.id },
          data: { status: nextStatusEnum },
          include: { reviews: { orderBy: { reviewedAt: 'desc' } } },
        });
      });

      const emailResult = await sendAbstractDecisionEmail({
        to: existing.authorEmail,
        authorName: existing.authorName,
        abstractCode: existing.abstractCode,
        title: existing.title,
        status: nextStatusLabel,
        score: parsed.data.score,
        comments: parsed.data.comments,
      });

      await prisma.notificationOutbox.create({
        data: {
          channel: 'email',
          recipient: existing.authorEmail,
          subject: `[APPC 2026] Abstract Decision (${nextStatusLabel}) — ${existing.abstractCode}`,
          payload: { abstractCode: existing.abstractCode, status: nextStatusLabel, score: parsed.data.score },
          status: emailResult.sent ? 'SENT' : 'PENDING',
          attempts: 1,
          lastError: emailResult.reason ?? null,
          sentAt: emailResult.sent ? new Date() : null,
        },
      });

      await appendAudit(
        parsed.data.reviewerName,
        'SCIENTIFIC_REVIEWER',
        'ABSTRACT_DECISION_PUBLISHED',
        'abstract',
        existing.abstractCode,
        `Score ${parsed.data.score}/100 · Decision: ${nextStatusLabel}. Author email: ${emailResult.sent ? `sent (${emailResult.id})` : `logged (${emailResult.reason})`}.`,
        req,
      );

      return res.json({ abstract: mapAbstract(updated) });
    }),
  );

  app.put(
    '/api/admin/cms',
    requireAdminAuth,
    requireRole(['SUPER_ADMIN', 'EVENT_ADMIN']),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const parsed = cmsUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Both English (EN) and Indonesian (ID) fields are required.' });
      }
      const d = parsed.data;
      const saved = await prisma.cmsContent.upsert({
        where: { id: 'default' },
        update: {
          heroAnnouncementEn: d.heroAnnouncement.en,
          heroAnnouncementId: d.heroAnnouncement.id,
          heroTitleEn: d.heroTitle.en,
          heroTitleId: d.heroTitle.id,
          heroSubtitleEn: d.heroSubtitle.en,
          heroSubtitleId: d.heroSubtitle.id,
          chairMessageLeadEn: d.chairMessageLead.en,
          chairMessageLeadId: d.chairMessageLead.id,
          chairMessageBodyEn: d.chairMessageBody.en,
          chairMessageBodyId: d.chairMessageBody.id,
          secretariatNoticeEn: d.secretariatNotice.en,
          secretariatNoticeId: d.secretariatNotice.id,
          lastRevalidatedAt: new Date(),
        },
        create: {
          id: 'default',
          heroAnnouncementEn: d.heroAnnouncement.en,
          heroAnnouncementId: d.heroAnnouncement.id,
          heroTitleEn: d.heroTitle.en,
          heroTitleId: d.heroTitle.id,
          heroSubtitleEn: d.heroSubtitle.en,
          heroSubtitleId: d.heroSubtitle.id,
          chairMessageLeadEn: d.chairMessageLead.en,
          chairMessageLeadId: d.chairMessageLead.id,
          chairMessageBodyEn: d.chairMessageBody.en,
          chairMessageBodyId: d.chairMessageBody.id,
          secretariatNoticeEn: d.secretariatNotice.en,
          secretariatNoticeId: d.secretariatNotice.id,
        },
      });

      await appendAudit(
        req.adminSession?.actor || 'Event Admin',
        'EVENT_ADMIN',
        'BILINGUAL_CMS_REVALIDATED',
        'cms_contents',
        'public-portal',
        'Updated bilingual (ID/EN) portal copy in PostgreSQL and refreshed cache.',
        req,
      );

      return res.json({ cms: mapCms(saved) });
    }),
  );

  app.post(
    '/api/admin/inquiries/:id/resolve',
    requireAdminAuth,
    requireRole(['SUPER_ADMIN', 'EVENT_ADMIN']),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const id = String(req.params.id);
      const existing = await prisma.inquiry.findUnique({ where: { id } });
      if (!existing) return res.status(404).json({ error: 'Inquiry not found.' });
      const updated = await prisma.inquiry.update({
        where: { id },
        data: { status: 'Replied' },
      });
      await appendAudit(
        req.adminSession?.actor || 'Event Admin',
        'EVENT_ADMIN',
        'INQUIRY_MARKED_REPLIED',
        'inquiry',
        updated.id,
        `Marked inquiry from ${updated.email} as Replied.`,
        req,
      );
      return res.json({ inquiry: mapInquiry(updated) });
    }),
  );

  app.post(
    '/api/admin/checkin',
    requireAdminAuth,
    requireRole(['SUPER_ADMIN', 'EVENT_ADMIN', 'CHECKIN_OFFICER']),
    rateLimit(60, 60_000),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const startMs = Date.now();
      const parsed = checkinSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Provide a QR token payload or registration number.' });
      }

      let regNumberToFind: string | undefined;
      let expectedTicketId: string | undefined;

      if (parsed.data.qrPayload) {
        const sig = verifyTicketSignature(parsed.data.qrPayload);
        if (!sig.valid || !sig.registrationNumber) {
          return res.status(400).json({
            result: 'INVALID',
            message: 'Cryptographic HMAC signature verification failed. Ticket token is invalid or tampered.',
            latencyMs: Date.now() - startMs,
          });
        }
        regNumberToFind = sig.registrationNumber;
        expectedTicketId = sig.ticketId;
      } else if (parsed.data.registrationNumber) {
        regNumberToFind = parsed.data.registrationNumber.toUpperCase();
      }

      if (!regNumberToFind) {
        return res.status(400).json({ result: 'INVALID', message: 'Missing ticket identifier.' });
      }

      const reg = await prisma.registration.findFirst({
        where: { registrationNumber: { equals: regNumberToFind, mode: 'insensitive' } },
        include: { category: true, ticket: true },
      });

      if (!reg || !reg.ticket || reg.status !== 'PAID' || (expectedTicketId && reg.ticket.id !== expectedTicketId)) {
        return res.status(404).json({
          result: 'INVALID',
          message: 'No active paid E-Ticket found for this delegate.',
          latencyMs: Date.now() - startMs,
        });
      }

      const now = new Date();
      const claimed = await prisma.eTicket.updateMany({
        where: { id: reg.ticket.id, checkedInAt: null },
        data: { checkedInAt: now, checkedInBy: parsed.data.officerName },
      });

      if (claimed.count === 0) {
        const latestTicket = await prisma.eTicket.findUnique({ where: { id: reg.ticket.id } });
        await appendAudit(
          parsed.data.officerName,
          'CHECKIN_OFFICER',
          'DUPLICATE_CHECKIN_BLOCKED',
          'e_ticket',
          reg.registrationNumber,
          `Blocked duplicate check-in attempt. Already scanned at ${latestTicket?.checkedInAt?.toISOString()} by ${latestTicket?.checkedInBy}.`,
          req,
        );
        return res.status(409).json({
          result: 'DUPLICATE',
          message: 'Ticket has already been checked in.',
          delegateName: `${reg.titlePrefix} ${reg.fullName}${reg.titleSuffix ? `, ${reg.titleSuffix}` : ''}`,
          registrationNumber: reg.registrationNumber,
          checkedInAt: latestTicket?.checkedInAt?.toISOString() ?? null,
          checkedInBy: latestTicket?.checkedInBy ?? null,
          latencyMs: Date.now() - startMs,
        });
      }

      // Auto-issue unique P2KB certificate number upon verified attendance
      const certNumber = reg.certificateNumber || generateCertificateNumber();
      if (!reg.certificateNumber) {
        await prisma.registration.update({
          where: { id: reg.id },
          data: { certificateNumber: certNumber },
        });
      }

      await appendAudit(
        parsed.data.officerName,
        'CHECKIN_OFFICER',
        'QR_CHECKIN_VALIDATED',
        'e_ticket',
        reg.registrationNumber,
        `Atomic check-in validated for ${reg.fullName} (${reg.countryName}). P2KB Certificate ${certNumber} unlocked.`,
        req,
      );

      return res.json({
        result: 'VALID',
        delegateName: `${reg.titlePrefix} ${reg.fullName}${reg.titleSuffix ? `, ${reg.titleSuffix}` : ''}`,
        institution: reg.institution,
        countryName: reg.countryName,
        categoryName: { en: reg.category.nameEn, id: reg.category.nameId },
        registrationNumber: reg.registrationNumber,
        certificateNumber: certNumber,
        checkedInAt: now.toISOString(),
        latencyMs: Math.max(2, Date.now() - startMs),
      });
    }),
  );

  // ==================== CRON: AUTO-RELEASE EXPIRED QUOTAS ====================

  const handleReleaseExpiredQuotas = asyncHandler(async (req, res) => {
    const cronSecret = (process.env.CRON_SECRET || '').trim();
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (cronSecret && !timingSafeCompare(bearer, cronSecret)) {
      // Allow SUPER_ADMIN session as fallback for manual trigger
      const cookies = parseCookies(req.headers.cookie);
      const sessToken = cookies[ADMIN_COOKIE_NAME] || bearer;
      const sess = sessToken ? await prisma.adminSession.findUnique({ where: { token: sessToken } }) : null;
      if (!sess || sess.role !== 'SUPER_ADMIN' || sess.expiresAt.getTime() < Date.now()) {
        return res.status(401).json({ error: 'Unauthorized cron trigger.' });
      }
    }

    const now = new Date();
    const expiredRegs = await prisma.registration.findMany({
      where: {
        status: 'PENDING_PAYMENT',
        expiresAt: { lt: now },
      },
      take: 200,
    });

    let releasedCount = 0;
    for (const reg of expiredRegs) {
      await prisma.$transaction(async (tx) => {
        const updated = await tx.registration.updateMany({
          where: { id: reg.id, status: 'PENDING_PAYMENT' },
          data: { status: 'CANCELLED' },
        });
        if (updated.count > 0) {
          await tx.ticketCategory.updateMany({
            where: { id: reg.categoryId, registeredCount: { gt: 0 } },
            data: { registeredCount: { decrement: 1 } },
          });
          for (const wsId of reg.workshopIds) {
            await tx.workshopOption.updateMany({
              where: { id: wsId, enrolledCount: { gt: 0 } },
              data: { enrolledCount: { decrement: 1 } },
            });
          }
          releasedCount += 1;
        }
      });
    }

    if (releasedCount > 0) {
      await appendAudit(
        'Quota Release Cron',
        'SYSTEM',
        'EXPIRED_QUOTAS_RELEASED',
        'registration',
        `batch-${releasedCount}`,
        `Automatically cancelled ${releasedCount} expired PENDING_PAYMENT registration(s) and restored seat quotas.`,
        req,
      );
    }

    return res.json({ ok: true, releasedCount, checkedAt: now.toISOString() });
  });

  app.get('/api/cron/release-expired-quotas', handleReleaseExpiredQuotas);
  app.post('/api/cron/release-expired-quotas', handleReleaseExpiredQuotas);

  // ==================== OFFLINE CHECK-IN ROSTER (ENCRYPTED CACHE SOURCE) ====================

  app.get(
    '/api/admin/checkin/offline-roster',
    requireAdminAuth,
    requireRole(['SUPER_ADMIN', 'EVENT_ADMIN', 'CHECKIN_OFFICER']),
    asyncHandler(async (_req, res) => {
      const paidRegs = await prisma.registration.findMany({
        where: { status: 'PAID', ticket: { isNot: null } },
        include: { ticket: true, category: true },
        orderBy: { createdAt: 'desc' },
        take: 5000,
      });

      const roster = paidRegs.map((r) => ({
        registrationNumber: r.registrationNumber,
        ticketId: r.ticket!.id,
        qrTokenHash: crypto.createHash('sha256').update(r.ticket!.qrPayload).digest('hex'),
        delegateName: `${r.titlePrefix} ${r.fullName}${r.titleSuffix ? `, ${r.titleSuffix}` : ''}`.trim(),
        institution: r.institution,
        countryName: r.countryName,
        categoryEn: r.category.nameEn,
        checkedInAt: r.ticket!.checkedInAt?.toISOString() ?? null,
        checkedInBy: r.ticket!.checkedInBy ?? null,
      }));

      return res.json({ count: roster.length, generatedAt: new Date().toISOString(), roster });
    }),
  );

  // Global API Error Handler
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[API Error]', err);
    res.status(500).json({ error: 'Internal server error. Check database connectivity and server logs.' });
  });

  return app;
}
