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
                <p className="text-xs sm:text-sm font-medium tracking-wide text-[#E6BC63]">
                  {dict.home.eyebrow}
                </p>

                <h1
                  className="font-display font-bold text-white tracking-tight leading-[1.06]"
                  style={{ fontSize: 'clamp(2.4rem, 4.5vw, 3.85rem)' }}
                >
                  {cms.heroTitle[locale]}
                </h1>

                <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                  {cms.heroSubtitle[locale]}
                </p>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-300 pt-1">
                  <span className="inline-flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#E6BC63]" />
                    <span>{dict.common.eventDates}</span>
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#E6BC63]" />
                    <span>{dict.common.venueShort}</span>
                  </span>
                </div>

                {/* Primary Dominant CTA + Secondary Clean Link */}
                <div className="flex flex-wrap items-center gap-5 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('registration')}
                    className="inline-flex items-center gap-2.5 rounded-md bg-[#C6932E] px-7 py-3.5 text-sm font-semibold text-[#071222] hover:bg-[#D9A744] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{dict.home.primaryCta}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('abstracts')}
                    className="inline-flex items-center gap-2 rounded-md border border-white/25 px-6 py-3.5 text-sm font-medium text-white hover:bg-white/10 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{dict.home.secondaryCta}</span>
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-400 border-t border-white/10 pt-5">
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
        <div className="rounded-xl border border-[#E2E8F0] bg-white shadow-sm px-6 py-6 sm:px-8 sm:py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-1">
            <p className="text-xs font-semibold text-[#A87920]">{dict.home.countdownLabel}</p>
            <p className="font-display text-lg sm:text-xl font-semibold text-[#0B1A2E]">
              {dict.common.eventDates} · Bali, Indonesia
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-4 gap-3 sm:gap-5 border-t lg:border-t-0 lg:border-l border-[#E2E8F0] pt-5 lg:pt-0 lg:pl-8">
            {[
              { val: String(countdown.days).padStart(2, '0'), label: dict.common.days },
              { val: String(countdown.hours).padStart(2, '0'), label: dict.common.hours },
              { val: String(countdown.minutes).padStart(2, '0'), label: dict.common.minutes },
              { val: String(countdown.seconds).padStart(2, '0'), label: dict.common.seconds },
            ].map((unit) => (
              <div key={unit.label} className="text-center sm:text-left">
                <div className="font-mono text-2xl sm:text-3xl font-semibold text-[#0B1A2E] tabular-nums">
                  {unit.val}
                </div>
                <div className="text-xs text-[#64748B] mt-0.5">{unit.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. About the Congress + 4 Editorial Scientific Pillars + Proof Numbers */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20 lg:py-24 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-semibold text-[#A87920]">{dict.home.welcomeEyebrow}</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1A2E] leading-tight">
              {dict.home.welcomeTitle}
            </h2>
            <p className="text-base font-medium text-[#0B1A2E] leading-relaxed">
              “{cms.chairMessageLead[locale]}”
            </p>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              {cms.chairMessageBody[locale]}
            </p>
            <div className="pt-2 space-y-1">
              <div className="text-sm font-semibold text-[#0B1A2E]">{dict.about.chairName}</div>
              <div className="text-xs text-[#64748B]">{dict.about.chairRole}</div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B1A2E] hover:text-[#A87920] transition-colors cursor-pointer pt-1"
            >
              <span>{dict.home.readFullWelcome}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {summitPillars.map((pillar) => (
              <div
                key={pillar.num}
                className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-2.5"
              >
                <div className="font-mono text-xs font-semibold text-[#A87920]">{pillar.num}</div>
                <h3 className="font-display text-lg font-semibold text-[#0B1A2E] leading-snug">
                  {pillar.title}
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">{pillar.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 4-Column Quantified Congress Metrics */}
        <div className="border-y border-[#E2E8F0] py-9 grid grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { num: dict.home.stat1Num, label: dict.home.stat1Label },
            { num: dict.home.stat2Num, label: dict.home.stat2Label },
            { num: dict.home.stat3Num, label: dict.home.stat3Label },
            { num: dict.home.stat4Num, label: dict.home.stat4Label },
          ].map((stat) => (
            <div key={stat.label} className="space-y-1">
              <div className="font-display text-3xl sm:text-4xl font-bold text-[#0B1A2E] tabular-nums">
                {stat.num}
              </div>
              <p className="text-xs sm:text-sm text-[#475569] leading-snug">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Dark Navy Keynote Faculty Showcase (GregoryThemes Conference Contrast Band) */}
      <section className="bg-[#0B1A2E] text-white py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold text-[#E6BC63]">{dict.home.speakersEyebrow}</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
                {dict.home.speakersTitle}
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {dict.home.speakersSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('speakers')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#E6BC63] hover:text-white transition-colors cursor-pointer self-start md:self-auto"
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
                className="group text-left rounded-xl border border-white/12 bg-[#11243E] p-6 flex flex-col justify-between gap-6 hover:border-[#C6932E]/70 transition-colors duration-150 cursor-pointer"
              >
                <div className="space-y-5">
                  <SpeakerEditorialPortrait
                    initials={spk.initials}
                    countryCode={spk.countryCode}
                    tone={spk.tone}
                    dark
                  />
                  <div className="space-y-1.5">
                    <p className="text-xs text-[#E6BC63]">
                      {spk.country} · {spk.subspecialty[locale]}
                    </p>
                    <h3 className="font-display text-xl font-semibold text-white group-hover:text-[#E6BC63] transition-colors">
                      {spk.name}
                    </h3>
                    <p className="text-xs text-slate-300">{spk.credentials}</p>
                    <p className="text-xs text-slate-400 leading-relaxed pt-1">{spk.institution}</p>
                  </div>
                </div>
                <div className="pt-4 border-t border-white/10 text-xs font-medium text-slate-200 group-hover:text-[#E6BC63] inline-flex items-center gap-1.5">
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
            <p className="text-xs font-semibold text-[#A87920]">{dict.home.programEyebrow}</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1A2E]">
              {dict.home.programTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              {dict.home.programSubtitle}
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E2E8F0]/60 border border-[#E2E8F0] self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setTzMode('venue')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                tzMode === 'venue' ? 'bg-white text-[#0B1A2E] shadow-xs' : 'text-[#475569] hover:text-[#0B1A2E]'
              }`}
            >
              {dict.common.venueTime}
            </button>
            <button
              type="button"
              onClick={() => setTzMode('local')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                tzMode === 'local' ? 'bg-white text-[#0B1A2E] shadow-xs' : 'text-[#475569] hover:text-[#0B1A2E]'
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
                className={`text-left rounded-lg border px-5 py-4 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B1A2E] border-[#0B1A2E] text-white'
                    : 'bg-white border-[#E2E8F0] text-[#0B1A2E] hover:border-[#0B1A2E]/40'
                }`}
              >
                <div className={`font-mono text-xs font-semibold ${active ? 'text-[#E6BC63]' : 'text-[#64748B]'}`}>
                  {d.label}
                </div>
                <div className="font-display text-sm sm:text-base font-semibold mt-0.5">{d.date}</div>
              </button>
            );
          })}
        </div>

        {/* Selected Day Sessions */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0]">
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
                  <div className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-[#0B1A2E] tabular-nums">
                    <Clock className="w-4 h-4 text-[#A87920]" />
                    <span>
                      {timeRange} {tzLabel}
                    </span>
                  </div>
                  <div className="text-xs text-[#64748B]">{ses.room}</div>
                </div>

                <div className="md:col-span-9 space-y-2">
                  <div className="text-xs text-[#64748B]">
                    <span className="font-semibold text-[#A87920]">{ses.type}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{ses.trackLabel[locale]}</span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#0B1A2E] leading-snug">
                    {ses.title[locale]}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">{ses.description[locale]}</p>
                  {sesSpeakers.length > 0 && (
                    <div className="pt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                      {sesSpeakers.map((spk) => (
                        <button
                          key={spk.id}
                          type="button"
                          onClick={() => onSelectSpeaker(spk)}
                          className="font-medium text-[#0B1A2E] hover:text-[#A87920] underline underline-offset-4 decoration-[#CBD5E1] cursor-pointer"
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
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B1A2E] hover:text-[#A87920] cursor-pointer"
          >
            <span>{dict.home.exploreProgram}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 6. Delegate Registration Pricing Matrix */}
      <section className="bg-white border-y border-[#E2E8F0] py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold text-[#A87920]">{dict.home.feesEyebrow}</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1A2E]">
                {dict.home.feesTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                {dict.home.feesSubtitle}
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F7F9FC] border border-[#E2E8F0] self-start md:self-auto">
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                  currency === 'USD' ? 'bg-[#0B1A2E] text-white' : 'text-[#475569] hover:text-[#0B1A2E]'
                }`}
              >
                USD ($)
              </button>
              <button
                type="button"
                onClick={() => setCurrency('IDR')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                  currency === 'IDR' ? 'bg-[#0B1A2E] text-white' : 'text-[#475569] hover:text-[#0B1A2E]'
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
                  className={`rounded-xl border p-7 flex flex-col justify-between gap-8 ${
                    isHighlighted
                      ? 'bg-[#0B1A2E] border-[#0B1A2E] text-white'
                      : 'bg-[#F7F9FC] border-[#E2E8F0] text-[#0B1A2E]'
                  }`}
                >
                  <div className="space-y-4">
                    <div
                      className={`text-xs font-mono tabular-nums ${
                        isHighlighted ? 'text-[#E6BC63]' : 'text-[#64748B]'
                      }`}
                    >
                      {cat.code} · {remaining} {dict.common.seatsRemaining}
                    </div>
                    <h3 className="font-display text-2xl font-bold leading-snug">
                      {cat.name[locale]}
                    </h3>
                    <div className="pt-2">
                      <div
                        className={`text-xs font-semibold ${
                          isHighlighted ? 'text-[#E6BC63]' : 'text-[#A87920]'
                        }`}
                      >
                        {dict.common.earlyBird}
                      </div>
                      <div className="font-mono text-3xl font-semibold tabular-nums mt-0.5">
                        {formatMoney(ebPrice, currency, locale)}
                      </div>
                      <div
                        className={`text-xs mt-1 tabular-nums ${
                          isHighlighted ? 'text-slate-400' : 'text-[#64748B]'
                        }`}
                      >
                        {dict.common.regularRate}: {formatMoney(regPrice, currency, locale)}
                      </div>
                    </div>
                    <p
                      className={`text-sm leading-relaxed ${
                        isHighlighted ? 'text-slate-300' : 'text-[#475569]'
                      }`}
                    >
                      {cat.description[locale]}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onStartRegistrationWithCategory(cat.id, currency)}
                    className={`w-full rounded-md py-3 px-5 text-sm font-semibold transition-colors duration-150 cursor-pointer ${
                      isHighlighted
                        ? 'bg-[#C6932E] text-[#071222] hover:bg-[#D9A744]'
                        : 'bg-[#0B1A2E] text-white hover:bg-[#132845]'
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
              <p className="text-xs font-semibold text-[#A87920]">{dict.home.partnersEyebrow}</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1A2E]">
                {dict.home.partnersTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sponsorship')}
              className="text-sm font-semibold text-[#0B1A2E] hover:text-[#A87920] cursor-pointer self-start sm:self-auto"
            >
              {dict.home.becomeSponsor} →
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {endorsingSocieties.map((soc) => (
              <div
                key={soc.abbr}
                className="rounded-lg border border-[#E2E8F0] bg-white px-5 py-5 space-y-1"
              >
                <div className="font-display text-xl font-bold text-[#0B1A2E]">{soc.abbr}</div>
                <div className="text-xs text-[#475569] leading-snug">{soc.name[locale]}</div>
                <div className="text-[11px] text-[#64748B]">{soc.city}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#0B1A2E] text-white p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-3">
            <p className="text-xs font-semibold text-[#E6BC63]">{dict.home.venueEyebrow}</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
              {dict.home.venueTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              {dict.home.venueBody}
            </p>
          </div>
          <div className="lg:col-span-4 lg:text-right">
            <button
              type="button"
              onClick={() => onNavigate('venue')}
              className="inline-flex items-center gap-2 rounded-md bg-[#C6932E] px-6 py-3.5 text-sm font-semibold text-[#071222] hover:bg-[#D9A744] transition-colors cursor-pointer"
            >
              <span>{dict.home.venueLink}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
