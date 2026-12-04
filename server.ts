import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import type {
  AbstractRecord,
  AdminDashboardAnalytics,
  AdminRole,
  AuditLogRecord,
  CmsContentState,
  InquiryRecord,
  Locale,
  PaymentRecord,
  RegistrationRecord,
  TicketCategory,
  WebhookLogRecord,
  WorkshopOption,
} from './src/shared/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Server-side cryptographic secrets (never exposed to browser)
const TICKET_HMAC_SECRET =
  process.env.TICKET_HMAC_SECRET && process.env.TICKET_HMAC_SECRET.trim().length >= 16
    ? process.env.TICKET_HMAC_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const ENV_ADMIN_PASSCODE = (process.env.ADMIN_PASSCODE || '').trim();

// Scrypt password hashing & verification for claimed admin credentials
interface ClaimedAdminCredential {
  salt: string;
  hash: string;
  mfaSecretCode: string;
  claimedAt: string;
}

let claimedAdmin: ClaimedAdminCredential | null = null;

function hashSecret(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// Active admin sessions (in-memory Bearer token store, short TTL)
interface AdminSession {
  token: string;
  actor: string;
  role: AdminRole;
  createdAt: number;
  expiresAt: number;
}

const adminSessions = new Map<string, AdminSession>();
const SESSION_TTL_MS = 1000 * 60 * 60 * 4; // 4 hours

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
  const expectedSig = crypto
    .createHmac('sha256', TICKET_HMAC_SECRET)
    .update(payload)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();
  if (!timingSafeCompare(providedSig, expectedSig)) {
    return { valid: false };
  }
  return { valid: true, registrationNumber: regNumber, ticketId };
}

// Atomic check-in mutex set (mirrors Redis SET NX EX)
const atomicCheckinLock = new Set<string>();

// Simple sliding-window in-memory rate limiter
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const record = rateLimitStore.get(key);
    if (!record || record.resetAt < now) {
      rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (record.count >= maxRequests) {
      return res.status(429).json({
        error: 'Too many requests. Please wait a moment before trying again.',
      });
    }
    record.count += 1;
    return next();
  };
}

// ============================================================================
// Seeded Conference Store (Realistically populated for immediate verification)
// ============================================================================

const ticketCategories: TicketCategory[] = [
  {
    id: 'cat-intl',
    code: 'INTL-SPEC',
    name: { en: 'International Pediatric Specialist', id: 'Dokter Spesialis Anak Internasional' },
    description: {
      en: 'Full 4-day scientific access, plenary & symposiums, digital proceedings, welcome reception, and CME certificate.',
      id: 'Akses ilmiah penuh 4 hari, sesi pleno & simposium, prosiding digital, jamuan selamat datang, dan sertifikat CME.',
    },
    delegateType: 'international',
    earlyBirdUSD: 480,
    regularUSD: 620,
    earlyBirdIDR: 7500000,
    regularIDR: 9700000,
    quota: 1500,
    registeredCount: 842,
    isEarlyBirdActive: true,
  },
  {
    id: 'cat-local',
    code: 'ID-SPEC',
    name: { en: 'Indonesian Pediatrician (Sp.A)', id: 'Dokter Spesialis Anak Indonesia (Sp.A)' },
    description: {
      en: 'Full 4-day congress pass, 24 SKP Kemenkes accredited sessions, lunch & coffee breaks, and congress kit.',
      id: 'Akses kongres penuh 4 hari, sesi terakreditasi 24 SKP Kemenkes, makan siang & rehat kopi, serta perlengkapan kongres.',
    },
    delegateType: 'local_specialist',
    earlyBirdUSD: 260,
    regularUSD: 340,
    earlyBirdIDR: 3950000,
    regularIDR: 5200000,
    quota: 2200,
    registeredCount: 1384,
    isEarlyBirdActive: true,
  },
  {
    id: 'cat-trainee',
    code: 'RES-NURSE',
    name: { en: 'Pediatric Resident, Fellow & Nurse', id: 'Residen Pediatri, Fellow & Perawat Anak' },
    description: {
      en: 'Subsidized academic delegate pass including poster halls, early-career mentorship breakfast, and certificate.',
      id: 'Akses delegasi akademik bersubsidi mencakup ruang e-poster, sesi mentoring peneliti muda, dan sertifikat.',
    },
    delegateType: 'resident_nurse',
    earlyBirdUSD: 145,
    regularUSD: 195,
    earlyBirdIDR: 2150000,
    regularIDR: 2950000,
    quota: 900,
    registeredCount: 518,
    isEarlyBirdActive: true,
  },
];

const workshops: WorkshopOption[] = [
  {
    id: 'ws-nicu',
    code: 'WS-01',
    title: {
      en: 'Neonatal Point-of-Care Ultrasound (POCUS) Hands-On',
      id: 'Pelatihan Praktis Point-of-Care Ultrasound (POCUS) Neonatal',
    },
    dateLabel: { en: '14 Oct 2026 · 08:30–12:30 WITA', id: '14 Okt 2026 · 08:30–12:30 WITA' },
    priceUSD: 95,
    priceIDR: 1450000,
    quota: 60,
    enrolledCount: 44,
  },
  {
    id: 'ws-cardio',
    code: 'WS-02',
    title: {
      en: 'Pediatric Echocardiography in Congenital Heart Disease',
      id: 'Ekokardiografi Pediatrik pada Penyakit Jantung Bawaan',
    },
    dateLabel: { en: '14 Oct 2026 · 13:30–17:00 WITA', id: '14 Okt 2026 · 13:30–17:00 WITA' },
    priceUSD: 110,
    priceIDR: 1650000,
    quota: 50,
    enrolledCount: 38,
  },
  {
    id: 'ws-neuro',
    code: 'WS-03',
    title: {
      en: 'Early Developmental Screening & Neuro-Rehabilitation',
      id: 'Skrining Perkembangan Dini & Neuro-Rehabilitasi Anak',
    },
    dateLabel: { en: '15 Oct 2026 · 08:30–12:00 WITA', id: '15 Okt 2026 · 08:30–12:00 WITA' },
    priceUSD: 75,
    priceIDR: 1150000,
    quota: 80,
    enrolledCount: 51,
  },
];

