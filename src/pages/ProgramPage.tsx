import { Bookmark, Clock, Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SubpageBanner } from '../components/SubpageBanner';
import { scientificSessionsData, speakersData, type SpeakerProfile } from '../data/conferenceData';
import type { Dictionary } from '../data/i18n';
import type { Locale } from '../shared/types';
import { downloadTextFile, formatSessionTimeRange } from '../utils/formatters';

interface ProgramPageProps {
  locale: Locale;
  dict: Dictionary;
  onSelectSpeaker: (speaker: SpeakerProfile) => void;
}

export function ProgramPage({ locale, dict, onSelectSpeaker }: ProgramPageProps) {
  const [activeDay, setActiveDay] = useState<number>(0);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [trackFilter, setTrackFilter] = useState<string>('all');
  const [tzMode, setTzMode] = useState<'venue' | 'local'>('venue');
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);

  const days = [
    { idx: 0, label: dict.common.all },
    { idx: 1, label: locale === 'en' ? 'Day 1 · 14 Oct' : 'Hari 1 · 14 Okt' },
    { idx: 2, label: locale === 'en' ? 'Day 2 · 15 Oct' : 'Hari 2 · 15 Okt' },
    { idx: 3, label: locale === 'en' ? 'Day 3 · 16 Oct' : 'Hari 3 · 16 Okt' },
    { idx: 4, label: locale === 'en' ? 'Day 4 · 17 Oct' : 'Hari 4 · 17 Okt' },
  ];

  const tracks = useMemo(() => {
    const map = new Map<string, string>();
    scientificSessionsData.forEach((s) => map.set(s.trackKey, s.trackLabel[locale]));
    return Array.from(map.entries());
  }, [locale]);

  const filtered = useMemo(() => {
    return scientificSessionsData.filter((s) => {
      if (activeDay !== 0 && s.dayIndex !== activeDay) return false;
      if (typeFilter !== 'all' && s.type !== typeFilter) return false;
      if (trackFilter !== 'all' && s.trackKey !== trackFilter) return false;
      if (savedOnly && !savedIds.includes(s.id)) return false;
      return true;
    });
  }, [activeDay, typeFilter, trackFilter, savedOnly, savedIds]);

  function toggleSave(id: string) {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function handleDownloadBook() {
    const lines = [
      'APPC 2026 — 19th ASIA-PACIFIC PEDIATRIC CONGRESS',
      'Scientific Program Book · Bali Nusa Dua Convention Center (14–17 October 2026)',
      `Timezone Reference: ${tzMode === 'venue' ? 'Bali Venue Time (WITA, UTC+8)' : Intl.DateTimeFormat().resolvedOptions().timeZone}`,
      '========================================================================',
      '',
      ...scientificSessionsData.map((s) => {
        const { timeRange, tzLabel } = formatSessionTimeRange(s.startIso, s.endIso, tzMode, locale);
        const spkNames = s.speakerIds
          .map((id) => speakersData.find((sp) => sp.id === id)?.name)
          .filter(Boolean)
          .join(', ');
        return [
          `${s.dayLabel[locale]} | ${timeRange} ${tzLabel} | ${s.room}`,
          `[${s.type}] ${s.title[locale]}`,
          `Track: ${s.trackLabel[locale]}`,
          `Faculty: ${spkNames}`,
          `${s.description[locale]}`,
          '------------------------------------------------------------------------',
        ].join('\n');
      }),
    ];
    downloadTextFile(`APPC-2026-Scientific-Program-${locale.toUpperCase()}.txt`, lines.join('\n'));
  }

  return (
    <div>
      <SubpageBanner
        eyebrow={dict.program.eyebrow}
        title={dict.program.title}
        subtitle={dict.program.subtitle}
        action={
          <button
            type="button"
            onClick={handleDownloadBook}
            className="inline-flex items-center gap-2 rounded-md bg-[#FDE449] px-5 py-2.5 text-sm font-semibold text-[#120D3A] hover:bg-[#f5d828] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{dict.program.downloadBook}</span>
          </button>
        }
      />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 space-y-10">
        {/* Filter & Timezone Control Bar */}
        <div className="rounded-[5px] border border-[#E4E1F2] bg-white p-5 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E4E1F2] pb-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {days.map((d) => (
                <button
                  key={d.idx}
                  type="button"
                  onClick={() => setActiveDay(d.idx)}
                  className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-[5px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeDay === d.idx
                      ? 'bg-[#1B1550] text-white'
                      : 'bg-[#F7F7FD] text-[#3B3654] hover:text-[#1B1550] hover:bg-[#ECEAF7]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-[5px] bg-[#F7F7FD] border border-[#E4E1F2] self-start md:self-auto">
              <button
                type="button"
                onClick={() => setTzMode('venue')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-[4px] cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  tzMode === 'venue' ? 'bg-white text-[#1B1550] shadow-xs' : 'text-[#3B3654]'
                }`}
              >
                {dict.common.venueTime}
              </button>
              <button
                type="button"
                onClick={() => setTzMode('local')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-[4px] cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  tzMode === 'local' ? 'bg-white text-[#1B1550] shadow-xs' : 'text-[#3B3654]'
                }`}
              >
                {dict.common.localTime}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-[#1B1550] mb-1.5">{dict.program.filterType}</label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
              >
                <option value="all">{dict.common.all}</option>
                <option value="Plenary">Plenary</option>
                <option value="Symposium">Symposium</option>
                <option value="Workshop">Workshop</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1B1550] mb-1.5">{dict.program.filterTrack}</label>
              <select
                value={trackFilter}
                onChange={(e) => setTrackFilter(e.target.value)}
                className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
              >
                <option value="all">{dict.common.all}</option>
                {tracks.map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3">
              <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#1B1550] cursor-pointer py-2">
                <input
                  type="checkbox"
                  checked={savedOnly}
                  onChange={(e) => setSavedOnly(e.target.checked)}
                  className="w-4 h-4 accent-[#302072] rounded"
                />
                <span>
                  {dict.program.myItinerary} ({savedIds.length})
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Sessions List */}
        {filtered.length === 0 ? (
          <div className="rounded-[5px] border border-[#E4E1F2] bg-white p-12 text-center text-base font-medium text-[#3B3654]">
            {dict.program.noSessions}
          </div>
        ) : (
          <div className="rounded-[5px] border border-[#E4E1F2] bg-white divide-y divide-[#E4E1F2]">
            {filtered.map((ses) => {
              const { timeRange, tzLabel } = formatSessionTimeRange(ses.startIso, ses.endIso, tzMode, locale);
              const isSaved = savedIds.includes(ses.id);
              const sessionSpeakers = ses.speakerIds
                .map((id) => speakersData.find((s) => s.id === id))
                .filter((s): s is SpeakerProfile => Boolean(s));

              return (
                <article key={ses.id} className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-3 space-y-1.5">
                    <div className="font-sans text-xs font-semibold uppercase tracking-wider text-[#302072]">
                      {ses.dayLabel[locale]}
                    </div>
                    <div className="inline-flex items-center gap-1.5 font-mono text-sm sm:text-[15px] font-semibold text-[#1B1550] tabular-nums">
                      <Clock className="w-4 h-4 text-[#302072]" />
                      <span>
                        {timeRange} {tzLabel}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-[#3B3654] pt-1">{ses.room}</div>
                  </div>

                  <div className="lg:col-span-7 space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                      <span className="font-semibold text-[#1B1550] bg-[#FDE449] px-2.5 py-0.5 rounded-[4px]">
                        {ses.type}
                      </span>
                      <span className="font-medium text-[#3B3654]">{ses.trackLabel[locale]}</span>
                    </div>
                    <h2 className="font-display text-2xl sm:text-[26px] font-bold text-[#1B1550] leading-snug">
                      {ses.title[locale]}
                    </h2>
                    <p className="text-[15px] sm:text-base text-[#332E4D] leading-relaxed">
                      {ses.description[locale]}
                    </p>

                    {sessionSpeakers.length > 0 && (
                      <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
                        {sessionSpeakers.map((spk) => (
                          <button
                            key={spk.id}
                            type="button"
                            onClick={() => onSelectSpeaker(spk)}
                            className="font-semibold text-[#1B1550] hover:text-[#302072] underline underline-offset-4 decoration-[#FDE449] decoration-2 cursor-pointer"
                          >
                            {spk.name}, {spk.credentials} ({spk.country})
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-2 lg:text-right">
                    <button
                      type="button"
                      onClick={() => toggleSave(ses.id)}
                      className={`inline-flex items-center gap-1.5 rounded-[5px] px-4 py-2.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isSaved
                          ? 'bg-[#1B1550] text-white border-[#1B1550]'
                          : 'bg-white text-[#1B1550] border-[#D8D4EB] hover:bg-[#F7F7FD]'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>{isSaved ? dict.program.bookmarked : dict.program.bookmark}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
