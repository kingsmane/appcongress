import type { Dictionary } from '../data/i18n';
import type { Locale, PublicPageId } from '../shared/types';

interface FooterProps {
  onNavigate: (page: PublicPageId) => void;
  locale: Locale;
  onLocaleChange: (loc: Locale) => void;
  dict: Dictionary;
}

export function Footer({ onNavigate, locale, onLocaleChange, dict }: FooterProps) {
  return (
    <footer className="bg-[#120D3A] text-[#E6E3F5] border-t border-white/10 mt-20 no-print">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          <div className="md:col-span-5 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="font-display text-2xl font-normal text-white cursor-pointer"
            >
              APPC 2026
            </button>
            <p className="text-base text-[#C4BFE0] leading-relaxed max-w-md">{dict.footer.tagline}</p>
            <div className="flex items-center gap-3 pt-2 text-xs text-[#C4BFE0]">
              <span>{dict.common.languageLabel}:</span>
              <button
                type="button"
                onClick={() => onLocaleChange('en')}
                className={`cursor-pointer ${locale === 'en' ? 'text-white font-semibold underline decoration-[#FDE449]' : 'hover:text-white'}`}
              >
                English
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onLocaleChange('id')}
                className={`cursor-pointer ${locale === 'id' ? 'text-white font-semibold underline decoration-[#FDE449]' : 'hover:text-white'}`}
              >
                Bahasa Indonesia
              </button>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <p className="font-sans text-xs font-semibold uppercase tracking-wider text-white">{dict.footer.congressLinks}</p>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <button type="button" onClick={() => onNavigate('about')} className="hover:text-white cursor-pointer">
                  {dict.nav.about}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('program')} className="hover:text-white cursor-pointer">
                  {dict.nav.program}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('speakers')} className="hover:text-white cursor-pointer">
                  {dict.nav.speakers}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('sponsorship')} className="hover:text-white cursor-pointer">
                  {dict.nav.sponsorship}
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <p className="font-sans text-xs font-semibold uppercase tracking-wider text-white">{dict.footer.delegateLinks}</p>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <button type="button" onClick={() => onNavigate('registration')} className="hover:text-white cursor-pointer">
                  {dict.nav.registration}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('abstracts')} className="hover:text-white cursor-pointer">
                  {dict.nav.abstracts}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('venue')} className="hover:text-white cursor-pointer">
                  {dict.nav.venue}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('contact')} className="hover:text-white cursor-pointer">
                  {dict.nav.contact}
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="font-sans text-xs font-semibold uppercase tracking-wider text-white">{dict.footer.secretariatHeading}</p>
            <p className="text-sm text-[#C4BFE0] leading-relaxed">
              Bali Nusa Dua Convention Center
              <br />
              Kawasan Pariwisata Nusa Dua Lot NW/1
              <br />
              Bali 80363, Indonesia
            </p>
            <p className="text-sm text-[#E6E3F5] font-mono text-xs">secretariat@appc2026.org</p>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="inline-block pt-1 text-xs font-medium text-[#FDE449] hover:underline underline-offset-4 cursor-pointer"
            >
              {dict.footer.adminLink} →
            </button>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <p>{dict.footer.rights}</p>
          <p>{dict.footer.privacy}</p>
        </div>
      </div>
    </footer>
  );
}
