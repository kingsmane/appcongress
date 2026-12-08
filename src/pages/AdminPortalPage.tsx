import {
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Download,
  EyeOff,
  FileText,
  Globe,
  KeyRound,
  LogOut,
  QrCode,
  RefreshCw,
  Send,
  Shield,
  UserPlus,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ScannableQrSvg } from '../components/EditorialVisuals';
import { QrCameraScanner } from '../components/QrCameraScanner';
import {
  exportAbstractsExcel,
  exportAttendanceExcel,
  exportFinanceAndRegistrationsExcel,
} from '../utils/excelExport';
import {
  getOfflineCacheStats,
  saveEncryptedOfflineRoster,
  syncPendingOfflineCheckins,
  verifyAndQueueOfflineCheckin,
} from '../utils/offlineCheckin';
import type {
  AbstractRecord,
  AdminDashboardAnalytics,
  AdminRole,
  AuditLogRecord,
  CmsContentState,
  InquiryRecord,
  Locale,
  RegistrationRecord,
  TicketCategory,
  WebhookLogRecord,
  WorkshopOption,
} from '../shared/types';
import { formatDateTime, formatMoney } from '../utils/formatters';

interface AdminPortalPageProps {
  locale: Locale;
  onLocaleChange: (loc: Locale) => void;
  onCmsUpdated: (cms: CmsContentState) => void;
}

type AdminTab = 'analytics' | 'rbac' | 'cms' | 'finance' | 'abstracts' | 'checkin';

interface OverviewPayload {
  analytics: AdminDashboardAnalytics;
  registrations: RegistrationRecord[];
  webhookLogs: WebhookLogRecord[];
  abstracts: AbstractRecord[];
  inquiries: InquiryRecord[];
  auditLogs: AuditLogRecord[];
  cms: CmsContentState;
  categories: TicketCategory[];
  workshops: WorkshopOption[];
}

const RBAC_MATRIX = [
  { module: 'Executive Analytics (A1)', super: 'Full', event: 'Read', finance: 'Read', reviewer: 'Read', checkin: 'Read' },
  { module: 'Users, RBAC & Audit Logs (A2)', super: 'Full + MFA', event: '—', finance: '—', reviewer: '—', checkin: '—' },
  { module: 'Bilingual CMS ID/EN & Inquiries (A3)', super: 'Full', event: 'Full', finance: '—', reviewer: '—', checkin: '—' },
  { module: 'Finance, Webhooks & Manual Verify (A4)', super: 'Full', event: 'Read / Resend', finance: 'Full + Override', reviewer: '—', checkin: '—' },
  { module: 'Abstracts & Double-Blind Review (A5)', super: 'Full', event: 'Assign', finance: '—', reviewer: 'Score / Decide', checkin: '—' },
  { module: 'Onsite QR Scanner & Check-in (A6)', super: 'Full', event: 'Full', finance: '—', reviewer: '—', checkin: 'Scan / Manual' },
];

