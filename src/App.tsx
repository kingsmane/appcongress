import { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { SpeakerModal } from './components/SpeakerModal';
import type { SpeakerProfile } from './data/conferenceData';
import { dictionaries } from './data/i18n';
import { AboutPage } from './pages/AboutPage';
import { AbstractsPage } from './pages/AbstractsPage';
import { AdminPortalPage } from './pages/AdminPortalPage';
import { HomePage } from './pages/HomePage';
import { ProgramPage } from './pages/ProgramPage';
import { RegistrationPage } from './pages/RegistrationPage';
import { ContactPage, SponsorshipPage, VenuePage } from './pages/SecondaryPages';
import { SpeakersPage } from './pages/SpeakersPage';
import type {
  CmsContentState,
  Currency,
  Locale,
  PublicPageId,
  TicketCategory,
  WorkshopOption,
} from './shared/types';

const VALID_PAGES: PublicPageId[] = [
  'home',
  'about',
  'program',
  'speakers',
  'registration',
  'abstracts',
  'sponsorship',
  'venue',
  'contact',
  'admin',
];

const FALLBACK_CMS: CmsContentState = {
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
    en: 'Over the past decade, pediatric medicine in the Asia-Pacific has navigated unprecedented shifts—from genomic neonatology and precision cardiology to climate-resilient infectious disease surveillance.',
    id: 'Selama satu dekade terakhir, ilmu kesehatan anak di kawasan Asia-Pasifik menghadapi transformasi besar—mulai dari neonatologi genomik dan kardiologi presisi hingga surveilans penyakit infeksi.',
  },
  secretariatNotice: {
    en: 'Official Congress Secretariat operates Monday–Friday, 08:30–17:00 WITA (UTC+8).',
    id: 'Sekretariat Resmi Kongres beroperasi Senin–Jumat, 08:30–17:00 WITA (UTC+8).',
  },
  lastRevalidatedAt: new Date().toISOString(),
};

function parseHashRoute(): { locale: Locale; page: PublicPageId } {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  const parts = raw.split('/').filter(Boolean);
  let loc: Locale = navigator.language?.toLowerCase().startsWith('id') ? 'id' : 'en';
  let page: PublicPageId = 'home';

  if (parts[0] === 'en' || parts[0] === 'id') {
    loc = parts[0];
    if (parts[1] && VALID_PAGES.includes(parts[1] as PublicPageId)) {
      page = parts[1] as PublicPageId;
    }
  } else if (parts[0] && VALID_PAGES.includes(parts[0] as PublicPageId)) {
    page = parts[0] as PublicPageId;
  }
  return { locale: loc, page };
}

export default function App() {
  const initial = parseHashRoute();
  const [locale, setLocale] = useState<Locale>(initial.locale);
  const [currentPage, setCurrentPage] = useState<PublicPageId>(initial.page);
  const [cms, setCms] = useState<CmsContentState>(FALLBACK_CMS);
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [workshops, setWorkshops] = useState<WorkshopOption[]>([]);
  const [selectedSpeaker, setSelectedSpeaker] = useState<SpeakerProfile | null>(null);
  const [preselectedCategoryId, setPreselectedCategoryId] = useState<string | null>(null);
  const [preselectedCurrency, setPreselectedCurrency] = useState<Currency | null>(null);

  const dict = dictionaries[locale];

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) return;
      const data = await res.json();
      if (data.cms) setCms(data.cms);
      if (data.categories) setCategories(data.categories);
      if (data.workshops) setWorkshops(data.workshops);
    } catch {
      // Keep graceful fallback state
    }
  }, []);

  useEffect(() => {
    fetchBootstrap();
  }, [fetchBootstrap]);

  // Keep document lang attribute & URL hash synchronized (preserves exact page when switching ID <-> EN)
  useEffect(() => {
    document.documentElement.lang = locale;
    const targetHash = `#/${locale}/${currentPage}`;
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, '', targetHash);
    }
  }, [locale, currentPage]);

  useEffect(() => {
    function onHashChange() {
      const parsed = parseHashRoute();
      setLocale(parsed.locale);
      setCurrentPage(parsed.page);
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  function navigateTo(page: PublicPageId) {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleStartRegistrationWithCategory(categoryId: string, currency: Currency) {
    setPreselectedCategoryId(categoryId);
    setPreselectedCurrency(currency);
    navigateTo('registration');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-[#0B1A2E]">
      <Navbar
        currentPage={currentPage}
        onNavigate={navigateTo}
        locale={locale}
        onLocaleChange={setLocale}
        dict={dict}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            locale={locale}
            dict={dict}
            cms={cms}
            categories={categories}
            onNavigate={navigateTo}
            onStartRegistrationWithCategory={handleStartRegistrationWithCategory}
            onSelectSpeaker={setSelectedSpeaker}
          />
        )}

        {currentPage === 'about' && <AboutPage locale={locale} dict={dict} cms={cms} />}

        {currentPage === 'program' && (
          <ProgramPage locale={locale} dict={dict} onSelectSpeaker={setSelectedSpeaker} />
        )}

        {currentPage === 'speakers' && (
          <SpeakersPage locale={locale} dict={dict} onSelectSpeaker={setSelectedSpeaker} />
        )}

        {currentPage === 'registration' && (
          <RegistrationPage
            locale={locale}
            dict={dict}
            categories={categories}
            workshops={workshops}
            preselectedCategoryId={preselectedCategoryId}
            preselectedCurrency={preselectedCurrency}
            onRefreshBootstrap={fetchBootstrap}
          />
        )}

        {currentPage === 'abstracts' && <AbstractsPage locale={locale} dict={dict} />}

        {currentPage === 'sponsorship' && <SponsorshipPage locale={locale} dict={dict} />}

        {currentPage === 'venue' && <VenuePage locale={locale} dict={dict} />}

        {currentPage === 'contact' && <ContactPage locale={locale} dict={dict} cms={cms} />}

        {currentPage === 'admin' && (
          <AdminPortalPage locale={locale} onLocaleChange={setLocale} onCmsUpdated={setCms} />
        )}
      </main>

      <Footer onNavigate={navigateTo} locale={locale} onLocaleChange={setLocale} dict={dict} />

      <SpeakerModal
        speaker={selectedSpeaker}
        onClose={() => setSelectedSpeaker(null)}
        locale={locale}
        dict={dict}
      />
    </div>
  );
}
