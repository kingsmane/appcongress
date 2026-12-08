import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * APPC 2026 — k6 Load & Stress Test (1,000 to 5,000 CCU)
 * Run: k6 run -e BASE_URL=https://appcongress.vercel.app scripts/loadtest-k6.js
 */
export const options = {
  stages: [
    { duration: '1m', target: 500 },
    { duration: '2m', target: 1500 },
    { duration: '3m', target: 5000 },
    { duration: '2m', target: 5000 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.001'], // < 0.1% error rate (PRD target)
    http_req_duration: ['p(95)<300'], // p95 latency < 300ms
    'http_req_duration{group:public_edge}': ['p(95)<150'], // Edge CDN < 150ms TTFB
  },
};

const BASE_URL = __ENV.BASE_URL || 'https://appcongress.vercel.app';

export default function () {
  const roll = Math.random();

  if (roll < 0.85) {
    // 85% Public Read Traffic (Edge-Cached /id, /en, bootstrap, tracker)
    const locale = Math.random() < 0.5 ? 'id' : 'en';
    const pageRes = http.get(`${BASE_URL}/${locale}`, { tags: { group: 'public_edge' } });
    check(pageRes, { 'public page 200': (r) => r.status === 200 });

    const bootRes = http.get(`${BASE_URL}/api/public/bootstrap`, { tags: { group: 'public_edge' } });
    check(bootRes, { 'bootstrap 200': (r) => r.status === 200 });
  } else if (roll < 0.95) {
    // 10% Public Abstract Tracker
    const trkRes = http.get(`${BASE_URL}/api/abstracts/public-tracker`, { tags: { group: 'public_edge' } });
    check(trkRes, { 'tracker 200': (r) => r.status === 200 });
  } else {
    // 5% Dynamic Health & Payment Config / Verification probes
    const healthRes = http.get(`${BASE_URL}/api/health`, { tags: { group: 'dynamic_api' } });
    check(healthRes, { 'health ok': (r) => r.status === 200 });
  }

  sleep(1);
}
