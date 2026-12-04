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
        <div className="rounded-[5px] border border-[#E4E1F2] bg-white p-5 grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-[#302072] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.common.searchPlaceholder}
              className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] pl-10 pr-4 py-2.5 text-sm font-medium text-[#1B1550] placeholder:text-[#564F7A] focus:outline-2 focus:outline-[#302072]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              aria-label={dict.speakers.filterCountry}
              className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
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
              className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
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
          <div className="rounded-[5px] border border-[#E4E1F2] bg-white p-12 text-center text-base font-medium text-[#3B3654]">
            {dict.speakers.noResults}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filtered.map((spk) => (
              <button
                key={spk.id}
                type="button"
                onClick={() => onSelectSpeaker(spk)}
                className="group text-left rounded-[5px] border border-[#D8D4EB] bg-white p-6 flex flex-col justify-between gap-6 hover:border-[#1B1550] shadow-2xs transition-colors cursor-pointer"
              >
                <div className="space-y-4">
                  <SpeakerEditorialPortrait
                    initials={spk.initials}
                    countryCode={spk.countryCode}
                    tone={spk.tone}
                  />
                  <div className="space-y-2">
                    <p className="inline-block text-xs font-semibold text-[#1B1550] bg-[#FDE449]/75 px-2 py-0.5 rounded-[3px]">
                      {spk.country} · {spk.subspecialty[locale]}
                    </p>
                    <h2 className="font-display text-2xl font-bold text-[#1B1550] group-hover:text-[#302072] leading-snug transition-colors">
                      {spk.name}
                    </h2>
                    <p className="text-sm font-semibold text-[#332E4D]">{spk.credentials}</p>
                    <p className="text-sm text-[#4A436E] leading-relaxed">{spk.institution}</p>
                  </div>
                </div>
                <div className="pt-4 border-t border-[#E4E1F2] text-sm font-semibold text-[#1B1550] group-hover:text-[#302072] inline-flex items-center gap-1.5 underline underline-offset-4 decoration-[#FDE449] decoration-2">
                  <span>{dict.speakers.viewProfile}</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
