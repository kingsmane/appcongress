import type { Locale } from '../shared/types';

export interface Dictionary {
  nav: {
    home: string;
    about: string;
    program: string;
    speakers: string;
    registration: string;
    abstracts: string;
    sponsorship: string;
    venue: string;
    contact: string;
    admin: string;
    more: string;
    registerCta: string;
  };
  common: {
    eventDates: string;
    venueShort: string;
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
    earlyBird: string;
    regularRate: string;
    venueTime: string;
    localTime: string;
    downloadPdf: string;
    viewAll: string;
    learnMore: string;
    close: string;
    submit: string;
    loading: string;
    save: string;
    cancel: string;
    searchPlaceholder: string;
    all: string;
    seatsRemaining: string;
    copyCode: string;
    copied: string;
    languageLabel: string;
  };
  home: {
    eyebrow: string;
    primaryCta: string;
    secondaryCta: string;
    countdownLabel: string;
    stat1Num: string;
    stat1Label: string;
    stat2Num: string;
    stat2Label: string;
    stat3Num: string;
    stat3Label: string;
    stat4Num: string;
    stat4Label: string;
    welcomeEyebrow: string;
    welcomeTitle: string;
    readFullWelcome: string;
    programEyebrow: string;
    programTitle: string;
    programSubtitle: string;
    exploreProgram: string;
    speakersEyebrow: string;
    speakersTitle: string;
    speakersSubtitle: string;
    viewAllSpeakers: string;
    feesEyebrow: string;
    feesTitle: string;
    feesSubtitle: string;
    selectCategory: string;
    partnersEyebrow: string;
    partnersTitle: string;
    becomeSponsor: string;
    venueEyebrow: string;
    venueTitle: string;
    venueBody: string;
    venueLink: string;
  };
  about: {
    eyebrow: string;
    title: string;
    lead: string;
    missionTitle: string;
    missionBody: string;
    chairTitle: string;
    chairName: string;
    chairRole: string;
    committeeTitle: string;
    partnersTitle: string;
  };
  program: {
    eyebrow: string;
    title: string;
    subtitle: string;
    timezoneHint: string;
    filterType: string;
    filterTrack: string;
    filterRoom: string;
    myItinerary: string;
    savedCount: string;
    bookmark: string;
    bookmarked: string;
    downloadBook: string;
    noSessions: string;
  };
  speakers: {
    eyebrow: string;
    title: string;
    subtitle: string;
    filterCountry: string;
    filterSubspecialty: string;
    viewProfile: string;
    sessionsHeading: string;
    biographyHeading: string;
    noResults: string;
  };
  registration: {
    eyebrow: string;
    title: string;
    subtitle: string;
    tabNew: string;
    tabLookup: string;
    step1: string;
    step2: string;
    step3: string;
    step4: string;
    personalHeading: string;
    titlePrefix: string;
    fullName: string;
    titleSuffix: string;
    certificateNote: string;
    email: string;
    phone: string;
    country: string;
    institution: string;
    preferredLocale: string;
    consentText: string;
    continueStep2: string;
    categoryHeading: string;
    workshopsHeading: string;
    currencyLabel: string;
    back: string;
    proceedPayment: string;
    paymentHeading: string;
    paymentMethod: string;
    totalDue: string;
    payNowSuccess: string;
    simulateExpired: string;
    simulateFailed: string;
    sandboxHint: string;
    pendingAlertTitle: string;
    pendingAlertBody: string;
    retryPaymentBtn: string;
    confirmedTitle: string;
    confirmedSubtitle: string;
    printTicket: string;
    lookupTitle: string;
    lookupHint: string;
    lookupPlaceholder: string;
    lookupBtn: string;
    summaryTitle: string;
  };
  abstracts: {
    eyebrow: string;
    title: string;
    subtitle: string;
    tabSubmit: string;
    tabTracker: string;
    guidelinesTitle: string;
    datesTitle: string;
    downloadTemplate: string;
    formTitle: string;
    paperTitle: string;
    authorName: string;
    authorEmail: string;
    institution: string;
    country: string;
    track: string;
    presentationType: string;
    summary: string;
    fileLabel: string;
    fileHint: string;
    submitBtn: string;
    trackerTitle: string;
    trackerPlaceholder: string;
    trackerBtn: string;
    resetFilter: string;
  };
  sponsorship: {
    eyebrow: string;
    title: string;
    subtitle: string;
    tiersTitle: string;
    floorplanTitle: string;
    floorplanSubtitle: string;
    available: string;
    reserved: string;
    occupied: string;
    downloadProspectus: string;
    inquiryTitle: string;
    selectedBooth: string;
  };
  venue: {
    eyebrow: string;
    title: string;
    subtitle: string;
    addressTitle: string;
    hotelsTitle: string;
    hotelsSubtitle: string;
    travelTitle: string;
    visaTitle: string;
    promoLabel: string;
  };
  contact: {
    eyebrow: string;
    title: string;
    subtitle: string;
    secretariatTitle: string;
    hoursLabel: string;
    whatsappCta: string;
    formTitle: string;
    nameLabel: string;
    emailLabel: string;
    orgLabel: string;
    subjectLabel: string;
    messageLabel: string;
    humanCheckLabel: string;
    sendSuccess: string;
  };
  footer: {
    tagline: string;
    congressLinks: string;
    delegateLinks: string;
    secretariatHeading: string;
    adminLink: string;
    rights: string;
    privacy: string;
  };
}

