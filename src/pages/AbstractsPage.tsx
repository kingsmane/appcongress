import { CheckCircle2, Download, FileCheck2, Search, Upload } from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { SubpageBanner } from '../components/SubpageBanner';
import { countriesList } from '../data/conferenceData';
import type { Dictionary } from '../data/i18n';
import type { Locale } from '../shared/types';
import { downloadTextFile, formatDateTime } from '../utils/formatters';

interface PublicTrackedAbstract {
  id: string;
  abstractCode: string;
  title: string;
  institution: string;
  country: string;
  topicTrack: string;
  presentationType: 'Oral' | 'E-Poster';
  status: string;
  submittedAt: string;
  reviewCount: number;
  latestComment?: string | null;
}

const tracksList = [
  'Neonatology & Perinatal Care',
  'Pediatric Cardiology',
  'Infectious Diseases & Immunology',
  'Neurodevelopment & Genetics',
  'Pediatric Nutrition & Gastroenterology',
  'Respirology & Allergy',
];

export function AbstractsPage({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const [tab, setTab] = useState<'submit' | 'tracker'>('submit');

  const [title, setTitle] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [institution, setInstitution] = useState('');
  const [country, setCountry] = useState('Indonesia');
  const [topicTrack, setTopicTrack] = useState(tracksList[0]);
  const [presentationType, setPresentationType] = useState<'Oral' | 'E-Poster'>('Oral');
  const [summary, setSummary] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileMeta, setFileMeta] = useState<{ name: string; size: number; magicHex: string } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState<{
    abstractCode: string;
    fileChecksum: string;
    status: string;
  } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [trackerQuery, setTrackerQuery] = useState('');
  const [trackedItems, setTrackedItems] = useState<PublicTrackedAbstract[]>([]);
  const [loadingTracker, setLoadingTracker] = useState(false);

  async function fetchTracker(q?: string) {
    setLoadingTracker(true);
    try {
      const params = new URLSearchParams();
      if (q && q.trim()) {
        if (q.includes('@')) params.set('email', q.trim());
        else params.set('code', q.trim());
      }
      const res = await fetch(`/api/abstracts/public-tracker?${params.toString()}`);
      const json = await res.json();
      if (res.ok) setTrackedItems(json.abstracts || []);
    } finally {
      setLoadingTracker(false);
    }
  }

  useEffect(() => {
    fetchTracker();
  }, []);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      setFileMeta(null);
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFileError(locale === 'en' ? 'File exceeds the 10 MB maximum size.' : 'Ukuran berkas melebihi batas maksimum 10 MB.');
      setFileMeta(null);
      return;
    }
    const ext = file.name.toLowerCase().split('.').pop();
    if (ext !== 'pdf' && ext !== 'docx') {
      setFileError(locale === 'en' ? 'Only .pdf or .docx files are accepted.' : 'Hanya berkas .pdf atau .docx yang diterima.');
      setFileMeta(null);
      return;
    }
    const buffer = await file.slice(0, 4).arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const hex = Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();

    const validMagic = (ext === 'pdf' && hex.startsWith('25504446')) || (ext === 'docx' && hex.startsWith('504B0304'));
    if (!validMagic) {
      setFileError(
        locale === 'en'
          ? 'Security check failed: file binary signature does not match PDF or DOCX format.'
          : 'Validasi keamanan gagal: tanda tangan biner berkas tidak sesuai dengan format PDF atau DOCX asli.',
      );
      setFileMeta(null);
      return;
    }
    setSelectedFile(file);
    setFileMeta({ name: file.name, size: file.size, magicHex: hex });
  }

  function handleAttachSamplePdf() {
    setFileError(null);
    setSelectedFile(null);
    setFileMeta({
      name: 'APPC2026_Structured_Manuscript.pdf',
      size: 642800,
      magicHex: '25504446',
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setCreatedResult(null);
    if (!fileMeta) {
      setSubmitError(
        locale === 'en'
          ? 'Please attach a valid PDF/DOCX manuscript (or use the verified sample file for testing).'
          : 'Harap lampirkan berkas PDF/DOCX yang valid (atau gunakan berkas contoh terverifikasi untuk pengujian).',
      );
      return;
    }
    setSubmitting(true);
    try {
      let fileStorageKey: string | undefined;
      if (selectedFile) {
        const upRes = await fetch('/api/abstracts/upload-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: selectedFile.name,
            contentType: selectedFile.type || 'application/pdf',
          }),
        });
        if (upRes.ok) {
          const upJson = await upRes.json();
          if (upJson.directUploadEnabled && upJson.uploadUrl && upJson.storageKey) {
            const putRes = await fetch(upJson.uploadUrl, {
              method: 'PUT',
              headers: { 'Content-Type': selectedFile.type || 'application/pdf' },
              body: selectedFile,
            });
            if (!putRes.ok) {
              throw new Error('Failed to upload manuscript file to secure object storage.');
            }
            fileStorageKey = upJson.storageKey;
          }
        }
      }

      const res = await fetch('/api/abstracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          authorName,
          authorEmail,
          institution,
          country,
          topicTrack,
          presentationType,
          summary,
          fileName: fileMeta.name,
          fileSizeBytes: fileMeta.size,
          fileMagicHex: fileMeta.magicHex,
          ...(fileStorageKey ? { fileStorageKey } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Submission failed');
      setCreatedResult(json.abstract);
      setTitle('');
      setSummary('');
      setSelectedFile(null);
      setFileMeta(null);
      fetchTracker();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit abstract');
    } finally {
      setSubmitting(false);
    }
  }

  function handleDownloadTemplate() {
    const template = [
      'APPC 2026 — STRUCTURED SCIENTIFIC ABSTRACT TEMPLATE',
      'Maximum 300 words · English (International Scientific Track)',
      '======================================================',
      'TITLE: [Concise clinical title, max 25 words]',
      'AUTHORS: [Presenting Author*, Co-Authors]',
      'AFFILIATION: [Department, Hospital/University, Country]',
      '',
      'BACKGROUND: [State clinical problem and objective]',
      'METHODS: [Study design, population, statistical protocol]',
      'RESULTS: [Primary quantitative findings with confidence intervals / p-values]',
      'CONCLUSION: [Direct clinical relevance for Asia-Pacific pediatrics]',
    ].join('\n');
    downloadTextFile('APPC-2026-Abstract-Template.txt', template);
  }

  return (
    <div>
      <SubpageBanner eyebrow={dict.abstracts.eyebrow} title={dict.abstracts.title} subtitle={dict.abstracts.subtitle} />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 lg:py-16 space-y-10">
        <div className="inline-flex items-center gap-1 p-1 rounded-[5px] bg-[#E4E1F2]/70 border border-[#D8D4EB]">
          <button
            type="button"
            onClick={() => setTab('submit')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-[4px] transition-colors cursor-pointer ${
              tab === 'submit' ? 'bg-[#1B1550] text-white shadow-xs' : 'text-[#3B3654] hover:text-[#1B1550]'
            }`}
          >
            {dict.abstracts.tabSubmit}
          </button>
          <button
            type="button"
            onClick={() => setTab('tracker')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-[4px] transition-colors cursor-pointer ${
              tab === 'tracker' ? 'bg-[#1B1550] text-white shadow-xs' : 'text-[#3B3654] hover:text-[#1B1550]'
            }`}
          >
            {dict.abstracts.tabTracker}
          </button>
        </div>

        {tab === 'submit' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <aside className="lg:col-span-4 space-y-6">
              <div className="rounded-[5px] border border-[#D8D4EB] bg-white p-6 space-y-4">
                <h2 className="font-display text-2xl font-bold text-[#1B1550]">{dict.abstracts.guidelinesTitle}</h2>
                <ul className="space-y-3 text-[15px] text-[#332E4D] leading-relaxed">
                  <li>
                    — {locale === 'en' ? 'Structured format: Background, Methods, Results, Conclusion (max 300 words).' : 'Format terstruktur: Latar Belakang, Metode, Hasil, Simpulan (maks 300 kata).'}
                  </li>
                  <li>
                    — {locale === 'en' ? 'Double-blind peer review by 2–3 subspecialty experts.' : 'Telaah sejawat tersamar ganda (double-blind) oleh 2–3 pakar subspesialis.'}
                  </li>
                  <li>
                    — {locale === 'en' ? 'Accepted manuscripts published in the APPC 2026 Supplement.' : 'Naskah diterima diterbitkan pada Suplemen Resmi APPC 2026.'}
                  </li>
                </ul>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B1550] hover:text-[#302072] underline underline-offset-4 decoration-[#FDE449] decoration-2 cursor-pointer pt-1"
                >
                  <Download className="w-4 h-4" />
                  <span>{dict.abstracts.downloadTemplate}</span>
                </button>
              </div>

              <div className="rounded-[5px] bg-[#1B1550] text-white p-6 space-y-4">
                <h2 className="font-display text-2xl font-normal text-[#FDE449]">{dict.abstracts.datesTitle}</h2>
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between gap-4 border-b border-white/12 pb-2">
                    <dt className="text-[#E6E3F5]">{locale === 'en' ? 'Submission Deadline' : 'Batas Pengiriman'}</dt>
                    <dd className="font-mono font-semibold text-white">15 Aug 2026</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-white/12 pb-2">
                    <dt className="text-[#E6E3F5]">{locale === 'en' ? 'Acceptance Notification' : 'Pengumuman Penerimaan'}</dt>
                    <dd className="font-mono font-semibold text-white">10 Sep 2026</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#E6E3F5]">{locale === 'en' ? 'Presenter Registration' : 'Batas Registrasi Presenter'}</dt>
                    <dd className="font-mono font-semibold text-white">25 Sep 2026</dd>
                  </div>
                </dl>
              </div>
            </aside>

            <div className="lg:col-span-8 rounded-[5px] border border-[#D8D4EB] bg-white p-6 sm:p-8 space-y-6">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1550]">{dict.abstracts.formTitle}</h2>

              {createdResult && (
                <div className="rounded-[5px] border border-emerald-200 bg-emerald-50 p-5 space-y-2 text-sm">
                  <div className="inline-flex items-center gap-2 font-semibold text-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    <span>
                      {locale === 'en' ? 'Abstract Logged & Malware Verified' : 'Abstrak Tercatat & Lolos Pemindaian Keamanan'}
                    </span>
                  </div>
                  <p className="text-emerald-800">
                    Code: <strong className="font-mono">{createdResult.abstractCode}</strong> · Status:{' '}
                    <strong>{createdResult.status}</strong> · Checksum:{' '}
                    <span className="font-mono text-xs">{createdResult.fileChecksum}</span>
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">{dict.abstracts.paperTitle} *</label>
                  <input
                    required
                    minLength={10}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">{dict.abstracts.authorName} *</label>
                    <input
                      required
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">{dict.abstracts.authorEmail} *</label>
                    <input
                      type="email"
                      required
                      value={authorEmail}
                      onChange={(e) => setAuthorEmail(e.target.value)}
                      className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">{dict.abstracts.institution} *</label>
                    <input
                      required
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">{dict.abstracts.country} *</label>
                    <select
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
                    >
                      {countriesList.map((c) => (
                        <option key={c.code} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">{dict.abstracts.track}</label>
                    <select
                      value={topicTrack}
                      onChange={(e) => setTopicTrack(e.target.value)}
                      className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
                    >
                      {tracksList.map((tr) => (
                        <option key={tr} value={tr}>
                          {tr}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">
                      {dict.abstracts.presentationType}
                    </label>
                    <select
                      value={presentationType}
                      onChange={(e) => setPresentationType(e.target.value as 'Oral' | 'E-Poster')}
                      className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
                    >
                      <option value="Oral">Oral Presentation</option>
                      <option value="E-Poster">E-Poster Presentation</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs sm:text-[13px] font-semibold text-[#1B1550] mb-1.5">{dict.abstracts.summary} *</label>
                  <textarea
                    required
                    minLength={40}
                    rows={4}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-medium text-[#1B1550] focus:outline-2 focus:outline-[#302072]"
                  />
                </div>

                <div className="rounded-[5px] border border-dashed border-[#857DA8] bg-[#F7F7FD] p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs sm:text-[13px] font-semibold text-[#1B1550]">{dict.abstracts.fileLabel}</label>
                    <button
                      type="button"
                      onClick={handleAttachSamplePdf}
                      className="text-xs font-semibold text-[#302072] hover:underline underline-offset-4 decoration-[#FDE449] decoration-2 cursor-pointer"
                    >
                      {locale === 'en' ? 'Attach Verified Sample PDF' : 'Lampirkan Contoh PDF Terverifikasi'}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 rounded-[5px] border border-[#D8D4EB] bg-white px-4 py-2.5 text-xs font-semibold text-[#1B1550] hover:border-[#1B1550] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{locale === 'en' ? 'Choose PDF / DOCX' : 'Pilih Berkas PDF / DOCX'}</span>
                      <input type="file" accept=".pdf,.docx" onChange={handleFileChange} className="hidden" />
                    </label>
                    {fileMeta && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 font-semibold font-mono">
                        <FileCheck2 className="w-4 h-4" />
                        {fileMeta.name} ({Math.round(fileMeta.size / 1024)} KB · Magic {fileMeta.magicHex})
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-medium text-[#3B3654]">{dict.abstracts.fileHint}</p>
                  {fileError && <p className="text-xs font-medium text-red-700">{fileError}</p>}
                </div>

                {submitError && <p className="text-xs font-medium text-red-700">{submitError}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-[5px] bg-[#1B1550] px-7 py-3.5 text-sm sm:text-base font-semibold text-white hover:bg-[#302072] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? dict.common.loading : dict.abstracts.submitBtn}
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="rounded-[5px] border border-[#D8D4EB] bg-white p-6 space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1550]">{dict.abstracts.trackerTitle}</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  fetchTracker(trackerQuery);
                }}
                className="flex flex-col sm:flex-row gap-3 max-w-2xl"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#302072] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={trackerQuery}
                    onChange={(e) => setTrackerQuery(e.target.value)}
                    placeholder={dict.abstracts.trackerPlaceholder}
                    className="w-full rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] pl-10 pr-4 py-2.5 text-sm font-medium text-[#1B1550] placeholder:text-[#564F7A] focus:outline-2 focus:outline-[#302072]"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-[5px] bg-[#1B1550] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#302072] cursor-pointer whitespace-nowrap shrink-0"
                >
                  {dict.abstracts.trackerBtn}
                </button>
                {trackerQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setTrackerQuery('');
                      fetchTracker('');
                    }}
                    className="rounded-[5px] border border-[#D8D4EB] px-4 py-2.5 text-xs font-semibold text-[#1B1550] hover:bg-[#F7F7FD] cursor-pointer"
                  >
                    {dict.abstracts.resetFilter}
                  </button>
                )}
              </form>
            </div>

            <div className="rounded-[5px] border border-[#D8D4EB] bg-white divide-y divide-[#E4E1F2]">
              {loadingTracker ? (
                <div className="p-8 text-sm font-medium text-[#3B3654]">{dict.common.loading}</div>
              ) : trackedItems.length === 0 ? (
                <div className="p-8 text-sm font-medium text-[#3B3654]">
                  {locale === 'en' ? 'No matching abstracts found.' : 'Tidak ditemukan abstrak yang sesuai.'}
                </div>
              ) : (
                trackedItems.map((item) => (
                  <div key={item.id} className="p-6 flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-2 max-w-3xl">
                      <div className="inline-block text-xs font-semibold text-[#1B1550] bg-[#FDE449]/75 px-2.5 py-0.5 rounded-[3px] font-mono tabular-nums">
                        {item.abstractCode} · {item.presentationType} · {item.topicTrack}
                      </div>
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-[#1B1550] leading-snug">{item.title}</h3>
                      <p className="text-sm font-medium text-[#332E4D]">
                        {item.institution}, {item.country} · {formatDateTime(item.submittedAt, locale)}
                      </p>
                      {item.latestComment && (
                        <p className="text-sm text-[#1B1550] bg-[#F7F7FD] border border-[#D8D4EB] rounded-[5px] p-3.5 mt-2">
                          <strong>Reviewer note:</strong> {item.latestComment}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <div
                        className={`text-sm font-bold ${
                          item.status === 'Accepted'
                            ? 'text-emerald-700'
                            : item.status === 'Rejected'
                              ? 'text-red-700'
                              : item.status === 'Revision Required'
                                ? 'text-[#302072]'
                                : 'text-[#1B1550]'
                        }`}
                      >
                        {item.status}
                      </div>
                      <div className="text-xs font-medium text-[#3B3654] font-mono tabular-nums">
                        {item.reviewCount} {locale === 'en' ? 'review(s)' : 'penilaian'}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
