import type { AbstractRecord, RegistrationRecord, WebhookLogRecord } from '../shared/types';

export async function exportFinanceAndRegistrationsExcel(
  registrations: RegistrationRecord[],
  webhookLogs: WebhookLogRecord[],
) {
  const XLSX = await import('xlsx');

  const regRows = registrations.map((r) => ({
    'Reg Number': r.registrationNumber,
    'Title Prefix': r.titlePrefix,
    'Full Name': r.fullName,
    'Title Suffix': r.titleSuffix,
    Email: r.email,
    Phone: r.phone,
    Country: r.countryName,
    Region: r.region,
    Institution: r.institution,
    Category: r.categoryName.en,
    Currency: r.currency,
    'Total Amount': r.totalAmount,
    Status: r.status,
    Locale: r.preferredLocale.toUpperCase(),
    'Checked In At': r.ticket?.checkedInAt ?? '',
    'Checked In By': r.ticket?.checkedInBy ?? '',
    'P2KB Certificate No': r.certificateNumber ?? '',
    'Certificate Override': r.certificateOverride ? 'YES' : 'NO',
    'Created At': r.createdAt,
  }));

  const whRows = webhookLogs.map((w) => ({
    Gateway: w.gateway,
    'Reg Number': w.registrationNumber,
    'Event Type': w.eventType,
    'Idempotency Key': w.idempotencyKey,
    'Signature Valid': w.signatureValid ? 'YES' : 'NO',
    Status: w.status,
    'Received At': w.receivedAt,
  }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(regRows), 'Registrations');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(whRows), 'Webhook_Logs');

  const dateTag = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `APPC2026-Registrations-Finance-${dateTag}.xlsx`);
}

export async function exportAbstractsExcel(abstracts: AbstractRecord[]) {
  const XLSX = await import('xlsx');

  const rows = abstracts.map((a) => {
    const avgScore =
      a.reviews.length > 0
        ? Math.round(a.reviews.reduce((sum, r) => sum + r.score, 0) / a.reviews.length)
        : '';
    return {
      'Abstract Code': a.abstractCode,
      Title: a.title,
      'Author Name': a.authorName,
      'Author Email': a.authorEmail,
      Institution: a.institution,
      Country: a.country,
      'Topic Track': a.topicTrack,
      'Presentation Type': a.presentationType,
      Status: a.status,
      'Review Count': a.reviews.length,
      'Average Score': avgScore,
      'File Name': a.fileName,
      'Stored in R2/S3': a.hasStoredFile ? 'YES' : 'NO',
      'Submitted At': a.submittedAt,
    };
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Abstracts');

  const dateTag = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `APPC2026-Scientific-Abstracts-${dateTag}.xlsx`);
}

export async function exportAttendanceExcel(registrations: RegistrationRecord[]) {
  const XLSX = await import('xlsx');

  const rows = registrations
    .filter((r) => r.status === 'PAID')
    .map((r) => ({
      'Reg Number': r.registrationNumber,
      'Delegate Name': `${r.titlePrefix} ${r.fullName}${r.titleSuffix ? `, ${r.titleSuffix}` : ''}`.trim(),
      Institution: r.institution,
      Country: r.countryName,
      Category: r.categoryName.en,
      'Ticket ID': r.ticket?.id ?? '',
      'Check-in Status': r.ticket?.checkedInAt ? 'CHECKED IN' : 'NOT YET',
      'Checked In At': r.ticket?.checkedInAt ?? '',
      'Checked In By': r.ticket?.checkedInBy ?? '',
      'P2KB Certificate Eligible': r.ticket?.checkedInAt || r.certificateOverride ? 'YES' : 'NO',
      'Certificate Number': r.certificateNumber ?? '',
    }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Attendance_P2KB');

  const dateTag = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `APPC2026-Attendance-P2KB-${dateTag}.xlsx`);
}
