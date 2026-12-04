import { Check, Copy, Download, ExternalLink, MapPin, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { NusaDuaCampusMap } from '../components/EditorialVisuals';
import { SubpageBanner } from '../components/SubpageBanner';
import { exhibitionBooths, partnerHotels, sponsorTiers, type ExhibitionBooth } from '../data/conferenceData';
import type { Dictionary } from '../data/i18n';
import type { CmsContentState, Locale } from '../shared/types';
import { downloadTextFile } from '../utils/formatters';

/* ============================================================================
   07. SPONSORSHIP & INTERACTIVE EXHIBITION FLOORPLAN PAGE
   ============================================================================ */
export function SponsorshipPage({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const [selectedBooth, setSelectedBooth] = useState<ExhibitionBooth>(exhibitionBooths[2]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [tierInterest, setTierInterest] = useState('Gold Partner');
  const [message, setMessage] = useState('');
  const [humanVerified, setHumanVerified] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  function handleDownloadProspectus() {
    const content = [
      'APPC 2026 — SPONSORSHIP & EXHIBITION PROSPECTUS',
      'Bali Nusa Dua Convention Center · 14–17 October 2026',
      '==================================================',
      '',
      ...sponsorTiers.map(
        (t) =>
          `${t.name} — ${t.priceUSD} / ${t.priceIDR} (${t.slots[locale]})\n` +
          t.benefits.map((b) => `  - ${b[locale]}`).join('\n') +
          '\n',
      ),
      'Contact Partnerships Desk: sponsorship@appc2026.org',
    ].join('\n');
    downloadTextFile(`APPC-2026-Sponsorship-Prospectus-${locale.toUpperCase()}.txt`, content);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (!humanVerified) {
      setFeedback({
        type: 'err',
        text: locale === 'en' ? 'Please complete the security verification checkbox.' : 'Harap centang verifikasi keamanan terlebih dahulu.',
      });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'sponsorship',
          name,
          email,
          organization,
          subject: `${tierInterest} Inquiry (Booth ${selectedBooth.code})`,
          message,
          tierInterest,
          locale,
          humanChallengePassed: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Submission failed');
      setFeedback({
        type: 'ok',
        text:
          locale === 'en'
            ? 'Sponsorship request logged. Our partnerships director will reply with a formal allocation agreement.'
            : 'Permintaan sponsorship tercatat. Direktur kemitraan kami akan mengirimkan dokumen alokasi resmi.',
      });
      setName('');
      setEmail('');
      setOrganization('');
      setMessage('');
      setHumanVerified(false);
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Error' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <SubpageBanner
        eyebrow={dict.sponsorship.eyebrow}
        title={dict.sponsorship.title}
        subtitle={dict.sponsorship.subtitle}
        action={
          <button
            type="button"
            onClick={handleDownloadProspectus}
            className="inline-flex items-center gap-2 rounded-md bg-[#C6932E] px-5 py-2.5 text-sm font-semibold text-[#071222] hover:bg-[#D9A744] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{dict.sponsorship.downloadProspectus}</span>
          </button>
        }
      />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 space-y-16">
        <section className="space-y-6">
          <h2 className="font-display text-3xl font-bold text-[#0B1A2E]">{dict.sponsorship.tiersTitle}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {sponsorTiers.map((tier, idx) => {
              const highlight = idx === 0;
              return (
                <div
                  key={tier.id}
                  className={`rounded-xl border p-6 flex flex-col justify-between gap-6 ${
                    highlight ? 'bg-[#0B1A2E] border-[#0B1A2E] text-white' : 'bg-white border-[#E2E8F0] text-[#0B1A2E]'
                  }`}
                >
                  <div className="space-y-4">
                    <div className={`text-xs ${highlight ? 'text-[#E6BC63]' : 'text-[#64748B]'}`}>{tier.slots[locale]}</div>
                    <h3 className="font-display text-2xl font-bold">{tier.name}</h3>
                    <div>
                      <div className="font-mono text-2xl font-semibold tabular-nums">{tier.priceUSD}</div>
                      <div className={`text-xs font-mono tabular-nums ${highlight ? 'text-slate-400' : 'text-[#64748B]'}`}>
                        {tier.priceIDR}
                      </div>
                    </div>
                    <ul
                      className={`space-y-2.5 text-sm pt-3 border-t ${
                        highlight ? 'border-white/12 text-slate-300' : 'border-[#E2E8F0] text-[#475569]'
                      }`}
                    >
                      {tier.benefits.map((b, i) => (
                        <li key={i} className="leading-snug">
                          — {b[locale]}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTierInterest(tier.name)}
                    className={`w-full rounded-md py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                      highlight
                        ? 'bg-[#C6932E] text-[#071222] hover:bg-[#D9A744]'
                        : 'border border-[#0B1A2E] text-[#0B1A2E] hover:bg-[#0B1A2E] hover:text-white'
                    }`}
                  >
                    {locale === 'en' ? `Select ${tier.name}` : `Pilih ${tier.name}`}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start border-t border-[#E2E8F0] pt-14">
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2">
              <h2 className="font-display text-3xl font-bold text-[#0B1A2E]">{dict.sponsorship.floorplanTitle}</h2>
              <p className="text-sm text-[#475569]">{dict.sponsorship.floorplanSubtitle}</p>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-5 text-xs text-[#475569]">
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-xs bg-[#E8F0F8] border border-[#1D3B63]" />
                  {dict.sponsorship.available}
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-xs bg-[#FAF3E3] border border-[#C6932E]" />
                  {dict.sponsorship.reserved}
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-xs bg-[#E2E8F0] border border-[#94A3B8]" />
                  {dict.sponsorship.occupied}
                </span>
              </div>

              <svg viewBox="0 0 500 370" className="w-full h-auto rounded-lg bg-[#F7F9FC] border border-[#E2E8F0]">
                <text x="250" y="28" textAnchor="middle" fill="#64748B" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
                  NUSA DUA GRAND PLENARY ENTRANCE
                </text>
                <line x1="40" y1="36" x2="460" y2="36" stroke="#CBD5E1" strokeWidth="1" />

                {exhibitionBooths.map((booth) => {
                  const isSelected = selectedBooth.id === booth.id;
                  const fill =
                    booth.status === 'Available'
                      ? '#E8F0F8'
                      : booth.status === 'Reserved'
                        ? '#FAF3E3'
                        : '#E2E8F0';
                  const stroke = isSelected
                    ? '#0B1A2E'
                    : booth.status === 'Available'
                      ? '#1D3B63'
                      : booth.status === 'Reserved'
                        ? '#C6932E'
                        : '#94A3B8';
                  return (
                    <g key={booth.id} onClick={() => setSelectedBooth(booth)} className="cursor-pointer">
                      <rect
                        x={booth.x}
                        y={booth.y}
                        width={booth.w}
                        height={booth.h}
                        rx="6"
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={isSelected ? 2.4 : 1.2}
                      />
                      <text
                        x={booth.x + booth.w / 2}
                        y={booth.y + booth.h / 2 - 4}
                        textAnchor="middle"
                        fill="#0B1A2E"
                        fontSize="12"
                        fontWeight="600"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {booth.code}
                      </text>
                      <text
                        x={booth.x + booth.w / 2}
                        y={booth.y + booth.h / 2 + 12}
                        textAnchor="middle"
                        fill="#475569"
                        fontSize="9.5"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        {booth.dimensions}
                      </text>
                    </g>
                  );
                })}

                <text x="250" y="356" textAnchor="middle" fill="#64748B" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
                  DELEGATE REGISTRATION FOYER &amp; COFFEE LOUNGE
                </text>
              </svg>

              <div className="rounded-lg bg-[#F7F9FC] border border-[#E2E8F0] p-4 flex flex-wrap items-center justify-between gap-4 text-sm">
                <div>
                  <div className="text-xs text-[#64748B]">{dict.sponsorship.selectedBooth}</div>
                  <div className="font-semibold text-[#0B1A2E]">
                    Booth {selectedBooth.code} · {selectedBooth.tier} ({selectedBooth.dimensions})
                  </div>
                  {selectedBooth.exhibitorName && (
                    <div className="text-xs text-[#475569] mt-0.5">{selectedBooth.exhibitorName}</div>
                  )}
                </div>
                <div className="text-xs font-semibold text-[#0B1A2E]">
                  {selectedBooth.status === 'Available'
                    ? dict.sponsorship.available
                    : selectedBooth.status === 'Reserved'
                      ? dict.sponsorship.reserved
                      : dict.sponsorship.occupied}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-8 space-y-5">
            <h3 className="font-display text-2xl font-bold text-[#0B1A2E]">{dict.sponsorship.inquiryTitle}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">{dict.contact.nameLabel}</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-md border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">{dict.contact.emailLabel}</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-md border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">{dict.contact.orgLabel}</label>
                <input
                  required
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className="w-full rounded-md border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  {locale === 'en' ? 'Partnership Package' : 'Paket Kemitraan'}
                </label>
                <select
                  value={tierInterest}
                  onChange={(e) => setTierInterest(e.target.value)}
                  className="w-full rounded-md border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5 text-sm"
                >
                  {sponsorTiers.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name} ({t.priceUSD})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">{dict.contact.messageLabel}</label>
                <textarea
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Booth ${selectedBooth.code} (${selectedBooth.dimensions})...`}
                  className="w-full rounded-md border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5 text-sm"
                />
              </div>
              <label className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F7F9FC] p-3.5 text-xs text-[#475569] cursor-pointer">
                <input
                  type="checkbox"
                  checked={humanVerified}
                  onChange={(e) => setHumanVerified(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#0B1A2E]"
                />
                <span>{dict.contact.humanCheckLabel}</span>
              </label>

              {feedback && (
                <p className={`text-xs ${feedback.type === 'ok' ? 'text-emerald-700' : 'text-red-700'}`}>
                  {feedback.text}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-md bg-[#0B1A2E] py-3 text-sm font-semibold text-white hover:bg-[#132845] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? dict.common.loading : dict.common.submit}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}

/* ============================================================================
   08. VENUE & ACCOMMODATION PAGE
   ============================================================================ */
export function VenuePage({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  function copyPromo(code: string) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1800);
  }

  return (
    <div>
      <SubpageBanner eyebrow={dict.venue.eyebrow} title={dict.venue.title} subtitle={dict.venue.subtitle} />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 space-y-16">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-7 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#A87920]">
              <MapPin className="w-4 h-4" />
              <span>{dict.venue.addressTitle}</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#0B1A2E]">Bali Nusa Dua Convention Center (BNDCC)</h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              Kawasan Pariwisata Nusa Dua, Lot NW/1, Benoa, Kec. Kuta Selatan, Kabupaten Badung, Bali 80363, Indonesia.
            </p>
            <div className="border-t border-[#E2E8F0] pt-4 space-y-2 text-xs text-[#475569]">
              <p>
                <strong className="text-[#0B1A2E]">{locale === 'en' ? 'Distance from Airport:' : 'Jarak dari Bandara:'}</strong>{' '}
                12.5 km (25 min via Bali Mandara Toll Road)
              </p>
              <p>
                <strong className="text-[#0B1A2E]">{locale === 'en' ? 'Accessibility:' : 'Aksesibilitas:'}</strong>{' '}
                {locale === 'en'
                  ? 'Step-free convention halls, dedicated nursing & family rooms, prayer rooms, and simultaneous interpretation booths.'
                  : 'Ruang sidang ramah kursi roda, ruang laktasi & keluarga, mushola, serta layanan penerjemahan simultan.'}
              </p>
            </div>
          </div>
          <div className="lg:col-span-7">
            <NusaDuaCampusMap locale={locale} />
          </div>
        </section>

        <section className="border-t border-[#E2E8F0] pt-14 space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-3xl font-bold text-[#0B1A2E]">{dict.venue.hotelsTitle}</h2>
            <p className="text-sm text-[#475569]">{dict.venue.hotelsSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {partnerHotels.map((hotel) => (
              <div key={hotel.id} className="rounded-xl border border-[#E2E8F0] bg-white p-6 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#A87920]">{hotel.distance[locale]}</p>
                  <h3 className="font-display text-2xl font-bold text-[#0B1A2E]">{hotel.name}</h3>
                  <p className="text-sm text-[#475569]">{hotel.highlights[locale]}</p>
                </div>
                <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="font-mono text-base font-semibold text-[#0B1A2E] tabular-nums">{hotel.rateUSD}</div>
                    <div className="font-mono text-xs text-[#64748B] tabular-nums">{hotel.rateIDR}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyPromo(hotel.promoCode)}
                    className="inline-flex items-center gap-2 rounded-md border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2 text-xs font-mono text-[#0B1A2E] hover:border-[#0B1A2E] cursor-pointer"
                  >
                    <span>
                      {dict.venue.promoLabel}: {hotel.promoCode}
                    </span>
                    {copiedCode === hotel.promoCode ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5 text-[#64748B]" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-[#E2E8F0] pt-14">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-7 space-y-3">
            <h2 className="font-display text-2xl font-bold text-[#0B1A2E]">{dict.venue.travelTitle}</h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              {locale === 'en'
                ? 'Official APPC 2026 airport welcome desks operate inside the International and Domestic Arrival Halls of I Gusti Ngurah Rai Airport (DPS) from 13–15 October, 07:00–23:00 WITA. Dedicated congress shuttles depart every 30 minutes directly to Nusa Dua partner hotels.'
                : 'Meja penyambutan resmi APPC 2026 beroperasi di Terminal Kedatangan Internasional & Domestik Bandara I Gusti Ngurah Rai (DPS) pada 13–15 Oktober, pukul 07.00–23.00 WITA. Shuttle resmi kongres berangkat setiap 30 menit langsung ke hotel mitra Nusa Dua.'}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-7 space-y-3">
            <h2 className="font-display text-2xl font-bold text-[#0B1A2E]">{dict.venue.visaTitle}</h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              {locale === 'en'
                ? 'Citizens of ASEAN member states enjoy visa-free entry, while delegates from Australia, Japan, South Korea, New Zealand, Europe, and North America may apply online for an Electronic Visa on Arrival (e-VOA) prior to departure. An official stamped Visa Invitation Letter is downloadable immediately after registration payment.'
                : 'Warga negara anggota ASEAN memperoleh bebas visa kunjungan, sedangkan delegasi dari Australia, Jepang, Korea Selatan, Selandia Baru, Eropa, dan Amerika Utara dapat mengajukan Electronic Visa on Arrival (e-VOA) secara daring. Surat Undangan Visa resmi diterbitkan otomatis setelah pembayaran registrasi lunas.'}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

/* ============================================================================
   09. CONTACT US & SECRETARIAT PAGE
   ============================================================================ */
export function ContactPage({ locale, dict, cms }: { locale: Locale; dict: Dictionary; cms: CmsContentState }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [humanVerified, setHumanVerified] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setResult(null);
    if (!humanVerified) {
      setResult({
        type: 'err',
        text: locale === 'en' ? 'Please complete the security verification before sending.' : 'Harap selesaikan verifikasi keamanan sebelum mengirim.',
      });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'contact',
          name,
          email,
          organization,
          subject,
          message,
          locale,
          humanChallengePassed: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not send inquiry');
      setResult({ type: 'ok', text: dict.contact.sendSuccess });
      setName('');
      setEmail('');
      setOrganization('');
      setSubject('');
      setMessage('');
      setHumanVerified(false);
    } catch (err) {
      setResult({ type: 'err', text: err instanceof Error ? err.message : 'Error' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <SubpageBanner eyebrow={dict.contact.eyebrow} title={dict.contact.title} subtitle={dict.contact.subtitle} />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-xl bg-[#0B1A2E] text-white p-7 space-y-5">
              <h2 className="font-display text-2xl font-bold text-white">{dict.contact.secretariatTitle}</h2>
              <p className="text-sm text-slate-300 leading-relaxed">{cms.secretariatNotice[locale]}</p>

              <dl className="space-y-3 text-sm border-t border-white/12 pt-4">
                <div>
                  <dt className="text-xs text-slate-400">{dict.contact.hoursLabel}</dt>
                  <dd className="text-white font-medium">Mon–Fri · 08:30–17:00 WITA (UTC+8)</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-400">Email</dt>
                  <dd className="text-[#E6BC63] font-mono text-xs">secretariat@appc2026.org · abstracts@appc2026.org</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-400">Hotline</dt>
                  <dd className="text-white font-mono text-xs">+62 361 773 000</dd>
                </div>
              </dl>

              <a
                href="https://wa.me/6281100002026"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md bg-[#C6932E] px-5 py-2.5 text-sm font-semibold text-[#071222] hover:bg-[#D9A744] transition-colors"
              >
                <span>{dict.contact.whatsappCta}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-7 sm:p-9 space-y-6">
            <h2 className="font-display text-2xl font-bold text-[#0B1A2E]">{dict.contact.formTitle}</h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">{dict.contact.nameLabel}</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-md border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">{dict.contact.emailLabel}</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-md border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">{dict.contact.orgLabel}</label>
                  <input
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    className="w-full rounded-md border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">{dict.contact.subjectLabel}</label>
                  <input
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full rounded-md border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">{dict.contact.messageLabel}</label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-md border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5 text-sm"
                />
              </div>

              <label className="flex items-start gap-3 rounded-lg border border-[#E2E8F0] bg-[#F7F9FC] p-4 text-xs text-[#475569] cursor-pointer">
                <input
                  type="checkbox"
                  checked={humanVerified}
                  onChange={(e) => setHumanVerified(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#0B1A2E]"
                />
                <span className="flex-1">{dict.contact.humanCheckLabel}</span>
                <ShieldCheck className="w-4 h-4 text-[#0B1A2E] shrink-0" />
              </label>

              {result && (
                <div
                  className={`rounded-lg p-4 text-sm ${
                    result.type === 'ok'
                      ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                      : 'bg-red-50 text-red-800 border border-red-200'
                  }`}
                >
                  {result.text}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="rounded-md bg-[#0B1A2E] px-7 py-3 text-sm font-semibold text-white hover:bg-[#132845] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? dict.common.loading : dict.common.submit}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
