import { ArrowRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SpeakerEditorialPortrait } from '../components/EditorialVisuals';
import { SubpageBanner } from '../components/SubpageBanner';
import { speakersData, type SpeakerProfile } from '../data/conferenceData';
import type { Dictionary } from '../data/i18n';
import type { Locale } from '../shared/types';

interface SpeakersPageProps {
  locale: Locale;
  dict: Dictionary;
  onSelectSpeaker: (speaker: SpeakerProfile) => void;
}

export function SpeakersPage({ locale, dict, onSelectSpeaker }: SpeakersPageProps) {
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState('all');
  const [subspecialty, setSubspecialty] = useState('all');

  const countries = useMemo(() => Array.from(new Set(speakersData.map((s) => s.country))).sort(), []);
  const subspecialties = useMemo(() => {
    const map = new Map<string, string>();
    speakersData.forEach((s) => map.set(s.subspecialtyKey, s.subspecialty[locale]));
    return Array.from(map.entries());
  }, [locale]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return speakersData.filter((s) => {
      if (country !== 'all' && s.country !== country) return false;
      if (subspecialty !== 'all' && s.subspecialtyKey !== subspecialty) return false;
      if (q) {
        const hay = `${s.name} ${s.institution} ${s.country} ${s.subspecialty[locale]} ${s.keynoteTopic[locale]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [query, country, subspecialty, locale]);

  return (
    <div>
      <SubpageBanner eyebrow={dict.speakers.eyebrow} title={dict.speakers.title} subtitle={dict.speakers.subtitle} />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 space-y-10">
        {/* Search & Filter Strip */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.common.searchPlaceholder}
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F7F9FC] pl-10 pr-4 py-2.5 text-sm text-[#0B1A2E] focus:outline-2 focus:outline-[#0B1A2E]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              aria-label={dict.speakers.filterCountry}
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5 text-sm text-[#0B1A2E] focus:outline-2 focus:outline-[#0B1A2E]"
            >
              <option value="all">
                {dict.speakers.filterCountry}: {dict.common.all}
              </option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={subspecialty}
              onChange={(e) => setSubspecialty(e.target.value)}
              aria-label={dict.speakers.filterSubspecialty}
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5 text-sm text-[#0B1A2E] focus:outline-2 focus:outline-[#0B1A2E]"
            >
              <option value="all">
                {dict.speakers.filterSubspecialty}: {dict.common.all}
              </option>
              {subspecialties.map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Directory Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-12 text-center text-sm text-[#64748B]">
            {dict.speakers.noResults}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filtered.map((spk) => (
              <button
                key={spk.id}
                type="button"
                onClick={() => onSelectSpeaker(spk)}
                className="group text-left rounded-xl border border-[#E2E8F0] bg-white p-6 flex flex-col justify-between gap-6 hover:border-[#0B1A2E]/45 transition-colors cursor-pointer"
              >
                <div className="space-y-4">
                  <SpeakerEditorialPortrait
                    initials={spk.initials}
                    countryCode={spk.countryCode}
                    tone={spk.tone}
                  />
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[#A87920]">
                      {spk.country} · {spk.subspecialty[locale]}
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#0B1A2E] group-hover:text-[#A87920] transition-colors">
                      {spk.name}
                    </h2>
                    <p className="text-xs text-[#475569]">{spk.credentials}</p>
                    <p className="text-xs text-[#64748B] leading-relaxed pt-1">{spk.institution}</p>
                  </div>
                </div>
                <div className="pt-4 border-t border-[#E2E8F0] text-xs font-semibold text-[#0B1A2E] group-hover:text-[#A87920] inline-flex items-center gap-1.5">
                  <span>{dict.speakers.viewProfile}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
