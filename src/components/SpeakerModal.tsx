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
      className="fixed inset-0 z-50 bg-[#071222]/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={speaker.name}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-8 max-h-[90vh] overflow-y-auto space-y-6"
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
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#A87920]">{speaker.role[locale]}</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1A2E]">
                {speaker.name}
              </h2>
              <p className="text-xs text-[#475569]">{speaker.credentials}</p>
              <p className="text-xs text-[#64748B] pt-1">
                {speaker.institution} · {speaker.country}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.common.close}
            className="w-10 h-10 rounded-md border border-[#E2E8F0] inline-flex items-center justify-center text-[#475569] hover:text-[#0B1A2E] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="border-t border-[#E2E8F0] pt-5 space-y-2">
          <h3 className="text-xs font-semibold text-[#64748B]">{dict.speakers.biographyHeading}</h3>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">{speaker.bio[locale]}</p>
        </div>

        <div className="rounded-lg bg-[#F7F9FC] border border-[#E2E8F0] p-4 space-y-1">
          <p className="text-xs text-[#64748B]">
            {locale === 'en' ? 'Featured Lecture Topic' : 'Topik Presentasi Utama'}
          </p>
          <p className="font-display text-lg font-semibold text-[#0B1A2E]">{speaker.keynoteTopic[locale]}</p>
        </div>

        {linkedSessions.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-[#64748B]">{dict.speakers.sessionsHeading}</h3>
            <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg">
              {linkedSessions.map((s) => {
                const { timeRange, tzLabel } = formatSessionTimeRange(s.startIso, s.endIso, 'venue', locale);
                return (
                  <div key={s.id} className="p-4 space-y-1">
                    <div className="text-xs text-[#64748B] font-mono tabular-nums">
                      {s.dayLabel[locale]} · {timeRange} {tzLabel} · {s.room}
                    </div>
                    <div className="text-sm font-semibold text-[#0B1A2E]">{s.title[locale]}</div>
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
