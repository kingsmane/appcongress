import crypto from 'crypto';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const prisma = new PrismaClient();

const TICKET_HMAC_SECRET =
  process.env.TICKET_HMAC_SECRET && process.env.TICKET_HMAC_SECRET.trim().length >= 16
    ? process.env.TICKET_HMAC_SECRET.trim()
    : 'appc2026-dev-seed-hmac-secret-key';

function signSeedTicket(registrationNumber: string, ticketId: string): string {
  const nonce = crypto.createHash('sha256').update(`${registrationNumber}:${ticketId}`).digest('hex').slice(0, 12).toUpperCase();
  const payload = `APPC26|${registrationNumber}|${ticketId}|${nonce}`;
  const sig = crypto
    .createHmac('sha256', TICKET_HMAC_SECRET)
    .update(payload)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();
  return `${payload}|${sig}`;
}

async function main() {
  console.log('Seeding APPC 2026 PostgreSQL database...');

  const categories = [
    {
      id: 'cat-intl',
      code: 'INTL-SPEC',
      nameEn: 'International Pediatric Specialist',
      nameId: 'Dokter Spesialis Anak Internasional',
      descriptionEn:
        'Full 4-day scientific access, plenary & symposiums, digital proceedings, welcome reception, and CME certificate.',
      descriptionId:
        'Akses ilmiah penuh 4 hari, sesi pleno & simposium, prosiding digital, jamuan selamat datang, dan sertifikat CME.',
      delegateType: 'international',
      earlyBirdUSD: 480,
      regularUSD: 620,
      earlyBirdIDR: 7500000,
      regularIDR: 9700000,
      quota: 1500,
      registeredCount: 842,
      isEarlyBirdActive: true,
      sortOrder: 1,
    },
    {
      id: 'cat-local',
      code: 'ID-SPEC',
      nameEn: 'Indonesian Pediatrician (Sp.A)',
      nameId: 'Dokter Spesialis Anak Indonesia (Sp.A)',
      descriptionEn:
        'Full 4-day congress pass, 24 SKP Kemenkes accredited sessions, lunch & coffee breaks, and congress kit.',
      descriptionId:
        'Akses kongres penuh 4 hari, sesi terakreditasi 24 SKP Kemenkes, makan siang & rehat kopi, serta perlengkapan kongres.',
      delegateType: 'local_specialist',
      earlyBirdUSD: 260,
      regularUSD: 340,
      earlyBirdIDR: 3950000,
      regularIDR: 5200000,
      quota: 2200,
      registeredCount: 1384,
      isEarlyBirdActive: true,
      sortOrder: 2,
    },
    {
      id: 'cat-trainee',
      code: 'RES-NURSE',
      nameEn: 'Pediatric Resident, Fellow & Nurse',
      nameId: 'Residen Pediatri, Fellow & Perawat Anak',
      descriptionEn:
        'Subsidized academic delegate pass including poster halls, early-career mentorship breakfast, and certificate.',
      descriptionId:
        'Akses delegasi akademik bersubsidi mencakup ruang e-poster, sesi mentoring peneliti muda, dan sertifikat.',
      delegateType: 'resident_nurse',
      earlyBirdUSD: 145,
      regularUSD: 195,
      earlyBirdIDR: 2150000,
      regularIDR: 2950000,
      quota: 900,
      registeredCount: 518,
      isEarlyBirdActive: true,
      sortOrder: 3,
    },
  ];

  for (const cat of categories) {
    await prisma.ticketCategory.upsert({
      where: { id: cat.id },
      update: {},
      create: cat,
    });
  }

  const workshops = [
    {
      id: 'ws-nicu',
      code: 'WS-01',
      titleEn: 'Neonatal Point-of-Care Ultrasound (POCUS) Hands-On',
      titleId: 'Pelatihan Praktis Point-of-Care Ultrasound (POCUS) Neonatal',
      dateLabelEn: '14 Oct 2026 · 08:30–12:30 WITA',
      dateLabelId: '14 Okt 2026 · 08:30–12:30 WITA',
      priceUSD: 95,
      priceIDR: 1450000,
      quota: 60,
      enrolledCount: 44,
      sortOrder: 1,
    },
    {
      id: 'ws-cardio',
      code: 'WS-02',
      titleEn: 'Pediatric Echocardiography in Congenital Heart Disease',
      titleId: 'Ekokardiografi Pediatrik pada Penyakit Jantung Bawaan',
      dateLabelEn: '14 Oct 2026 · 13:30–17:00 WITA',
      dateLabelId: '14 Okt 2026 · 13:30–17:00 WITA',
      priceUSD: 110,
      priceIDR: 1650000,
      quota: 50,
      enrolledCount: 38,
      sortOrder: 2,
    },
    {
      id: 'ws-neuro',
      code: 'WS-03',
      titleEn: 'Early Developmental Screening & Neuro-Rehabilitation',
      titleId: 'Skrining Perkembangan Dini & Neuro-Rehabilitasi Anak',
      dateLabelEn: '15 Oct 2026 · 08:30–12:00 WITA',
      dateLabelId: '15 Okt 2026 · 08:30–12:00 WITA',
      priceUSD: 75,
      priceIDR: 1150000,
      quota: 80,
      enrolledCount: 51,
      sortOrder: 3,
    },
  ];

  for (const ws of workshops) {
    await prisma.workshopOption.upsert({
      where: { id: ws.id },
      update: {},
      create: ws,
    });
  }

  await prisma.cmsContent.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      heroAnnouncementEn: 'Early Bird Registration Closes 31 July 2026 · 24 Accredited CME / SKP Credits',
      heroAnnouncementId: 'Registrasi Early Bird Ditutup 31 Juli 2026 · Terakreditasi 24 SKP / CME',
      heroTitleEn: 'Advancing Child Health Across the Asia-Pacific',
      heroTitleId: 'Memajukan Kesehatan Anak di Kawasan Asia-Pasifik',
      heroSubtitleEn:
        'The 19th Asia-Pacific Pediatric Congress gathers neonatologists, pediatric subspecialists, clinical researchers, and child-health leaders for four days of peer-reviewed science in Nusa Dua, Bali.',
      heroSubtitleId:
        'Kongres Pediatri Asia-Pasifik ke-19 mempertemukan neonatologis, subspesialis anak, peneliti klinis, dan pemimpin kesehatan anak selama empat hari forum ilmiah di Nusa Dua, Bali.',
      chairMessageLeadEn:
        'Every child across our archipelago and wider Asia-Pacific region deserves equitable, evidence-based pediatric medicine.',
      chairMessageLeadId:
        'Setiap anak di kepulauan kita dan seluruh kawasan Asia-Pasifik berhak memperoleh layanan kedokteran anak yang setara dan berbasis bukti.',
      chairMessageBodyEn:
        'Over the past decade, pediatric medicine in the Asia-Pacific has navigated unprecedented shifts—from genomic neonatology and precision cardiology to climate-resilient infectious disease surveillance. APPC 2026 in Bali brings 64 international faculty and over 3,000 delegates into calm, rigorous clinical dialogue.',
      chairMessageBodyId:
        'Selama satu dekade terakhir, ilmu kesehatan anak di kawasan Asia-Pasifik menghadapi transformasi besar—mulai dari neonatologi genomik dan kardiologi presisi hingga surveilans penyakit infeksi. APPC 2026 di Bali mempertemukan 64 pembicara internasional dan lebih dari 3.000 delegasi dalam dialog klinis yang mendalam.',
      secretariatNoticeEn:
        'Official Congress Secretariat operates Monday–Friday, 08:30–17:00 WITA (UTC+8). All international delegates receive an official Visa Invitation Letter automatically upon payment confirmation.',
      secretariatNoticeId:
        'Sekretariat Resmi Kongres beroperasi Senin–Jumat, 08:30–17:00 WITA (UTC+8). Seluruh delegasi internasional menerima Surat Undangan Visa resmi secara otomatis setelah pembayaran terverifikasi.',
    },
  });

  // Seed initial sample registration + ticket + payment if absent
  const existingReg = await prisma.registration.findUnique({ where: { registrationNumber: 'APPC-2026-1001' } });
  if (!existingReg) {
    const tktId = 'TKT-9012A';
    const qrPayload = signSeedTicket('APPC-2026-1001', tktId);
    const qrTokenHash = crypto.createHash('sha256').update(qrPayload).digest('hex');
    await prisma.registration.create({
      data: {
        id: 'reg-1001',
        registrationNumber: 'APPC-2026-1001',
        titlePrefix: 'dr.',
        fullName: 'Rina Kusuma',
        titleSuffix: 'Sp.A(K)',
        email: 'rina.kusuma@rscm.ac.id',
        phone: '+6281290001001',
        countryCode: 'ID',
        countryName: 'Indonesia',
        region: 'Asia-Pacific',
        institution: 'RSUPN Dr. Cipto Mangunkusumo, Jakarta',
        categoryId: 'cat-local',
        workshopIds: ['ws-nicu'],
        workshops: {
          create: [{ workshopId: 'ws-nicu' }],
        },
        currency: 'IDR',
        totalAmount: 5400000,
        preferredLocale: 'id',
        status: 'PAID',
        consentAccepted: true,
        ticket: {
          create: {
            id: tktId,
            registrationNumber: 'APPC-2026-1001',
            qrPayload,
            qrTokenHash,
            locale: 'id',
          },
        },
        payments: {
          create: {
            id: 'pay-1001',
            registrationNumber: 'APPC-2026-1001',
            gateway: 'Xendit',
            method: 'Virtual Account (BCA)',
            currency: 'IDR',
            amount: 5400000,
            status: 'PAID',
            externalRef: 'XND-INV-9981201',
            paidAt: new Date(),
          },
        },
      },
    });
  }

  console.log('Seed complete.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