export function AdminPortalPage({ locale, onLocaleChange, onCmsUpdated }: AdminPortalPageProps) {
  const isId = locale === 'id';

  const [authStatusLoading, setAuthStatusLoading] = useState(true);
  const [requiresInitialClaim, setRequiresInitialClaim] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [actorName, setActorName] = useState('Congress Administrator');
  const [enrolledMfaBanner, setEnrolledMfaBanner] = useState<string | null>(null);

  const [claimName, setClaimName] = useState('Prof. Hendra Prawira (Admin)');
  const [loginEmail, setLoginEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [activeRoleView, setActiveRoleView] = useState<AdminRole>('SUPER_ADMIN');
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [actionToast, setActionToast] = useState<string | null>(null);

  const [cmsLangTab, setCmsLangTab] = useState<Locale>('en');
  const [cmsDraft, setCmsDraft] = useState<CmsContentState | null>(null);

  const [regSearch, setRegSearch] = useState('');
  const [verifyTarget, setVerifyTarget] = useState<string | null>(null);
  const [verifyNote, setVerifyNote] = useState('');

  const [doubleBlind, setDoubleBlind] = useState(true);
  const [reviewTarget, setReviewTarget] = useState<string | null>(null);
  const [reviewScore, setReviewScore] = useState(86);
  const [reviewRec, setReviewRec] = useState<'Accept' | 'Revision Required' | 'Reject'>('Accept');
  const [reviewComments, setReviewComments] = useState('');

  const [qrInput, setQrInput] = useState('');
  const [manualRegInput, setManualRegInput] = useState('');
  const [offlineStats, setOfflineStats] = useState<{ cachedCount: number; cachedAt: string | null; pendingSyncCount: number }>({
    cachedCount: 0,
    cachedAt: null,
    pendingSyncCount: 0,
  });
  const [offlineBusy, setOfflineBusy] = useState(false);
  const [staffList, setStaffList] = useState<Array<{ id: string; name: string; email: string; role: string; isActive: boolean; createdAt: string }>>([]);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<AdminRole>('EVENT_ADMIN');
  const [staffPassword, setStaffPassword] = useState('');
  const [newStaffEnrollment, setNewStaffEnrollment] = useState<{ name: string; email: string; role: string; totpSecret: string; otpAuthUri: string } | null>(null);
  const [checkinResult, setCheckinResult] = useState<{
    result: 'VALID' | 'DUPLICATE' | 'INVALID';
    message?: string;
    delegateName?: string;
    institution?: string;
    countryName?: string;
    registrationNumber?: string;
    checkedInAt?: string;
    checkedInBy?: string;
    latencyMs?: number;
  } | null>(null);

  function showToast(msg: string) {
    setActionToast(msg);
    window.setTimeout(() => setActionToast(null), 4000);
  }

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/auth/status').then((r) => r.json()),
      fetch('/api/admin/auth/me', { credentials: 'include' }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([statusData, meData]) => {
        setRequiresInitialClaim(Boolean(statusData?.requiresInitialClaim));
        if (meData?.authenticated) {
          setToken('cookie-session');
          if (meData.actor) setActorName(meData.actor);
          if (meData.role) setActiveRoleView(meData.role);
        }
      })
      .catch(() => {})
      .finally(() => setAuthStatusLoading(false));
  }, []);

  const loadOverview = useCallback(async (authToken: string) => {
    setLoadingOverview(true);
    try {
      const headers: Record<string, string> = {};
      if (authToken && authToken !== 'cookie-session') {
        headers.Authorization = `Bearer ${authToken}`;
      }
      const res = await fetch('/api/admin/overview', {
        credentials: 'include',
        headers,
      });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      const data: OverviewPayload = await res.json();
      setOverview(data);
      setCmsDraft(data.cms);

      // Load staff roster if authorized (SUPER_ADMIN)
      const staffRes = await fetch('/api/admin/staff', { credentials: 'include', headers });
      if (staffRes.ok) {
        const staffJson = await staffRes.json();
        if (Array.isArray(staffJson.staff)) setStaffList(staffJson.staff);
      }
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      loadOverview(token);
      void getOfflineCacheStats().then(setOfflineStats);
    }
  }, [token, loadOverview]);

  async function handleClaimAdmin(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/auth/claim', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, actorName: claimName }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not claim administrator account');
      setToken(json.token);
      setActorName(json.actor);
      setEnrolledMfaBanner(json.enrolledMfaCode);
      setRequiresInitialClaim(false);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Claim failed');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(loginEmail.trim() ? { email: loginEmail.trim() } : {}),
          password,
          mfaCode,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Authentication failed');
      setToken(json.token);
      setActorName(json.actor);
      setPassword('');
      setMfaCode('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    if (token) {
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        credentials: 'include', headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setToken(null);
    setOverview(null);
    setEnrolledMfaBanner(null);
  }

  async function handleSaveCms(e: FormEvent) {
    e.preventDefault();
    if (!token || !cmsDraft) return;
    const res = await fetch('/api/admin/cms', {
      method: 'PUT',
      credentials: 'include', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        heroAnnouncement: cmsDraft.heroAnnouncement,
        heroTitle: cmsDraft.heroTitle,
        heroSubtitle: cmsDraft.heroSubtitle,
        chairMessageLead: cmsDraft.chairMessageLead,
        chairMessageBody: cmsDraft.chairMessageBody,
        secretariatNotice: cmsDraft.secretariatNotice,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      onCmsUpdated(json.cms);
      showToast(
        isId
          ? 'Konten CMS dwibahasa (ID/EN) diperbarui & cache halaman publik direvalidasi.'
          : 'Bilingual (ID/EN) CMS updated and public routes revalidated.',
      );
      loadOverview(token);
    } else {
      showToast(json.error || 'Failed to update CMS');
    }
  }

  async function handleManualVerify(regNumber: string) {
    if (!token || verifyNote.trim().length < 5) {
      showToast(isId ? 'Catatan audit minimal 5 karakter wajib diisi.' : 'Mandatory audit note (min 5 chars) required.');
      return;
    }
    const res = await fetch(`/api/admin/registrations/${encodeURIComponent(regNumber)}/verify-manual`, {
      method: 'POST',
      credentials: 'include', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ note: verifyNote }),
    });
    if (res.ok) {
      setVerifyTarget(null);
      setVerifyNote('');
      showToast(
        isId
          ? `Pembayaran ${regNumber} diverifikasi manual & E-Ticket diterbitkan.`
          : `Payment for ${regNumber} verified manually & E-Ticket issued.`,
      );
      loadOverview(token);
    }
  }

  async function handleResendTicket(regNumber: string) {
    if (!token) return;
    const res = await fetch(`/api/admin/registrations/${encodeURIComponent(regNumber)}/resend-ticket`, {
      method: 'POST',
      credentials: 'include', headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    if (res.ok) {
      showToast(
        isId
          ? `E-Ticket ${regNumber} dijadwalkan kirim ulang ke ${json.sentTo} (${json.locale.toUpperCase()}).`
          : `E-Ticket ${regNumber} re-queued to ${json.sentTo} (${json.locale.toUpperCase()}).`,
      );
      loadOverview(token);
    }
  }

  async function handleSubmitReview(abstractCode: string) {
    if (!token || reviewComments.trim().length < 10) {
      showToast(isId ? 'Catatan review minimal 10 karakter.' : 'Review comments must be at least 10 characters.');
      return;
    }
    const res = await fetch(`/api/admin/abstracts/${encodeURIComponent(abstractCode)}/review`, {
      method: 'POST',
      credentials: 'include', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        reviewerName: actorName,
        score: reviewScore,
        recommendation: reviewRec,
        comments: reviewComments,
      }),
    });
    if (res.ok) {
      setReviewTarget(null);
      setReviewComments('');
      showToast(isId ? `Keputusan abstrak ${abstractCode} berhasil dipublikasikan.` : `Decision published for ${abstractCode}.`);
      loadOverview(token);
    }
  }

  async function handleResolveInquiry(id: string) {
    if (!token) return;
    const res = await fetch(`/api/admin/inquiries/${encodeURIComponent(id)}/resolve`, {
      method: 'POST',
      credentials: 'include', headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      showToast(isId ? 'Inquiry ditandai sudah dibalas.' : 'Inquiry marked as replied.');
      loadOverview(token);
    }
  }

  async function handleCreateStaff(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/admin/staff', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token !== 'cookie-session' ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        name: staffName,
        email: staffEmail,
        role: staffRole,
        password: staffPassword,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || 'Failed to create staff account.');
      return;
    }
    setNewStaffEnrollment({
      name: json.staff.name,
      email: json.staff.email,
      role: json.staff.role,
      totpSecret: json.totpSecret,
      otpAuthUri: json.otpAuthUri,
    });
    setStaffName('');
    setStaffEmail('');
    setStaffPassword('');
    showToast(isId ? `Akun staf ${json.staff.email} berhasil dibuat.` : `Staff account ${json.staff.email} created.`);
    loadOverview(token);
  }

  async function handleToggleCertificateOverride(regNumber: string) {
    if (!token) return;
    const res = await fetch(`/api/admin/registrations/${regNumber}/certificate-override`, {
      method: 'POST',
      credentials: 'include',
      headers: token !== 'cookie-session' ? { Authorization: `Bearer ${token}` } : {},
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || 'Failed to update certificate override.');
      return;
    }
    showToast(
      isId
        ? `Status override Sertifikat P2KB untuk ${regNumber} diperbarui.`
        : `P2KB Certificate override updated for ${regNumber}.`,
    );
    loadOverview(token);
  }

  async function handleDownloadAbstract(abstractCode: string) {
    if (!token) return;
    const res = await fetch(`/api/admin/abstracts/${abstractCode}/download`, {
      credentials: 'include', headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || 'Download link unavailable.');
      return;
    }
    if (json.downloadUrl) {
      window.open(json.downloadUrl, '_blank', 'noopener,noreferrer');
      showToast(
        isId
          ? `Tautan unduh aman (15 menit) dibuka untuk ${abstractCode}.`
          : `15-minute pre-signed download opened for ${abstractCode}.`,
      );
      loadOverview(token);
    }
  }

  async function handleDownloadOfflineRoster() {
    if (!token) return;
    setOfflineBusy(true);
    try {
      const res = await fetch('/api/admin/checkin/offline-roster', {
        credentials: 'include',
        headers: token !== 'cookie-session' ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to download offline roster.');
      await saveEncryptedOfflineRoster(json.roster || [], `appc26-gate-${actorName}`);
      const stats = await getOfflineCacheStats();
      setOfflineStats(stats);
      showToast(
        isId
          ? `Cache offline terenkripsi (AES-GCM) tersimpan: ${stats.cachedCount} tiket.`
          : `Encrypted offline roster (AES-GCM) saved: ${stats.cachedCount} tickets.`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Offline cache failed.');
    } finally {
      setOfflineBusy(false);
    }
  }

  async function handleSyncOfflineQueue() {
    if (!token) return;
    setOfflineBusy(true);
    try {
      const { synced, remaining } = await syncPendingOfflineCheckins(async (item) => {
        const res = await fetch('/api/admin/checkin', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...(token !== 'cookie-session' ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(item),
        });
        return res.ok || res.status === 409;
      });
      setOfflineStats(await getOfflineCacheStats());
      showToast(
        isId
          ? `Sinkronisasi selesai: ${synced} terkirim, ${remaining} tersisa.`
          : `Sync complete: ${synced} synced, ${remaining} remaining.`,
      );
      if (synced > 0) loadOverview(token);
    } finally {
      setOfflineBusy(false);
    }
  }

  async function handleRunCheckin(payload: { qrPayload?: string; registrationNumber?: string }) {
    if (!token) return;
    setCheckinResult(null);
    try {
      const res = await fetch('/api/admin/checkin', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token !== 'cookie-session' ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ ...payload, officerName: `${actorName} (Gate A)` }),
      });
      const json = await res.json();
      setCheckinResult(json);
      loadOverview(token);
    } catch {
      // Automatic fallback to Encrypted IndexedDB Offline Roster if venue network drops
      const offlineRes = await verifyAndQueueOfflineCheckin({
        ...payload,
        officerName: `${actorName} (Gate A)`,
        passphrase: `appc26-gate-${actorName}`,
      });
      setCheckinResult(offlineRes);
      setOfflineStats(await getOfflineCacheStats());
    }
  }

  if (authStatusLoading) {
    return (
      <div className="max-w-lg mx-auto px-5 py-24 text-center text-sm text-[#332E4D]">
        {isId ? 'Memverifikasi status akses administrator...' : 'Checking administrator authentication status...'}
      </div>
    );
  }

  if (!token) {
    return (
      <div className="max-w-xl mx-auto px-5 py-16 lg:py-24">
        <div className="rounded-xl border border-[#E4E1F2] bg-white p-7 sm:p-10 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1B1550]">
                <Shield className="w-4 h-4" />
                <span>{isId ? 'Portal Admin & Administrator APPC 2026' : 'APPC 2026 Admin & Administrator Portal'}</span>
              </div>
              <h1 className="font-display text-3xl font-bold text-[#1B1550]">
                {requiresInitialClaim
                  ? isId
                    ? 'Aktivasi Awal Akun Super Administrator'
                    : 'First-Run Super Administrator Setup'
                  : isId
                    ? 'Masuk Panel Admin (Wajib MFA)'
                    : 'Administrator Sign-In (MFA Required)'}
              </h1>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#332E4D]">
              <button
                type="button"
                onClick={() => onLocaleChange('en')}
                className={`cursor-pointer ${locale === 'en' ? 'font-semibold text-[#1B1550] underline' : ''}`}
              >
                EN
              </button>
              <span>/</span>
              <button
                type="button"
                onClick={() => onLocaleChange('id')}
                className={`cursor-pointer ${locale === 'id' ? 'font-semibold text-[#1B1550] underline' : ''}`}
              >
                ID
              </button>
            </div>
          </div>

          <p className="text-sm text-[#332E4D] leading-relaxed">
            {requiresInitialClaim
              ? isId
                ? 'Belum ada kata sandi administrator yang ditetapkan di lingkungan server. Tetapkan kata sandi pertama Anda (di-hash scrypt di server) untuk mengklaim panel Admin dan mengaktifkan kode MFA 6 digit.'
                : 'No administrator passcode is set in the server environment yet. Set your initial administrator password (hashed via scrypt on the server) to claim this portal and enroll your 6-digit MFA code.'
              : isId
                ? 'Masukkan email staf (opsional), kata sandi administrator, dan kode MFA/TOTP 6 digit. Sesi disimpan aman melalui HttpOnly cookie terverifikasi server.'
                : 'Enter your staff email (optional), password, and 6-digit MFA/TOTP code. Sessions are secured via server-verified HttpOnly cookies.'}
          </p>

          {requiresInitialClaim ? (
            <form onSubmit={handleClaimAdmin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1B1550] mb-1.5">
                  {isId ? 'Nama Staf Administrator' : 'Administrator Display Name'}
                </label>
                <input
                  required
                  value={claimName}
                  onChange={(e) => setClaimName(e.target.value)}
                  className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1B1550] mb-1.5">
                  {isId ? 'Buat Kata Sandi Administrator (min. 8 karakter)' : 'Create Administrator Password (min 8 characters)'}
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                />
              </div>
              {authError && <p className="text-xs text-red-700">{authError}</p>}
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-md bg-[#302072] py-3 text-sm font-semibold text-white hover:bg-[#1B1550] disabled:opacity-60 cursor-pointer"
              >
                {authBusy
                  ? isId
                    ? 'Mengaktifkan...'
                    : 'Claiming...'
                  : isId
                    ? 'Klaim Akun & Aktifkan MFA'
                    : 'Claim Administrator Account & Enroll MFA'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1B1550] mb-1.5">
                  {isId ? 'Email Staf (opsional untuk akun utama)' : 'Staff Email (optional for primary admin)'}
                </label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@appc2026.org"
                  className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1B1550] mb-1.5">
                  {isId ? 'Kata Sandi Administrator' : 'Administrator Password'}
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1B1550] mb-1.5">
                  {isId ? 'Kode MFA / TOTP (6 digit)' : 'MFA / TOTP Code (6 digits)'}
                </label>
                <input
                  required
                  maxLength={6}
                  pattern="\d{6}"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm font-mono tracking-widest"
                />
              </div>
              {authError && <p className="text-xs text-red-700">{authError}</p>}
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-md bg-[#302072] py-3 text-sm font-semibold text-white hover:bg-[#1B1550] disabled:opacity-60 cursor-pointer"
              >
                {authBusy ? '...' : isId ? 'Masuk dengan MFA' : 'Sign In with MFA'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof BarChart3; allowedRoles: AdminRole[] }> = [
    { id: 'analytics', label: isId ? 'A1. Analitik' : 'A1. Analytics', icon: BarChart3, allowedRoles: ['SUPER_ADMIN', 'EVENT_ADMIN', 'FINANCE_OFFICER', 'SCIENTIFIC_REVIEWER', 'CHECKIN_OFFICER'] },
    { id: 'rbac', label: isId ? 'A2. RBAC & Audit' : 'A2. RBAC & Audit', icon: Shield, allowedRoles: ['SUPER_ADMIN'] },
    { id: 'cms', label: isId ? 'A3. CMS ID/EN' : 'A3. Bilingual CMS', icon: Globe, allowedRoles: ['SUPER_ADMIN', 'EVENT_ADMIN'] },
    { id: 'finance', label: isId ? 'A4. Keuangan & Tiket' : 'A4. Finance & Tickets', icon: CreditCard, allowedRoles: ['SUPER_ADMIN', 'EVENT_ADMIN', 'FINANCE_OFFICER'] },
    { id: 'abstracts', label: isId ? 'A5. Abstrak & Review' : 'A5. Abstracts & Review', icon: FileText, allowedRoles: ['SUPER_ADMIN', 'EVENT_ADMIN', 'SCIENTIFIC_REVIEWER'] },
    { id: 'checkin', label: isId ? 'A6. QR Check-in' : 'A6. QR Check-in', icon: QrCode, allowedRoles: ['SUPER_ADMIN', 'EVENT_ADMIN', 'CHECKIN_OFFICER'] },
  ];

  const visibleTabs = tabs.filter((t) => t.allowedRoles.includes(activeRoleView));
  const filteredRegs = (overview?.registrations || []).filter((r) => {
    const q = regSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      r.registrationNumber.toLowerCase().includes(q) ||
      r.fullName.toLowerCase().includes(q) ||
      r.email.toLowerCase().includes(q) ||
      r.countryName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 lg:py-14 space-y-8">
      <div className="rounded-xl bg-[#302072] text-white p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#FDE449]">
            {isId ? 'Panel Admin & Administrator · Sesi Terverifikasi MFA' : 'Admin & Administrator Portal · MFA Verified Session'}
          </p>
          <h1 className="font-display text-3xl font-bold text-white">{actorName}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Role view"
            value={activeRoleView}
            onChange={(e) => {
              const nextRole = e.target.value as AdminRole;
              setActiveRoleView(nextRole);
              if (!tabs.find((t) => t.id === activeTab)?.allowedRoles.includes(nextRole)) {
                setActiveTab('analytics');
              }
            }}
            className="rounded-md border border-white/15 bg-[#1B1550] px-3 py-2 text-xs font-medium text-white"
          >
            <option value="SUPER_ADMIN">Role: Super Administrator</option>
            <option value="EVENT_ADMIN">Role: Event Admin</option>
            <option value="FINANCE_OFFICER">Role: Finance Officer</option>
            <option value="SCIENTIFIC_REVIEWER">Role: Scientific Reviewer</option>
            <option value="CHECKIN_OFFICER">Role: Check-in Officer</option>
          </select>

          <button
            type="button"
            onClick={() => loadOverview(token)}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#1B1550] px-3 py-2 text-xs font-medium text-slate-200 hover:text-white cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
            <span>{isId ? 'Muat Ulang' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-md border border-red-400/35 bg-red-950/40 px-3 py-2 text-xs font-medium text-red-200 hover:bg-red-900/50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isId ? 'Keluar' : 'Sign Out'}</span>
          </button>
        </div>
      </div>

      {enrolledMfaBanner && (
        <div className="rounded-lg border border-[#FDE449]/40 bg-[#FAF3E3] p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2.5 text-[#1B1550]">
            <KeyRound className="w-4 h-4 text-[#1B1550]" />
            <span>
              {isId
                ? 'Catat kode MFA 6 digit Anda untuk login berikutnya:'
                : 'Save your enrolled 6-digit MFA code for future sign-ins:'}{' '}
              <strong className="font-mono text-base tracking-widest">{enrolledMfaBanner}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setEnrolledMfaBanner(null)}
            className="text-xs underline text-[#332E4D] cursor-pointer"
          >
            {isId ? 'Tutup' : 'Dismiss'}
          </button>
        </div>
      )}

      {actionToast && (
        <div className="rounded-lg border border-[#302072]/20 bg-white px-4 py-3 text-sm text-[#1B1550]">
          {actionToast}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-lg bg-[#E4E1F2]/60 border border-[#E4E1F2]">
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active ? 'bg-[#302072] text-white' : 'text-[#332E4D] hover:text-[#1B1550]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {overview && (
        <div>
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl border border-[#E4E1F2] bg-white p-5 space-y-1">
                  <div className="text-xs text-[#332E4D]">{isId ? 'Total Registrasi' : 'Total Registrations'}</div>
                  <div className="font-mono text-3xl font-semibold text-[#1B1550] tabular-nums">
                    {overview.analytics.totalRegistrations}
                  </div>
                  <div className="text-xs text-[#332E4D] font-mono tabular-nums">
                    PAID {overview.analytics.paidCount} · PENDING {overview.analytics.pendingCount}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E4E1F2] bg-white p-5 space-y-1">
                  <div className="text-xs text-[#332E4D]">{isId ? 'Pemasukan IDR' : 'Revenue (IDR)'}</div>
                  <div className="font-mono text-2xl font-semibold text-[#1B1550] tabular-nums">
                    {formatMoney(overview.analytics.revenueIDR, 'IDR', locale)}
                  </div>
                  <div className="text-xs text-[#332E4D]">Xendit / Midtrans / Manual</div>
                </div>
                <div className="rounded-xl border border-[#E4E1F2] bg-white p-5 space-y-1">
                  <div className="text-xs text-[#332E4D]">{isId ? 'Pemasukan USD' : 'Revenue (USD)'}</div>
                  <div className="font-mono text-2xl font-semibold text-[#1B1550] tabular-nums">
                    {formatMoney(overview.analytics.revenueUSD, 'USD', locale)}
                  </div>
                  <div className="text-xs text-[#332E4D]">Stripe International</div>
                </div>
                <div className="rounded-xl border border-[#E4E1F2] bg-white p-5 space-y-1">
                  <div className="text-xs text-[#332E4D]">{isId ? 'Kehadiran Check-in' : 'Onsite Check-ins'}</div>
                  <div className="font-mono text-3xl font-semibold text-[#1B1550] tabular-nums">
                    {overview.analytics.checkedInCount} / {overview.analytics.paidCount}
                  </div>
                  <div className="text-xs text-[#332E4D]">
                    {overview.analytics.totalAbstracts} abstracts · {overview.analytics.openInquiries} open inquiries
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 rounded-xl border border-[#E4E1F2] bg-white p-6 space-y-5">
                  <h2 className="font-display text-2xl font-bold text-[#1B1550]">
                    {isId ? 'Tren Pendaftaran Harian' : 'Daily Registration Momentum'}
                  </h2>
                  <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
                    {overview.analytics.dailyTrend.map((pt) => {
                      const pct = Math.min(100, Math.round((pt.count / 75) * 100));
                      return (
                        <div key={pt.label} className="flex flex-col items-center gap-2 h-full justify-end">
                          <span className="font-mono text-[11px] text-[#332E4D] tabular-nums">{pt.count}</span>
                          <div className="w-full max-w-[36px] bg-[#E4E1F2] rounded-t-sm h-32 flex items-end overflow-hidden">
                            <div className="w-full bg-[#302072] rounded-t-sm" style={{ height: `${pct}%` }} />
                          </div>
                          <span className="text-[11px] text-[#332E4D]">{pt.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-xl border border-[#E4E1F2] bg-white p-6 space-y-5">
                  <h2 className="font-display text-2xl font-bold text-[#1B1550]">
                    {isId ? 'Kuota Kategori & Wilayah' : 'Category Quotas & Regions'}
                  </h2>
                  <div className="space-y-3">
                    {overview.categories.map((cat) => {
                      const pct = Math.round((cat.registeredCount / cat.quota) * 100);
                      return (
                        <div key={cat.id} className="space-y-1 text-xs">
                          <div className="flex justify-between">
                            <span className="text-[#1B1550] font-medium">{cat.name[locale]}</span>
                            <span className="font-mono text-[#332E4D] tabular-nums">
                              {cat.registeredCount}/{cat.quota} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#E4E1F2] overflow-hidden">
                            <div className="h-full bg-[#FDE449]" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="border-t border-[#E4E1F2] pt-4 text-xs text-[#332E4D] flex justify-between">
                    <span>Asia-Pacific: {overview.analytics.asiaPacificCount}</span>
                    <span>Global: {overview.analytics.globalCount}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'rbac' && (
            <div className="space-y-8">
              <div className="rounded-xl border border-[#E4E1F2] bg-white p-6 space-y-4 overflow-x-auto">
                <h2 className="font-display text-2xl font-bold text-[#1B1550]">
                  {isId ? 'Matriks Izin Akses (RBAC) & Kebijakan MFA' : 'Role-Based Access Control (RBAC) & MFA Matrix'}
                </h2>
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#E4E1F2] text-[#332E4D]">
                      <th className="py-3 pr-4 font-semibold">Module</th>
                      <th className="py-3 px-3 font-semibold">Super Admin</th>
                      <th className="py-3 px-3 font-semibold">Event Admin</th>
                      <th className="py-3 px-3 font-semibold">Finance</th>
                      <th className="py-3 px-3 font-semibold">Reviewer</th>
                      <th className="py-3 px-3 font-semibold">Check-in</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E1F2]">
                    {RBAC_MATRIX.map((row) => (
                      <tr key={row.module}>
                        <td className="py-3 pr-4 font-semibold text-[#1B1550]">{row.module}</td>
                        <td className="py-3 px-3 text-[#1B1550] font-semibold">{row.super}</td>
                        <td className="py-3 px-3 text-[#332E4D]">{row.event}</td>
                        <td className="py-3 px-3 text-[#332E4D]">{row.finance}</td>
                        <td className="py-3 px-3 text-[#332E4D]">{row.reviewer}</td>
                        <td className="py-3 px-3 text-[#332E4D]">{row.checkin}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Staff User Management + RFC 6238 TOTP QR Enrollment (SUPER_ADMIN) */}
              <div className="rounded-xl border border-[#E4E1F2] bg-white p-6 space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#1B1550]">
                      {isId ? 'Manajemen Akun Staf Internal & Enrollment TOTP' : 'Internal Staff Accounts & TOTP MFA Enrollment'}
                    </h2>
                    <p className="text-xs text-[#332E4D]">
                      {isId
                        ? 'Setiap staf memiliki kredensial terpisah dengan hak akses RBAC backend dan kode TOTP RFC 6238 (Google Authenticator / Authy).'
                        : 'Each staff account has backend-enforced RBAC permissions and an RFC 6238 TOTP authenticator secret.'}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleCreateStaff} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end bg-[#F7F7FD] border border-[#D8D4EB] rounded-[5px] p-4">
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-semibold text-[#1B1550] mb-1">{isId ? 'Nama Staf' : 'Staff Name'}</label>
                    <input
                      required
                      value={staffName}
                      onChange={(e) => setStaffName(e.target.value)}
                      placeholder="dr. Andi Wijaya"
                      className="w-full rounded-[5px] border border-[#D8D4EB] bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-semibold text-[#1B1550] mb-1">Email</label>
                    <input
                      type="email"
                      required
                      value={staffEmail}
                      onChange={(e) => setStaffEmail(e.target.value)}
                      placeholder="finance@appc2026.org"
                      className="w-full rounded-[5px] border border-[#D8D4EB] bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#1B1550] mb-1">Role RBAC</label>
                    <select
                      value={staffRole}
                      onChange={(e) => setStaffRole(e.target.value as AdminRole)}
                      className="w-full rounded-[5px] border border-[#D8D4EB] bg-white px-2.5 py-2 text-xs"
                    >
                      <option value="EVENT_ADMIN">EVENT_ADMIN</option>
                      <option value="FINANCE_OFFICER">FINANCE_OFFICER</option>
                      <option value="SCIENTIFIC_REVIEWER">SCIENTIFIC_REVIEWER</option>
                      <option value="CHECKIN_OFFICER">CHECKIN_OFFICER</option>
                      <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#1B1550] mb-1">Password (≥10)</label>
                    <input
                      type="password"
                      required
                      minLength={10}
                      value={staffPassword}
                      onChange={(e) => setStaffPassword(e.target.value)}
                      className="w-full rounded-[5px] border border-[#D8D4EB] bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-[5px] bg-[#1B1550] px-3 py-2 text-xs font-semibold text-white hover:bg-[#302072] cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{isId ? 'Tambah Staf' : 'Add Staff'}</span>
                    </button>
                  </div>
                </form>

                {newStaffEnrollment && (
                  <div className="rounded-[6px] border border-emerald-300 bg-emerald-50 p-5 flex flex-col sm:flex-row items-center gap-6">
                    <div className="rounded-[5px] bg-white p-2 border border-emerald-200 shrink-0">
                      <ScannableQrSvg value={newStaffEnrollment.otpAuthUri} size={132} />
                    </div>
                    <div className="space-y-1.5 text-xs text-emerald-950">
                      <div className="font-bold text-sm">
                        {isId ? 'Pindai QR TOTP di Google Authenticator / Authy:' : 'Scan TOTP QR in Google Authenticator / Authy:'}
                      </div>
                      <div>
                        <strong>{newStaffEnrollment.name}</strong> ({newStaffEnrollment.email}) · <code>{newStaffEnrollment.role}</code>
                      </div>
                      <div className="font-mono bg-white border border-emerald-200 rounded px-2.5 py-1.5 inline-block">
                        Secret: {newStaffEnrollment.totpSecret}
                      </div>
                      <div>
                        <button
                          type="button"
                          onClick={() => setNewStaffEnrollment(null)}
                          className="underline font-semibold cursor-pointer mt-1"
                        >
                          {isId ? 'Tutup (Saya sudah menyimpan secret)' : 'Dismiss (Secret saved)'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {staffList.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-[#E4E1F2] text-[#332E4D]">
                          <th className="py-2 pr-3">Name</th>
                          <th className="py-2 px-3">Email</th>
                          <th className="py-2 px-3">Role</th>
                          <th className="py-2 pl-3">Created</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4E1F2]">
                        {staffList.map((s) => (
                          <tr key={s.id}>
                            <td className="py-2.5 pr-3 font-semibold text-[#1B1550]">{s.name}</td>
                            <td className="py-2.5 px-3 font-mono text-[#332E4D]">{s.email}</td>
                            <td className="py-2.5 px-3 font-mono font-semibold text-[#302072]">{s.role}</td>
                            <td className="py-2.5 pl-3 text-[#332E4D]">{formatDateTime(s.createdAt, locale)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[#E4E1F2] bg-white p-6 space-y-4 overflow-x-auto">
                <h2 className="font-display text-2xl font-bold text-[#1B1550]">
                  {isId ? 'Audit Trail Logs (Append-Only)' : 'Append-Only Audit Trail Logs'}
                </h2>
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#E4E1F2] text-[#332E4D]">
                      <th className="py-2.5 pr-4">Timestamp</th>
                      <th className="py-2.5 px-3">Actor &amp; Role</th>
                      <th className="py-2.5 px-3">Action</th>
                      <th className="py-2.5 px-3">Entity</th>
                      <th className="py-2.5 px-3">Summary</th>
                      <th className="py-2.5 pl-3">IP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E1F2]">
                    {overview.auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-3 pr-4 font-mono whitespace-nowrap text-[#332E4D] tabular-nums">
                          {formatDateTime(log.createdAt, locale)}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-[#1B1550]">{log.actor}</div>
                          <div className="text-[11px] text-[#332E4D]">{log.role}</div>
                        </td>
                        <td className="py-3 px-3 font-mono text-[#1B1550]">{log.action}</td>
                        <td className="py-3 px-3 font-mono text-[#332E4D]">{log.entityId}</td>
                        <td className="py-3 px-3 text-[#332E4D] max-w-md">{log.summary}</td>
                        <td className="py-3 pl-3 font-mono text-[#332E4D]">{log.ipAddress}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'cms' && cmsDraft && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={handleSaveCms}
                className="lg:col-span-7 rounded-xl border border-[#E4E1F2] bg-white p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E1F2] pb-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#1B1550]">
                      {isId ? 'Editor Konten Dwibahasa (ID / EN)' : 'Bilingual Content Editor (ID / EN)'}
                    </h2>
                    <p className="text-xs text-[#332E4D]">
                      Last revalidated: {formatDateTime(cmsDraft.lastRevalidatedAt, locale)}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 p-1 rounded-md bg-[#F7F7FD] border border-[#E4E1F2]">
                    <button
                      type="button"
                      onClick={() => setCmsLangTab('en')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-sm cursor-pointer ${
                        cmsLangTab === 'en' ? 'bg-[#302072] text-white' : 'text-[#332E4D]'
                      }`}
                    >
                      English [EN]
                    </button>
                    <button
                      type="button"
                      onClick={() => setCmsLangTab('id')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-sm cursor-pointer ${
                        cmsLangTab === 'id' ? 'bg-[#302072] text-white' : 'text-[#332E4D]'
                      }`}
                    >
                      Bahasa Indonesia [ID]
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#1B1550] mb-1.5">
                      Hero Announcement ({cmsLangTab.toUpperCase()})
                    </label>
                    <input
                      value={cmsDraft.heroAnnouncement[cmsLangTab]}
                      onChange={(e) =>
                        setCmsDraft({
                          ...cmsDraft,
                          heroAnnouncement: { ...cmsDraft.heroAnnouncement, [cmsLangTab]: e.target.value },
                        })
                      }
                      className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1B1550] mb-1.5">
                      Hero Headline ({cmsLangTab.toUpperCase()})
                    </label>
                    <input
                      value={cmsDraft.heroTitle[cmsLangTab]}
                      onChange={(e) =>
                        setCmsDraft({
                          ...cmsDraft,
                          heroTitle: { ...cmsDraft.heroTitle, [cmsLangTab]: e.target.value },
                        })
                      }
                      className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1B1550] mb-1.5">
                      Hero Subtitle ({cmsLangTab.toUpperCase()})
                    </label>
                    <textarea
                      rows={3}
                      value={cmsDraft.heroSubtitle[cmsLangTab]}
                      onChange={(e) =>
                        setCmsDraft({
                          ...cmsDraft,
                          heroSubtitle: { ...cmsDraft.heroSubtitle, [cmsLangTab]: e.target.value },
                        })
                      }
                      className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1B1550] mb-1.5">
                      Chair&apos;s Welcome Quote ({cmsLangTab.toUpperCase()})
                    </label>
                    <textarea
                      rows={2}
                      value={cmsDraft.chairMessageLead[cmsLangTab]}
                      onChange={(e) =>
                        setCmsDraft({
                          ...cmsDraft,
                          chairMessageLead: { ...cmsDraft.chairMessageLead, [cmsLangTab]: e.target.value },
                        })
                      }
                      className="w-full rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="rounded-md bg-[#302072] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1B1550] cursor-pointer"
                >
                  {isId ? 'Simpan & Revalidasi /id dan /en' : 'Save & Revalidate /id & /en Routes'}
                </button>
              </form>

              <div className="lg:col-span-5 rounded-xl border border-[#E4E1F2] bg-white p-6 space-y-4">
                <h2 className="font-display text-2xl font-bold text-[#1B1550]">
                  {isId ? 'Kotak Masuk Sekretariat & Sponsor' : 'Secretariat & Sponsor Inbox'}
                </h2>
                <div className="divide-y divide-[#E4E1F2]">
                  {overview.inquiries.map((inq) => (
                    <div key={inq.id} className="py-4 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-[#1B1550] uppercase">
                          {inq.type} · {inq.locale}
                        </span>
                        <span className="text-[#332E4D]">{inq.status}</span>
                      </div>
                      <div className="text-sm font-semibold text-[#1B1550]">{inq.subject}</div>
                      <div className="text-xs text-[#332E4D]">
                        {inq.name} ({inq.email}) · {inq.organization}
                      </div>
                      <p className="text-xs text-[#332E4D] leading-relaxed">{inq.message}</p>
                      {inq.status === 'Open' && (
                        <button
                          type="button"
                          onClick={() => handleResolveInquiry(inq.id)}
                          className="text-xs font-semibold text-[#1B1550] hover:text-[#1B1550] pt-1 cursor-pointer"
                        >
                          {isId ? 'Tandai Sudah Dibalas' : 'Mark as Replied'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'finance' && (
            <div className="space-y-8">
              <div className="rounded-xl border border-[#E4E1F2] bg-white p-6 space-y-4 overflow-x-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h2 className="font-display text-2xl font-bold text-[#1B1550]">
                    {isId ? 'Kontrol Registrasi & Verifikasi Pembayaran' : 'Registrations & Payment Reconciliation'}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      value={regSearch}
                      onChange={(e) => setRegSearch(e.target.value)}
                      placeholder={isId ? 'Cari kode / nama / email...' : 'Search reg code, name, or email...'}
                      className="rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2 text-xs w-full sm:w-64"
                    />
                    <button
                      type="button"
                      onClick={() => void exportFinanceAndRegistrationsExcel(overview.registrations, overview.webhookLogs)}
                      className="inline-flex items-center gap-1.5 rounded-[5px] bg-[#1B1550] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#302072] cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 text-[#FDE449]" />
                      <span>{isId ? 'Ekspor Excel (.xlsx)' : 'Export Excel (.xlsx)'}</span>
                    </button>
                  </div>
                </div>

                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#E4E1F2] text-[#332E4D]">
                      <th className="py-2.5 pr-3">Reg No.</th>
                      <th className="py-2.5 px-3">Delegate</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Amount</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 pl-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E1F2]">
                    {filteredRegs.map((reg) => (
                      <tr key={reg.id}>
                        <td className="py-3 pr-3 font-mono font-semibold text-[#1B1550] whitespace-nowrap">
                          {reg.registrationNumber}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-[#1B1550]">
                            {reg.titlePrefix} {reg.fullName}
                          </div>
                          <div className="text-[11px] text-[#332E4D]">
                            {reg.email} · {reg.countryName} ({reg.preferredLocale.toUpperCase()})
                          </div>
                        </td>
                        <td className="py-3 px-3 text-[#332E4D]">{reg.categoryName[locale]}</td>
                        <td className="py-3 px-3 font-mono tabular-nums text-[#1B1550] whitespace-nowrap">
                          {formatMoney(reg.totalAmount, reg.currency, locale)}
                        </td>
                        <td className="py-3 px-3 font-mono font-semibold">
                          <span className={reg.status === 'PAID' ? 'text-emerald-700' : 'text-[#1B1550]'}>
                            {reg.status}
                          </span>
                        </td>
                        <td className="py-3 pl-3 whitespace-nowrap">
                          {reg.status === 'PAID' ? (
                            <div className="flex flex-wrap items-center gap-3">
                              <button
                                type="button"
                                onClick={() => handleResendTicket(reg.registrationNumber)}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B1550] hover:underline cursor-pointer"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>{isId ? 'Kirim Ulang E-Ticket' : 'Resend E-Ticket'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleCertificateOverride(reg.registrationNumber)}
                                className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-[3px] border cursor-pointer ${
                                  reg.certificateOverride
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                    : 'bg-[#F7F7FD] border-[#D8D4EB] text-[#1B1550]'
                                }`}
                              >
                                <Award className="w-3 h-3" />
                                <span>
                                  {reg.certificateOverride
                                    ? isId
                                      ? 'P2KB: Override Aktif'
                                      : 'P2KB: Override ON'
                                    : isId
                                      ? 'Override P2KB'
                                      : 'P2KB Override'}
                                </span>
                              </button>
                            </div>
                          ) : verifyTarget === reg.registrationNumber ? (
                            <div className="flex items-center gap-2">
                              <input
                                value={verifyNote}
                                onChange={(e) => setVerifyNote(e.target.value)}
                                placeholder="Bank slip ref / audit note..."
                                className="rounded border border-[#E4E1F2] px-2 py-1 text-xs w-44"
                              />
                              <button
                                type="button"
                                onClick={() => handleManualVerify(reg.registrationNumber)}
                                className="rounded bg-[#302072] px-2.5 py-1 text-xs text-white cursor-pointer"
                              >
                                Confirm
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setVerifyTarget(reg.registrationNumber)}
                              className="text-xs font-semibold text-[#1B1550] hover:underline cursor-pointer"
                            >
                              {isId ? 'Verifikasi Manual' : 'Manual Verify'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-[#E4E1F2] bg-white p-6 space-y-4 overflow-x-auto">
                <h2 className="font-display text-2xl font-bold text-[#1B1550]">
                  {isId ? 'Log Webhook Payment Gateway (HMAC & Idempotency)' : 'Payment Gateway Webhook Logs (HMAC & Idempotency)'}
                </h2>
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#E4E1F2] text-[#332E4D]">
                      <th className="py-2.5 pr-3">Received</th>
                      <th className="py-2.5 px-3">Gateway</th>
                      <th className="py-2.5 px-3">Idempotency Key</th>
                      <th className="py-2.5 px-3">Reg No.</th>
                      <th className="py-2.5 px-3">Event</th>
                      <th className="py-2.5 pl-3">HMAC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E1F2]">
                    {overview.webhookLogs.map((wh) => (
                      <tr key={wh.id}>
                        <td className="py-2.5 pr-3 font-mono text-[#332E4D] whitespace-nowrap">
                          {formatDateTime(wh.receivedAt, locale)}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-[#1B1550]">{wh.gateway}</td>
                        <td className="py-2.5 px-3 font-mono text-[#332E4D]">{wh.idempotencyKey}</td>
                        <td className="py-2.5 px-3 font-mono text-[#1B1550]">{wh.registrationNumber}</td>
                        <td className="py-2.5 px-3 font-mono text-[#332E4D]">{wh.eventType}</td>
                        <td className="py-2.5 pl-3 font-mono text-emerald-700">
                          {wh.signatureValid ? 'VALID · ' + wh.status : 'REJECTED'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'abstracts' && (
            <div className="space-y-5">
              <div className="rounded-xl border border-[#E4E1F2] bg-white p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#1B1550]">
                    {isId ? 'Komite Ilmiah & Portal Reviewer Abstrak' : 'Scientific Committee & Abstract Reviewer Portal'}
                  </h2>
                  <p className="text-xs text-[#332E4D]">
                    {isId
                      ? 'Aktifkan mode Double-Blind untuk menyembunyikan identitas penulis dan institusi selama penilaian.'
                      : 'Enable Double-Blind mode to redact author identity and institution during scoring.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void exportAbstractsExcel(overview.abstracts)}
                    className="inline-flex items-center gap-1.5 rounded-[5px] bg-[#1B1550] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#302072] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#FDE449]" />
                    <span>{isId ? 'Ekspor Abstrak (.xlsx)' : 'Export Abstracts (.xlsx)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDoubleBlind((v) => !v)}
                    className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                      doubleBlind ? 'bg-[#302072] text-white border-[#302072]' : 'bg-white text-[#332E4D] border-[#E4E1F2]'
                    }`}
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>{doubleBlind ? 'Double-Blind: ON' : 'Double-Blind: OFF'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {overview.abstracts.map((abs) => (
                  <div key={abs.id} className="rounded-xl border border-[#E4E1F2] bg-white p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1 max-w-3xl">
                        <div className="text-xs font-mono text-[#332E4D]">
                          {abs.abstractCode} · {abs.presentationType} · {abs.topicTrack} · {abs.fileName} ({abs.scanStatus})
                        </div>
                        <h3 className="font-display text-xl font-bold text-[#1B1550]">{abs.title}</h3>
                        <p className="text-xs text-[#332E4D]">
                          {doubleBlind
                            ? isId
                              ? 'Identitas Penulis & Institusi Disamarkan (Mode Double-Blind)'
                              : 'Author & Institution Redacted (Double-Blind Active)'
                            : `${abs.authorName} · ${abs.institution}, ${abs.country}`}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-bold text-[#1B1550]">{abs.status}</span>
                    </div>

                    <p className="text-sm text-[#332E4D] leading-relaxed">{abs.summary}</p>

                    {reviewTarget === abs.abstractCode ? (
                      <div className="rounded-lg bg-[#F7F7FD] border border-[#E4E1F2] p-4 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs text-[#332E4D] mb-1">Score (1–100)</label>
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={reviewScore}
                              onChange={(e) => setReviewScore(Number(e.target.value))}
                              className="w-full rounded-md border border-[#E4E1F2] bg-white px-3 py-2 text-sm font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-[#332E4D] mb-1">Recommendation</label>
                            <select
                              value={reviewRec}
                              onChange={(e) => setReviewRec(e.target.value as 'Accept' | 'Revision Required' | 'Reject')}
                              className="w-full rounded-md border border-[#E4E1F2] bg-white px-3 py-2 text-sm"
                            >
                              <option value="Accept">Accept</option>
                              <option value="Revision Required">Revision Required</option>
                              <option value="Reject">Reject</option>
                            </select>
                          </div>
                        </div>
                        <textarea
                          rows={2}
                          value={reviewComments}
                          onChange={(e) => setReviewComments(e.target.value)}
                          placeholder="Structured peer-review feedback for the author..."
                          className="w-full rounded-md border border-[#E4E1F2] bg-white px-3 py-2 text-sm"
                        />
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleSubmitReview(abs.abstractCode)}
                            className="rounded-md bg-[#302072] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
                          >
                            {isId ? 'Publikasikan Keputusan' : 'Publish Review Decision'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setReviewTarget(null)}
                            className="text-xs text-[#332E4D] cursor-pointer"
                          >
                            {isId ? 'Batal' : 'Cancel'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-4">
                        <button
                          type="button"
                          onClick={() => setReviewTarget(abs.abstractCode)}
                          className="text-xs font-semibold text-[#1B1550] hover:underline underline-offset-4 decoration-[#FDE449] decoration-2 cursor-pointer"
                        >
                          {isId ? 'Beri Skor & Keputusan Review →' : 'Score & Publish Decision →'}
                        </button>
                        {abs.hasStoredFile && (
                          <button
                            type="button"
                            onClick={() => handleDownloadAbstract(abs.abstractCode)}
                            className="inline-flex items-center gap-1.5 rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] px-3 py-1.5 text-xs font-semibold text-[#1B1550] hover:border-[#1B1550] cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>{isId ? 'Unduh Naskah (Pre-signed 15m)' : 'Download Manuscript (15m URL)'}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'checkin' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 rounded-xl border border-[#E4E1F2] bg-white p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl font-bold text-[#1B1550]">
                      {isId ? 'Pemindai QR Kriptografis & Check-in Atomik' : 'Cryptographic QR Scanner & Atomic Check-in Desk'}
                    </h2>
                    <p className="text-xs text-[#332E4D]">
                      {isId
                        ? 'Memverifikasi tanda tangan HMAC-SHA256 & mencegah pemindaian ganda secara atomik (<100ms).'
                        : 'Verifies HMAC-SHA256 token integrity and blocks duplicate gate scans atomically (<100ms).'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void exportAttendanceExcel(overview.registrations)}
                    className="inline-flex items-center gap-1.5 rounded-[5px] bg-[#1B1550] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#302072] cursor-pointer shrink-0"
                  >
                    <Download className="w-3.5 h-3.5 text-[#FDE449]" />
                    <span>{isId ? 'Rekap Kehadiran (.xlsx)' : 'Export Attendance (.xlsx)'}</span>
                  </button>
                </div>

                {/* Encrypted Offline Check-in Cache Control (Venue DR) */}
                <div className="rounded-[5px] border border-[#D8D4EB] bg-[#FAF9FE] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#332E4D] space-y-0.5">
                    <div className="font-semibold text-[#1B1550]">
                      {isId ? 'Mode Cadangan Offline Terenkripsi (IndexedDB AES-GCM)' : 'Encrypted Offline Fallback (IndexedDB AES-GCM)'}
                    </div>
                    <div className="font-mono text-[11px]">
                      {offlineStats.cachedCount} {isId ? 'tiket tersimpan' : 'tickets cached'} · {offlineStats.pendingSyncCount}{' '}
                      {isId ? 'antrean sync' : 'pending sync'}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={offlineBusy}
                      onClick={handleDownloadOfflineRoster}
                      className="rounded-[5px] border border-[#1B1550] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B1550] hover:bg-[#1B1550] hover:text-white cursor-pointer disabled:opacity-50"
                    >
                      {isId ? 'Unduh Cache Offline' : 'Download Offline Cache'}
                    </button>
                    {offlineStats.pendingSyncCount > 0 && (
                      <button
                        type="button"
                        disabled={offlineBusy}
                        onClick={handleSyncOfflineQueue}
                        className="rounded-[5px] bg-[#FDE449] px-3 py-1.5 text-xs font-semibold text-[#120D3A] hover:bg-[#f5d828] cursor-pointer disabled:opacity-50"
                      >
                        {isId ? `Sinkronkan (${offlineStats.pendingSyncCount})` : `Sync Queue (${offlineStats.pendingSyncCount})`}
                      </button>
                    )}
                  </div>
                </div>

                <QrCameraScanner
                  isId={isId}
                  onScan={(decodedText) => {
                    setQrInput(decodedText);
                    void handleRunCheckin({ qrPayload: decodedText });
                  }}
                />

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (qrInput.trim()) handleRunCheckin({ qrPayload: qrInput.trim() });
                  }}
                  className="space-y-3"
                >
                  <label className="block text-xs font-medium text-[#332E4D]">
                    {isId ? 'Tempel / Pindai Payload QR E-Ticket' : 'Scan / Paste E-Ticket QR Payload'}
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      value={qrInput}
                      onChange={(e) => setQrInput(e.target.value)}
                      placeholder="APPC26|APPC-2026-1001|TKT-...|..."
                      className="flex-1 rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-xs font-mono"
                    />
                    <button
                      type="submit"
                      className="rounded-md bg-[#302072] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1B1550] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {isId ? 'Validasi QR' : 'Validate QR'}
                    </button>
                  </div>
                </form>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (manualRegInput.trim()) handleRunCheckin({ registrationNumber: manualRegInput.trim() });
                  }}
                  className="space-y-3 border-t border-[#E4E1F2] pt-5"
                >
                  <label className="block text-xs font-medium text-[#332E4D]">
                    {isId ? 'Check-in Manual (Cadangan bila baterai ponsel peserta habis)' : 'Manual Fallback Check-in (by Registration Number)'}
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      value={manualRegInput}
                      onChange={(e) => setManualRegInput(e.target.value)}
                      placeholder="APPC-2026-1003"
                      className="flex-1 rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3.5 py-2.5 text-xs font-mono"
                    />
                    <button
                      type="submit"
                      className="rounded-md border border-[#302072] px-5 py-2.5 text-xs font-semibold text-[#1B1550] hover:bg-[#302072] hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {isId ? 'Check-in Manual' : 'Manual Check-in'}
                    </button>
                  </div>
                </form>

                <div className="border-t border-[#E4E1F2] pt-5 space-y-2.5">
                  <div className="text-xs font-medium text-[#332E4D]">
                    {isId ? 'Simulasi Cepat Pemindaian Kamera Gate A:' : 'Quick Gate A Scan Simulation:'}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {overview.registrations
                      .filter((r) => r.ticket)
                      .slice(0, 4)
                      .map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            if (r.ticket) {
                              setQrInput(r.ticket.qrPayload);
                              handleRunCheckin({ qrPayload: r.ticket.qrPayload });
                            }
                          }}
                          className="rounded-md border border-[#E4E1F2] bg-[#F7F7FD] px-3 py-1.5 text-xs font-mono text-[#1B1550] hover:border-[#302072] cursor-pointer"
                        >
                          Scan {r.registrationNumber} ({r.ticket?.checkedInAt ? 'Already In' : 'Fresh'})
                        </button>
                      ))}
                    <button
                      type="button"
                      onClick={() => {
                        const forged = 'APPC26|APPC-2026-9999|TKT-FAKE|ABC123|0000000000000000';
                        setQrInput(forged);
                        handleRunCheckin({ qrPayload: forged });
                      }}
                      className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-mono text-red-700 cursor-pointer"
                    >
                      Test Forged QR
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5">
                {checkinResult ? (
                  <div
                    className={`rounded-xl border p-7 space-y-4 ${
                      checkinResult.result === 'VALID'
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                        : 'bg-red-50 border-red-300 text-red-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="inline-flex items-center gap-2 font-mono text-sm font-bold">
                        {checkinResult.result === 'VALID' ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                        ) : (
                          <AlertTriangle className="w-5 h-5 text-red-700" />
                        )}
                        <span>{checkinResult.result}</span>
                      </div>
                      {typeof checkinResult.latencyMs === 'number' && (
                        <span className="font-mono text-xs tabular-nums">{checkinResult.latencyMs} ms</span>
                      )}
                    </div>

                    {checkinResult.delegateName && (
                      <div className="space-y-1">
                        <div className="font-display text-2xl font-bold">{checkinResult.delegateName}</div>
                        <div className="font-mono text-xs">{checkinResult.registrationNumber}</div>
                        {checkinResult.institution && <div className="text-xs">{checkinResult.institution}</div>}
                      </div>
                    )}

                    {checkinResult.message && <p className="text-sm">{checkinResult.message}</p>}

                    {checkinResult.checkedInAt && (
                      <div className="text-xs font-mono border-t border-black/10 pt-3">
                        Checked in: {formatDateTime(checkinResult.checkedInAt, locale)}
                        {checkinResult.checkedInBy ? ` · ${checkinResult.checkedInBy}` : ''}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#E4E1F2] bg-white p-8 text-center text-sm text-[#332E4D]">
                    {isId
                      ? 'Hasil verifikasi pemindaian QR (VALID / DUPLIKAT / INVALID) akan tampil instan di sini.'
                      : 'Instant QR verification readout (VALID / DUPLICATE / INVALID) will appear here.'}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
