import type { Currency, Locale } from '../shared/types';

export function formatMoney(amount: number, currency: Currency, locale: Locale): string {
  if (currency === 'IDR') {
    return new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);
  }
  return new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatSessionTimeRange(
  startIso: string,
  endIso: string,
  timezoneMode: 'venue' | 'local',
  locale: Locale,
): { timeRange: string; tzLabel: string } {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const timeZone = timezoneMode === 'venue' ? 'Asia/Makassar' : Intl.DateTimeFormat().resolvedOptions().timeZone;
  const loc = locale === 'id' ? 'id-ID' : 'en-GB';

  const fmt = new Intl.DateTimeFormat(loc, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
  });

  const tzPart =
    timezoneMode === 'venue'
      ? 'WITA'
      : new Intl.DateTimeFormat('en-US', { timeZoneName: 'short', timeZone })
          .formatToParts(start)
          .find((p) => p.type === 'timeZoneName')?.value || timeZone;

  return {
    timeRange: `${fmt.format(start)}–${fmt.format(end)}`,
    tzLabel: tzPart,
  };
}

export function formatDateTime(iso: string, locale: Locale): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

/**
 * Generates a clean downloadable plain-text/HTML printable document without external dependencies.
 */
export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
