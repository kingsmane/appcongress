import { ArrowRight, Calendar, Clock, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';
import { HeroArchitecturalPlate, SpeakerEditorialPortrait } from '../components/EditorialVisuals';
import {
  endorsingSocieties,
  scientificSessionsData,
  speakersData,
  type SpeakerProfile,
} from '../data/conferenceData';
import type { Dictionary } from '../data/i18n';
import type { CmsContentState, Currency, Locale, PublicPageId, TicketCategory } from '../shared/types';
import { formatMoney, formatSessionTimeRange } from '../utils/formatters';

interface HomePageProps {
  locale: Locale;
  dict: Dictionary;
  cms: CmsContentState;
  categories: TicketCategory[];
  onNavigate: (page: PublicPageId) => void;
  onStartRegistrationWithCategory: (categoryId: string, currency: Currency) => void;
  onSelectSpeaker: (speaker: SpeakerProfile) => void;
}

const CONGRESS_OPENING_UTC = new Date('2026-10-14T00:30:00Z').getTime();

function computeCountdown(nowMs: number) {
  const diff = Math.max(0, CONGRESS_OPENING_UTC - nowMs);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

export function HomePage({
  locale,
  dict,
  cms,
  categories,
  onNavigate,
  onStartRegistrationWithCategory,
  onSelectSpeaker,
}: HomePageProps) {
  const [countdown, setCountdown] = useState(() => computeCountdown(Date.now()));
  const [tzMode, setTzMode] = useState<'venue' | 'local'>('venue');
  const [activeDay, setActiveDay] = useState<1 | 2 | 3 | 4>(2);
  const [currency, setCurrency] = useState<Currency>(locale === 'id' ? 'IDR' : 'USD');

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(computeCountdown(Date.now()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const featuredSpeakers = speakersData.filter((s) => s.featured);
  const daySessions = scientificSessionsData.filter((s) => s.dayIndex === activeDay);

  const summitPillars = [
    {
      num: '01.',
      title: locale === 'en' ? 'Neonatology & Perinatal Care' : 'Neonatologi & Perinatologi',
      desc:
        locale === 'en'
          ? 'Bedside POCUS workshops, non-invasive surfactant delivery, and neuroprotective NICU standards.'
          : 'Workshop POCUS neonatal, terapi surfaktan non-invasif, dan standar perawatan NICU neuroprotektif.',
    },
    {
      num: '02.',
      title: locale === 'en' ? 'Congenital & Rheumatic Cardiology' : 'Kardiologi Bawaan & Rematik',
      desc:
        locale === 'en'
          ? 'Newborn pulse-oximetry screening networks and handheld echocardiography protocols.'
          : 'Jejaring skrining oksimetri bayi baru lahir dan protokol ekokardiografi portabel.',
    },
    {
      num: '03.',
      title: locale === 'en' ? 'Infectious Disease & Immunization' : 'Penyakit Infeksi & Imunisasi',
      desc:
        locale === 'en'
          ? 'RSV monoclonal prevention, tropical dengue surveillance, and antimicrobial stewardship.'
          : 'Pencegahan monoklonal RSV, surveilans dengue tropis, dan penatagunaan antimikroba.',
    },
    {
      num: '04.',
      title: locale === 'en' ? 'Genomics, Neurology & Nutrition' : 'Genomik, Neurologi & Nutrisi',
      desc:
        locale === 'en'
          ? '72-hour rapid genomic diagnostics and double-burden malnutrition interventions.'
          : 'Diagnostik genomik cepat 72 jam serta intervensi beban ganda malnutrisi anak.',
    },
  ];

  const scheduleDays: Array<{ idx: 1 | 2 | 3 | 4; label: string; date: string }> = [
    { idx: 1, label: locale === 'en' ? 'Day 01' : 'Hari 01', date: locale === 'en' ? '14 Oct · Workshops' : '14 Okt · Workshop' },
    { idx: 2, label: locale === 'en' ? 'Day 02' : 'Hari 02', date: locale === 'en' ? '15 Oct · Opening' : '15 Okt · Pembukaan' },
    { idx: 3, label: locale === 'en' ? 'Day 03' : 'Hari 03', date: locale === 'en' ? '16 Oct · Plenaries' : '16 Okt · Pleno' },
    { idx: 4, label: locale === 'en' ? 'Day 04' : 'Hari 04', date: locale === 'en' ? '17 Oct · Awards' : '17 Okt · Penutup' },
  ];

  return (
    <div>
      {/* 1. Commanding Dark Navy International Conference Hero Stage */}
      <section className="summit-hero-grid text-white pt-14 pb-24 lg:pt-20 lg:pb-28 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between py-2 space-y-8">
              <div className="space-y-6">
                <p className="font-sans text-xs sm:text-sm font-semibold uppercase tracking-widest text-[#FDE449]">
                  {dict.home.eyebrow}
                </p>

                <h1
                  className="font-display font-normal text-white tracking-tight leading-[1.08]"
                  style={{ fontSize: 'clamp(2.6rem, 4.8vw, 4.25rem)' }}
                >
                  {cms.heroTitle[locale]}
                </h1>

                <p className="text-lg sm:text-xl text-[#E6E3F5] leading-relaxed max-w-2xl">
                  {cms.heroSubtitle[locale]}
                </p>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm sm:text-base text-[#E6E3F5] pt-1">
                  <span className="inline-flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#FDE449]" />
                    <span>{dict.common.eventDates}</span>
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#FDE449]" />
                    <span>{dict.common.venueShort}</span>
                  </span>
                </div>

                {/* Primary Dominant CTA + Secondary Clean Link (Eventro button style) */}
                <div className="flex flex-wrap items-center gap-5 pt-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('registration')}
                    className="inline-flex items-center gap-2.5 rounded-[5px] bg-[#FDE449] px-8 py-4 text-base sm:text-[18px] font-medium text-[#302072] hover:bg-[#f5d828] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{dict.home.primaryCta}</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('abstracts')}
                    className="inline-flex items-center gap-2 rounded-[5px] border border-white/80 px-7 py-4 text-base sm:text-[18px] font-medium text-white hover:bg-white/10 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{dict.home.secondaryCta}</span>
                  </button>
                </div>
              </div>

              <p className="text-sm text-[#C4BFE0] border-t border-white/10 pt-5">
                {cms.heroAnnouncement[locale]}
              </p>
            </div>

            <div className="lg:col-span-5">
              <HeroArchitecturalPlate locale={locale} />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Signature Overlapping Countdown & Congress Quick-Facts Ribbon */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 -mt-12 relative z-10">
        <div className="rounded-[5px] border border-[#E4E1F2] bg-white shadow-md px-6 py-6 sm:px-8 sm:py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-1">
            <p className="font-sans text-xs font-semibold uppercase tracking-wider text-[#302072]">{dict.home.countdownLabel}</p>
            <p className="font-display text-xl sm:text-2xl font-normal text-[#302072]">
              {dict.common.eventDates} · Bali, Indonesia
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-4 gap-3 sm:gap-5 border-t lg:border-t-0 lg:border-l border-[#E4E1F2] pt-5 lg:pt-0 lg:pl-8">
            {[
              { val: String(countdown.days).padStart(2, '0'), label: dict.common.days },
              { val: String(countdown.hours).padStart(2, '0'), label: dict.common.hours },
              { val: String(countdown.minutes).padStart(2, '0'), label: dict.common.minutes },
              { val: String(countdown.seconds).padStart(2, '0'), label: dict.common.seconds },
            ].map((unit) => (
              <div key={unit.label} className="text-center sm:text-left">
                <div className="font-display text-3xl sm:text-4xl font-bold text-[#302072] tabular-nums">
                  {unit.val}
                </div>
                <div className="text-xs text-[#6B6291] mt-0.5 uppercase tracking-wide">{unit.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. About the Congress + 4 Editorial Scientific Pillars + Proof Numbers */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20 lg:py-24 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="font-sans text-xs font-semibold uppercase tracking-widest text-[#302072]">{dict.home.welcomeEyebrow}</p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#302072] leading-[1.12]">
              {dict.home.welcomeTitle}
            </h2>
            <p className="text-lg font-medium text-[#302072] leading-relaxed">
              “{cms.chairMessageLead[locale]}”
            </p>
            <p className="text-base text-[#6B6291] leading-relaxed">
              {cms.chairMessageBody[locale]}
            </p>
            <div className="pt-2 space-y-1">
              <div className="text-sm font-semibold text-[#302072]">{dict.about.chairName}</div>
              <div className="text-xs text-[#6B6291]">{dict.about.chairRole}</div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#302072] hover:text-[#1B1550] underline underline-offset-4 decoration-[#FDE449] decoration-2 transition-colors cursor-pointer pt-1"
            >
              <span>{dict.home.readFullWelcome}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {summitPillars.map((pillar) => (
              <div
                key={pillar.num}
                className="rounded-[5px] border border-[#E4E1F2] bg-white p-6 space-y-2.5 hover:border-[#302072]/40 transition-colors"
              >
                <div className="font-sans text-xs font-semibold text-[#302072] bg-[#FDE449] inline-block px-2 py-0.5 rounded-[3px]">{pillar.num}</div>
                <h3 className="font-display text-xl font-semibold text-[#302072] leading-snug">
                  {pillar.title}
                </h3>
                <p className="text-base text-[#6B6291] leading-relaxed">{pillar.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 4-Column Quantified Congress Metrics */}
        <div className="border-y border-[#E4E1F2] py-9 grid grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { num: dict.home.stat1Num, label: dict.home.stat1Label },
            { num: dict.home.stat2Num, label: dict.home.stat2Label },
            { num: dict.home.stat3Num, label: dict.home.stat3Label },
            { num: dict.home.stat4Num, label: dict.home.stat4Label },
          ].map((stat) => (
            <div key={stat.label} className="space-y-1">
              <div className="font-display text-4xl sm:text-5xl font-bold text-[#302072] tabular-nums">
                {stat.num}
              </div>
              <p className="text-sm text-[#6B6291] leading-snug">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Deep Indigo Keynote Faculty Showcase (Eventro Contrast Band) */}
      <section className="bg-[#1B1550] text-white py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="font-sans text-xs font-semibold uppercase tracking-widest text-[#FDE449]">{dict.home.speakersEyebrow}</p>
              <h2 className="font-display text-3xl sm:text-5xl font-normal text-white leading-[1.12]">
                {dict.home.speakersTitle}
              </h2>
              <p className="text-base sm:text-lg text-[#E6E3F5] leading-relaxed">
                {dict.home.speakersSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('speakers')}
              className="inline-flex items-center gap-2 font-sans text-sm uppercase tracking-wider font-semibold text-[#FDE449] hover:text-white transition-colors cursor-pointer self-start md:self-auto"
            >
              <span>{dict.home.viewAllSpeakers}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredSpeakers.map((spk) => (
              <button
                key={spk.id}
                type="button"
                onClick={() => onSelectSpeaker(spk)}
                className="group text-left rounded-[5px] border border-white/12 bg-[#302072] p-6 flex flex-col justify-between gap-6 hover:border-[#FDE449]/80 transition-colors duration-200 cursor-pointer"
              >
                <div className="space-y-5">
                  <SpeakerEditorialPortrait
                    initials={spk.initials}
                    countryCode={spk.countryCode}
                    tone={spk.tone}
                    dark
                  />
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[#FDE449]">
                      {spk.country} · {spk.subspecialty[locale]}
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-white group-hover:text-[#FDE449] transition-colors">
                      {spk.name}
                    </h3>
                    <p className="text-xs text-[#E6E3F5]">{spk.credentials}</p>
                    <p className="text-xs text-[#C4BFE0] leading-relaxed pt-1">{spk.institution}</p>
                  </div>
                </div>
                <div className="pt-4 border-t border-white/10 text-xs font-medium text-white/90 group-hover:text-[#FDE449] inline-flex items-center gap-1.5">
                  <span>{dict.speakers.viewProfile}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Interactive Tabbed Conference Timetable (Multi-Day + Timezone-Aware) */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20 lg:py-24 space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="font-sans text-xs font-semibold uppercase tracking-widest text-[#302072]">{dict.home.programEyebrow}</p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#302072] leading-[1.12]">
              {dict.home.programTitle}
            </h2>
            <p className="text-base text-[#6B6291] leading-relaxed">
              {dict.home.programSubtitle}
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-[5px] bg-[#E4E1F2]/70 border border-[#E4E1F2] self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setTzMode('venue')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-[4px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                tzMode === 'venue' ? 'bg-white text-[#302072] shadow-xs' : 'text-[#6B6291] hover:text-[#302072]'
              }`}
            >
              {dict.common.venueTime}
            </button>
            <button
              type="button"
              onClick={() => setTzMode('local')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-[4px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                tzMode === 'local' ? 'bg-white text-[#302072] shadow-xs' : 'text-[#6B6291] hover:text-[#302072]'
              }`}
            >
              {dict.common.localTime}
            </button>
          </div>
        </div>

        {/* 4-Day Summit Schedule Tabs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {scheduleDays.map((d) => {
            const active = activeDay === d.idx;
            return (
              <button
                key={d.idx}
                type="button"
                onClick={() => setActiveDay(d.idx)}
                className={`text-left rounded-[5px] border px-5 py-4 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#302072] border-[#302072] text-white'
                    : 'bg-white border-[#E4E1F2] text-[#302072] hover:border-[#302072]/40'
                }`}
              >
                <div className={`font-sans text-xs font-semibold uppercase tracking-wider ${active ? 'text-[#FDE449]' : 'text-[#6B6291]'}`}>
                  {d.label}
                </div>
                <div className="font-sans text-base sm:text-lg font-semibold mt-0.5">{d.date}</div>
              </button>
            );
          })}
        </div>

        {/* Selected Day Sessions */}
        <div className="rounded-[5px] border border-[#E4E1F2] bg-white divide-y divide-[#E4E1F2]">
          {daySessions.map((ses) => {
            const { timeRange, tzLabel } = formatSessionTimeRange(ses.startIso, ses.endIso, tzMode, locale);
            const sesSpeakers = ses.speakerIds
              .map((id) => speakersData.find((s) => s.id === id))
              .filter((s): s is SpeakerProfile => Boolean(s));

            return (
              <div
                key={ses.id}
                className="p-6 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-5 items-start"
              >
                <div className="md:col-span-3 space-y-1">
                  <div className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-[#302072] tabular-nums">
                    <Clock className="w-4 h-4 text-[#302072]" />
                    <span>
                      {timeRange} {tzLabel}
                    </span>
                  </div>
                  <div className="text-xs text-[#6B6291]">{ses.room}</div>
                </div>

                <div className="md:col-span-9 space-y-2">
                  <div className="text-xs text-[#6B6291]">
                    <span className="font-semibold text-[#302072] bg-[#FDE449]/60 px-2 py-0.5 rounded-[3px]">{ses.type}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{ses.trackLabel[locale]}</span>
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#302072] leading-snug">
                    {ses.title[locale]}
                  </h3>
                  <p className="text-base text-[#6B6291] leading-relaxed">{ses.description[locale]}</p>
                  {sesSpeakers.length > 0 && (
                    <div className="pt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                      {sesSpeakers.map((spk) => (
                        <button
                          key={spk.id}
                          type="button"
                          onClick={() => onSelectSpeaker(spk)}
                          className="font-medium text-[#302072] hover:text-[#1B1550] underline underline-offset-4 decoration-[#FDE449] decoration-2 cursor-pointer"
                        >
                          {spk.name} ({spk.country})
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div>
          <button
            type="button"
            onClick={() => onNavigate('program')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#302072] hover:text-[#1B1550] underline underline-offset-4 decoration-[#FDE449] decoration-2 cursor-pointer"
          >
            <span>{dict.home.exploreProgram}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 6. Delegate Registration Pricing Matrix */}
      <section className="bg-white border-y border-[#E4E1F2] py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="font-sans text-xs font-semibold uppercase tracking-widest text-[#302072]">{dict.home.feesEyebrow}</p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#302072] leading-[1.12]">
                {dict.home.feesTitle}
              </h2>
              <p className="text-base text-[#6B6291] leading-relaxed">
                {dict.home.feesSubtitle}
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-[5px] bg-[#F7F7FD] border border-[#E4E1F2] self-start md:self-auto">
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-[4px] cursor-pointer transition-colors ${
                  currency === 'USD' ? 'bg-[#302072] text-white' : 'text-[#6B6291] hover:text-[#302072]'
                }`}
              >
                USD ($)
              </button>
              <button
                type="button"
                onClick={() => setCurrency('IDR')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-[4px] cursor-pointer transition-colors ${
                  currency === 'IDR' ? 'bg-[#302072] text-white' : 'text-[#6B6291] hover:text-[#302072]'
                }`}
              >
                IDR (Rp)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {categories.map((cat, idx) => {
              const ebPrice = currency === 'USD' ? cat.earlyBirdUSD : cat.earlyBirdIDR;
              const regPrice = currency === 'USD' ? cat.regularUSD : cat.regularIDR;
              const remaining = Math.max(0, cat.quota - cat.registeredCount);
              const isHighlighted = idx === 1;

              return (
                <div
                  key={cat.id}
                  className={`rounded-[5px] border p-7 flex flex-col justify-between gap-8 ${
                    isHighlighted
                      ? 'bg-[#1B1550] border-[#1B1550] text-white'
                      : 'bg-[#F7F7FD] border-[#E4E1F2] text-[#302072]'
                  }`}
                >
                  <div className="space-y-4">
                    <div
                      className={`text-xs font-mono tabular-nums ${
                        isHighlighted ? 'text-[#FDE449]' : 'text-[#6B6291]'
                      }`}
                    >
                      {cat.code} · {remaining} {dict.common.seatsRemaining}
                    </div>
                    <h3 className={`font-display text-2xl font-bold leading-snug ${isHighlighted ? 'text-white' : 'text-[#302072]'}`}>
                      {cat.name[locale]}
                    </h3>
                    <div className="pt-2">
                      <div
                        className={`text-xs font-semibold uppercase tracking-wider ${
                          isHighlighted ? 'text-[#FDE449]' : 'text-[#302072]'
                        }`}
                      >
                        {dict.common.earlyBird}
                      </div>
                      <div className="font-display text-4xl font-bold tabular-nums mt-0.5">
                        {formatMoney(ebPrice, currency, locale)}
                      </div>
                      <div
                        className={`text-xs mt-1 tabular-nums ${
                          isHighlighted ? 'text-[#C4BFE0]' : 'text-[#6B6291]'
                        }`}
                      >
                        {dict.common.regularRate}: {formatMoney(regPrice, currency, locale)}
                      </div>
                    </div>
                    <p
                      className={`text-base leading-relaxed ${
                        isHighlighted ? 'text-[#E6E3F5]' : 'text-[#6B6291]'
                      }`}
                    >
                      {cat.description[locale]}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onStartRegistrationWithCategory(cat.id, currency)}
                    className={`w-full rounded-[5px] py-3.5 px-6 text-base font-medium transition-colors duration-200 cursor-pointer ${
                      isHighlighted
                        ? 'bg-[#FDE449] text-[#302072] hover:bg-[#f5d828]'
                        : 'bg-[#302072] text-white hover:bg-[#1B1550]'
                    }`}
                  >
                    {dict.home.selectCategory}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Endorsing Societies & Venue Banner */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-20 space-y-16">
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="font-sans text-xs font-semibold uppercase tracking-widest text-[#302072]">{dict.home.partnersEyebrow}</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#302072]">
                {dict.home.partnersTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sponsorship')}
              className="text-sm font-semibold text-[#302072] hover:text-[#1B1550] underline underline-offset-4 decoration-[#FDE449] decoration-2 cursor-pointer self-start sm:self-auto"
            >
              {dict.home.becomeSponsor} →
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {endorsingSocieties.map((soc) => (
              <div
                key={soc.abbr}
                className="rounded-[5px] border border-[#E4E1F2] bg-white px-5 py-5 space-y-1"
              >
                <div className="font-display text-2xl font-bold text-[#302072]">{soc.abbr}</div>
                <div className="text-xs text-[#6B6291] leading-snug">{soc.name[locale]}</div>
                <div className="text-[11px] text-[#857DA8]">{soc.city}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[5px] bg-[#1B1550] text-white p-8 sm:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-3">
            <p className="font-sans text-xs font-semibold uppercase tracking-widest text-[#FDE449]">{dict.home.venueEyebrow}</p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-white leading-[1.12]">
              {dict.home.venueTitle}
            </h2>
            <p className="text-base sm:text-lg text-[#E6E3F5] leading-relaxed max-w-2xl">
              {dict.home.venueBody}
            </p>
          </div>
          <div className="lg:col-span-4 lg:text-right">
            <button
              type="button"
              onClick={() => onNavigate('venue')}
              className="inline-flex items-center gap-2 rounded-[5px] bg-[#FDE449] px-8 py-4 text-base sm:text-[18px] font-medium text-[#302072] hover:bg-[#f5d828] transition-colors cursor-pointer"
            >
              <span>{dict.home.venueLink}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