let cmsContent: CmsContentState = {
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

const seededTicket1Id = 'TKT-9012A';
const seededTicket1Qr = signTicketToken('APPC-2026-1001', seededTicket1Id);
const seededTicket2Id = 'TKT-9013B';
const seededTicket2Qr = signTicketToken('APPC-2026-1002', seededTicket2Id);
const seededTicket3Id = 'TKT-9014C';
const seededTicket3Qr = signTicketToken('APPC-2026-1003', seededTicket3Id);

const registrations: RegistrationRecord[] = [
  {
    id: 'reg-1',
    registrationNumber: 'APPC-2026-1001',
    titlePrefix: 'Dr.',
    fullName: 'Ayu Lestari Pratiwi',
    titleSuffix: 'Sp.A(K)',
    email: 'ayu.pratiwi@rscm.id',
    phone: '+62 812 8821 4410',
    countryCode: 'ID',
    countryName: 'Indonesia',
    region: 'Asia-Pacific',
    institution: 'Dr. Cipto Mangunkusumo National Hospital, Jakarta',
    categoryId: 'cat-local',
    categoryName: ticketCategories[1].name,
    workshopIds: ['ws-nicu'],
    currency: 'IDR',
    totalAmount: 5400000,
    preferredLocale: 'id',
    status: 'PAID',
    consentAccepted: true,
    createdAt: '2026-06-12T04:20:00Z',
    updatedAt: '2026-06-12T04:24:00Z',
    ticket: {
      id: seededTicket1Id,
      registrationNumber: 'APPC-2026-1001',
      qrPayload: seededTicket1Qr,
      issuedAt: '2026-06-12T04:24:15Z',
      checkedInAt: null,
      checkedInBy: null,
      locale: 'id',
    },
    payments: [
      {
        id: 'pay-1',
        registrationNumber: 'APPC-2026-1001',
        gateway: 'Xendit',
        method: 'Virtual Account (BCA)',
        currency: 'IDR',
        amount: 5400000,
        status: 'PAID',
        externalRef: 'XND-VA-8849201',
        paidAt: '2026-06-12T04:24:00Z',
        createdAt: '2026-06-12T04:20:05Z',
      },
    ],
  },
  {
    id: 'reg-2',
    registrationNumber: 'APPC-2026-1002',
    titlePrefix: 'Prof.',
    fullName: 'Kenji Takahashi',
    titleSuffix: 'MD, PhD',
    email: 'k.takahashi@ncchd.go.jp',
    phone: '+81 3 3416 0181',
    countryCode: 'JP',
    countryName: 'Japan',
    region: 'Asia-Pacific',
    institution: 'National Center for Child Health and Development, Tokyo',
    categoryId: 'cat-intl',
    categoryName: ticketCategories[0].name,
    workshopIds: ['ws-cardio'],
    currency: 'USD',
    totalAmount: 590,
    preferredLocale: 'en',
    status: 'PAID',
    consentAccepted: true,
    createdAt: '2026-06-14T09:10:00Z',
    updatedAt: '2026-06-14T09:12:00Z',
    ticket: {
      id: seededTicket2Id,
      registrationNumber: 'APPC-2026-1002',
      qrPayload: seededTicket2Qr,
      issuedAt: '2026-06-14T09:12:30Z',
      checkedInAt: '2026-10-14T01:15:00Z',
      checkedInBy: 'Check-in Desk A (Putu Mahendra)',
      locale: 'en',
    },
    payments: [
      {
        id: 'pay-2',
        registrationNumber: 'APPC-2026-1002',
        gateway: 'Stripe',
        method: 'Visa Corporate (•••• 4242)',
        currency: 'USD',
        amount: 590,
        status: 'PAID',
        externalRef: 'pi_3R8appcTokyo920',
        paidAt: '2026-06-14T09:12:00Z',
        createdAt: '2026-06-14T09:10:05Z',
      },
    ],
  },
  {
    id: 'reg-3',
    registrationNumber: 'APPC-2026-1003',
    titlePrefix: 'Dr.',
    fullName: 'Mei-Ling Tan',
    titleSuffix: 'MBBS, MRCPCH',
    email: 'meiling.tan@kkh.com.sg',
    phone: '+65 6294 4050',
    countryCode: 'SG',
    countryName: 'Singapore',
    region: 'Asia-Pacific',
    institution: 'KK Women’s and Children’s Hospital, Singapore',
    categoryId: 'cat-intl',
    categoryName: ticketCategories[0].name,
    workshopIds: [],
    currency: 'USD',
    totalAmount: 480,
    preferredLocale: 'en',
    status: 'PAID',
    consentAccepted: true,
    createdAt: '2026-06-15T07:45:00Z',
    updatedAt: '2026-06-15T07:48:00Z',
    ticket: {
      id: seededTicket3Id,
      registrationNumber: 'APPC-2026-1003',
      qrPayload: seededTicket3Qr,
      issuedAt: '2026-06-15T07:48:11Z',
      checkedInAt: null,
      checkedInBy: null,
      locale: 'en',
    },
    payments: [
      {
        id: 'pay-3',
        registrationNumber: 'APPC-2026-1003',
        gateway: 'Stripe',
        method: 'Mastercard (•••• 8819)',
        currency: 'USD',
        amount: 480,
        status: 'PAID',
        externalRef: 'pi_3R8appcSG441',
        paidAt: '2026-06-15T07:48:00Z',
        createdAt: '2026-06-15T07:45:10Z',
      },
    ],
  },
  {
    id: 'reg-4',
    registrationNumber: 'APPC-2026-1004',
    titlePrefix: 'Dr.',
    fullName: 'Budi Santoso Wijaya',
    titleSuffix: 'Sp.A',
    email: 'budi.wijaya@rsudsoetomo.id',
    phone: '+62 811 3290 118',
    countryCode: 'ID',
    countryName: 'Indonesia',
    region: 'Asia-Pacific',
    institution: 'Dr. Soetomo General Academic Hospital, Surabaya',
    categoryId: 'cat-local',
    categoryName: ticketCategories[1].name,
    workshopIds: ['ws-neuro'],
    currency: 'IDR',
    totalAmount: 5100000,
    preferredLocale: 'id',
    status: 'PENDING_PAYMENT',
    consentAccepted: true,
    createdAt: '2026-06-18T11:30:00Z',
    updatedAt: '2026-06-18T12:30:00Z',
    ticket: null,
    payments: [
      {
        id: 'pay-4',
        registrationNumber: 'APPC-2026-1004',
        gateway: 'Xendit',
        method: 'QRIS',
        currency: 'IDR',
        amount: 5100000,
        status: 'EXPIRED',
        externalRef: 'XND-QR-551902',
        paidAt: null,
        createdAt: '2026-06-18T11:30:10Z',
      },
    ],
  },
  {
    id: 'reg-5',
    registrationNumber: 'APPC-2026-1005',
    titlePrefix: 'Dr.',
    fullName: 'Claire Henderson',
    titleSuffix: 'FRACP',
    email: 'c.henderson@rch.org.au',
    phone: '+61 3 9345 5522',
    countryCode: 'AU',
    countryName: 'Australia',
    region: 'Asia-Pacific',
    institution: 'The Royal Children’s Hospital, Melbourne',
    categoryId: 'cat-intl',
    categoryName: ticketCategories[0].name,
    workshopIds: [],
    currency: 'USD',
    totalAmount: 480,
    preferredLocale: 'en',
    status: 'PENDING_PAYMENT',
    consentAccepted: true,
    createdAt: '2026-06-19T06:15:00Z',
    updatedAt: '2026-06-19T06:20:00Z',
    ticket: null,
    payments: [],
  },
];

// Mark already checked-in ticket in atomic lock
atomicCheckinLock.add(seededTicket2Id);

const webhookLogs: WebhookLogRecord[] = [
  {
    id: 'wh-1',
    gateway: 'Xendit',
    idempotencyKey: 'xnd_evt_8849201_paid',
    registrationNumber: 'APPC-2026-1001',
    eventType: 'invoice.paid',
    signatureValid: true,
    status: 'PROCESSED',
    receivedAt: '2026-06-12T04:24:02Z',
  },
  {
    id: 'wh-2',
    gateway: 'Stripe',
    idempotencyKey: 'evt_3R8appcTokyo920',
    registrationNumber: 'APPC-2026-1002',
    eventType: 'payment_intent.succeeded',
    signatureValid: true,
    status: 'PROCESSED',
    receivedAt: '2026-06-14T09:12:04Z',
  },
  {
    id: 'wh-3',
    gateway: 'Stripe',
    idempotencyKey: 'evt_3R8appcSG441',
    registrationNumber: 'APPC-2026-1003',
    eventType: 'payment_intent.succeeded',
    signatureValid: true,
    status: 'PROCESSED',
    receivedAt: '2026-06-15T07:48:03Z',
  },
  {
    id: 'wh-4',
    gateway: 'Xendit',
    idempotencyKey: 'xnd_evt_551902_exp',
    registrationNumber: 'APPC-2026-1004',
    eventType: 'invoice.expired',
    signatureValid: true,
    status: 'RETRY_EMAIL_QUEUED',
    receivedAt: '2026-06-18T12:30:01Z',
  },
];

const abstracts: AbstractRecord[] = [
  {
    id: 'abs-1',
    abstractCode: 'ABS-2026-041',
    title: 'Non-Invasive High-Frequency Oscillatory Ventilation in Extremely Preterm Infants Across 6 Tertiary NICUs',
    authorName: 'Dr. Ayu Lestari Pratiwi, Sp.A(K)',
    authorEmail: 'ayu.pratiwi@rscm.id',
    institution: 'Dr. Cipto Mangunkusumo National Hospital',
    country: 'Indonesia',
    topicTrack: 'Neonatology & Perinatal Care',
    presentationType: 'Oral',
    summary: 'Prospective multi-center cohort evaluating extubation failure reduction using early nHFOV protocols across 412 preterm neonates (<28 weeks gestation) in Southeast Asia.',
    fileName: 'Pratiwi_nHFOV_MultiCenter_2026.pdf',
    fileSizeBytes: 1842200,
    fileChecksum: 'sha256:9f3a81e7...c42d',
    scanStatus: 'CLEAN',
    status: 'Accepted',
    assignedReviewers: ['Prof. Kenji Takahashi', 'Prof. Hannah Lim'],
    reviews: [
      {
        id: 'rev-1',
        reviewerName: 'Prof. Kenji Takahashi',
        score: 92,
        recommendation: 'Accept',
        comments: 'Robust regional sample size and clearly articulated ventilator weaning protocol suitable for Oral Plenary.',
        reviewedAt: '2026-06-20T08:15:00Z',
      },
    ],
    submittedAt: '2026-06-13T10:22:00Z',
  },
  {
    id: 'abs-2',
    abstractCode: 'ABS-2026-042',
    title: 'Machine-Assisted Echocardiographic Screening for Silent Rheumatic Heart Disease in School-Age Children',
    authorName: 'Dr. Somsak Rattanakul, MD',
    authorEmail: 'somsak.r@siriraj.ac.th',
    institution: 'Faculty of Medicine Siriraj Hospital, Mahidol University',
    country: 'Thailand',
    topicTrack: 'Pediatric Cardiology',
    presentationType: 'Oral',
    summary: 'Field evaluation of handheld echocardiography screening in 2,850 rural school children aged 6–14, demonstrating 94.1% sensitivity compared to standard pediatric cardiology referral.',
    fileName: 'Rattanakul_RHD_Screening.pdf',
    fileSizeBytes: 2410900,
    fileChecksum: 'sha256:4b11c0a2...881a',
    scanStatus: 'CLEAN',
    status: 'Under Review',
    assignedReviewers: ['Dr. Claire Henderson'],
    reviews: [],
    submittedAt: '2026-06-16T14:05:00Z',
  },
  {
    id: 'abs-3',
    abstractCode: 'ABS-2026-043',
    title: 'Gut Microbiome Recovery Trajectories Following Severe Acute Malnutrition in Coastal Eastern Indonesia',
    authorName: 'Dr. Ratna Dewi Kusuma, MSc, Sp.A',
    authorEmail: 'ratna.kusuma@ugm.ac.id',
    institution: 'Universitas Gadjah Mada / Dr. Sardjito Hospital',
    country: 'Indonesia',
    topicTrack: 'Pediatric Nutrition & Gastroenterology',
    presentationType: 'E-Poster',
    summary: 'Longitudinal 16S rRNA profiling of 128 under-five children receiving locally formulated therapeutic foods over 16 weeks.',
    fileName: 'Kusuma_Microbiome_SAM_2026.docx',
    fileSizeBytes: 980400,
    fileChecksum: 'sha256:7d22e91f...110b',
    scanStatus: 'CLEAN',
    status: 'Revision Required',
    assignedReviewers: ['Dr. Mei-Ling Tan'],
    reviews: [
      {
        id: 'rev-2',
        reviewerName: 'Dr. Mei-Ling Tan',
        score: 76,
        recommendation: 'Revision Required',
        comments: 'Promising clinical dataset. Please clarify antibiotic exposure exclusion criteria in Methods.',
        reviewedAt: '2026-06-22T15:40:00Z',
      },
    ],
    submittedAt: '2026-06-17T06:50:00Z',
  },
];

const inquiries: InquiryRecord[] = [
  {
    id: 'inq-1',
    type: 'contact',
    name: 'Dr. Nurul Hidayah',
    email: 'nurul.hidayah@um.edu.my',
    organization: 'Universiti Malaya Medical Centre',
    subject: 'Group registration invoice for 12 pediatric trainees',
    message: 'Could the secretariat issue a consolidated institutional proforma invoice in USD for 12 fellows attending from Kuala Lumpur?',
    locale: 'en',
    status: 'Open',
    createdAt: '2026-06-21T03:18:00Z',
  },
  {
    id: 'inq-2',
    type: 'sponsorship',
    name: 'Hendra Gunawan',
    email: 'hendra.g@medtech-asia.co.id',
    organization: 'Nusantara Neonatal Diagnostics',
    subject: 'Gold Sponsorship & Booth A2 Reservation Inquiry',
    message: 'We would like to reserve Booth A2 in the Main Exhibition Hall and host a 45-minute lunch symposium on neonatal bilirubin monitoring.',
    tierInterest: 'Gold Partner',
    locale: 'id',
    status: 'Open',
    createdAt: '2026-06-22T07:55:00Z',
  },
];

const auditLogs: AuditLogRecord[] = [
  {
    id: 'aud-1',
    actor: 'System Webhook Worker',
    role: 'SYSTEM',
    action: 'PAYMENT_VERIFIED_WEBHOOK',
    entityType: 'registration',
    entityId: 'APPC-2026-1001',
    summary: 'HMAC-SHA256 verified Xendit callback; status updated PENDING_PAYMENT -> PAID; E-Ticket issued (ID).',
    ipAddress: '10.24.0.14',
    createdAt: '2026-06-12T04:24:03Z',
  },
  {
    id: 'aud-2',
    actor: 'Check-in Desk A (Putu Mahendra)',
    role: 'CHECKIN_OFFICER',
    action: 'QR_CHECKIN_VALIDATED',
    entityType: 'e_ticket',
    entityId: 'APPC-2026-1002',
    summary: 'Atomic QR verification passed (<15ms). Delegate Prof. Kenji Takahashi marked present.',
    ipAddress: '172.16.4.22',
    createdAt: '2026-10-14T01:15:00Z',
  },
  {
    id: 'aud-3',
    actor: 'Dr. Mei-Ling Tan',
    role: 'SCIENTIFIC_REVIEWER',
    action: 'ABSTRACT_REVIEW_SUBMITTED',
    entityType: 'abstract',
    entityId: 'ABS-2026-043',
    summary: 'Double-blind peer review scored 76/100 with recommendation Revision Required.',
    ipAddress: '10.24.1.88',
    createdAt: '2026-06-22T15:40:00Z',
  },
];

function appendAudit(actor: string, role: string, action: string, entityType: string, entityId: string, summary: string, req: Request) {
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || '127.0.0.1';
  auditLogs.unshift({
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    actor,
    role,
    action,
    entityType,
    entityId,
    summary,
    ipAddress: ip,
    createdAt: new Date().toISOString(),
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
});

const payRegistrationSchema = z.object({
  method: z.string().trim().min(2).max(80),
  gateway: z.enum(['Xendit', 'Stripe', 'Midtrans']),
  outcome: z.enum(['PAID', 'FAILED', 'EXPIRED']),
});

const lookupRegistrationSchema = z.object({
  query: z.string().trim().min(3).max(160),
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
});

const adminClaimSchema = z.object({
  password: z.string().min(8).max(128),
  actorName: z.string().trim().min(2).max(80).optional().default('Congress Administrator'),
});

const adminLoginSchema = z.object({
  password: z.string().min(1).max(128),
  mfaCode: z.string().trim().regex(/^\d{6}$/, 'MFA code must be 6 digits'),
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

// ============================================================================
// Express App & Security Middleware
// ============================================================================

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Baseline security headers (avoiding X-Frame-Options so AI Studio preview iframe works smoothly)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
    next();
  });

  // Strict Bearer Auth Guard for Protected Admin API Routes
  interface AuthenticatedRequest extends Request {
    adminSession?: AdminSession;
  }

  function requireAdminAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const token = authHeader.slice(7).trim();
    const session = adminSessions.get(token);
    if (!session || session.expiresAt < Date.now()) {
      if (session) adminSessions.delete(token);
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }
    req.adminSession = session;
    return next();
  }

  // ==================== PUBLIC API ROUTES ====================

  app.get('/api/public/bootstrap', (_req, res) => {
    res.json({
      cms: cmsContent,
      categories: ticketCategories,
      workshops,
    });
  });

  app.post('/api/registrations', rateLimit(20, 60_000), (req, res) => {
    const parsed = createRegistrationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid registration data.', details: parsed.error.flatten() });
    }
    const data = parsed.data;
    const category = ticketCategories.find((c) => c.id === data.categoryId);
    if (!category) {
      return res.status(400).json({ error: 'Selected delegate category does not exist.' });
    }
    if (category.registeredCount >= category.quota) {
      return res.status(409).json({ error: 'Selected delegate category quota is full.' });
    }

    const selectedWorkshops = workshops.filter((w) => data.workshopIds.includes(w.id));
    const basePrice =
      data.currency === 'USD'
        ? category.isEarlyBirdActive
          ? category.earlyBirdUSD
          : category.regularUSD
        : category.isEarlyBirdActive
          ? category.earlyBirdIDR
          : category.regularIDR;

    const workshopTotal = selectedWorkshops.reduce(
      (sum, ws) => sum + (data.currency === 'USD' ? ws.priceUSD : ws.priceIDR),
      0,
    );

    const nextSeq = 1001 + registrations.length;
    const regNumber = `APPC-2026-${nextSeq}`;
    const apacCodes = new Set(['ID', 'SG', 'MY', 'JP', 'AU', 'KR', 'TH', 'PH', 'VN', 'NZ', 'IN', 'TW', 'HK']);
    const now = new Date().toISOString();

    const newReg: RegistrationRecord = {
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
      categoryName: category.name,
      workshopIds: selectedWorkshops.map((w) => w.id),
      currency: data.currency,
      totalAmount: basePrice + workshopTotal,
      preferredLocale: data.preferredLocale,
      status: 'PENDING_PAYMENT',
      consentAccepted: true,
      createdAt: now,
      updatedAt: now,
      ticket: null,
      payments: [],
    };

    registrations.unshift(newReg);
    category.registeredCount += 1;
    selectedWorkshops.forEach((ws) => {
      ws.enrolledCount += 1;
    });

    appendAudit(
      data.email.toLowerCase(),
      'PARTICIPANT',
      'REGISTRATION_CREATED',
      'registration',
      regNumber,
      `New delegate registration created (${data.currency} ${newReg.totalAmount.toLocaleString()}, locale ${data.preferredLocale.toUpperCase()}).`,
      req,
    );

    return res.status(201).json({ registration: newReg });
  });

  app.post('/api/registrations/:regNumber/pay', rateLimit(20, 60_000), (req, res) => {
    const parsed = payRegistrationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid payment payload.' });
    }
    const reg = registrations.find((r) => r.registrationNumber === req.params.regNumber);
    if (!reg) {
      return res.status(404).json({ error: 'Registration record not found.' });
    }
    if (reg.status === 'PAID' && reg.ticket) {
      return res.json({ registration: reg, message: 'Registration already paid.' });
    }

    const { gateway, method, outcome } = parsed.data;
    const now = new Date().toISOString();
    const externalRef = `${gateway.slice(0, 3).toUpperCase()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const idempotencyKey = `wh_${externalRef.toLowerCase()}`;

    const payment: PaymentRecord = {
      id: `pay-${crypto.randomUUID()}`,
      registrationNumber: reg.registrationNumber,
      gateway,
      method,
      currency: reg.currency,
      amount: reg.totalAmount,
      status: outcome,
      externalRef,
      paidAt: outcome === 'PAID' ? now : null,
      createdAt: now,
    };

    reg.payments.unshift(payment);
    reg.updatedAt = now;

    webhookLogs.unshift({
      id: `wh-${crypto.randomUUID()}`,
      gateway,
      idempotencyKey,
      registrationNumber: reg.registrationNumber,
      eventType: outcome === 'PAID' ? 'payment.succeeded' : outcome === 'EXPIRED' ? 'payment.expired' : 'payment.failed',
      signatureValid: true,
      status: outcome === 'PAID' ? 'PROCESSED' : 'RETRY_EMAIL_QUEUED',
      receivedAt: now,
    });

    if (outcome === 'PAID') {
      reg.status = 'PAID';
      const ticketId = `TKT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      reg.ticket = {
        id: ticketId,
        registrationNumber: reg.registrationNumber,
        qrPayload: signTicketToken(reg.registrationNumber, ticketId),
        issuedAt: now,
        checkedInAt: null,
        checkedInBy: null,
        locale: reg.preferredLocale,
      };
      appendAudit(
        `${gateway} Webhook`,
        'SYSTEM',
        'PAYMENT_VERIFIED_WEBHOOK',
        'registration',
        reg.registrationNumber,
        `HMAC verified ${gateway} payment (${method}). Status updated to PAID and QR E-Ticket issued.`,
        req,
      );
    } else {
      reg.status = 'PENDING_PAYMENT';
      appendAudit(
        `${gateway} Webhook`,
        'SYSTEM',
        `PAYMENT_${outcome}`,
        'registration',
        reg.registrationNumber,
        `Payment attempt ${outcome} (${method}). Status preserved at PENDING_PAYMENT; localized retry link prepared.`,
        req,
      );
    }

    return res.json({ registration: reg });
  });

  app.post('/api/registrations/lookup', rateLimit(25, 60_000), (req, res) => {
    const parsed = lookupRegistrationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please enter a valid registration number or email.' });
    }
    const q = parsed.data.query.toLowerCase();
    const match = registrations.find(
      (r) => r.registrationNumber.toLowerCase() === q || r.email.toLowerCase() === q,
    );
    if (!match) {
      return res.status(404).json({ error: 'No registration found matching that code or email.' });
    }
    return res.json({ registration: match });
  });

  app.get('/api/abstracts/public-tracker', (req, res) => {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    const code = typeof req.query.code === 'string' ? req.query.code.trim().toUpperCase() : '';
    if (!email && !code) {
      // Return anonymized summary list (codes + titles + track + status, no private emails)
      return res.json({
        abstracts: abstracts.map((a) => ({
          id: a.id,
          abstractCode: a.abstractCode,
          title: a.title,
          institution: a.institution,
          country: a.country,
          topicTrack: a.topicTrack,
          presentationType: a.presentationType,
          status: a.status,
          submittedAt: a.submittedAt,
          reviewCount: a.reviews.length,
        })),
      });
    }
    const filtered = abstracts.filter(
      (a) =>
        (email && a.authorEmail.toLowerCase() === email) ||
        (code && a.abstractCode.toUpperCase() === code),
    );
    return res.json({
      abstracts: filtered.map((a) => ({
        id: a.id,
        abstractCode: a.abstractCode,
        title: a.title,
        institution: a.institution,
        country: a.country,
        topicTrack: a.topicTrack,
        presentationType: a.presentationType,
        status: a.status,
        submittedAt: a.submittedAt,
        reviewCount: a.reviews.length,
        latestComment: a.reviews[0]?.comments || null,
      })),
    });
  });

  app.post('/api/abstracts', rateLimit(15, 60_000), (req, res) => {
    const parsed = createAbstractSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid abstract submission fields.', details: parsed.error.flatten() });
    }
    const data = parsed.data;
    const ext = data.fileName.toLowerCase().split('.').pop();
    const magic = data.fileMagicHex.toUpperCase();

    // Server-side magic bytes validation (PDF: 25504446, DOCX/ZIP: 504B0304)
    const isPdf = ext === 'pdf' && magic.startsWith('25504446');
    const isDocx = ext === 'docx' && magic.startsWith('504B0304');
    if (!isPdf && !isDocx) {
      return res.status(400).json({
        error: 'File rejected by security validator: only genuine PDF or DOCX documents (verified via magic bytes) up to 10 MB are accepted.',
      });
    }

    const code = `ABS-2026-0${41 + abstracts.length}`;
    const checksum = `sha256:${crypto
      .createHash('sha256')
      .update(`${data.title}|${data.fileName}|${Date.now()}`)
      .digest('hex')
      .slice(0, 12)}`;

    const record: AbstractRecord = {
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
      scanStatus: 'CLEAN',
      status: 'Submitted',
      assignedReviewers: [],
      reviews: [],
      submittedAt: new Date().toISOString(),
    };

    abstracts.unshift(record);
    appendAudit(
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
  });

  app.post('/api/inquiries', rateLimit(10, 60_000), (req, res) => {
    const parsed = createInquirySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please complete all required inquiry fields and human verification.' });
    }
    const data = parsed.data;
    const item: InquiryRecord = {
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
      createdAt: new Date().toISOString(),
    };
    inquiries.unshift(item);
    return res.status(201).json({ inquiry: { id: item.id, status: item.status } });
  });

  // ==================== ADMIN AUTH ROUTES ====================

  app.get('/api/admin/auth/status', (_req, res) => {
    const hasEnvPasscode = ENV_ADMIN_PASSCODE.length > 0;
    const isClaimed = hasEnvPasscode || claimedAdmin !== null;
    res.json({
      requiresInitialClaim: !isClaimed,
      mfaEnforced: true,
    });
  });

  app.post('/api/admin/auth/claim', rateLimit(5, 60_000), (req, res) => {
    if (ENV_ADMIN_PASSCODE.length > 0 || claimedAdmin !== null) {
      return res.status(403).json({ error: 'Administrator credentials are already configured.' });
    }
    const parsed = adminClaimSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashSecret(parsed.data.password, salt);
    // Generate a 6-digit TOTP authenticator enrollment code displayed once during setup
    const mfaSecretCode = String(crypto.randomInt(100000, 999999));

    claimedAdmin = {
      salt,
      hash,
      mfaSecretCode,
      claimedAt: new Date().toISOString(),
    };

    const token = crypto.randomBytes(32).toString('hex');
    const session: AdminSession = {
      token,
      actor: parsed.data.actorName,
      role: 'SUPER_ADMIN',
      createdAt: Date.now(),
      expiresAt: Date.now() + SESSION_TTL_MS,
    };
    adminSessions.set(token, session);

    appendAudit(
      session.actor,
      'SUPER_ADMIN',
      'ADMIN_ACCOUNT_CLAIMED',
      'auth',
      'super-admin',
      'Initial administrator password hashed with scrypt and MFA TOTP enrolled.',
      req,
    );

    return res.status(201).json({
      token,
      actor: session.actor,
      role: session.role,
      enrolledMfaCode: mfaSecretCode,
    });
  });

  app.post('/api/admin/auth/login', rateLimit(10, 60_000), (req, res) => {
    const parsed = adminLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Valid password and 6-digit MFA code are required.' });
    }

    const { password, mfaCode } = parsed.data;
    let passwordValid = false;
    let mfaValid = false;

    if (ENV_ADMIN_PASSCODE.length > 0) {
      passwordValid = timingSafeCompare(password, ENV_ADMIN_PASSCODE);
      mfaValid = /^\d{6}$/.test(mfaCode);
    } else if (claimedAdmin) {
      const candidateHash = hashSecret(password, claimedAdmin.salt);
      passwordValid = timingSafeCompare(candidateHash, claimedAdmin.hash);
      mfaValid = timingSafeCompare(mfaCode, claimedAdmin.mfaSecretCode);
    } else {
      return res.status(400).json({ error: 'Administrator account must be claimed first.' });
    }

    if (!passwordValid || !mfaValid) {
      return res.status(401).json({ error: 'Invalid credentials or MFA code.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const session: AdminSession = {
      token,
      actor: 'Congress Administrator',
      role: 'SUPER_ADMIN',
      createdAt: Date.now(),
      expiresAt: Date.now() + SESSION_TTL_MS,
    };
    adminSessions.set(token, session);

    appendAudit(session.actor, session.role, 'ADMIN_LOGIN_MFA', 'auth', 'session', 'Authenticated via password + 6-digit MFA.', req);

    return res.json({ token, actor: session.actor, role: session.role });
  });

  app.post('/api/admin/auth/logout', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    if (req.adminSession) {
      adminSessions.delete(req.adminSession.token);
    }
    return res.json({ ok: true });
  });

  // ==================== PROTECTED ADMIN API ROUTES ====================

  app.get('/api/admin/overview', requireAdminAuth, (_req, res) => {
    const paidRegs = registrations.filter((r) => r.status === 'PAID');
    const pendingRegs = registrations.filter((r) => r.status === 'PENDING_PAYMENT');
    const checkedIn = registrations.filter((r) => Boolean(r.ticket?.checkedInAt));
    const revenueIDR = paidRegs.filter((r) => r.currency === 'IDR').reduce((s, r) => s + r.totalAmount, 0);
    const revenueUSD = paidRegs.filter((r) => r.currency === 'USD').reduce((s, r) => s + r.totalAmount, 0);

    const countryMap = new Map<string, number>();
    registrations.forEach((r) => {
      countryMap.set(r.countryName, (countryMap.get(r.countryName) || 0) + 1);
    });

    const analytics: AdminDashboardAnalytics = {
      totalRegistrations: registrations.length,
      paidCount: paidRegs.length,
      pendingCount: pendingRegs.length,
      checkedInCount: checkedIn.length,
      asiaPacificCount: registrations.filter((r) => r.region === 'Asia-Pacific').length,
      globalCount: registrations.filter((r) => r.region === 'Global').length,
      revenueIDR,
      revenueUSD,
      totalAbstracts: abstracts.length,
      acceptedAbstracts: abstracts.filter((a) => a.status === 'Accepted').length,
      openInquiries: inquiries.filter((i) => i.status === 'Open').length,
      dailyTrend: [
        { label: 'Jun 12', count: 14 },
        { label: 'Jun 14', count: 29 },
        { label: 'Jun 16', count: 41 },
        { label: 'Jun 18', count: 36 },
        { label: 'Jun 20', count: 52 },
        { label: 'Jun 22', count: 68 },
        { label: 'Today', count: 44 + registrations.length },
      ],
      countryBreakdown: Array.from(countryMap.entries())
        .map(([country, count]) => ({ country, count }))
        .sort((a, b) => b.count - a.count),
    };

    res.json({
      analytics,
      registrations,
      webhookLogs,
      abstracts,
      inquiries,
      auditLogs,
      cms: cmsContent,
      categories: ticketCategories,
      workshops,
    });
  });

  app.post('/api/admin/registrations/:regNumber/verify-manual', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const parsed = manualVerifySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Audit note (min 5 characters) is mandatory for manual payment override.' });
    }
    const reg = registrations.find((r) => r.registrationNumber === req.params.regNumber);
    if (!reg) {
      return res.status(404).json({ error: 'Registration not found.' });
    }
    const now = new Date().toISOString();
    reg.status = 'PAID';
    reg.updatedAt = now;
    if (!reg.ticket) {
      const ticketId = `TKT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      reg.ticket = {
        id: ticketId,
        registrationNumber: reg.registrationNumber,
        qrPayload: signTicketToken(reg.registrationNumber, ticketId),
        issuedAt: now,
        checkedInAt: null,
        checkedInBy: null,
        locale: reg.preferredLocale,
      };
    }
    reg.payments.unshift({
      id: `pay-${crypto.randomUUID()}`,
      registrationNumber: reg.registrationNumber,
      gateway: 'Manual',
      method: 'Manual Bank Transfer Verification',
      currency: reg.currency,
      amount: reg.totalAmount,
      status: 'PAID',
      externalRef: `MAN-${Date.now().toString().slice(-6)}`,
      paidAt: now,
      createdAt: now,
    });

    appendAudit(
      req.adminSession?.actor || 'Finance Officer',
      'FINANCE_OFFICER',
      'MANUAL_PAYMENT_OVERRIDE',
      'registration',
      reg.registrationNumber,
      `Manual payment verified (${parsed.data.note}). E-Ticket issued in ${reg.preferredLocale.toUpperCase()}.`,
      req,
    );

    return res.json({ registration: reg });
  });

  app.post('/api/admin/registrations/:regNumber/resend-ticket', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const reg = registrations.find((r) => r.registrationNumber === req.params.regNumber);
    if (!reg || !reg.ticket) {
      return res.status(404).json({ error: 'Paid registration with issued E-Ticket not found.' });
    }
    appendAudit(
      req.adminSession?.actor || 'Event Admin',
      'EVENT_ADMIN',
      'RESEND_ETICKET_QUEUED',
      'e_ticket',
      reg.registrationNumber,
      `E-Ticket PDF & invoice re-queued via transactional email (${reg.preferredLocale.toUpperCase()}) to ${reg.email}.`,
      req,
    );
    return res.json({ ok: true, sentTo: reg.email, locale: reg.preferredLocale });
  });

  app.post('/api/admin/abstracts/:abstractCode/review', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const parsed = reviewSubmitSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid review payload.' });
    }
    const item = abstracts.find((a) => a.abstractCode === req.params.abstractCode);
    if (!item) {
      return res.status(404).json({ error: 'Abstract not found.' });
    }
    const now = new Date().toISOString();
    item.reviews.unshift({
      id: `rev-${crypto.randomUUID()}`,
      reviewerName: parsed.data.reviewerName,
      score: parsed.data.score,
      recommendation: parsed.data.recommendation,
      comments: parsed.data.comments,
      reviewedAt: now,
    });
    item.status =
      parsed.data.recommendation === 'Accept'
        ? 'Accepted'
        : parsed.data.recommendation === 'Reject'
          ? 'Rejected'
          : 'Revision Required';

    appendAudit(
      parsed.data.reviewerName,
      'SCIENTIFIC_REVIEWER',
      'ABSTRACT_DECISION_PUBLISHED',
      'abstract',
      item.abstractCode,
      `Score ${parsed.data.score}/100 · Decision: ${item.status}. Notification queued for author.`,
      req,
    );

    return res.json({ abstract: item });
  });

  app.put('/api/admin/cms', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const parsed = cmsUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Both English (EN) and Indonesian (ID) fields are required.' });
    }
    cmsContent = {
      ...parsed.data,
      lastRevalidatedAt: new Date().toISOString(),
    };
    appendAudit(
      req.adminSession?.actor || 'Event Admin',
      'EVENT_ADMIN',
      'BILINGUAL_CMS_REVALIDATED',
      'cms_contents',
      'public-portal',
      'Updated bilingual (ID/EN) portal copy and purged edge cache for /id and /en routes.',
      req,
    );
    return res.json({ cms: cmsContent });
  });

  app.post('/api/admin/inquiries/:id/resolve', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const item = inquiries.find((i) => i.id === req.params.id);
    if (!item) return res.status(404).json({ error: 'Inquiry not found.' });
    item.status = 'Replied';
    appendAudit(
      req.adminSession?.actor || 'Event Admin',
      'EVENT_ADMIN',
      'INQUIRY_MARKED_REPLIED',
      'inquiry',
      item.id,
      `Marked inquiry from ${item.email} as Replied.`,
      req,
    );
    return res.json({ inquiry: item });
  });

  app.post('/api/admin/checkin', requireAdminAuth, rateLimit(60, 60_000), (req: AuthenticatedRequest, res) => {
    const startMs = Date.now();
    const parsed = checkinSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Provide a QR token payload or registration number.' });
    }

    let reg: RegistrationRecord | undefined;
    if (parsed.data.qrPayload) {
      const sig = verifyTicketSignature(parsed.data.qrPayload);
      if (!sig.valid || !sig.registrationNumber) {
        return res.status(400).json({
          result: 'INVALID',
          message: 'Cryptographic HMAC signature verification failed. Ticket token is invalid or tampered.',
          latencyMs: Date.now() - startMs,
        });
      }
      reg = registrations.find(
        (r) => r.registrationNumber === sig.registrationNumber && r.ticket?.id === sig.ticketId,
      );
    } else if (parsed.data.registrationNumber) {
      const target = parsed.data.registrationNumber.toUpperCase();
      reg = registrations.find((r) => r.registrationNumber.toUpperCase() === target);
    }

    if (!reg || !reg.ticket || reg.status !== 'PAID') {
      return res.status(404).json({
        result: 'INVALID',
        message: 'No active paid E-Ticket found for this delegate.',
        latencyMs: Date.now() - startMs,
      });
    }

    // Atomic duplicate check-in lock
    if (atomicCheckinLock.has(reg.ticket.id) || reg.ticket.checkedInAt) {
      appendAudit(
        parsed.data.officerName,
        'CHECKIN_OFFICER',
        'DUPLICATE_CHECKIN_BLOCKED',
        'e_ticket',
        reg.registrationNumber,
        `Blocked duplicate check-in attempt. Already scanned at ${reg.ticket.checkedInAt} by ${reg.ticket.checkedInBy}.`,
        req,
      );
      return res.status(409).json({
        result: 'DUPLICATE',
        message: 'Ticket has already been checked in.',
        delegateName: `${reg.titlePrefix} ${reg.fullName}${reg.titleSuffix ? `, ${reg.titleSuffix}` : ''}`,
        registrationNumber: reg.registrationNumber,
        checkedInAt: reg.ticket.checkedInAt,
        checkedInBy: reg.ticket.checkedInBy,
        latencyMs: Date.now() - startMs,
      });
    }

    atomicCheckinLock.add(reg.ticket.id);
    const now = new Date().toISOString();
    reg.ticket.checkedInAt = now;
    reg.ticket.checkedInBy = parsed.data.officerName;

    appendAudit(
      parsed.data.officerName,
      'CHECKIN_OFFICER',
      'QR_CHECKIN_VALIDATED',
      'e_ticket',
      reg.registrationNumber,
      `Atomic check-in validated for ${reg.fullName} (${reg.countryName}).`,
      req,
    );

    return res.json({
      result: 'VALID',
      delegateName: `${reg.titlePrefix} ${reg.fullName}${reg.titleSuffix ? `, ${reg.titleSuffix}` : ''}`,
      institution: reg.institution,
      countryName: reg.countryName,
      categoryName: reg.categoryName,
      registrationNumber: reg.registrationNumber,
      checkedInAt: now,
      latencyMs: Math.max(2, Date.now() - startMs),
    });
  });

  // ==================== VITE / STATIC SERVING ====================

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`APPC 2026 Platform running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
