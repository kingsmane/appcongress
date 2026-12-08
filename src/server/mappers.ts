import type {
  Abstract as PrismaAbstract,
  AbstractReview as PrismaAbstractReview,
  AuditLog as PrismaAuditLog,
  CmsContent as PrismaCmsContent,
  ETicket as PrismaETicket,
  Inquiry as PrismaInquiry,
  Payment as PrismaPayment,
  Registration as PrismaRegistration,
  TicketCategory as PrismaTicketCategory,
  WebhookLog as PrismaWebhookLog,
  WorkshopOption as PrismaWorkshopOption,
} from '@prisma/client';
import type {
  AbstractRecord,
  AbstractStatus,
  AuditLogRecord,
  CmsContentState,
  Currency,
  ETicketRecord,
  InquiryRecord,
  Locale,
  PaymentRecord,
  RegistrationRecord,
  RegistrationStatus,
  TicketCategory,
  WebhookLogRecord,
  WorkshopOption,
} from '../shared/types.js';

export function mapCategory(row: PrismaTicketCategory): TicketCategory {
  return {
    id: row.id,
    code: row.code,
    name: { en: row.nameEn, id: row.nameId },
    description: { en: row.descriptionEn, id: row.descriptionId },
    delegateType: row.delegateType as TicketCategory['delegateType'],
    earlyBirdUSD: row.earlyBirdUSD,
    regularUSD: row.regularUSD,
    earlyBirdIDR: Number(row.earlyBirdIDR),
    regularIDR: Number(row.regularIDR),
    quota: row.quota,
    registeredCount: row.registeredCount,
    isEarlyBirdActive: row.isEarlyBirdActive,
  };
}

export function mapWorkshop(row: PrismaWorkshopOption): WorkshopOption {
  return {
    id: row.id,
    code: row.code,
    title: { en: row.titleEn, id: row.titleId },
    dateLabel: { en: row.dateLabelEn, id: row.dateLabelId },
    priceUSD: row.priceUSD,
    priceIDR: Number(row.priceIDR),
    quota: row.quota,
    enrolledCount: row.enrolledCount,
  };
}

export function mapCms(row: PrismaCmsContent): CmsContentState {
  return {
    heroAnnouncement: { en: row.heroAnnouncementEn, id: row.heroAnnouncementId },
    heroTitle: { en: row.heroTitleEn, id: row.heroTitleId },
    heroSubtitle: { en: row.heroSubtitleEn, id: row.heroSubtitleId },
    chairMessageLead: { en: row.chairMessageLeadEn, id: row.chairMessageLeadId },
    chairMessageBody: { en: row.chairMessageBodyEn, id: row.chairMessageBodyId },
    secretariatNotice: { en: row.secretariatNoticeEn, id: row.secretariatNoticeId },
    lastRevalidatedAt: row.lastRevalidatedAt.toISOString(),
  };
}

export function mapTicket(row: PrismaETicket): ETicketRecord {
  return {
    id: row.id,
    registrationNumber: row.registrationNumber,
    qrPayload: row.qrPayload,
    issuedAt: row.issuedAt.toISOString(),
    checkedInAt: row.checkedInAt ? row.checkedInAt.toISOString() : null,
    checkedInBy: row.checkedInBy,
    locale: row.locale as Locale,
  };
}

export function mapPayment(row: PrismaPayment): PaymentRecord {
  return {
    id: row.id,
    registrationNumber: row.registrationNumber,
    gateway: row.gateway as PaymentRecord['gateway'],
    method: row.method,
    currency: row.currency as Currency,
    amount: Number(row.amount),
    status: row.status as PaymentRecord['status'],
    externalRef: row.externalRef,
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export type RegistrationWithRelations = PrismaRegistration & {
  category: PrismaTicketCategory;
  ticket: PrismaETicket | null;
  payments: PrismaPayment[];
};

export function mapRegistration(row: RegistrationWithRelations): RegistrationRecord {
  return {
    id: row.id,
    registrationNumber: row.registrationNumber,
    titlePrefix: row.titlePrefix,
    fullName: row.fullName,
    titleSuffix: row.titleSuffix,
    email: row.email,
    phone: row.phone,
    countryCode: row.countryCode,
    countryName: row.countryName,
    region: row.region as RegistrationRecord['region'],
    institution: row.institution,
    categoryId: row.categoryId,
    categoryName: { en: row.category.nameEn, id: row.category.nameId },
    workshopIds: row.workshopIds,
    currency: row.currency as Currency,
    totalAmount: Number(row.totalAmount),
    preferredLocale: row.preferredLocale as Locale,
    status: row.status as RegistrationStatus,
    consentAccepted: row.consentAccepted,
    certificateNumber: row.certificateNumber ?? null,
    certificateOverride: row.certificateOverride,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    ticket: row.ticket ? mapTicket(row.ticket) : null,
    payments: row.payments.map(mapPayment),
  };
}

export function mapWebhookLog(row: PrismaWebhookLog): WebhookLogRecord {
  return {
    id: row.id,
    gateway: row.gateway,
    idempotencyKey: row.idempotencyKey,
    registrationNumber: row.registrationNumber,
    eventType: row.eventType,
    signatureValid: row.signatureValid,
    status: row.status,
    receivedAt: row.receivedAt.toISOString(),
  };
}

export type AbstractWithReviews = PrismaAbstract & {
  reviews: PrismaAbstractReview[];
};

export function mapAbstractStatus(status: string): AbstractStatus {
  if (status === 'UnderReview') return 'Under Review';
  if (status === 'RevisionRequired') return 'Revision Required';
  return status as AbstractStatus;
}

export function mapAbstract(row: AbstractWithReviews): AbstractRecord {
  return {
    id: row.id,
    abstractCode: row.abstractCode,
    title: row.title,
    authorName: row.authorName,
    authorEmail: row.authorEmail,
    institution: row.institution,
    country: row.country,
    topicTrack: row.topicTrack,
    presentationType: row.presentationType as AbstractRecord['presentationType'],
    summary: row.summary,
    fileName: row.fileName,
    fileSizeBytes: row.fileSizeBytes,
    fileChecksum: row.fileChecksum,
    hasStoredFile: Boolean(row.fileStorageKey),
    scanStatus: 'CLEAN',
    status: mapAbstractStatus(row.status),
    assignedReviewers: row.assignedReviewers,
    reviews: row.reviews.map((rev) => ({
      id: rev.id,
      reviewerName: rev.reviewerName,
      score: rev.score,
      recommendation: rev.recommendation as 'Accept' | 'Revision Required' | 'Reject',
      comments: rev.comments,
      reviewedAt: rev.reviewedAt.toISOString(),
    })),
    submittedAt: row.submittedAt.toISOString(),
  };
}

export function mapInquiry(row: PrismaInquiry): InquiryRecord {
  return {
    id: row.id,
    type: row.type as InquiryRecord['type'],
    name: row.name,
    email: row.email,
    organization: row.organization,
    subject: row.subject,
    message: row.message,
    tierInterest: row.tierInterest ?? undefined,
    locale: row.locale as Locale,
    status: row.status as InquiryRecord['status'],
    createdAt: row.createdAt.toISOString(),
  };
}

export function mapAuditLog(row: PrismaAuditLog): AuditLogRecord {
  return {
    id: row.id,
    actor: row.actor,
    role: row.role,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    summary: row.summary,
    ipAddress: row.ipAddress,
    createdAt: row.createdAt.toISOString(),
  };
}
