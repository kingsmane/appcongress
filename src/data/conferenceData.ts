import type { BilingualText } from '../shared/types';

export interface SpeakerProfile {
  id: string;
  name: string;
  credentials: string;
  role: BilingualText;
  institution: string;
  country: string;
  countryCode: string;
  subspecialty: BilingualText;
  subspecialtyKey: string;
  featured: boolean;
  initials: string;
  tone: string;
  bio: BilingualText;
  keynoteTopic: BilingualText;
}

export interface ScientificSession {
  id: string;
  dayIndex: 1 | 2 | 3 | 4;
  dayLabel: BilingualText;
  startIso: string; // Real UTC ISO string so timezone conversion works accurately
  endIso: string;
  room: string;
  type: 'Plenary' | 'Symposium' | 'Workshop';
  trackKey: string;
  trackLabel: BilingualText;
  title: BilingualText;
  description: BilingualText;
  speakerIds: string[];
}

export interface CommitteeMember {
  name: string;
  credentials: string;
  position: BilingualText;
  institution: string;
  country: string;
}

export interface SponsorTier {
  id: string;
  name: string;
  priceUSD: string;
  priceIDR: string;
  slots: BilingualText;
  benefits: BilingualText[];
}

export interface ExhibitionBooth {
  id: string;
  code: string;
  tier: 'Platinum' | 'Gold' | 'Silver' | 'Exhibitor';
  dimensions: string;
  status: 'Available' | 'Reserved' | 'Occupied';
  exhibitorName?: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PartnerHotel {
  id: string;
  name: string;
  distance: BilingualText;
  rateUSD: string;
  rateIDR: string;
  promoCode: string;
  highlights: BilingualText;
}

export const speakersData: SpeakerProfile[] = [
  {
    id: 'spk-1',
    name: 'Prof. Kenji Takahashi',
    credentials: 'MD, PhD',
    role: { en: 'Keynote Speaker · Neonatology', id: 'Pembicara Utama · Neonatologi' },
    institution: 'National Center for Child Health and Development, Tokyo',
    country: 'Japan',
    countryCode: 'JP',
    subspecialty: { en: 'Neonatology & Perinatal Care', id: 'Neonatologi & Perinatologi' },
    subspecialtyKey: 'neonatology',
    featured: true,
    initials: 'KT',
    tone: '#1F5E52',
    bio: {
      en: 'Director of Perinatal Medicine in Tokyo and lead investigator of the Pan-Asian Extremely Preterm Outcomes Network, focusing on non-invasive surfactant delivery and neuroprotective NICU environments.',
      id: 'Direktur Kedokteran Perinatal di Tokyo dan peneliti utama Jaringan Luaran Bayi Sangat Prematur Pan-Asia dengan fokus pada pemberian surfaktan non-invasif dan perawatan NICU neuroprotektif.',
    },
    keynoteTopic: {
      en: 'Gentle Ventilation and Brain Protection in Infants Under 26 Weeks Gestation',
      id: 'Ventilasi Lembut dan Proteksi Otak pada Bayi Usia Gestasi di Bawah 26 Minggu',
    },
  },
  {
    id: 'spk-2',
    name: 'Prof. Dr. Hendra Prawira',
    credentials: 'Sp.A(K), PhD',
    role: { en: 'Congress Chair · Pediatric Cardiology', id: 'Ketua Kongres · Kardiologi Anak' },
    institution: 'Faculty of Medicine Universitas Indonesia / RSCM, Jakarta',
    country: 'Indonesia',
    countryCode: 'ID',
    subspecialty: { en: 'Pediatric Cardiology', id: 'Kardiologi Anak' },
    subspecialtyKey: 'cardiology',
    featured: true,
    initials: 'HP',
    tone: '#2A4B5C',
    bio: {
      en: 'Senior consultant in interventional pediatric cardiology who pioneered archipelagic pulse-oximetry newborn screening protocols across 18 provinces in Indonesia.',
      id: 'Konsultan senior kardiologi intervensi anak yang memelopori protokol skrining oksimetri nadi bayi baru lahir di 18 provinsi Indonesia.',
    },
    keynoteTopic: {
      en: 'Closing the Archipelagic Gap in Critical Congenital Heart Disease',
      id: 'Menutup Kesenjangan Kepulauan pada Penyakit Jantung Bawaan Kritis',
    },
  },
  {
    id: 'spk-3',
    name: 'Dr. Mei-Ling Tan',
    credentials: 'MBBS, MRCPCH, FAMS',
    role: { en: 'Plenary Speaker · Infectious Disease', id: 'Pembicara Pleno · Penyakit Infeksi' },
    institution: 'KK Women’s and Children’s Hospital, Singapore',
    country: 'Singapore',
    countryCode: 'SG',
    subspecialty: { en: 'Infectious Diseases & Immunology', id: 'Infeksi & Imunologi Anak' },
    subspecialtyKey: 'infectious',
    featured: true,
    initials: 'MT',
    tone: '#3D5A4C',
    bio: {
      en: 'Chairs the ASEAN Pediatric Antimicrobial Stewardship Consortium and leads regional dengue and RSV maternal-infant immunization trials.',
      id: 'Ketua Konsorsium Penatagunaan Antimikroba Pediatrik ASEAN serta pemimpin uji klinis imunisasi dengue dan RSV maternal-bayi regional.',
    },
    keynoteTopic: {
      en: 'RSV Monoclonal Prevention and Dengue Surveillance in Tropical Pediatrics',
      id: 'Pencegahan Monoklonal RSV dan Surveilans Dengue dalam Pediatri Tropis',
    },
  },
  {
    id: 'spk-4',
    name: 'Prof. Claire Henderson',
    credentials: 'MBBS, FRACP, PhD',
    role: { en: 'Keynote Speaker · Neurodevelopment', id: 'Pembicara Utama · Neuroperkembangan' },
    institution: 'The Royal Children’s Hospital & Murdoch Children’s Research Institute, Melbourne',
    country: 'Australia',
    countryCode: 'AU',
    subspecialty: { en: 'Neurodevelopment & Genetics', id: 'Neuroperkembangan & Genetika' },
    subspecialtyKey: 'neuro',
    featured: true,
    initials: 'CH',
    tone: '#5B4D3F',
    bio: {
      en: 'Leads rapid whole-exome sequencing integration in acute pediatric intensive care units across Australia and New Zealand, reducing diagnostic odysseys from months to 72 hours.',
      id: 'Memimpin integrasi sekuensing eksom cepat di unit perawatan intensif anak Australia dan Selandia Baru, memangkas waktu diagnosis dari berbulan-bulan menjadi 72 jam.',
    },
    keynoteTopic: {
      en: 'Rapid Genomic Diagnostics in Acute Pediatric Neurology: Practical Pathways',
      id: 'Diagnostik Genomik Cepat pada Neurologi Anak Akut: Alur Praktis Klinis',
    },
  },
  {
    id: 'spk-5',
    name: 'Prof. Ji-Hoon Park',
    credentials: 'MD, PhD',
    role: { en: 'Invited Faculty · Respiratory & Allergy', id: 'Pembicara Undangan · Respirologi & Alergi' },
    institution: 'Seoul National University Children’s Hospital, Seoul',
    country: 'South Korea',
    countryCode: 'KR',
    subspecialty: { en: 'Respirology & Allergy', id: 'Respirologi & Alergi Anak' },
    subspecialtyKey: 'infectious',
    featured: false,
    initials: 'JP',
    tone: '#334E58',
    bio: {
      en: 'Specialist in pediatric severe asthma biologics and urban air-quality longitudinal cohorts in East Asian megacities.',
      id: 'Spesialis terapi biologik asma berat anak dan studi kohort kualitas udara perkotaan pada kota besar Asia Timur.',
    },
    keynoteTopic: {
      en: 'Biologic Therapies in Refractory Childhood Asthma: 5-Year Real-World Evidence',
      id: 'Terapi Biologik pada Asma Anak Refrakter: Bukti Klinis 5 Tahun',
    },
  },
  {
    id: 'spk-6',
    name: 'Dr. Somsak Rattanakul',
    credentials: 'MD, FACC',
    role: { en: 'Workshop Director · Echocardiography', id: 'Direktur Workshop · Ekokardiografi' },
    institution: 'Siriraj Hospital, Mahidol University, Bangkok',
    country: 'Thailand',
    countryCode: 'TH',
    subspecialty: { en: 'Pediatric Cardiology', id: 'Kardiologi Anak' },
    subspecialtyKey: 'cardiology',
    featured: false,
    initials: 'SR',
    tone: '#29524A',
    bio: {
      en: 'Directs Southeast Asian community echocardiography training for early detection of silent rheumatic heart disease.',
      id: 'Memimpin pelatihan ekokardiografi komunitas Asia Tenggara untuk deteksi dini penyakit jantung rematik subklinis.',
    },
    keynoteTopic: {
      en: 'Handheld Echocardiography Protocols for Primary Pediatricians',
      id: 'Protokol Ekokardiografi Portabel bagi Dokter Anak Layanan Primer',
    },
  },
  {
    id: 'spk-7',
    name: 'Dr. Ayu Lestari Pratiwi',
    credentials: 'Sp.A(K)',
    role: { en: 'Workshop Director · NICU POCUS', id: 'Direktur Workshop · POCUS NICU' },
    institution: 'Dr. Cipto Mangunkusumo National Hospital, Jakarta',
    country: 'Indonesia',
    countryCode: 'ID',
    subspecialty: { en: 'Neonatology & Perinatal Care', id: 'Neonatologi & Perinatologi' },
    subspecialtyKey: 'neonatology',
    featured: false,
    initials: 'AP',
    tone: '#4A5D4E',
    bio: {
      en: 'Neonatologist specializing in bedside lung ultrasound and non-invasive high-frequency ventilation in resource-stratified referral units.',
      id: 'Neonatologis dengan keahlian ultrasonografi paru samping tempat tidur dan ventilasi frekuensi tinggi non-invasif.',
    },
    keynoteTopic: {
      en: 'Bedside Lung Ultrasound to Guide Surfactant Administration in Preterm Infants',
      id: 'Ultrasonografi Paru untuk Memandu Pemberian Surfaktan Bayi Prematur',
    },
  },
  {
    id: 'spk-8',
    name: 'Prof. Nurul Iman Abdullah',
    credentials: 'MBBS, MMed (Paeds)',
    role: { en: 'Plenary Speaker · Nutrition & Growth', id: 'Pembicara Pleno · Nutrisi & Tumbuh Kembang' },
    institution: 'Universiti Malaya Medical Centre, Kuala Lumpur',
    country: 'Malaysia',
    countryCode: 'MY',
    subspecialty: { en: 'Pediatric Nutrition & Gastroenterology', id: 'Nutrisi & Gastrohepatologi Anak' },
    subspecialtyKey: 'nutrition',
    featured: false,
    initials: 'NA',
    tone: '#6B5A3E',
    bio: {
      en: 'Advisor to regional stunting reduction task forces, researching double-burden malnutrition and early-life gut microbiome resilience.',
      id: 'Penasihat gugus tugas percepatan penurunan stunting regional, meneliti beban ganda malnutrisi dan ketahanan mikrobioma usus usia dini.',
    },
    keynoteTopic: {
      en: 'Addressing the Double Burden of Stunting and Childhood Obesity in Asia-Pacific',
      id: 'Menjawab Beban Ganda Stunting dan Obesitas Anak di Asia-Pasifik',
    },
  },
];

export const scientificSessionsData: ScientificSession[] = [
  {
    id: 'ses-1',
    dayIndex: 1,
    dayLabel: { en: 'Day 1 · Wed, 14 Oct', id: 'Hari 1 · Rab, 14 Okt' },
    startIso: '2026-10-14T00:30:00Z', // 08:30 WITA
    endIso: '2026-10-14T04:30:00Z',   // 12:30 WITA
    room: 'Singaraja Hall 1',
    type: 'Workshop',
    trackKey: 'neonatology',
    trackLabel: { en: 'Neonatology & Perinatal Care', id: 'Neonatologi & Perinatologi' },
    title: {
      en: 'Pre-Congress Hands-On: Neonatal Point-of-Care Ultrasound (POCUS)',
      id: 'Workshop Pra-Kongres: Point-of-Care Ultrasound (POCUS) Neonatal',
    },
    description: {
      en: 'Supervised bedside lung, cranial, and functional cardiac ultrasound scanning on high-fidelity neonatal simulators.',
      id: 'Pelatihan praktik langsung ultrasonografi paru, kranial, dan jantung fungsional menggunakan simulator neonatal presisi.',
    },
    speakerIds: ['spk-7', 'spk-1'],
  },
  {
    id: 'ses-2',
    dayIndex: 1,
    dayLabel: { en: 'Day 1 · Wed, 14 Oct', id: 'Hari 1 · Rab, 14 Okt' },
    startIso: '2026-10-14T05:30:00Z', // 13:30 WITA
    endIso: '2026-10-14T09:00:00Z',   // 17:00 WITA
    room: 'Singaraja Hall 2',
    type: 'Workshop',
    trackKey: 'cardiology',
    trackLabel: { en: 'Pediatric Cardiology', id: 'Kardiologi Anak' },
    title: {
      en: 'Pediatric Echocardiography in Congenital Heart Disease',
      id: 'Ekokardiografi Pediatrik pada Penyakit Jantung Bawaan',
    },
    description: {
      en: 'Sequential segmental analysis and handheld screening protocols for critical congenital and rheumatic heart lesions.',
      id: 'Analisis segmental berurutan serta protokol skrining portabel untuk kelainan jantung bawaan kritis dan rematik.',
    },
    speakerIds: ['spk-6', 'spk-2'],
  },
  {
    id: 'ses-3',
    dayIndex: 2,
    dayLabel: { en: 'Day 2 · Thu, 15 Oct', id: 'Hari 2 · Kam, 15 Okt' },
    startIso: '2026-10-15T01:00:00Z', // 09:00 WITA
    endIso: '2026-10-15T02:30:00Z',   // 10:30 WITA
    room: 'Nusa Dua Grand Plenary',
    type: 'Plenary',
    trackKey: 'neonatology',
    trackLabel: { en: 'Neonatology & Perinatal Care', id: 'Neonatologi & Perinatologi' },
    title: {
      en: 'Opening Plenary: Gentle Ventilation & Neuroprotection Under 26 Weeks',
      id: 'Pleno Pembukaan: Ventilasi Lembut & Neuroproteksi Usia Gestasi <26 Minggu',
    },
    description: {
      en: 'Keynote address synthesizing 10-year Pan-Asian NICU outcomes alongside the Congress Chair’s regional health mandate.',
      id: 'Kuliah kunci yang merangkum luaran NICU Pan-Asia selama 10 tahun bersama mandat kesehatan anak kawasan.',
    },
    speakerIds: ['spk-1', 'spk-2'],
  },
  {
    id: 'ses-4',
    dayIndex: 2,
    dayLabel: { en: 'Day 2 · Thu, 15 Oct', id: 'Hari 2 · Kam, 15 Okt' },
    startIso: '2026-10-15T03:00:00Z', // 11:00 WITA
    endIso: '2026-10-15T04:30:00Z',   // 12:30 WITA
    room: 'Pecatu Auditorium',
    type: 'Symposium',
    trackKey: 'infectious',
    trackLabel: { en: 'Infectious Diseases & Immunology', id: 'Infeksi & Imunologi Anak' },
    title: {
      en: 'RSV Monoclonal Prevention & Tropical Dengue Surveillance',
      id: 'Pencegahan Monoklonal RSV & Surveilans Dengue Tropis',
    },
    description: {
      en: 'Updated ASEAN immunization schedules, severe dengue fluid protocols, and antimicrobial stewardship benchmarks.',
      id: 'Pembaruan jadwal imunisasi ASEAN, protokol cairan dengue berat, dan tolok ukur penatagunaan antimikroba.',
    },
    speakerIds: ['spk-3', 'spk-5'],
  },
  {
    id: 'ses-5',
    dayIndex: 3,
    dayLabel: { en: 'Day 3 · Fri, 16 Oct', id: 'Hari 3 · Jum, 16 Okt' },
    startIso: '2026-10-16T01:00:00Z', // 09:00 WITA
    endIso: '2026-10-16T02:30:00Z',   // 10:30 WITA
    room: 'Nusa Dua Grand Plenary',
    type: 'Plenary',
    trackKey: 'neuro',
    trackLabel: { en: 'Neurodevelopment & Genetics', id: 'Neuroperkembangan & Genetika' },
    title: {
      en: 'Plenary II: Rapid Genomic Diagnostics in Acute Pediatric Neurology',
      id: 'Pleno II: Diagnostik Genomik Cepat pada Neurologi Anak Akut',
    },
    description: {
      en: 'Clinical implementation models bringing 72-hour exome diagnostics from tertiary centers into regional referral networks.',
      id: 'Model implementasi klinis yang membawa diagnostik eksom 72 jam dari pusat tersier ke jejaring rumah sakit rujukan.',
    },
    speakerIds: ['spk-4'],
  },
  {
    id: 'ses-6',
    dayIndex: 3,
    dayLabel: { en: 'Day 3 · Fri, 16 Oct', id: 'Hari 3 · Jum, 16 Okt' },
    startIso: '2026-10-16T05:30:00Z', // 13:30 WITA
    endIso: '2026-10-16T07:00:00Z',   // 15:00 WITA
    room: 'Uluwatu Hall',
    type: 'Symposium',
    trackKey: 'nutrition',
    trackLabel: { en: 'Pediatric Nutrition & Gastroenterology', id: 'Nutrisi & Gastrohepatologi Anak' },
    title: {
      en: 'Double Burden of Stunting and Childhood Obesity in Asia-Pacific',
      id: 'Beban Ganda Stunting dan Obesitas Anak di Kawasan Asia-Pasifik',
    },
    description: {
      en: 'Evidence-based feeding guidelines, microbiome restoration after acute malnutrition, and metabolic risk tracking.',
      id: 'Panduan pemberian makan berbasis bukti, pemulihan mikrobioma pasca malnutrisi akut, dan pemantauan risiko metabolik.',
    },
    speakerIds: ['spk-8'],
  },
  {
    id: 'ses-7',
    dayIndex: 4,
    dayLabel: { en: 'Day 4 · Sat, 17 Oct', id: 'Hari 4 · Sab, 17 Okt' },
    startIso: '2026-10-17T01:30:00Z', // 09:30 WITA
    endIso: '2026-10-17T03:30:00Z',   // 11:30 WITA
    room: 'Nusa Dua Grand Plenary',
    type: 'Plenary',
    trackKey: 'cardiology',
    trackLabel: { en: 'Pediatric Cardiology', id: 'Kardiologi Anak' },
    title: {
      en: 'Best Oral Abstracts, Young Investigator Awards & Bali Declaration',
      id: 'Abstrak Oral Terbaik, Penghargaan Peneliti Muda & Deklarasi Bali',
    },
    description: {
      en: 'Presentation of top peer-reviewed regional abstracts, conferral of Young Pediatric Researcher Awards, and closing consensus.',
      id: 'Presentasi abstrak regional terbaik hasil telaah sejawat, penganugerahan Peneliti Muda Pediatri, dan konsensus penutup.',
    },
    speakerIds: ['spk-2', 'spk-3', 'spk-8'],
  },
];

export const committeeMembers: CommitteeMember[] = [
  {
    name: 'Prof. Dr. Hendra Prawira',
    credentials: 'Sp.A(K), PhD',
    position: { en: 'Congress Chair', id: 'Ketua Kongres' },
    institution: 'Universitas Indonesia / RSCM',
    country: 'Indonesia',
  },
  {
    name: 'Prof. Kenji Takahashi',
    credentials: 'MD, PhD',
    position: { en: 'Co-Chair, Scientific Board', id: 'Wakil Ketua Dewan Ilmiah' },
    institution: 'NCCHD Tokyo',
    country: 'Japan',
  },
  {
    name: 'Dr. Mei-Ling Tan',
    credentials: 'MBBS, MRCPCH',
    position: { en: 'Chair, Peer Review Committee', id: 'Ketua Komite Telaah Sejawat' },
    institution: 'KK Women’s & Children’s Hospital',
    country: 'Singapore',
  },
  {
    name: 'Dr. Putu Suryani Dewi',
    credentials: 'Sp.A(K), M.Kes',
    position: { en: 'Secretary General & Local Host', id: 'Sekretaris Jenderal & Tuan Rumah Lokal' },
    institution: 'RSUP Prof. Ngoerah, Denpasar',
    country: 'Indonesia',
  },
];

export const endorsingSocieties: Array<{ abbr: string; name: BilingualText; city: string }> = [
  {
    abbr: 'APPA',
    name: { en: 'Asia-Pacific Pediatric Association', id: 'Asosiasi Pediatri Asia-Pasifik' },
    city: 'Singapore',
  },
  {
    abbr: 'IDAI',
    name: { en: 'Indonesian Pediatric Society', id: 'Ikatan Dokter Anak Indonesia' },
    city: 'Jakarta',
  },
  {
    abbr: 'JPS',
    name: { en: 'Japan Pediatric Society', id: 'Perhimpunan Pediatri Jepang' },
    city: 'Tokyo',
  },
  {
    abbr: 'RACP',
    name: { en: 'Paediatrics & Child Health Division', id: 'Divisi Pediatri & Kesehatan Anak' },
    city: 'Melbourne',
  },
  {
    abbr: 'MPA',
    name: { en: 'Malaysian Paediatric Association', id: 'Asosiasi Pediatri Malaysia' },
    city: 'Kuala Lumpur',
  },
];

export const sponsorTiers: SponsorTier[] = [
  {
    id: 'platinum',
    name: 'Platinum Partner',
    priceUSD: '$35,000',
    priceIDR: 'Rp 540.000.000',
    slots: { en: '2 of 4 allocations remaining', id: 'Tersisa 2 dari 4 alokasi' },
    benefits: [
      { en: '6×6m Prime Island Booth in Grand Foyer', id: 'Booth Pulau Utama 6×6m di Grand Foyer' },
      { en: '60-minute Official Lunch Symposium slot (500 pax)', id: 'Slot Simposium Makan Siang Resmi 60 menit (500 peserta)' },
      { en: '12 Complimentary Delegate Passes & VIP Gala table', id: '12 Tiket Delegasi Gratis & Meja VIP Gala' },
      { en: 'Logo placement across Program Book, Stage & E-Tickets', id: 'Penempatan logo pada Buku Program, Panggung & E-Ticket' },
    ],
  },
  {
    id: 'gold',
    name: 'Gold Partner',
    priceUSD: '$22,000',
    priceIDR: 'Rp 340.000.000',
    slots: { en: '3 of 6 allocations remaining', id: 'Tersisa 3 dari 6 alokasi' },
    benefits: [
      { en: '4×4m Corner Exhibition Booth near Plenary entrance', id: 'Booth Pameran Sudut 4×4m dekat pintu masuk Pleno' },
      { en: '45-minute Satellite Clinical Workshop slot', id: 'Slot Workshop Klinis Satelit 45 menit' },
      { en: '8 Complimentary Delegate Passes', id: '8 Tiket Delegasi Gratis' },
      { en: 'Digital delegate bag insert & mobile schedule recognition', id: 'Materi digital delegasi & pengakuan di jadwal daring' },
    ],
  },
  {
    id: 'silver',
    name: 'Silver Partner',
    priceUSD: '$12,500',
    priceIDR: 'Rp 195.000.000',
    slots: { en: '5 of 10 allocations remaining', id: 'Tersisa 5 dari 10 alokasi' },
    benefits: [
      { en: '3×3m Standard Exhibition Booth in Main Concourse', id: 'Booth Pameran Standar 3×3m di Koridor Utama' },
      { en: '4 Complimentary Delegate Passes', id: '4 Tiket Delegasi Gratis' },
      { en: 'Recognition on Congress Portal & Printed Program', id: 'Pengakuan pada Portal Kongres & Buku Program Cetak' },
    ],
  },
  {
    id: 'exhibitor',
    name: 'Medical Exhibitor',
    priceUSD: '$6,500',
    priceIDR: 'Rp 100.000.000',
    slots: { en: '8 allocations remaining', id: 'Tersisa 8 alokasi' },
    benefits: [
      { en: '3×2m Shell Scheme Booth with power & fascia signage', id: 'Booth Shell Scheme 3×2m lengkap listrik & papan nama' },
      { en: '2 Exhibitor Staff Passes & Lead Retrieval access', id: '2 Akses Staf Pameran & akses pemindaian kontak' },
    ],
  },
];

export const exhibitionBooths: ExhibitionBooth[] = [
  { id: 'b-a1', code: 'A1', tier: 'Platinum', dimensions: '6×6m', status: 'Occupied', exhibitorName: 'Pacific Neonatal Systems', x: 40, y: 50, w: 120, h: 86 },
  { id: 'b-a2', code: 'A2', tier: 'Platinum', dimensions: '6×6m', status: 'Reserved', exhibitorName: 'Pending Confirmation', x: 190, y: 50, w: 120, h: 86 },
  { id: 'b-a3', code: 'A3', tier: 'Platinum', dimensions: '6×6m', status: 'Available', x: 340, y: 50, w: 120, h: 86 },
  { id: 'b-b1', code: 'B1', tier: 'Gold', dimensions: '4×4m', status: 'Occupied', exhibitorName: 'Kobe Pediatric Diagnostics', x: 40, y: 175, w: 86, h: 68 },
  { id: 'b-b2', code: 'B2', tier: 'Gold', dimensions: '4×4m', status: 'Available', x: 146, y: 175, w: 86, h: 68 },
  { id: 'b-b3', code: 'B3', tier: 'Gold', dimensions: '4×4m', status: 'Available', x: 252, y: 175, w: 86, h: 68 },
  { id: 'b-b4', code: 'B4', tier: 'Gold', dimensions: '4×4m', status: 'Reserved', exhibitorName: 'Nusantara MedTech', x: 358, y: 175, w: 86, h: 68 },
  { id: 'b-c1', code: 'C1', tier: 'Silver', dimensions: '3×3m', status: 'Available', x: 40, y: 278, w: 68, h: 56 },
  { id: 'b-c2', code: 'C2', tier: 'Silver', dimensions: '3×3m', status: 'Occupied', exhibitorName: 'BioNutri Asia', x: 124, y: 278, w: 68, h: 56 },
  { id: 'b-c3', code: 'C3', tier: 'Silver', dimensions: '3×3m', status: 'Available', x: 208, y: 278, w: 68, h: 56 },
  { id: 'b-c4', code: 'C4', tier: 'Exhibitor', dimensions: '3×2m', status: 'Available', x: 292, y: 278, w: 68, h: 56 },
  { id: 'b-c5', code: 'C5', tier: 'Exhibitor', dimensions: '3×2m', status: 'Available', x: 376, y: 278, w: 68, h: 56 },
];

export const partnerHotels: PartnerHotel[] = [
  {
    id: 'ht-1',
    name: 'The Westin Resort Nusa Dua, Bali',
    distance: { en: 'Direct covered walkway (2 min walk)', id: 'Terhubung langsung jalur beratap (2 menit jalan kaki)' },
    rateUSD: '$210 / night',
    rateIDR: 'Rp 3.250.000 / malam',
    promoCode: 'APPC26WESTIN',
    highlights: {
      en: 'Official Headquarters Hotel · Breakfast for 2 & late checkout for speakers',
      id: 'Hotel Resmi Utama · Sarapan 2 orang & late checkout pembicara',
    },
  },
  {
    id: 'ht-2',
    name: 'Sofitel Bali Nusa Dua Beach Resort',
    distance: { en: '650 m · 6 min walk or shuttle', id: '650 m · 6 menit jalan kaki atau shuttle' },
    rateUSD: '$245 / night',
    rateIDR: 'Rp 3.800.000 / malam',
    promoCode: 'APPC26SOFITEL',
    highlights: {
      en: 'Beachfront gardens · Quiet work suites & complimentary congress shuttle',
      id: 'Taman tepi pantai · Ruang kerja tenang & shuttle kongres gratis',
    },
  },
  {
    id: 'ht-3',
    name: 'Merusaka Nusa Dua',
    distance: { en: '1.1 km · 4 min shuttle', id: '1,1 km · 4 menit shuttle' },
    rateUSD: '$165 / night',
    rateIDR: 'Rp 2.550.000 / malam',
    promoCode: 'APPC26MERU',
    highlights: {
      en: 'Preferred delegate tariff · Ideal for hospital delegations & families',
      id: 'Tarif favorit delegasi · Ideal untuk rombongan rumah sakit & keluarga',
    },
  },
  {
    id: 'ht-4',
    name: 'Novotel Bali Nusa Dua',
    distance: { en: '900 m · 3 min shuttle', id: '900 m · 3 menit shuttle' },
    rateUSD: '$125 / night',
    rateIDR: 'Rp 1.950.000 / malam',
    promoCode: 'APPC26NOVO',
    highlights: {
      en: 'Recommended for residents, fellows & early-career researchers',
      id: 'Direkomendasikan bagi residen, fellow & peneliti muda',
    },
  },
];

export const countriesList: Array<{ code: string; name: string }> = [
  { code: 'ID', name: 'Indonesia' },
  { code: 'SG', name: 'Singapore' },
  { code: 'JP', name: 'Japan' },
  { code: 'AU', name: 'Australia' },
  { code: 'MY', name: 'Malaysia' },
  { code: 'KR', name: 'South Korea' },
  { code: 'TH', name: 'Thailand' },
  { code: 'PH', name: 'Philippines' },
  { code: 'VN', name: 'Vietnam' },
  { code: 'NZ', name: 'New Zealand' },
  { code: 'IN', name: 'India' },
  { code: 'TW', name: 'Taiwan' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'US', name: 'United States' },
  { code: 'NL', name: 'Netherlands' },
];
