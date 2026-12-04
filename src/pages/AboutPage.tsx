import { SubpageBanner } from '../components/SubpageBanner';
import { committeeMembers, endorsingSocieties } from '../data/conferenceData';
import type { Dictionary } from '../data/i18n';
import type { CmsContentState, Locale } from '../shared/types';

interface AboutPageProps {
  locale: Locale;
  dict: Dictionary;
  cms: CmsContentState;
}

export function AboutPage({ locale, dict, cms }: AboutPageProps) {
  return (
    <div>
      <SubpageBanner eyebrow={dict.about.eyebrow} title={dict.about.title} subtitle={dict.about.lead} />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 space-y-20">
        {/* Chair's Welcome */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
          <div className="lg:col-span-4 space-y-5">
            <p className="text-xs font-semibold text-[#302072]">{dict.about.chairTitle}</p>
            <div className="rounded-xl border border-[#E4E1F2] bg-white p-6 space-y-4">
              <div className="h-16 w-16 rounded-xl bg-[#302072] flex items-center justify-center font-display text-xl font-bold text-[#FDE449]">
                HP
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-[#302072]">{dict.about.chairName}</h2>
                <p className="text-xs text-[#6B6291] mt-1 leading-relaxed">{dict.about.chairRole}</p>
              </div>
            </div>
            <div className="rounded-xl border border-[#E4E1F2] bg-[#302072] text-white p-6 space-y-2">
              <h3 className="font-display text-lg font-semibold text-[#FDE449]">{dict.about.missionTitle}</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{dict.about.missionBody}</p>
            </div>
          </div>

          <div className="lg:col-span-8 max-w-2xl space-y-6">
            <p className="font-display text-2xl sm:text-3xl font-semibold text-[#302072] leading-snug">
              “{cms.chairMessageLead[locale]}”
            </p>
            <p className="text-base text-[#6B6291] leading-[1.8]">{cms.chairMessageBody[locale]}</p>
            <p className="text-base text-[#6B6291] leading-[1.8]">
              {locale === 'en'
                ? 'Our scientific board has designed a structured four-day congress—pairing plenary synthesis from tertiary centers in Tokyo, Singapore, Melbourne, and Jakarta with practical bedside workshops tailored for clinicians serving diverse provincial and island hospitals.'
                : 'Dewan ilmiah kami menyusun jadwal kongres empat hari secara terukur—memadukan kuliah pleno dari pusat rujukan tersier di Tokyo, Singapura, Melbourne, dan Jakarta bersama workshop klinis praktis bagi dokter yang bertugas di berbagai rumah sakit daerah maupun kepulauan.'}
            </p>
            <p className="text-sm font-semibold text-[#302072] pt-2">{dict.about.chairName}</p>
          </div>
        </section>

        {/* Organizing & Scientific Committee */}
        <section className="border-t border-[#E4E1F2] pt-14 space-y-8">
          <h2 className="font-display text-3xl font-bold text-[#302072]">{dict.about.committeeTitle}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {committeeMembers.map((member) => (
              <div key={member.name} className="rounded-xl border border-[#E4E1F2] bg-white p-6 space-y-2">
                <p className="text-xs text-[#302072] font-semibold">{member.position[locale]}</p>
                <h3 className="font-display text-xl font-bold text-[#302072]">{member.name}</h3>
                <p className="text-xs text-[#6B6291]">{member.credentials}</p>
                <p className="text-xs text-[#6B6291] pt-3 border-t border-[#E4E1F2]">
                  {member.institution} · {member.country}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Endorsing Pediatric Societies */}
        <section className="border-t border-[#E4E1F2] pt-14 space-y-8">
          <h2 className="font-display text-3xl font-bold text-[#302072]">{dict.about.partnersTitle}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {endorsingSocieties.map((soc) => (
              <div key={soc.abbr} className="rounded-lg border border-[#E4E1F2] bg-white p-5 space-y-1.5">
                <div className="font-display text-2xl font-bold text-[#302072]">{soc.abbr}</div>
                <div className="text-sm text-[#6B6291]">{soc.name[locale]}</div>
                <div className="text-xs text-[#6B6291]">{soc.city}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
