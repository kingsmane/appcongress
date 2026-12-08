export type Locale = 'en' | 'id';
export type Currency = 'USD' | 'IDR';

export type PublicPageId =
  | 'home'
  | 'about'
  | 'program'
  | 'speakers'
  | 'registration'
  | 'abstracts'
  | 'sponsorship'
  | 'venue'
  | 'contact'
  | 'admin';

export type AdminRole =
  | 'SUPER_ADMIN'
  | 'EVENT_ADMIN'
  | 'FINANCE_OFFICER'
  | 'SCIENTIFIC_REVIEWER'
  | 'CHECKIN_OFFICER';

export type RegistrationStatus = 'DRAFT' | 'PENDING_PAYMENT' | 'PAID' | 'CANCELLED';
export type AbstractStatus = 'Submitted' | 'Under Review' | 'Revision Required' | 'Accepted' | 'Rejected';

export interface BilingualText {
  en: string;
  id: string;
}

export interface TicketCategory {
  id: string;
  code: string;
  name: BilingualText;
  description: BilingualText;
  delegateType: 'international' | 'local_specialist' | 'resident_nurse';
  earlyBirdUSD: number;
  regularUSD: number;
  earlyBirdIDR: number;
  regularIDR: number;
  quota: number;
  registeredCount: number;
  isEarlyBirdActive: boolean;
}

export interface WorkshopOption {
  id: string;
  code: string;
  title: BilingualText;
  dateLabel: BilingualText;
  priceUSD: number;
  priceIDR: number;
  quota: number;
  enrolledCount: number;
}

export interface ETicketRecord {
  id: string;
  registrationNumber: string;
  qrPayload: string;
  issuedAt: string;
  checkedInAt: string | null;
  checkedInBy: string | null;
  locale: Locale;
}

export interface PaymentRecord {
  id: string;
  registrationNumber: string;
  gateway: 'Xendit' | 'Stripe' | 'Midtrans' | 'Manual';
  method: string;
  currency: Currency;
  amount: number;
  status: 'PAID' | 'FAILED' | 'EXPIRED' | 'PENDING';
  externalRef: string;
  paidAt: string | null;
  createdAt: string;
}

export interface RegistrationRecord {
  id: string;
  registrationNumber: string;
  titlePrefix: string;
  fullName: string;
  titleSuffix: string;
  email: string;
  phone: string;
  countryCode: string;
  countryName: string;
  region: 'Asia-Pacific' | 'Global';
  institution: string;
  categoryId: string;
  categoryName: BilingualText;
  workshopIds: string[];
  currency: Currency;
  totalAmount: number;
  preferredLocale: Locale;
  status: RegistrationStatus;
  consentAccepted: boolean;
  certificateNumber?: string | null;
  certificateOverride?: boolean;
  createdAt: string;
  updatedAt: string;
  ticket: ETicketRecord | null;
  payments: PaymentRecord[];
}

export interface WebhookLogRecord {
  id: string;
  gateway: string;
  idempotencyKey: string;
  registrationNumber: string;
  eventType: string;
  signatureValid: boolean;
  status: string;
  receivedAt: string;
}

export interface AbstractReviewRecord {
  id: string;
  reviewerName: string;
  score: number;
  recommendation: 'Accept' | 'Revision Required' | 'Reject';
  comments: string;
  reviewedAt: string;
}

export interface AbstractRecord {
  id: string;
  abstractCode: string;
  title: string;
  authorName: string;
  authorEmail: string;
  institution: string;
  country: string;
  topicTrack: string;
  presentationType: 'Oral' | 'E-Poster';
  summary: string;
  fileName: string;
  fileSizeBytes: number;
  fileChecksum: string;
  hasStoredFile?: boolean;
  scanStatus: 'CLEAN';
  status: AbstractStatus;
  assignedReviewers: string[];
  reviews: AbstractReviewRecord[];
  submittedAt: string;
}

export interface InquiryRecord {
  id: string;
  type: 'contact' | 'sponsorship';
  name: string;
  email: string;
  organization: string;
  subject: string;
  message: string;
  tierInterest?: string;
  locale: Locale;
  status: 'Open' | 'Replied';
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actor: string;
  role: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  ipAddress: string;
  createdAt: string;
}

export interface CmsContentState {
  heroAnnouncement: BilingualText;
  heroTitle: BilingualText;
  heroSubtitle: BilingualText;
  chairMessageLead: BilingualText;
  chairMessageBody: BilingualText;
  secretariatNotice: BilingualText;
  lastRevalidatedAt: string;
}

export interface AdminDashboardAnalytics {
  totalRegistrations: number;
  paidCount: number;
  pendingCount: number;
  checkedInCount: number;
  asiaPacificCount: number;
  globalCount: number;
  revenueIDR: number;
  revenueUSD: number;
  totalAbstracts: number;
  acceptedAbstracts: number;
  openInquiries: number;
  dailyTrend: Array<{ label: string; count: number }>;
  countryBreakdown: Array<{ country: string; count: number }>;
}
