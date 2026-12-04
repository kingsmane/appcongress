import { ChevronDown, Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Dictionary } from '../data/i18n';
import type { Locale, PublicPageId } from '../shared/types';

interface NavbarProps {
  currentPage: PublicPageId;
  onNavigate: (page: PublicPageId) => void;
  locale: Locale;
  onLocaleChange: (loc: Locale) => void;
  dict: Dictionary;
}

export function Navbar({ currentPage, onNavigate, locale, onLocaleChange, dict }: NavbarProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const primaryLinks: Array<{ id: PublicPageId; label: string }> = [
    { id: 'about', label: dict.nav.about },
    { id: 'program', label: dict.nav.program },
    { id: 'speakers', label: dict.nav.speakers },
    { id: 'abstracts', label: dict.nav.abstracts },
  ];

  const secondaryLinks: Array<{ id: PublicPageId; label: string }> = [
    { id: 'sponsorship', label: dict.nav.sponsorship },
    { id: 'venue', label: dict.nav.venue },
    { id: 'contact', label: dict.nav.contact },
    { id: 'admin', label: dict.nav.admin },
  ];

  const isSecondaryActive = secondaryLinks.some((item) => item.id === currentPage);

  function go(page: PublicPageId) {
    onNavigate(page);
    setMoreOpen(false);
    setMobileOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 bg-[#0B1A2E]/96 backdrop-blur-md border-b border-white/10 no-print">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-[74px] flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => go('home')}
          className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C6932E]"
        >
          APPC 2026
        </button>

        {/* Zone 2: 5 Concise Single-Line Navigation Links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-300" aria-label="Main navigation">
          {primaryLinks.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`whitespace-nowrap shrink-0 py-1.5 transition-colors duration-150 cursor-pointer border-b-2 ${
                  active
                    ? 'text-white border-[#C6932E]'
                    : 'border-transparent hover:text-white hover:border-white/25'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          <div className="relative" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1.5 transition-colors duration-150 cursor-pointer border-b-2 ${
                isSecondaryActive
                  ? 'text-white border-[#C6932E]'
                  : 'border-transparent hover:text-white hover:border-white/25'
              }`}
            >
              <span>{dict.nav.more}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-150 ${moreOpen ? 'rotate-180' : ''}`} />
            </button>

            {moreOpen && (
              <div className="absolute right-0 mt-3 w-52 rounded-xl border border-[#E2E8F0] bg-white py-2 shadow-lg">
                {secondaryLinks.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(item.id)}
                    className={`w-full text-left px-4 py-2.5 text-sm transition-colors cursor-pointer ${
                      currentPage === item.id
                        ? 'text-[#0B1A2E] font-semibold bg-[#F7F9FC]'
                        : 'text-[#475569] hover:text-[#0B1A2E] hover:bg-[#F7F9FC]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* Zone 3: Persistent Bilingual Switcher + Single Primary CTA */}
        <div className="flex items-center gap-5 shrink-0">
          <div
            className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-slate-400"
            role="group"
            aria-label={dict.common.languageLabel}
          >
            <button
              type="button"
              onClick={() => onLocaleChange('en')}
              className={`px-1 py-0.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                locale === 'en' ? 'text-white font-semibold underline underline-offset-4 decoration-[#C6932E]' : 'hover:text-white'
              }`}
            >
              EN
            </button>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => onLocaleChange('id')}
              className={`px-1 py-0.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                locale === 'id' ? 'text-white font-semibold underline underline-offset-4 decoration-[#C6932E]' : 'hover:text-white'
              }`}
            >
              ID
            </button>
          </div>

          <button
            type="button"
            onClick={() => go('registration')}
            className="hidden sm:inline-flex items-center justify-center rounded-md bg-[#C6932E] px-5 py-2.5 text-sm font-semibold text-[#071222] hover:bg-[#D9A744] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6932E]"
          >
            {dict.nav.registerCta}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-md border border-white/15 text-white bg-[#132845] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer with Global Language Switcher */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#0B1A2E] px-5 py-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <span className="text-xs font-medium text-slate-400">{dict.common.languageLabel}</span>
            <div className="flex items-center gap-2 text-sm">
              <button
                type="button"
                onClick={() => onLocaleChange('en')}
                className={`px-2.5 py-1.5 rounded-md cursor-pointer ${
                  locale === 'en' ? 'bg-[#C6932E] text-[#071222] font-semibold' : 'text-slate-300 bg-[#132845]'
                }`}
              >
                English (EN)
              </button>
              <button
                type="button"
                onClick={() => onLocaleChange('id')}
                className={`px-2.5 py-1.5 rounded-md cursor-pointer ${
                  locale === 'id' ? 'bg-[#C6932E] text-[#071222] font-semibold' : 'text-slate-300 bg-[#132845]'
                }`}
              >
                Indonesia (ID)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'home' as PublicPageId, label: dict.nav.home },
              ...primaryLinks,
              ...secondaryLinks,
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`text-left px-3 py-2.5 rounded-md text-sm cursor-pointer ${
                  currentPage === item.id
                    ? 'bg-[#132845] text-white font-semibold'
                    : 'text-slate-300 hover:bg-[#132845]/70'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => go('registration')}
            className="w-full rounded-md bg-[#C6932E] py-3 text-sm font-semibold text-[#071222] hover:bg-[#D9A744] cursor-pointer"
          >
            {dict.home.primaryCta}
          </button>
        </div>
      )}
    </header>
  );
}
