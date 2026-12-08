import { AlertCircle, CheckCircle2, CreditCard, Printer, RotateCcw, Search, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ScannableQrSvg } from '../components/EditorialVisuals';
import { CertificateCard } from '../components/CertificateCard';
import { SubpageBanner } from '../components/SubpageBanner';
import { countriesList } from '../data/conferenceData';
import type { Dictionary } from '../data/i18n';
import type {
  Currency,
  Locale,
  RegistrationRecord,
  TicketCategory,
  WorkshopOption,
} from '../shared/types';
import { formatDateTime, formatMoney } from '../utils/formatters';

interface RegistrationPageProps {
  locale: Locale;
  dict: Dictionary;
  categories: TicketCategory[];
  workshops: WorkshopOption[];
  preselectedCategoryId: string | null;
  preselectedCurrency: Currency | null;
  onRefreshBootstrap: () => void;
}

export function RegistrationPage({
  locale,
  dict,
  categories,
  workshops,
  preselectedCategoryId,
  preselectedCurrency,
  onRefreshBootstrap,
}: RegistrationPageProps) {
  const [mode, setMode] = useState<'new' | 'lookup'>('new');
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  const [titlePrefix, setTitlePrefix] = useState('Dr.');
  const [fullName, setFullName] = useState('');
  const [titleSuffix, setTitleSuffix] = useState('Sp.A');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState(locale === 'id' ? 'ID' : 'SG');
  const [institution, setInstitution] = useState('');
  const [preferredLocale, setPreferredLocale] = useState<Locale>(locale);
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [categoryId, setCategoryId] = useState<string>(preselectedCategoryId || categories[0]?.id || 'cat-intl');
  const [currency, setCurrency] = useState<Currency>(preselectedCurrency || (locale === 'id' ? 'IDR' : 'USD'));
  const [workshopIds, setWorkshopIds] = useState<string[]>([]);

  const [gateway, setGateway] = useState<'Xendit' | 'Stripe' | 'Midtrans'>(currency === 'IDR' ? 'Midtrans' : 'Stripe');
  const [paymentMethod, setPaymentMethod] = useState(
    currency === 'IDR' ? 'Virtual Account (BCA / Mandiri)' : 'International Card (Visa / Mastercard)',
  );
  const [gatewayConfig, setGatewayConfig] = useState<{
    midtransEnabled: boolean;
    midtransIsProduction: boolean;
    stripeEnabled: boolean;
  }>({ midtransEnabled: false, midtransIsProduction: false, stripeEnabled: false });

  const [activeReg, setActiveReg] = useState<RegistrationRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupResult, setLookupResult] = useState<RegistrationRecord | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [printTarget, setPrintTarget] = useState<'ticket' | 'certificate'>('ticket');

  function triggerPrint(target: 'ticket' | 'certificate') {
    setPrintTarget(target);
    window.setTimeout(() => window.print(), 80);
  }

  useEffect(() => {
    if (preselectedCategoryId) setCategoryId(preselectedCategoryId);
    if (preselectedCurrency) setCurrency(preselectedCurrency);
  }, [preselectedCategoryId, preselectedCurrency]);

  useEffect(() => {
    fetch('/api/payments/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setGatewayConfig(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (currency === 'IDR') {
      setGateway('Midtrans');
      setPaymentMethod('Virtual Account (BCA / Mandiri)');
    } else {
      setGateway('Stripe');
      setPaymentMethod('International Card (Visa / Mastercard)');
    }
  }, [currency]);

  const selectedCategory = categories.find((c) => c.id === categoryId) || categories[0];
  const basePrice = selectedCategory
    ? currency === 'USD'
      ? selectedCategory.isEarlyBirdActive
        ? selectedCategory.earlyBirdUSD
        : selectedCategory.regularUSD
      : selectedCategory.isEarlyBirdActive
        ? selectedCategory.earlyBirdIDR
        : selectedCategory.regularIDR
    : 0;

  const workshopTotal = workshops
    .filter((w) => workshopIds.includes(w.id))
    .reduce((sum, w) => sum + (currency === 'USD' ? w.priceUSD : w.priceIDR), 0);

  const estimatedTotal = basePrice + workshopTotal;

  function toggleWorkshop(id: string) {
    setWorkshopIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleLiveGatewayCheckout(reg: RegistrationRecord) {
    setErrorMsg(null);
    setBusy(true);
    try {
      const endpoint =
        reg.currency === 'IDR' ? '/api/payments/midtrans/create' : '/api/payments/stripe/create';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registrationNumber: reg.registrationNumber }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Could not initialize payment checkout session.');
      }
      const targetUrl = json.redirectUrl || json.url;
      if (!targetUrl) {
        throw new Error('Payment gateway did not return a checkout URL.');
      }
      window.location.href = targetUrl;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start live checkout');
      setBusy(false);
    }
  }

  function handleContinueStep2(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (fullName.trim().length < 3 || !email.includes('@') || !institution.trim() || !consentAccepted) {
      setErrorMsg(
        locale === 'en'
          ? 'Please complete all required delegate fields and accept the data privacy consent.'
          : 'Harap lengkapi seluruh kolom wajib delegasi dan setujui persetujuan privasi data.',
      );
      return;
    }
    setStep(2);
  }

  async function handleLockAndProceed() {
    setErrorMsg(null);
    setBusy(true);
    try {
      const countryObj = countriesList.find((c) => c.code === countryCode) || { code: 'ID', name: 'Indonesia' };
      const res = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titlePrefix,
          fullName,
          titleSuffix,
          email,
          phone,
          countryCode: countryObj.code,
          countryName: countryObj.name,
          institution,
          categoryId,
          workshopIds,
          currency,
          preferredLocale,
          consentAccepted: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Registration failed');
      setActiveReg(json.registration);
      onRefreshBootstrap();
      setStep(3);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create registration');
    } finally {
      setBusy(false);
    }
  }

  async function handlePaymentOutcome(targetReg: RegistrationRecord, outcome: 'PAID' | 'FAILED' | 'EXPIRED') {
    setErrorMsg(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/registrations/${encodeURIComponent(targetReg.registrationNumber)}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gateway,
          method: paymentMethod,
          outcome,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Payment update failed');
      setActiveReg(json.registration);
      setLookupResult(json.registration);
      if (json.registration.status === 'PAID') {
        setStep(4);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Payment error');
    } finally {
      setBusy(false);
    }
  }

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    setLookupError(null);
    setLookupResult(null);
    if (!lookupQuery.trim() || !lookupEmail.trim()) {
      setLookupError(
        locale === 'id'
          ? 'Masukkan Nomor Registrasi dan alamat Email yang terdaftar untuk keamanan data.'
          : 'Enter both your Registration Number and registered Email address for delegate privacy.',
      );
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/registrations/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registrationNumber: lookupQuery.trim(), email: lookupEmail.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Not found');
      setLookupResult(json.registration);
      setCurrency(json.registration.currency);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Record not found');
    } finally {
      setBusy(false);
    }
  }

  function renderETicketCard(reg: RegistrationRecord) {
    const ticketLocale = reg.preferredLocale;
    const isId = ticketLocale === 'id';
    const fullDisplayName = `${reg.titlePrefix} ${reg.fullName}${reg.titleSuffix ? `, ${reg.titleSuffix}` : ''}`.trim();

    return (
      <div className="space-y-8">
        <div className={`space-y-4 ${printTarget === 'certificate' ? 'no-print' : ''}`}>
          {/* Top Action Bar (hidden when printing) */}
          <div className="flex flex-wrap items-center justify-between gap-4 no-print">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              <span>{dict.registration.confirmedTitle}</span>
            </div>
            <button
              type="button"
              onClick={() => triggerPrint('ticket')}
              className="inline-flex items-center gap-2 rounded-[5px] bg-[#1B1550] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#302072] transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#FDE449]" />
              <span>{dict.registration.printTicket}</span>
            </button>
          </div>

        {/* Official Boarding-Pass E-Ticket Card (Fits cleanly on 1 A4 page) */}
        <div className="eticket-print-card rounded-[8px] border border-[#D8D4EB] bg-white overflow-hidden shadow-sm">
          {/* Dark Indigo Congress Header Band */}
          <div className="bg-[#1B1550] text-white px-6 py-5 sm:px-8 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <span className="inline-block rounded-[3px] bg-[#FDE449] px-2 py-0.5 font-sans text-[11px] font-bold uppercase tracking-wider text-[#120D3A]">
                  APPC 2026
                </span>
                <span className="text-xs font-medium text-[#E6E3F5]">
                  {isId ? 'E-Ticket Resmi Delegasi' : 'Official Delegate E-Ticket'}
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-[26px] font-normal text-white leading-tight">
                19th Asia-Pacific Pediatric Congress
              </h2>
              <p className="text-xs text-[#C4BFE0]">
                14–17 October 2026 · Bali Nusa Dua Convention Center (BNDCC), Indonesia
              </p>
            </div>

            <div className="text-left sm:text-right space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-[3px] bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>PAID · VERIFIED</span>
              </div>
              <div className="font-mono text-lg font-bold text-[#FDE449] tabular-nums">
                {reg.registrationNumber}
              </div>
            </div>
          </div>

          {/* 2-Column Ticket Body (Preserved side-by-side in Print!) */}
          <div className="grid grid-cols-1 md:grid-cols-12 print:grid-cols-12">
            {/* Left: Delegate & Pass Details */}
            <div className="md:col-span-8 print:col-span-8 p-6 sm:p-8 space-y-5">
              <div className="border-b border-[#E4E1F2] pb-4 space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6291]">
                  {isId ? 'Nama Delegasi (Pada Sertifikat)' : 'Delegate Name (On Certificate)'}
                </div>
                <div className="font-display text-2xl sm:text-3xl font-normal text-[#1B1550] leading-snug">
                  {fullDisplayName}
                </div>
                <div className="text-sm font-medium text-[#332E4D]">
                  {reg.institution} · {reg.countryName}
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6291]">
                    {isId ? 'Kategori Delegasi' : 'Delegate Category'}
                  </dt>
                  <dd className="font-semibold text-[#1B1550] mt-0.5">{reg.categoryName[ticketLocale]}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6291]">
                    {isId ? 'Total Lunas' : 'Total Paid'}
                  </dt>
                  <dd className="font-mono text-base font-bold text-[#1B1550] tabular-nums mt-0.5">
                    {formatMoney(reg.totalAmount, reg.currency, ticketLocale)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6291]">Email</dt>
                  <dd className="text-[#332E4D] font-medium mt-0.5 break-all">{reg.email}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6291]">
                    {isId ? 'Tanggal Terbit' : 'Issued At'}
                  </dt>
                  <dd className="text-[#332E4D] font-mono text-xs mt-1">
                    {reg.ticket ? formatDateTime(reg.ticket.issuedAt, ticketLocale) : '—'}
                  </dd>
                </div>
              </dl>

              {reg.ticket && (
                <div className="rounded-[5px] bg-[#F7F7FD] border border-[#D8D4EB] px-4 py-3 space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1B1550]">
                    {isId ? 'Token QR Kriptografis (HMAC-SHA256)' : 'Cryptographic QR Token (HMAC-SHA256)'}
                  </div>
                  <div className="font-mono text-[11px] break-all text-[#332E4D]">{reg.ticket.qrPayload}</div>
                </div>
              )}
            </div>

            {/* Right: Perforated QR Stub */}
            <div className="md:col-span-4 print:col-span-4 border-t md:border-t-0 md:border-l print:border-t-0 print:border-l border-dashed border-[#C7C2DC] bg-[#F7F7FD] p-6 flex flex-col items-center justify-center text-center space-y-3">
              <div className="rounded-[6px] bg-white p-2.5 border border-[#D8D4EB]">
                {reg.ticket && <ScannableQrSvg value={reg.ticket.qrPayload} size={168} />}
              </div>
              <div className="space-y-0.5">
                {reg.ticket && (
                  <div className="font-mono text-xs font-bold text-[#1B1550]">{reg.ticket.id}</div>
                )}
                <div className="text-[11px] font-medium text-[#332E4D]">
                  {isId ? 'Pindai di Meja Check-in BNDCC' : 'Scan at BNDCC Check-in Desk'}
                </div>
              </div>
            </div>
          </div>

          {/* Official Footer Strip */}
          <div className="border-t border-[#E4E1F2] bg-[#FAF9FE] px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#332E4D]">
            <span>
              {isId
                ? 'Tunjukkan E-Ticket ini (digital atau cetak) beserta kartu identitas saat check-in.'
                : 'Present this E-Ticket (digital or printed) with a valid ID at the registration desk.'}
            </span>
            <span className="font-mono font-semibold text-[#1B1550]">secretariat@appc2026.org</span>
          </div>
        </div>
        </div>

        {/* P2KB Digital Certificate (Unlocked automatically upon check-in or Super Admin override) */}
        <CertificateCard
          registration={reg}
          locale={ticketLocale}
          onPrintCertificate={() => triggerPrint('certificate')}
          printFocused={printTarget === 'certificate'}
        />
      </div>
    );
  }

  return (
    <div>
      <SubpageBanner
        eyebrow={dict.registration.eyebrow}
        title={dict.registration.title}
        subtitle={dict.registration.subtitle}
      />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 lg:py-16 print:p-0 print:max-w-none space-y-10 print:space-y-0">
        {/* Primary Mode Switch */}
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E4E1F2]/60 border border-[#E4E1F2] no-print">
          <button
            type="button"
            onClick={() => setMode('new')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              mode === 'new' ? 'bg-white text-[#302072] shadow-xs' : 'text-[#6B6291] hover:text-[#302072]'
            }`}
          >
            {dict.registration.tabNew}
          </button>
          <button
            type="button"
            onClick={() => setMode('lookup')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              mode === 'lookup' ? 'bg-white text-[#302072] shadow-xs' : 'text-[#6B6291] hover:text-[#302072]'
            }`}
          >
            {dict.registration.tabLookup}
          </button>
        </div>

        {mode === 'lookup' ? (
          <div className="space-y-8">
            <div className="rounded-xl border border-[#E4E1F2] bg-white p-6 sm:p-8 max-w-2xl space-y-4 no-print">
              <h2 className="font-display text-2xl font-bold text-[#302072]">{dict.registration.lookupTitle}</h2>
              <p className="text-sm text-[#6B6291]">{dict.registration.lookupHint}</p>
              <form onSubmit={handleLookup} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-5 relative">
                  <Search className="w-4 h-4 text-[#302072] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    value={lookupQuery}
                    onChange={(e) => setLookupQuery(e.target.value)}
                    placeholder={locale === 'id' ? 'No. Registrasi (mis. APPC-2026-1001)' : 'Registration No. (e.g. APPC-2026-1001)'}
                    className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] pl-10 pr-4 py-2.5 text-sm font-medium text-[#1B1550]"
                  />
                </div>
                <div className="sm:col-span-5">
                  <input
                    type="email"
                    required
                    value={lookupEmail}
                    onChange={(e) => setLookupEmail(e.target.value)}
                    placeholder={locale === 'id' ? 'Email terdaftar (wajib verifikasi)' : 'Registered email (required)'}
                    className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="sm:col-span-2 rounded-[5px] bg-[#1B1550] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#302072] cursor-pointer whitespace-nowrap shrink-0"
                >
                  {dict.registration.lookupBtn}
                </button>
              </form>
              <div className="flex flex-wrap gap-3 text-xs text-[#6B6291]">
                <span>{locale === 'en' ? 'Quick test:' : 'Uji cepat:'}</span>
                <button
                  type="button"
                  onClick={() => {
                    setLookupQuery('APPC-2026-1001');
                    setLookupEmail('rina.kusuma@rscm.ac.id');
                  }}
                  className="font-mono underline hover:text-[#302072] cursor-pointer"
                >
                  APPC-2026-1001 (PAID)
                </button>
              </div>
              {lookupError && <p className="text-xs text-red-700">{lookupError}</p>}
            </div>

            {lookupResult && (
              <div className="space-y-6">
                {lookupResult.status === 'PAID' ? (
                  renderETicketCard(lookupResult)
                ) : (
                  <div className="rounded-xl border border-[#E4E1F2] bg-white p-6 sm:p-8 space-y-6 max-w-3xl">
                    <div className="rounded-lg bg-[#FAF3E3] border border-[#FDE449]/40 p-4 flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-[#302072] shrink-0 mt-0.5" />
                      <div className="space-y-1 text-sm">
                        <div className="font-semibold text-[#302072]">{dict.registration.pendingAlertTitle}</div>
                        <p className="text-[#6B6291]">{dict.registration.pendingAlertBody}</p>
                      </div>
                    </div>

                    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm border-b border-[#E4E1F2] pb-5">
                      <div>
                        <dt className="text-xs text-[#6B6291]">Reg No.</dt>
                        <dd className="font-mono font-semibold text-[#302072]">{lookupResult.registrationNumber}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#6B6291]">Delegate</dt>
                        <dd className="font-semibold text-[#302072]">
                          {lookupResult.titlePrefix} {lookupResult.fullName}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#6B6291]">{dict.registration.totalDue}</dt>
                        <dd className="font-mono font-semibold text-[#302072] tabular-nums">
                          {formatMoney(lookupResult.totalAmount, lookupResult.currency, locale)}
                        </dd>
                      </div>
                    </dl>

                    <div className="space-y-3">
                      <label className="block text-xs font-medium text-[#6B6291]">{dict.registration.paymentMethod}</label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                      >
                        <option value="Virtual Account (BCA / Mandiri)">Virtual Account (BCA / Mandiri)</option>
                        <option value="QRIS Instant Payment">QRIS Instant Payment</option>
                        <option value="International Card (Visa / Mastercard)">International Card (Visa / Mastercard)</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handlePaymentOutcome(lookupResult, 'PAID')}
                      className="inline-flex items-center gap-2 rounded-md bg-[#FDE449] px-6 py-3 text-sm font-semibold text-[#120D3A] hover:bg-[#f5d828] cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>{dict.registration.retryPaymentBtn}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            <ol className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-y border-[#E4E1F2] py-4 no-print">
              {[
                { n: 1, label: dict.registration.step1 },
                { n: 2, label: dict.registration.step2 },
                { n: 3, label: dict.registration.step3 },
                { n: 4, label: dict.registration.step4 },
              ].map((s) => (
                <li
                  key={s.n}
                  className={`flex items-center gap-2.5 text-xs ${
                    step === s.n ? 'text-[#302072] font-bold' : step > s.n ? 'text-[#302072] font-semibold' : 'text-[#6B6291]'
                  }`}
                >
                  <span className="font-mono tabular-nums">0{s.n}.</span>
                  <span>{s.label}</span>
                </li>
              ))}
            </ol>

            {step === 4 && activeReg ? (
              renderETicketCard(activeReg)
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-8 rounded-xl border border-[#E4E1F2] bg-white p-6 sm:p-8">
                  {step === 1 && (
                    <form onSubmit={handleContinueStep2} className="space-y-5">
                      <h2 className="font-display text-2xl font-bold text-[#302072]">
                        {dict.registration.personalHeading}
                      </h2>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                        <div className="sm:col-span-3">
                          <label className="block text-xs font-medium text-[#6B6291] mb-1">
                            {dict.registration.titlePrefix}
                          </label>
                          <select
                            value={titlePrefix}
                            onChange={(e) => setTitlePrefix(e.target.value)}
                            className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3 py-2.5 text-sm"
                          >
                            <option value="Dr.">Dr.</option>
                            <option value="Prof.">Prof.</option>
                            <option value="Prof. Dr.">Prof. Dr.</option>
                            <option value="Mr.">Mr.</option>
                            <option value="Ms.">Ms.</option>
                          </select>
                        </div>
                        <div className="sm:col-span-6">
                          <label className="block text-xs font-medium text-[#6B6291] mb-1">
                            {dict.registration.fullName} *
                          </label>
                          <input
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="e.g. Ratna Sari Dewi"
                            className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-xs font-medium text-[#6B6291] mb-1">
                            {dict.registration.titleSuffix}
                          </label>
                          <input
                            value={titleSuffix}
                            onChange={(e) => setTitleSuffix(e.target.value)}
                            placeholder="Sp.A(K) / MD"
                            className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                          />
                        </div>
                      </div>
                      <p className="text-xs text-[#6B6291] -mt-2">{dict.registration.certificateNote}</p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-[#6B6291] mb-1">
                            {dict.registration.email} *
                          </label>
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#6B6291] mb-1">
                            {dict.registration.phone} *
                          </label>
                          <input
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+62 812 ..."
                            className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-[#6B6291] mb-1">
                            {dict.registration.country} *
                          </label>
                          <select
                            value={countryCode}
                            onChange={(e) => setCountryCode(e.target.value)}
                            className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                          >
                            {countriesList.map((c) => (
                              <option key={c.code} value={c.code}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#6B6291] mb-1">
                            {dict.registration.preferredLocale}
                          </label>
                          <select
                            value={preferredLocale}
                            onChange={(e) => setPreferredLocale(e.target.value as Locale)}
                            className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                          >
                            <option value="en">English (EN)</option>
                            <option value="id">Bahasa Indonesia (ID)</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#6B6291] mb-1">
                          {dict.registration.institution} *
                        </label>
                        <input
                          required
                          value={institution}
                          onChange={(e) => setInstitution(e.target.value)}
                          placeholder={locale === 'en' ? 'Hospital or University Name' : 'Nama Rumah Sakit atau Universitas'}
                          className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                        />
                      </div>

                      <label className="flex items-start gap-3 rounded-lg border border-[#E4E1F2] bg-[#F7F7FD] p-4 text-xs text-[#6B6291] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={consentAccepted}
                          onChange={(e) => setConsentAccepted(e.target.checked)}
                          className="mt-0.5 w-4 h-4 accent-[#302072]"
                        />
                        <span>{dict.registration.consentText}</span>
                      </label>

                      {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}

                      <button
                        type="submit"
                        className="rounded-md bg-[#302072] px-7 py-3 text-sm font-semibold text-white hover:bg-[#1B1550] cursor-pointer"
                      >
                        {dict.registration.continueStep2}
                      </button>
                    </form>
                  )}

                  {step === 2 && (
                    <div className="space-y-7">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <h2 className="font-display text-2xl font-bold text-[#302072]">
                          {dict.registration.categoryHeading}
                        </h2>
                        <div className="inline-flex items-center gap-1 p-1 rounded-md bg-[#F7F7FD] border border-[#E4E1F2]">
                          <button
                            type="button"
                            onClick={() => setCurrency('USD')}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-sm cursor-pointer ${
                              currency === 'USD' ? 'bg-[#302072] text-white' : 'text-[#6B6291]'
                            }`}
                          >
                            USD ($)
                          </button>
                          <button
                            type="button"
                            onClick={() => setCurrency('IDR')}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-sm cursor-pointer ${
                              currency === 'IDR' ? 'bg-[#302072] text-white' : 'text-[#6B6291]'
                            }`}
                          >
                            IDR (Rp)
                          </button>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {categories.map((cat) => {
                          const selected = categoryId === cat.id;
                          const price =
                            currency === 'USD'
                              ? cat.isEarlyBirdActive
                                ? cat.earlyBirdUSD
                                : cat.regularUSD
                              : cat.isEarlyBirdActive
                                ? cat.earlyBirdIDR
                                : cat.regularIDR;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => setCategoryId(cat.id)}
                              className={`w-full text-left rounded-lg border p-4 sm:p-5 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                                selected
                                  ? 'border-[#302072] bg-[#F7F7FD]'
                                  : 'border-[#E4E1F2] bg-white hover:border-[#94A3B8]'
                              }`}
                            >
                              <div className="space-y-1">
                                <div className="text-xs font-mono text-[#6B6291]">
                                  {cat.code} · {Math.max(0, cat.quota - cat.registeredCount)} {dict.common.seatsRemaining}
                                </div>
                                <div className="font-semibold text-[#302072]">{cat.name[locale]}</div>
                                <div className="text-xs text-[#6B6291]">{cat.description[locale]}</div>
                              </div>
                              <div className="font-mono text-lg font-semibold text-[#302072] tabular-nums shrink-0">
                                {formatMoney(price, currency, locale)}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="space-y-3 border-t border-[#E4E1F2] pt-6">
                        <h3 className="font-display text-xl font-bold text-[#302072]">
                          {dict.registration.workshopsHeading}
                        </h3>
                        {workshops.map((ws) => {
                          const checked = workshopIds.includes(ws.id);
                          const price = currency === 'USD' ? ws.priceUSD : ws.priceIDR;
                          return (
                            <label
                              key={ws.id}
                              className={`rounded-lg border p-4 flex items-start justify-between gap-4 cursor-pointer ${
                                checked ? 'border-[#302072] bg-[#F7F7FD]' : 'border-[#E4E1F2] bg-white'
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleWorkshop(ws.id)}
                                  className="mt-1 w-4 h-4 accent-[#302072]"
                                />
                                <div>
                                  <div className="text-sm font-semibold text-[#302072]">{ws.title[locale]}</div>
                                  <div className="text-xs text-[#6B6291] mt-0.5">
                                    {ws.dateLabel[locale]} · {ws.quota - ws.enrolledCount} {dict.common.seatsRemaining}
                                  </div>
                                </div>
                              </div>
                              <span className="font-mono text-sm font-semibold text-[#302072] tabular-nums shrink-0">
                                +{formatMoney(price, currency, locale)}
                              </span>
                            </label>
                          );
                        })}
                      </div>

                      {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}

                      <div className="flex flex-wrap items-center gap-4 pt-2">
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="rounded-md border border-[#E4E1F2] px-5 py-2.5 text-sm text-[#6B6291] hover:text-[#302072] cursor-pointer"
                        >
                          {dict.registration.back}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleLockAndProceed}
                          className="rounded-md bg-[#FDE449] px-7 py-3 text-sm font-semibold text-[#120D3A] hover:bg-[#f5d828] disabled:opacity-60 cursor-pointer"
                        >
                          {busy ? dict.common.loading : dict.registration.proceedPayment}
                        </button>
                      </div>
                    </div>
                  )}

                  {step === 3 && activeReg && (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between border-b border-[#E4E1F2] pb-4">
                        <div>
                          <p className="text-xs font-mono text-[#6B6291]">{activeReg.registrationNumber}</p>
                          <h2 className="font-display text-2xl font-bold text-[#302072]">
                            {dict.registration.paymentHeading}
                          </h2>
                        </div>
                        <ShieldCheck className="w-5 h-5 text-[#302072]" />
                      </div>

                      {activeReg.payments.length > 0 && activeReg.status === 'PENDING_PAYMENT' && (
                        <div className="rounded-lg bg-[#FAF3E3] border border-[#FDE449]/40 p-4 flex items-start gap-3">
                          <AlertCircle className="w-5 h-5 text-[#302072] shrink-0 mt-0.5" />
                          <div className="space-y-1 text-sm">
                            <div className="font-semibold text-[#302072]">{dict.registration.pendingAlertTitle}</div>
                            <p className="text-[#6B6291]">{dict.registration.pendingAlertBody}</p>
                            <p className="text-xs font-mono text-[#6B6291]">
                              Last attempt: {activeReg.payments[0].status} · Ref {activeReg.payments[0].externalRef}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-[#6B6291] mb-1">Gateway</label>
                          <select
                            value={gateway}
                            onChange={(e) => setGateway(e.target.value as 'Xendit' | 'Stripe' | 'Midtrans')}
                            className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                          >
                            <option value="Xendit">Xendit (Indonesia / ASEAN)</option>
                            <option value="Midtrans">Midtrans (IDR VA / QRIS)</option>
                            <option value="Stripe">Stripe (International USD Card)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#6B6291] mb-1">
                            {dict.registration.paymentMethod}
                          </label>
                          <select
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value)}
                            className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                          >
                            <option value="Virtual Account (BCA / Mandiri)">Virtual Account (BCA / Mandiri)</option>
                            <option value="QRIS Instant Payment">QRIS Instant Payment</option>
                            <option value="International Card (Visa / Mastercard)">
                              International Card (Visa / Mastercard)
                            </option>
                          </select>
                        </div>
                      </div>

                      <p className="text-xs text-[#6B6291] leading-relaxed rounded-lg bg-[#F7F7FD] p-4 border border-[#E4E1F2]">
                        {dict.registration.sandboxHint}
                      </p>

                      {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}

                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        {((activeReg.currency === 'IDR' && gateway === 'Midtrans' && gatewayConfig.midtransEnabled) ||
                          (activeReg.currency === 'USD' && gateway === 'Stripe' && gatewayConfig.stripeEnabled)) && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleLiveGatewayCheckout(activeReg)}
                            className="inline-flex items-center gap-2 rounded-[5px] bg-[#1B1550] px-6 py-3 text-sm font-semibold text-white hover:bg-[#302072] disabled:opacity-60 cursor-pointer"
                          >
                            <CreditCard className="w-4 h-4 text-[#FDE449]" />
                            <span>
                              {activeReg.currency === 'IDR'
                                ? locale === 'id'
                                  ? 'Bayar via Midtrans (Resmi)'
                                  : 'Pay via Midtrans (Live)'
                                : locale === 'id'
                                  ? 'Bayar via Stripe (Resmi)'
                                  : 'Pay via Stripe (Live)'}
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handlePaymentOutcome(activeReg, 'PAID')}
                          className="inline-flex items-center gap-2 rounded-md bg-[#FDE449] px-6 py-3 text-sm font-semibold text-[#120D3A] hover:bg-[#f5d828] disabled:opacity-60 cursor-pointer"
                        >
                          <CreditCard className="w-4 h-4" />
                          <span>{dict.registration.payNowSuccess}</span>
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handlePaymentOutcome(activeReg, 'EXPIRED')}
                          className="rounded-md border border-[#E4E1F2] px-4 py-2.5 text-xs font-medium text-[#6B6291] hover:text-[#302072] cursor-pointer"
                        >
                          {dict.registration.simulateExpired}
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handlePaymentOutcome(activeReg, 'FAILED')}
                          className="rounded-md border border-[#E4E1F2] px-4 py-2.5 text-xs font-medium text-[#6B6291] hover:text-[#302072] cursor-pointer"
                        >
                          {dict.registration.simulateFailed}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Order Summary Sidebar */}
                <aside className="lg:col-span-4 rounded-xl bg-[#302072] text-white p-6 space-y-5">
                  <h3 className="font-display text-xl font-bold text-white">{dict.registration.summaryTitle}</h3>
                  <div className="space-y-3 text-sm border-b border-white/12 pb-4">
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-slate-300">{selectedCategory?.name[locale]}</span>
                      <span className="font-mono text-white tabular-nums shrink-0">
                        {formatMoney(basePrice, currency, locale)}
                      </span>
                    </div>
                    {workshops
                      .filter((w) => workshopIds.includes(w.id))
                      .map((ws) => (
                        <div key={ws.id} className="flex items-start justify-between gap-3 text-xs">
                          <span className="text-slate-300">{ws.title[locale]}</span>
                          <span className="font-mono text-[#FDE449] tabular-nums shrink-0">
                            +{formatMoney(currency === 'USD' ? ws.priceUSD : ws.priceIDR, currency, locale)}
                          </span>
                        </div>
                      ))}
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-medium text-slate-300">{dict.registration.totalDue}</span>
                    <span className="font-mono text-2xl font-semibold text-[#FDE449] tabular-nums">
                      {formatMoney(
                        activeReg ? activeReg.totalAmount : estimatedTotal,
                        activeReg ? activeReg.currency : currency,
                        locale,
                      )}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {locale === 'en'
                      ? 'PCI-DSS SAQ-A compliant hosted checkout. Card details are tokenized directly by the payment gateway and never stored on congress servers.'
                      : 'Pembayaran aman sesuai standar PCI-DSS SAQ-A. Data kartu diproses langsung oleh payment gateway dan tidak pernah disimpan di server kongres.'}
                  </p>
                </aside>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
