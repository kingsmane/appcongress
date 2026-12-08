import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { SpeakerModal } from './components/SpeakerModal';
import type { SpeakerProfile } from './data/conferenceData';
import { dictionaries } from './data/i18n';
import { HomePage } from './pages/HomePage';
import type {
  CmsContentState,
  Currency,
  Locale,
  PublicPageId,
  TicketCategory,
  WorkshopOption,
} from './shared/types';

// Route-level code splitting so heavy modules (AdminPortalPage + html5-qrcode) never bloat public initial load
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const ProgramPage = lazy(() => import('./pages/ProgramPage').then((m) => ({ default: m.ProgramPage })));
const SpeakersPage = lazy(() => import('./pages/SpeakersPage').then((m) => ({ default: m.SpeakersPage })));
const RegistrationPage = lazy(() => import('./pages/RegistrationPage').then((m) => ({ default: m.RegistrationPage })));
const AbstractsPage = lazy(() => import('./pages/AbstractsPage').then((m) => ({ default: m.AbstractsPage })));
const SponsorshipPage = lazy(() => import('./pages/SecondaryPages').then((m) => ({ default: m.SponsorshipPage })));
const VenuePage = lazy(() => import('./pages/SecondaryPages').then((m) => ({ default: m.VenuePage })));
const ContactPage = lazy(() => import('./pages/SecondaryPages').then((m) => ({ default: m.ContactPage })));
const AdminPortalPage = lazy(() => import('./pages/AdminPortalPage').then((m) => ({ default: m.AdminPortalPage })));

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

function parseRouteFromLocation(): { locale: Locale; page: PublicPageId } {
  const defaultLocale: Locale = navigator.language?.toLowerCase().startsWith('id') ? 'id' : 'en';

  // Backward-compatible redirect support for legacy hash URLs (#/id/program)
  const hashRaw = window.location.hash.replace(/^#\/?/, '').trim();
  const pathRaw = window.location.pathname.replace(/^\/+/, '').trim();
  const source = hashRaw || pathRaw;
  const parts = source.split('/').filter(Boolean);

  let loc: Locale = defaultLocale;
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

function buildCanonicalPath(locale: Locale, page: PublicPageId): string {
  return page === 'home' ? `/${locale}` : `/${locale}/${page}`;
}

function syncHreflangTags(page: PublicPageId) {
  const origin = window.location.origin;
  const links: Array<{ hreflang: string; href: string }> = [
    { hreflang: 'id', href: `${origin}${buildCanonicalPath('id', page)}` },
    { hreflang: 'en', href: `${origin}${buildCanonicalPath('en', page)}` },
    { hreflang: 'x-default', href: `${origin}${buildCanonicalPath('en', page)}` },
  ];
  document.querySelectorAll('link[data-appc-hreflang]').forEach((el) => el.remove());
  for (const item of links) {
    const link = document.createElement('link');
    link.rel = 'alternate';
    link.hreflang = item.hreflang;
    link.href = item.href;
    link.setAttribute('data-appc-hreflang', 'true');
    document.head.appendChild(link);
  }
}

export default function App() {
  const initial = parseRouteFromLocation();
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

  // Synchronize <html lang>, clean SEO path (/id/* & /en/*), and hreflang tags
  useEffect(() => {
    document.documentElement.lang = locale;
    const targetPath = buildCanonicalPath(locale, currentPage);
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.replaceState(null, '', targetPath);
    }
    syncHreflangTags(currentPage);
  }, [locale, currentPage]);

  useEffect(() => {
    function onPopState() {
      const parsed = parseRouteFromLocation();
      setLocale(parsed.locale);
      setCurrentPage(parsed.page);
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function navigateTo(page: PublicPageId) {
    const targetPath = buildCanonicalPath(locale, page);
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleStartRegistrationWithCategory(categoryId: string, currency: Currency) {
    setPreselectedCategoryId(categoryId);
    setPreselectedCurrency(currency);
    navigateTo('registration');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7FD] text-[#302072]">
      <Navbar
        currentPage={currentPage}
        onNavigate={navigateTo}
        locale={locale}
        onLocaleChange={setLocale}
        dict={dict}
      />

      <main className="flex-1">
        <Suspense
          fallback={
            <div className="max-w-7xl mx-auto px-5 sm:px-8 py-24 text-center text-sm font-medium text-[#332E4D]">
              {dict.common.loading}
            </div>
          }
        >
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
        </Suspense>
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
