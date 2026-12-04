import { X } from 'lucide-react';
import { SpeakerEditorialPortrait } from './EditorialVisuals';
import { scientificSessionsData, type SpeakerProfile } from '../data/conferenceData';
import type { Dictionary } from '../data/i18n';
import type { Locale } from '../shared/types';
import { formatSessionTimeRange } from '../utils/formatters';

interface SpeakerModalProps {
  speaker: SpeakerProfile | null;
  onClose: () => void;
  locale: Locale;
  dict: Dictionary;
}

export function SpeakerModal({ speaker, onClose, locale, dict }: SpeakerModalProps) {
  if (!speaker) return null;

  const linkedSessions = scientificSessionsData.filter((s) => s.speakerIds.includes(speaker.id));

  return (
    <div
      className="fixed inset-0 z-50 bg-[#120D3A]/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={speaker.name}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-[5px] border border-[#D8D4EB] bg-white p-6 sm:p-8 max-h-[90vh] overflow-y-auto space-y-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-5">
            <SpeakerEditorialPortrait
              initials={speaker.initials}
              countryCode={speaker.countryCode}
              tone={speaker.tone}
              size="lg"
            />
            <div className="space-y-1.5">
              <p className="inline-block font-sans text-xs font-semibold uppercase tracking-wider text-[#1B1550] bg-[#FDE449] px-2 py-0.5 rounded-[3px]">
                {speaker.role[locale]}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1550]">
                {speaker.name}
              </h2>
              <p className="text-sm font-semibold text-[#332E4D]">{speaker.credentials}</p>
              <p className="text-sm text-[#4A436E]">
                {speaker.institution} · {speaker.country}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.common.close}
            className="w-10 h-10 rounded-[5px] border border-[#D8D4EB] inline-flex items-center justify-center text-[#332E4D] hover:text-[#1B1550] hover:bg-[#F7F7FD] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="border-t border-[#E4E1F2] pt-5 space-y-2">
          <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#302072]">
            {dict.speakers.biographyHeading}
          </h3>
          <p className="text-[15px] sm:text-base text-[#332E4D] leading-relaxed">{speaker.bio[locale]}</p>
        </div>

        <div className="rounded-[5px] bg-[#F7F7FD] border border-[#D8D4EB] p-4 space-y-1">
          <p className="font-sans text-xs font-semibold uppercase tracking-wider text-[#302072]">
            {locale === 'en' ? 'Featured Lecture Topic' : 'Topik Presentasi Utama'}
          </p>
          <p className="font-display text-xl font-normal text-[#1B1550]">{speaker.keynoteTopic[locale]}</p>
        </div>

        {linkedSessions.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#302072]">
              {dict.speakers.sessionsHeading}
            </h3>
            <div className="divide-y divide-[#E4E1F2] border border-[#D8D4EB] rounded-[5px]">
              {linkedSessions.map((s) => {
                const { timeRange, tzLabel } = formatSessionTimeRange(s.startIso, s.endIso, 'venue', locale);
                return (
                  <div key={s.id} className="p-4 space-y-1">
                    <div className="text-xs font-semibold text-[#3B3654] font-mono tabular-nums">
                      {s.dayLabel[locale]} · {timeRange} {tzLabel} · {s.room}
                    </div>
                    <div className="text-[15px] font-semibold text-[#1B1550]">{s.title[locale]}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