export const dictionaries: Record<Locale, Dictionary> = {
  en: {
    nav: {
      home: 'Home',
      about: 'About',
      program: 'Program',
      speakers: 'Speakers',
      registration: 'Registration',
      abstracts: 'Abstracts',
      sponsorship: 'Sponsorship',
      venue: 'Venue & Stay',
      contact: 'Contact',
      admin: 'Admin Portal',
      more: 'More',
      registerCta: 'Register',
    },
    common: {
      eventDates: '14–17 October 2026',
      venueShort: 'Bali Nusa Dua Convention Center, Indonesia',
      days: 'Days',
      hours: 'Hours',
      minutes: 'Minutes',
      seconds: 'Seconds',
      earlyBird: 'Early Bird',
      regularRate: 'Regular Rate',
      venueTime: 'Venue Time (WITA, UTC+8)',
      localTime: 'Your Local Time',
      downloadPdf: 'Download PDF',
      viewAll: 'View all',
      learnMore: 'Learn more',
      close: 'Close',
      submit: 'Submit',
      loading: 'Loading...',
      save: 'Save Changes',
      cancel: 'Cancel',
      searchPlaceholder: 'Search by name, institution, or topic...',
      all: 'All',
      seatsRemaining: 'seats remaining',
      copyCode: 'Copy code',
      copied: 'Copied',
      languageLabel: 'Language',
    },
    home: {
      eyebrow: '19th Asia-Pacific Pediatric Congress · Bali, Indonesia',
      primaryCta: 'Register as Delegate',
      secondaryCta: 'Submit Scientific Abstract',
      countdownLabel: 'Opening Plenary Countdown',
      stat1Num: '28',
      stat1Label: 'Asia-Pacific & Global Nations Represented',
      stat2Num: '64',
      stat2Label: 'International Pediatric Faculty & Chairs',
      stat3Num: '4 Days',
      stat3Label: 'Plenaries, Subspecialty Tracks & Hands-On Labs',
      stat4Num: '24 CME',
      stat4Label: 'Accredited SKP / International Medical Credits',
      welcomeEyebrow: 'Congress Vision',
      welcomeTitle: 'A Calm Forum for Rigorous Pediatric Science',
      readFullWelcome: 'Read Chair’s Welcome & Committee',
      programEyebrow: 'Scientific Program',
      programTitle: 'Four Days of Peer-Reviewed Clinical Dialogue',
      programSubtitle:
        'Explore plenary lectures, subspecialty symposiums, and hands-on workshops with automatic conversion between Bali venue time and your local timezone.',
      exploreProgram: 'Explore Full 4-Day Schedule',
      speakersEyebrow: 'Keynote & Invited Faculty',
      speakersTitle: 'Leading Voices in Child Health',
      speakersSubtitle:
        'Clinicians, neonatologists, and clinical trialists shaping pediatric standards across Tokyo, Singapore, Melbourne, Jakarta, Seoul, and Bangkok.',
      viewAllSpeakers: 'View Full Speaker Directory',
      feesEyebrow: 'Delegate Registration',
      feesTitle: 'Transparent Multi-Currency Registration',
      feesSubtitle:
        'Automated delegate verification, instant multi-currency checkout in USD or IDR, and cryptographic QR E-Tickets issued upon confirmation.',
      selectCategory: 'Begin Registration',
      partnersEyebrow: 'Academic & Industry Partners',
      partnersTitle: 'Supported by Pediatric Institutions Across the Region',
      becomeSponsor: 'View Sponsorship Prospectus & Floorplan',
      venueEyebrow: 'Venue & Hospitality',
      venueTitle: 'Bali Nusa Dua Convention Center',
      venueBody:
        'Situated within the serene Nusa Dua enclave, 25 minutes from Ngurah Rai International Airport via the Bali Mandara toll road, with negotiated delegate tariffs across five adjacent beachfront hotels.',
      venueLink: 'View Venue, Hotels & Visa Guide',
    },
    about: {
      eyebrow: 'About APPC 2026',
      title: 'Uniting Pediatricians Across the Asia-Pacific',
      lead: 'Conceived as an enduring bridge between tertiary clinical research and frontline maternal-child healthcare across diverse regional health systems.',
      missionTitle: 'Scientific Mandate',
      missionBody:
        'APPC 2026 addresses urgent clinical frontiers—neonatal respiratory care, congenital heart intervention, pediatric antimicrobial stewardship, developmental neurology, and childhood nutrition—through open peer-reviewed discourse.',
      chairTitle: 'Welcome Message from the Congress Chair',
      chairName: 'Prof. Dr. Hendra Prawira, Sp.A(K), PhD',
      chairRole: 'Chair, 19th Asia-Pacific Pediatric Congress · Jakarta & Bali',
      committeeTitle: 'Organizing & Scientific Committee',
      partnersTitle: 'Endorsing Pediatric Societies',
    },
    program: {
      eyebrow: 'Scientific Program',
      title: 'Congress Schedule & Clinical Tracks',
      subtitle: 'Filter by day, session format, clinical subspecialty, or conference hall. All timestamps automatically adapt to your selected timezone.',
      timezoneHint: 'Showing schedule in',
      filterType: 'Format',
      filterTrack: 'Subspecialty Track',
      filterRoom: 'Room',
      myItinerary: 'Saved Itinerary Only',
      savedCount: 'saved sessions',
      bookmark: 'Save to itinerary',
      bookmarked: 'Saved',
      downloadBook: 'Download Program Book (PDF)',
      noSessions: 'No scientific sessions match the selected filters.',
    },
    speakers: {
      eyebrow: 'Faculty Directory',
      title: 'International Speakers & Moderators',
      subtitle: 'Browse distinguished pediatricians, researchers, and workshop directors by country or clinical subspecialty.',
      filterCountry: 'Country',
      filterSubspecialty: 'Subspecialty',
      viewProfile: 'View biography',
      sessionsHeading: 'Scheduled Sessions',
      biographyHeading: 'Clinical & Academic Biography',
      noResults: 'No faculty members match your current filter.',
    },
    registration: {
      eyebrow: 'Delegate Registration',
      title: 'Congress Registration & E-Ticket Portal',
      subtitle: 'Complete your delegate profile, select your pass and optional workshops, and receive a verified cryptographic QR E-Ticket upon payment confirmation.',
      tabNew: 'New Registration',
      tabLookup: 'My Registration / Retry Payment',
      step1: 'Delegate Profile',
      step2: 'Category & Workshops',
      step3: 'Payment Checkout',
      step4: 'Verified E-Ticket',
      personalHeading: 'Personal & Institutional Details',
      titlePrefix: 'Academic Prefix',
      fullName: 'Full Name (as printed on certificate)',
      titleSuffix: 'Credentials / Suffix',
      certificateNote: 'Used verbatim on your CME / SKP certificate and congress badge.',
      email: 'Institutional Email',
      phone: 'Mobile / WhatsApp Number',
      country: 'Country / Territory',
      institution: 'Hospital, University, or Clinic',
      preferredLocale: 'Preferred Email & E-Ticket Language',
      consentText: 'I consent to the processing of my delegate registration data by the APPC 2026 Secretariat in compliance with Indonesia PDP Law and GDPR for congress accreditation and issuance of E-Tickets.',
      continueStep2: 'Continue to Pass Selection',
      categoryHeading: 'Select Delegate Category',
      workshopsHeading: 'Optional Hands-On Pre-Congress Workshops',
      currencyLabel: 'Billing Currency',
      back: 'Back',
      proceedPayment: 'Lock Quota & Proceed to Payment',
      paymentHeading: 'Hosted Payment Checkout',
      paymentMethod: 'Select Payment Channel',
      totalDue: 'Total Payable',
      payNowSuccess: 'Complete Payment (Verified Webhook)',
      simulateExpired: 'Test Expired Payment Flow',
      simulateFailed: 'Test Failed Payment Flow',
      sandboxHint: 'Interactive gateway verification: test a verified payment to issue your cryptographic QR E-Ticket, or test expired/failed payment recovery without losing your registration record.',
      pendingAlertTitle: 'Payment Pending — Registration Preserved',
      pendingAlertBody: 'Your delegate data and registration number remain safely stored. Choose another payment channel below to retry immediately without re-entering your form.',
      retryPaymentBtn: 'Retry Payment Now',
      confirmedTitle: 'Registration Confirmed & E-Ticket Issued',
      confirmedSubtitle: 'Your payment has been cryptographically verified. Present this QR E-Ticket at the Bali Nusa Dua Convention Center check-in desk.',
      printTicket: 'Print / Save E-Ticket & Invoice',
      lookupTitle: 'Retrieve E-Ticket or Retry Pending Payment',
      lookupHint: 'Enter your registration code (e.g. APPC-2026-1001 or APPC-2026-1004) or registered email address.',
      lookupPlaceholder: 'APPC-2026-1001 or email@hospital.org',
      lookupBtn: 'Find Registration',
      summaryTitle: 'Order Summary',
    },
    abstracts: {
      eyebrow: 'Call for Abstracts',
      title: 'Scientific Abstract Submission & Review Tracker',
      subtitle: 'Submit original clinical research, case series, or quality-improvement studies for Oral Plenary or E-Poster presentation. Files undergo magic-bytes and malware screening.',
      tabSubmit: 'Submit Abstract',
      tabTracker: 'Track Submission Status',
      guidelinesTitle: 'Author Guidelines',
      datesTitle: 'Important Dates',
      downloadTemplate: 'Download Structured Template',
      formTitle: 'Manuscript Submission Form',
      paperTitle: 'Abstract Title',
      authorName: 'Presenting Author Full Name & Credentials',
      authorEmail: 'Corresponding Author Email',
      institution: 'Affiliation / Hospital',
      country: 'Country',
      track: 'Scientific Subspecialty Track',
      presentationType: 'Preferred Presentation Format',
      summary: 'Structured Abstract (Background, Methods, Results, Conclusion)',
      fileLabel: 'Full Abstract Manuscript (PDF or DOCX, max 10 MB)',
      fileHint: 'Validated via binary header (magic bytes) before private storage transfer.',
      submitBtn: 'Submit Abstract for Peer Review',
      trackerTitle: 'Real-Time Peer Review Status',
      trackerPlaceholder: 'Search by Abstract Code (e.g. ABS-2026-041) or author email',
      trackerBtn: 'Check Status',
      resetFilter: 'Show all recent',
    },
    sponsorship: {
      eyebrow: 'Industry & Institutional Partnerships',
      title: 'Sponsorship Packages & Exhibition Hall',
      subtitle: 'Connect ethically with over 3,000 pediatric specialists, hospital directors, and procurement leaders across the Asia-Pacific region.',
      tiersTitle: 'Partnership Tiers',
      floorplanTitle: 'Interactive Exhibition & Booth Floorplan',
      floorplanSubtitle: 'Select any booth in the Nusa Dua Grand Foyer to inspect dimensions, tier allocation, and current availability.',
      available: 'Available',
      reserved: 'Reserved',
      occupied: 'Occupied',
      downloadProspectus: 'Download Sponsorship Prospectus (PDF)',
      inquiryTitle: 'Request Sponsorship Allocation',
      selectedBooth: 'Selected Booth',
    },
    venue: {
      eyebrow: 'Venue & Accommodation',
      title: 'Bali Nusa Dua Convention Center & Delegate Hotels',
      subtitle: 'Carefully curated hospitality, official congress hotel rates, airport transfers, and Asia-Pacific visa guidance.',
      addressTitle: 'Congress Venue',
      hotelsTitle: 'Official Partner Hotels',
      hotelsSubtitle: 'All partner hotels are within walking distance or connected via the complimentary 10-minute congress shuttle loop.',
      travelTitle: 'Airport Arrival & Ground Transport',
      visaTitle: 'Visa & Entry Guidance (e-VOA)',
      promoLabel: 'Delegate Promo Code',
    },
    contact: {
      eyebrow: 'Secretariat & Support',
      title: 'Contact the Congress Secretariat',
      subtitle: 'Reach our bilingual secretariat team regarding group registrations, CME accreditation, abstract inquiries, or visa invitation letters.',
      secretariatTitle: 'Official Secretariat Office',
      hoursLabel: 'Operating Hours',
      whatsappCta: 'Quick Chat via WhatsApp',
      formTitle: 'Send an Inquiry',
      nameLabel: 'Full Name',
      emailLabel: 'Email Address',
      orgLabel: 'Hospital / Organization',
      subjectLabel: 'Subject',
      messageLabel: 'Message',
      humanCheckLabel: 'Security verification: Confirm you are submitting a genuine congress inquiry',
      sendSuccess: 'Your inquiry has been securely logged with our secretariat. We will respond within one business day.',
    },
    footer: {
      tagline: '19th Asia-Pacific Pediatric Congress · Bali Nusa Dua Convention Center, 14–17 October 2026.',
      congressLinks: 'Congress',
      delegateLinks: 'Delegates',
      secretariatHeading: 'Secretariat',
      adminLink: 'Committee & Admin Portal',
      rights: '© 2026 Asia-Pacific Pediatric Congress Secretariat. All rights reserved.',
      privacy: 'PDP & GDPR Compliant Delegate Portal',
    },
  },
  id: {
    nav: {
      home: 'Beranda',
      about: 'Tentang Kami',
      program: 'Program Ilmiah',
      speakers: 'Pembicara',
      registration: 'Registrasi',
      abstracts: 'Abstrak',
      sponsorship: 'Sponsor',
      venue: 'Lokasi & Hotel',
      contact: 'Hubungi Kami',
      admin: 'Portal Admin',
      more: 'Lainnya',
      registerCta: 'Daftar',
    },
    common: {
      eventDates: '14–17 Oktober 2026',
      venueShort: 'Bali Nusa Dua Convention Center, Indonesia',
      days: 'Hari',
      hours: 'Jam',
      minutes: 'Menit',
      seconds: 'Detik',
      earlyBird: 'Early Bird',
      regularRate: 'Tarif Reguler',
      venueTime: 'Waktu Lokasi (WITA, UTC+8)',
      localTime: 'Waktu Lokal Anda',
      downloadPdf: 'Unduh PDF',
      viewAll: 'Lihat semua',
      learnMore: 'Selengkapnya',
      close: 'Tutup',
      submit: 'Kirim',
      loading: 'Memuat...',
      save: 'Simpan Perubahan',
      cancel: 'Batal',
      searchPlaceholder: 'Cari nama, institusi, atau topik...',
      all: 'Semua',
      seatsRemaining: 'kuota tersisa',
      copyCode: 'Salin kode',
      copied: 'Tersalin',
      languageLabel: 'Bahasa',
    },
    home: {
      eyebrow: 'Kongres Pediatri Asia-Pasifik ke-19 · Bali, Indonesia',
      primaryCta: 'Daftar Sebagai Delegasi',
      secondaryCta: 'Kirim Abstrak Ilmiah',
      countdownLabel: 'Hitung Mundur Sesi Pembukaan',
      stat1Num: '28',
      stat1Label: 'Negara Asia-Pasifik & Internasional Berpartisipasi',
      stat2Num: '64',
      stat2Label: 'Pembicara & Pakar Pediatri Internasional',
      stat3Num: '4 Hari',
      stat3Label: 'Sesi Pleno, Simposium Subspesialis & Workshop',
      stat4Num: '24 SKP',
      stat4Label: 'Akreditasi SKP Kemenkes & CME Internasional',
      welcomeEyebrow: 'Visi Kongres',
      welcomeTitle: 'Forum Ilmiah yang Tenang dan Mendalam untuk Ilmu Kesehatan Anak',
      readFullWelcome: 'Baca Sambutan Ketua & Susunan Panitia',
      programEyebrow: 'Program Ilmiah',
      programTitle: 'Empat Hari Dialog Klinis Berbasis Bukti',
      programSubtitle:
        'Jelajahi kuliah pleno, simposium subspesialisasi, dan workshop klinis dengan konversi otomatis antara waktu lokasi Bali dan zona waktu perangkat Anda.',
      exploreProgram: 'Lihat Jadwal Lengkap 4 Hari',
      speakersEyebrow: 'Pembicara Utama & Undangan',
      speakersTitle: 'Tokoh Terkemuka Kesehatan Anak',
      speakersSubtitle:
        'Klinisi, neonatologis, dan peneliti medis yang membentuk standar pelayanan anak di Tokyo, Singapura, Melbourne, Jakarta, Seoul, dan Bangkok.',
      viewAllSpeakers: 'Lihat Direktori Pembicara Lengkap',
      feesEyebrow: 'Registrasi Delegasi',
      feesTitle: 'Tarif Transparan Multi-Mata Uang',
      feesSubtitle:
        'Verifikasi delegasi otomatis, pembayaran instan dalam IDR atau USD, serta penerbitan E-Ticket QR kriptografis sesaat setelah transaksi terkonfirmasi.',
      selectCategory: 'Mulai Registrasi',
      partnersEyebrow: 'Mitra Akademik & Industri',
      partnersTitle: 'Didukung Institusi Pediatri Se-Kawasan',
      becomeSponsor: 'Lihat Prospektus Sponsor & Denah Booth',
      venueEyebrow: 'Lokasi & Akomodasi',
      venueTitle: 'Bali Nusa Dua Convention Center',
      venueBody:
        'Terletak di kawasan Nusa Dua yang tenang, 25 menit dari Bandara Internasional I Gusti Ngurah Rai melalui Tol Bali Mandara, dengan tarif khusus delegasi di lima hotel mitra terdekat.',
      venueLink: 'Lihat Panduan Lokasi, Hotel & Visa',
    },
    about: {
      eyebrow: 'Tentang APPC 2026',
      title: 'Menghubungkan Dokter Spesialis Anak Se-Asia-Pasifik',
      lead: 'Dirancang sebagai jembatan berkelanjutan antara riset klinis tersier dan layanan kesehatan ibu-anak di garis depan berbagai sistem kesehatan regional.',
      missionTitle: 'Mandat Ilmiah',
      missionBody:
        'APPC 2026 mengangkat topik klinis prioritas—perawatan respirasi neonatal, intervensi jantung bawaan, penatagunaan antimikroba pediatrik, neurologi perkembangan, dan nutrisi anak—melalui forum telaah sejawat terbuka.',
      chairTitle: 'Sambutan Ketua Panitia Kongres',
      chairName: 'Prof. Dr. Hendra Prawira, Sp.A(K), PhD',
      chairRole: 'Ketua Kongres Pediatri Asia-Pasifik ke-19 · Jakarta & Bali',
      committeeTitle: 'Komite Pelaksana & Komite Ilmiah',
      partnersTitle: 'Asosiasi Pediatri Mitra',
    },
    program: {
      eyebrow: 'Program Ilmiah',
      title: 'Jadwal Kongres & Jalur Subspesialisasi',
      subtitle: 'Saring berdasarkan hari, format sesi, bidang subspesialisasi, atau ruang sidang. Seluruh jam otomatis menyesuaikan zona waktu pilihan Anda.',
      timezoneHint: 'Menampilkan jadwal dalam',
      filterType: 'Format',
      filterTrack: 'Bidang Subspesialis',
      filterRoom: 'Ruangan',
      myItinerary: 'Hanya Jadwal Tersimpan',
      savedCount: 'sesi tersimpan',
      bookmark: 'Simpan ke jadwal',
      bookmarked: 'Tersimpan',
      downloadBook: 'Unduh Buku Program (PDF)',
      noSessions: 'Tidak ada sesi ilmiah yang sesuai dengan filter pilihan Anda.',
    },
    speakers: {
      eyebrow: 'Direktori Pembicara',
      title: 'Pembicara & Moderator Internasional',
      subtitle: 'Telusuri dokter spesialis anak, peneliti, dan instruktur workshop berdasarkan negara atau bidang subspesialisasi.',
      filterCountry: 'Negara',
      filterSubspecialty: 'Subspesialisasi',
      viewProfile: 'Lihat biografi',
      sessionsHeading: 'Sesi Terjadwal',
      biographyHeading: 'Biografi Klinis & Akademik',
      noResults: 'Tidak ada pembicara yang sesuai dengan pencarian Anda.',
    },
    registration: {
      eyebrow: 'Registrasi Delegasi',
      title: 'Portal Pendaftaran & E-Ticket Kongres',
      subtitle: 'Lengkapi profil delegasi, pilih kategori kepesertaan serta workshop tambahan, dan terima E-Ticket QR terverifikasi secara otomatis setelah pembayaran lunas.',
      tabNew: 'Registrasi Baru',
      tabLookup: 'Cek Registrasi / Bayar Ulang',
      step1: 'Profil Delegasi',
      step2: 'Kategori & Workshop',
      step3: 'Pembayaran',
      step4: 'E-Ticket Terbit',
      personalHeading: 'Data Pribadi & Institusi',
      titlePrefix: 'Gelar Depan',
      fullName: 'Nama Lengkap (untuk sertifikat)',
      titleSuffix: 'Gelar Belakang / Sp.A',
      certificateNote: 'Dicetak persis sesuai input pada sertifikat SKP / CME dan tanda pengenal.',
      email: 'Email Institusi / Pribadi',
      phone: 'Nomor Ponsel / WhatsApp',
      country: 'Negara / Wilayah',
      institution: 'Rumah Sakit, Universitas, atau Klinik',
      preferredLocale: 'Bahasa Pilihan Email & E-Ticket',
      consentText: 'Saya menyetujui pemrosesan data registrasi saya oleh Sekretariat APPC 2026 sesuai UU Perlindungan Data Pribadi (UU PDP) dan GDPR untuk keperluan akreditasi kongres serta penerbitan E-Ticket.',
      continueStep2: 'Lanjut ke Pemilihan Kategori',
      categoryHeading: 'Pilih Kategori Delegasi',
      workshopsHeading: 'Workshop Praktis Pra-Kongres (Opsional)',
      currencyLabel: 'Mata Uang Tagihan',
      back: 'Kembali',
      proceedPayment: 'Kunci Kuota & Lanjut Pembayaran',
      paymentHeading: 'Pembayaran Melalui Payment Gateway',
      paymentMethod: 'Pilih Metode Pembayaran',
      totalDue: 'Total Pembayaran',
      payNowSuccess: 'Bayar Sekarang (Simulasi Webhook Lunas)',
      simulateExpired: 'Uji Pembayaran Kedaluwarsa',
      simulateFailed: 'Uji Pembayaran Gagal',
      sandboxHint: 'Simulasi verifikasi gateway: uji pembayaran lunas untuk menerbitkan E-Ticket QR kriptografis, atau uji skenario gagal/kedaluwarsa untuk melihat fitur Retry Payment tanpa kehilangan data.',
      pendingAlertTitle: 'Menunggu Pembayaran — Data Registrasi Tersimpan',
      pendingAlertBody: 'Data diri dan nomor registrasi Anda tetap tersimpan aman. Silakan pilih metode pembayaran lain di bawah ini untuk mencoba kembali tanpa mengisi formulir ulang.',
      retryPaymentBtn: 'Coba Bayar Ulang Sekarang',
      confirmedTitle: 'Registrasi Lunas & E-Ticket Terbit',
      confirmedSubtitle: 'Pembayaran Anda telah terverifikasi secara kriptografis. Tunjukkan E-Ticket QR ini di meja check-in Bali Nusa Dua Convention Center.',
      printTicket: 'Cetak / Simpan E-Ticket & Invoice',
      lookupTitle: 'Cari E-Ticket atau Lanjutkan Pembayaran Tertunda',
      lookupHint: 'Masukkan nomor registrasi (mis. APPC-2026-1001 atau APPC-2026-1004) atau alamat email terdaftar.',
      lookupPlaceholder: 'APPC-2026-1001 atau email@rumahsakit.id',
      lookupBtn: 'Cari Registrasi',
      summaryTitle: 'Ringkasan Biaya',
    },
    abstracts: {
      eyebrow: 'Panggilan Abstrak Ilmiah',
      title: 'Pengiriman Abstrak & Pelacakan Status Review',
      subtitle: 'Kirimkan hasil riset klinis asli, serial kasus, atau studi peningkatan mutu untuk presentasi Oral maupun E-Poster. Seluruh berkas divalidasi header biner (magic bytes) dan dipindai keamanan.',
      tabSubmit: 'Kirim Abstrak',
      tabTracker: 'Lacak Status Review',
      guidelinesTitle: 'Panduan Penulis',
      datesTitle: 'Tanggal Penting',
      downloadTemplate: 'Unduh Template Abstrak',
      formTitle: 'Formulir Pengiriman Naskah',
      paperTitle: 'Judul Abstrak',
      authorName: 'Nama Lengkap Penulis Presentasi & Gelar',
      authorEmail: 'Email Penulis Korespondensi',
      institution: 'Institusi / Rumah Sakit',
      country: 'Negara',
      track: 'Bidang Subspesialisasi',
      presentationType: 'Format Presentasi Pilihan',
      summary: 'Ringkasan Terstruktur (Latar Belakang, Metode, Hasil, Simpulan)',
      fileLabel: 'Berkas Naskah Abstrak (PDF atau DOCX, maks 10 MB)',
      fileHint: 'Divalidasi menggunakan pemeriksaan magic bytes sebelum disimpan di penyimpanan privat.',
      submitBtn: 'Kirim Abstrak untuk Telaah Sejawat',
      trackerTitle: 'Status Telaah Sejawat Waktu Nyata',
      trackerPlaceholder: 'Cari dengan Kode Abstrak (mis. ABS-2026-041) atau email penulis',
      trackerBtn: 'Periksa Status',
      resetFilter: 'Tampilkan semua terbaru',
    },
    sponsorship: {
      eyebrow: 'Kemitraan Industri & Institusi',
      title: 'Paket Sponsorship & Area Pameran',
      subtitle: 'Jalin kolaborasi etis bersama lebih dari 3.000 dokter spesialis anak, pimpinan rumah sakit, dan pembuat kebijakan kesehatan anak Asia-Pasifik.',
      tiersTitle: 'Paket Kemitraan',
      floorplanTitle: 'Denah Interaktif Exhibition & Booth',
      floorplanSubtitle: 'Klik booth di Nusa Dua Grand Foyer untuk melihat dimensi, kategori paket, dan status ketersediaan terkini.',
      available: 'Tersedia',
      reserved: 'Dipesan',
      occupied: 'Terisi',
      downloadProspectus: 'Unduh Prospektus Sponsor (PDF)',
      inquiryTitle: 'Ajukan Minat Sponsorship',
      selectedBooth: 'Booth Terpilih',
    },
    venue: {
      eyebrow: 'Lokasi & Akomodasi',
      title: 'Bali Nusa Dua Convention Center & Hotel Mitra',
      subtitle: 'Akomodasi pilihan dengan tarif khusus delegasi, panduan transportasi bandara, serta informasi visa kunjungan.',
      addressTitle: 'Lokasi Kongres',
      hotelsTitle: 'Daftar Hotel Rekomendasi Resmi',
      hotelsSubtitle: 'Seluruh hotel mitra berada dalam jarak jalan kaki atau terhubung dengan layanan shuttle kongres gratis setiap 10 menit.',
      travelTitle: 'Kedatangan Bandara & Transportasi',
      visaTitle: 'Informasi Visa & Masuk Indonesia (e-VOA)',
      promoLabel: 'Kode Promo Delegasi',
    },
    contact: {
      eyebrow: 'Sekretariat & Layanan',
      title: 'Hubungi Sekretariat Kongres',
      subtitle: 'Tim sekretariat dwibahasa kami siap membantu registrasi rombongan, akreditasi SKP/CME, pertanyaan abstrak, dan surat undangan visa.',
      secretariatTitle: 'Kantor Sekretariat Resmi',
      hoursLabel: 'Jam Operasional',
      whatsappCta: 'Chat Cepat via WhatsApp',
      formTitle: 'Kirim Pertanyaan',
      nameLabel: 'Nama Lengkap',
      emailLabel: 'Alamat Email',
      orgLabel: 'Rumah Sakit / Organisasi',
      subjectLabel: 'Subjek',
      messageLabel: 'Pesan',
      humanCheckLabel: 'Verifikasi keamanan: Pastikan Anda mengirimkan pertanyaan kongres yang sah',
      sendSuccess: 'Pertanyaan Anda telah tercatat aman di sekretariat kami. Tim kami akan membalas dalam 1 hari kerja.',
    },
    footer: {
      tagline: 'Kongres Pediatri Asia-Pasifik ke-19 · Bali Nusa Dua Convention Center, 14–17 Oktober 2026.',
      congressLinks: 'Kongres',
      delegateLinks: 'Delegasi',
      secretariatHeading: 'Sekretariat',
      adminLink: 'Portal Panitia & Admin',
      rights: '© 2026 Sekretariat Asia-Pacific Pediatric Congress. Seluruh hak dilindungi.',
      privacy: 'Portal Delegasi Patuh UU PDP & GDPR',
    },
  },
};
