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
            className="inline-flex items-center gap-2 rounded-md bg-[#FDE449] px-5 py-2.5 text-sm font-semibold text-[#120D3A] hover:bg-[#f5d828] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{dict.sponsorship.downloadProspectus}</span>
          </button>
        }
      />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 space-y-16">
        <section className="space-y-6">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1B1550]">{dict.sponsorship.tiersTitle}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {sponsorTiers.map((tier, idx) => {
              const highlight = idx === 0;
              return (
                <div
                  key={tier.id}
                  className={`rounded-[5px] border p-6 flex flex-col justify-between gap-6 ${
                    highlight ? 'bg-[#1B1550] border-[#1B1550] text-white' : 'bg-white border-[#D8D4EB] text-[#1B1550]'
                  }`}
                >
                  <div className="space-y-4">
                    <div className={`text-xs font-semibold uppercase tracking-wider ${highlight ? 'text-[#FDE449]' : 'text-[#302072]'}`}>
                      {tier.slots[locale]}
                    </div>
                    <h3 className={`font-display text-2xl font-bold ${highlight ? 'text-white' : 'text-[#1B1550]'}`}>{tier.name}</h3>
                    <div>
                      <div className="font-mono text-2xl font-semibold tabular-nums">{tier.priceUSD}</div>
                      <div className={`text-xs font-mono font-medium tabular-nums ${highlight ? 'text-[#C4BFE0]' : 'text-[#3B3654]'}`}>
                        {tier.priceIDR}
                      </div>
                    </div>
                    <ul
                      className={`space-y-2.5 text-[15px] pt-3 border-t ${
                        highlight ? 'border-white/15 text-[#E6E3F5]' : 'border-[#E4E1F2] text-[#332E4D]'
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
                    className={`w-full rounded-[5px] py-3 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      highlight
                        ? 'bg-[#FDE449] text-[#120D3A] hover:bg-[#f5d828]'
                        : 'border border-[#1B1550] text-[#1B1550] hover:bg-[#1B1550] hover:text-white'
                    }`}
                  >
                    {locale === 'en' ? `Select ${tier.name}` : `Pilih ${tier.name}`}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start border-t border-[#E4E1F2] pt-14">
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1B1550]">{dict.sponsorship.floorplanTitle}</h2>
              <p className="text-[15px] sm:text-base text-[#332E4D]">{dict.sponsorship.floorplanSubtitle}</p>
            </div>

            <div className="rounded-[5px] border border-[#D8D4EB] bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-[#332E4D]">
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-xs bg-[#E8F0F8] border border-[#3E2C8A]" />
                  {dict.sponsorship.available}
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-xs bg-[#FAF3E3] border border-[#FDE449]" />
                  {dict.sponsorship.reserved}
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-xs bg-[#E4E1F2] border border-[#94A3B8]" />
                  {dict.sponsorship.occupied}
                </span>
              </div>

              <svg viewBox="0 0 500 370" className="w-full h-auto rounded-[5px] bg-[#F7F7FD] border border-[#E4E1F2]">
                <text x="250" y="28" textAnchor="middle" fill="#332E4D" fontSize="11" fontWeight="600" fontFamily="Inter, sans-serif">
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
                        : '#E4E1F2';
                  const stroke = isSelected
                    ? '#1B1550'
                    : booth.status === 'Available'
                      ? '#3E2C8A'
                      : booth.status === 'Reserved'
                        ? '#D4B611'
                        : '#94A3B8';
                  return (
                    <g key={booth.id} onClick={() => setSelectedBooth(booth)} className="cursor-pointer">
                      <rect
                        x={booth.x}
                        y={booth.y}
                        width={booth.w}
                        height={booth.h}
                        rx="5"
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={isSelected ? 2.4 : 1.2}
                      />
                      <text
                        x={booth.x + booth.w / 2}
                        y={booth.y + booth.h / 2 - 4}
                        textAnchor="middle"
                        fill="#1B1550"
                        fontSize="12"
                        fontWeight="700"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {booth.code}
                      </text>
                      <text
                        x={booth.x + booth.w / 2}
                        y={booth.y + booth.h / 2 + 12}
                        textAnchor="middle"
                        fill="#332E4D"
                        fontSize="9.5"
                        fontWeight="500"
                        fontFamily="Inter, sans-serif"
                      >
                        {booth.dimensions}
                      </text>
                    </g>
                  );
                })}

                <text x="250" y="356" textAnchor="middle" fill="#332E4D" fontSize="10" fontWeight="600" fontFamily="Inter, sans-serif">
                  DELEGATE REGISTRATION FOYER &amp; COFFEE LOUNGE
                </text>
              </svg>

              <div className="rounded-[5px] bg-[#F7F7FD] border border-[#D8D4EB] p-4 flex flex-wrap items-center justify-between gap-4 text-sm">
                <div>
                  <div className="text-xs font-semibold text-[#3B3654]">{dict.sponsorship.selectedBooth}</div>
                  <div className="font-bold text-[#1B1550]">
                    Booth {selectedBooth.code} · {selectedBooth.tier} ({selectedBooth.dimensions})
                  </div>
                  {selectedBooth.exhibitorName && (
                    <div className="text-xs font-medium text-[#332E4D] mt-0.5">{selectedBooth.exhibitorName}</div>
                  )}
                </div>
                <div className="text-xs font-bold text-[#1B1550] bg-[#FDE449]/75 px-2.5 py-1 rounded-[3px]">
                  {selectedBooth.status === 'Available'
                    ? dict.sponsorship.available
                    : selectedBooth.status === 'Reserved'
                      ? dict.sponsorship.reserved
                      : dict.sponsorship.occupied}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[5px] border border-[#D8D4EB] bg-white p-6 sm:p-8 space-y-5">
            <h3 className="font-display text-2xl font-bold text-[#1B1550]">{dict.sponsorship.inquiryTitle}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">{dict.contact.nameLabel}</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
                />
              </div>
              <div>
                <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">{dict.contact.emailLabel}</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
                />
              </div>
              <div>
                <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">{dict.contact.orgLabel}</label>
                <input
                  required
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
                />
              </div>
              <div>
                <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">
                  {locale === 'en' ? 'Partnership Package' : 'Paket Kemitraan'}
                </label>
                <select
                  value={tierInterest}
                  onChange={(e) => setTierInterest(e.target.value)}
                  className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
                >
                  {sponsorTiers.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name} ({t.priceUSD})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">{dict.contact.messageLabel}</label>
                <textarea
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Booth ${selectedBooth.code} (${selectedBooth.dimensions})...`}
                  className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] placeholder:text-[#564F7A] focus:outline-2 focus:outline-[#302072]"
                />
              </div>
              <label className="flex items-start gap-2.5 rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] p-3.5 text-xs font-medium text-[#332E4D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={humanVerified}
                  onChange={(e) => setHumanVerified(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#302072]"
                />
                <span>{dict.contact.humanCheckLabel}</span>
              </label>

              {feedback && (
                <p className={`text-xs font-medium ${feedback.type === 'ok' ? 'text-emerald-700' : 'text-red-700'}`}>
                  {feedback.text}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-[5px] bg-[#1B1550] py-3.5 text-sm font-semibold text-white hover:bg-[#302072] disabled:opacity-60 cursor-pointer"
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
          <div className="lg:col-span-5 rounded-[5px] border border-[#D8D4EB] bg-white p-7 space-y-5">
            <div className="inline-flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-wider text-[#1B1550] bg-[#FDE449] px-2.5 py-1 rounded-[3px]">
              <MapPin className="w-3.5 h-3.5" />
              <span>{dict.venue.addressTitle}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1550]">Bali Nusa Dua Convention Center (BNDCC)</h2>
            <p className="text-[15px] text-[#332E4D] leading-relaxed">
              Kawasan Pariwisata Nusa Dua, Lot NW/1, Benoa, Kec. Kuta Selatan, Kabupaten Badung, Bali 80363, Indonesia.
            </p>
            <div className="border-t border-[#E4E1F2] pt-4 space-y-2.5 text-sm text-[#332E4D]">
              <p>
                <strong className="text-[#1B1550]">{locale === 'en' ? 'Distance from Airport:' : 'Jarak dari Bandara:'}</strong>{' '}
                12.5 km (25 min via Bali Mandara Toll Road)
              </p>
              <p>
                <strong className="text-[#1B1550]">{locale === 'en' ? 'Accessibility:' : 'Aksesibilitas:'}</strong>{' '}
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

        <section className="border-t border-[#E4E1F2] pt-14 space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1B1550]">{dict.venue.hotelsTitle}</h2>
            <p className="text-[15px] sm:text-base text-[#332E4D]">{dict.venue.hotelsSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {partnerHotels.map((hotel) => (
              <div key={hotel.id} className="rounded-[5px] border border-[#D8D4EB] bg-white p-6 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <p className="inline-block text-xs font-semibold text-[#1B1550] bg-[#FDE449]/75 px-2 py-0.5 rounded-[3px]">
                    {hotel.distance[locale]}
                  </p>
                  <h3 className="font-display text-2xl font-bold text-[#1B1550]">{hotel.name}</h3>
                  <p className="text-[15px] text-[#332E4D] leading-relaxed">{hotel.highlights[locale]}</p>
                </div>
                <div className="pt-4 border-t border-[#E4E1F2] flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="font-mono text-base font-bold text-[#1B1550] tabular-nums">{hotel.rateUSD}</div>
                    <div className="font-mono text-xs font-medium text-[#3B3654] tabular-nums">{hotel.rateIDR}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyPromo(hotel.promoCode)}
                    className="inline-flex items-center gap-2 rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2 text-xs font-semibold font-mono text-[#1B1550] hover:border-[#1B1550] cursor-pointer"
                  >
                    <span>
                      {dict.venue.promoLabel}: {hotel.promoCode}
                    </span>
                    {copiedCode === hotel.promoCode ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5 text-[#302072]" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-[#E4E1F2] pt-14">
          <div className="rounded-[5px] border border-[#D8D4EB] bg-white p-7 space-y-3">
            <h2 className="font-display text-2xl font-bold text-[#1B1550]">{dict.venue.travelTitle}</h2>
            <p className="text-[15px] sm:text-base text-[#332E4D] leading-relaxed">
              {locale === 'en'
                ? 'Official APPC 2026 airport welcome desks operate inside the International and Domestic Arrival Halls of I Gusti Ngurah Rai Airport (DPS) from 13–15 October, 07:00–23:00 WITA. Dedicated congress shuttles depart every 30 minutes directly to Nusa Dua partner hotels.'
                : 'Meja penyambutan resmi APPC 2026 beroperasi di Terminal Kedatangan Internasional & Domestik Bandara I Gusti Ngurah Rai (DPS) pada 13–15 Oktober, pukul 07.00–23.00 WITA. Shuttle resmi kongres berangkat setiap 30 menit langsung ke hotel mitra Nusa Dua.'}
            </p>
          </div>

          <div className="rounded-[5px] border border-[#D8D4EB] bg-white p-7 space-y-3">
            <h2 className="font-display text-2xl font-bold text-[#1B1550]">{dict.venue.visaTitle}</h2>
            <p className="text-[15px] sm:text-base text-[#332E4D] leading-relaxed">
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
            <div className="rounded-[5px] bg-[#1B1550] text-white p-7 space-y-5">
              <h2 className="font-display text-2xl font-bold text-white">{dict.contact.secretariatTitle}</h2>
              <p className="text-[15px] text-[#E6E3F5] leading-relaxed">{cms.secretariatNotice[locale]}</p>

              <dl className="space-y-3 text-sm border-t border-white/15 pt-4">
                <div>
                  <dt className="text-xs font-medium text-[#C4BFE0]">{dict.contact.hoursLabel}</dt>
                  <dd className="text-white font-semibold">Mon–Fri · 08:30–17:00 WITA (UTC+8)</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#C4BFE0]">Email</dt>
                  <dd className="text-[#FDE449] font-mono text-xs font-semibold">secretariat@appc2026.org · abstracts@appc2026.org</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#C4BFE0]">Hotline</dt>
                  <dd className="text-white font-mono text-xs font-semibold">+62 361 773 000</dd>
                </div>
              </dl>

              <a
                href="https://wa.me/6281100002026"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-[5px] bg-[#FDE449] px-5 py-2.5 text-sm font-semibold text-[#120D3A] hover:bg-[#f5d828] transition-colors"
              >
                <span>{dict.contact.whatsappCta}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-[5px] border border-[#D8D4EB] bg-white p-7 sm:p-9 space-y-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1550]">{dict.contact.formTitle}</h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">{dict.contact.nameLabel}</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
                  />
                </div>
                <div>
                  <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">{dict.contact.emailLabel}</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">{dict.contact.orgLabel}</label>
                  <input
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
                  />
                </div>
                <div>
                  <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">{dict.contact.subjectLabel}</label>
                  <input
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">{dict.contact.messageLabel}</label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
                />
              </div>

              <label className="flex items-start gap-3 rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] p-4 text-xs font-medium text-[#332E4D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={humanVerified}
                  onChange={(e) => setHumanVerified(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#302072]"
                />
                <span className="flex-1">{dict.contact.humanCheckLabel}</span>
                <ShieldCheck className="w-4 h-4 text-[#302072] shrink-0" />
              </label>

              {result && (
                <div
                  className={`rounded-[5px] p-4 text-sm font-medium ${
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
                className="rounded-[5px] bg-[#1B1550] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#302072] disabled:opacity-60 cursor-pointer"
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
