import { Award, Lock, Printer } from 'lucide-react';
import { ScannableQrSvg } from './EditorialVisuals';
import type { Locale, RegistrationRecord } from '../shared/types';

interface CertificateCardProps {
  registration: RegistrationRecord;
  locale: Locale;
  onPrintCertificate: () => void;
  printFocused?: boolean;
}

export function CertificateCard({
  registration,
  locale,
  onPrintCertificate,
  printFocused = false,
}: CertificateCardProps) {
  const isId = locale === 'id';
  const isEligible = Boolean(registration.ticket?.checkedInAt || registration.certificateOverride);
  const fullName = `${registration.titlePrefix} ${registration.fullName}${
    registration.titleSuffix ? `, ${registration.titleSuffix}` : ''
  }`.trim();

  if (!isEligible) {
    return (
      <div className="rounded-[6px] border border-[#D8D4EB] bg-[#F7F7FD] p-5 flex items-start gap-3 no-print">
        <Lock className="w-5 h-5 text-[#302072] shrink-0 mt-0.5" />
        <div className="space-y-1 text-sm">
          <div className="font-semibold text-[#1B1550]">
            {isId ? 'Sertifikat Digital P2KB / CME (Terkunci)' : 'Digital P2KB / CME Certificate (Locked)'}
          </div>
          <p className="text-xs text-[#332E4D] leading-relaxed">
            {isId
              ? 'Sesuai ketentuan akreditasi P2KB IDAI, Sertifikat Digital resmi (24 SKP Kemenkes / CME) akan otomatis terbuka dan dapat diunduh segera setelah Anda melakukan pemindaian QR Check-in di lokasi BNDCC.'
              : 'Per IDAI P2KB accreditation policy, your official Digital Certificate (24 Accredited CME / SKP Credits) unlocks automatically immediately after QR Check-in at BNDCC.'}
          </p>
        </div>
      </div>
    );
  }

  const certNumber = registration.certificateNumber || `CERT-${registration.registrationNumber}`;
  const verifyUrl = `${window.location.origin}/api/certificates/verify/${certNumber}`;

  return (
    <div className={`space-y-4 ${printFocused ? '' : 'no-print'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B1550]">
          <Award className="w-4 h-4 text-[#D4B611]" />
          <span>
            {isId
              ? 'Sertifikat Digital P2KB / CME Terbuka (Kehadiran Terverifikasi)'
              : 'Digital P2KB / CME Certificate Unlocked (Attendance Verified)'}
          </span>
        </div>
        <button
          type="button"
          onClick={onPrintCertificate}
          className="inline-flex items-center gap-2 rounded-[5px] bg-[#FDE449] px-5 py-2.5 text-xs font-semibold text-[#120D3A] hover:bg-[#f5d828] transition-colors cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>{isId ? 'Cetak / Simpan PDF Sertifikat P2KB' : 'Print / Save P2KB Certificate PDF'}</span>
        </button>
      </div>

      {/* Official Ornamental P2KB Certificate */}
      <div className="eticket-print-card rounded-[8px] border-4 border-double border-[#1B1550] bg-white p-8 sm:p-12 space-y-6 relative overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#FDE449] pb-5">
          <div className="space-y-1">
            <div className="inline-block rounded-[3px] bg-[#1B1550] px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#FDE449]">
              IDAI · APPC 2026 · P2KB ACCREDITED
            </div>
            <h3 className="font-display text-3xl sm:text-4xl font-normal text-[#1B1550]">
              {isId ? 'Sertifikat Penghargaan & Kehadiran' : 'Certificate of Attendance & Credit'}
            </h3>
            <p className="text-xs font-medium text-[#332E4D]">
              19th Asia-Pacific Pediatric Congress · 14–17 October 2026 · Bali Nusa Dua Convention Center
            </p>
          </div>
          <div className="text-right space-y-0.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6291]">
              {isId ? 'No. Sertifikat' : 'Certificate No.'}
            </div>
            <div className="font-mono text-sm font-bold text-[#1B1550]">{certNumber}</div>
            <div className="text-[11px] font-mono text-emerald-700 font-semibold">24 SKP Kemenkes / CME</div>
          </div>
        </div>

        <div className="text-center py-4 space-y-3">
          <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#6B6291]">
            {isId ? 'Diberikan Kepada' : 'Proudly Presented To'}
          </p>
          <div className="font-display text-3xl sm:text-5xl font-normal text-[#1B1550] leading-tight">
            {fullName}
          </div>
          <p className="text-sm font-semibold text-[#332E4D]">
            {registration.institution} · {registration.countryName}
          </p>
          <p className="text-sm text-[#332E4D] max-w-2xl mx-auto leading-relaxed pt-2">
            {isId
              ? `Atas partisipasi aktif sebagai Peserta (${registration.categoryName.id}) dalam rangkaian kegiatan ilmiah 19th Asia-Pacific Pediatric Congress (APPC 2026) yang diselenggarakan oleh Ikatan Dokter Anak Indonesia (IDAI).`
              : `For active participation as a Delegate (${registration.categoryName.en}) in the scientific sessions of the 19th Asia-Pacific Pediatric Congress (APPC 2026), hosted by the Indonesian Pediatric Society (IDAI).`}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 print:grid-cols-12 gap-6 items-end pt-6 border-t border-[#E4E1F2]">
          <div className="sm:col-span-4 print:col-span-4 text-center space-y-1">
            <div className="font-display italic text-lg text-[#1B1550]">Prof. Dr. Hendra Prawira, Sp.A(K)</div>
            <div className="h-px bg-[#1B1550]/30 mx-6" />
            <div className="text-[11px] font-semibold text-[#332E4D]">Congress President · APPC 2026</div>
          </div>

          <div className="sm:col-span-4 print:col-span-4 text-center space-y-1">
            <div className="font-display italic text-lg text-[#1B1550]">Prof. Mei-Ling Tan, MD, PhD</div>
            <div className="h-px bg-[#1B1550]/30 mx-6" />
            <div className="text-[11px] font-semibold text-[#332E4D]">Chair, Scientific Committee</div>
          </div>

          <div className="sm:col-span-4 print:col-span-4 flex flex-col items-center sm:items-end print:items-end space-y-1.5">
            <div className="rounded-[5px] border border-[#D8D4EB] p-1.5 bg-white">
              <ScannableQrSvg value={verifyUrl} size={86} />
            </div>
            <div className="text-[10px] font-mono text-[#332E4D]">
              {isId ? 'Pindai QR untuk Verifikasi Keaslian' : 'Scan QR to Verify Authenticity'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
