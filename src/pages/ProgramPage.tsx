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
            className="inline-flex items-center gap-2 rounded-md bg-[#C6932E] px-5 py-2.5 text-sm font-semibold text-[#071222] hover:bg-[#D9A744] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{dict.program.downloadBook}</span>
          </button>
        }
      />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 space-y-10">
        {/* Filter & Timezone Control Bar */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {days.map((d) => (
                <button
                  key={d.idx}
                  type="button"
                  onClick={() => setActiveDay(d.idx)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeDay === d.idx
                      ? 'bg-[#0B1A2E] text-white'
                      : 'bg-[#F7F9FC] text-[#475569] hover:text-[#0B1A2E]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-md bg-[#F7F9FC] border border-[#E2E8F0] self-start md:self-auto">
              <button
                type="button"
                onClick={() => setTzMode('venue')}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  tzMode === 'venue' ? 'bg-white text-[#0B1A2E] shadow-xs' : 'text-[#475569]'
                }`}
              >
                {dict.common.venueTime}
              </button>
              <button
                type="button"
                onClick={() => setTzMode('local')}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  tzMode === 'local' ? 'bg-white text-[#0B1A2E] shadow-xs' : 'text-[#475569]'
                }`}
              >
                {dict.common.localTime}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">{dict.program.filterType}</label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full rounded-md border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5 text-sm text-[#0B1A2E] focus:outline-2 focus:outline-[#0B1A2E]"
              >
                <option value="all">{dict.common.all}</option>
                <option value="Plenary">Plenary</option>
                <option value="Symposium">Symposium</option>
                <option value="Workshop">Workshop</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1.5">{dict.program.filterTrack}</label>
              <select
                value={trackFilter}
                onChange={(e) => setTrackFilter(e.target.value)}
                className="w-full rounded-md border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5 text-sm text-[#0B1A2E] focus:outline-2 focus:outline-[#0B1A2E]"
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
              <label className="inline-flex items-center gap-2.5 text-sm text-[#0B1A2E] cursor-pointer py-2">
                <input
                  type="checkbox"
                  checked={savedOnly}
                  onChange={(e) => setSavedOnly(e.target.checked)}
                  className="w-4 h-4 accent-[#0B1A2E] rounded"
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
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-12 text-center text-sm text-[#64748B]">
            {dict.program.noSessions}
          </div>
        ) : (
          <div className="rounded-xl border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0]">
            {filtered.map((ses) => {
              const { timeRange, tzLabel } = formatSessionTimeRange(ses.startIso, ses.endIso, tzMode, locale);
              const isSaved = savedIds.includes(ses.id);
              const sessionSpeakers = ses.speakerIds
                .map((id) => speakersData.find((s) => s.id === id))
                .filter((s): s is SpeakerProfile => Boolean(s));

              return (
                <article key={ses.id} className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-3 space-y-1.5">
                    <div className="text-xs font-medium text-[#64748B]">{ses.dayLabel[locale]}</div>
                    <div className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-[#0B1A2E] tabular-nums">
                      <Clock className="w-4 h-4 text-[#A87920]" />
                      <span>
                        {timeRange} {tzLabel}
                      </span>
                    </div>
                    <div className="text-xs text-[#475569] pt-1">{ses.room}</div>
                  </div>

                  <div className="lg:col-span-7 space-y-2.5">
                    <div className="text-xs text-[#64748B]">
                      <span className="font-semibold text-[#A87920]">{ses.type}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{ses.trackLabel[locale]}</span>
                    </div>
                    <h2 className="font-display text-2xl font-bold text-[#0B1A2E] leading-snug">
                      {ses.title[locale]}
                    </h2>
                    <p className="text-sm text-[#475569] leading-relaxed">{ses.description[locale]}</p>

                    {sessionSpeakers.length > 0 && (
                      <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                        {sessionSpeakers.map((spk) => (
                          <button
                            key={spk.id}
                            type="button"
                            onClick={() => onSelectSpeaker(spk)}
                            className="font-medium text-[#0B1A2E] hover:text-[#A87920] underline underline-offset-4 decoration-[#CBD5E1] cursor-pointer"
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
                      className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isSaved
                          ? 'bg-[#0B1A2E] text-white border-[#0B1A2E]'
                          : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0B1A2E]'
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
