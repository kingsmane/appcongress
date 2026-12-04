import type { NextFunction, Request, Response } from 'express';

const localStore = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: Request): string {
  return (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || '127.0.0.1';
}

export function isDistributedRateLimitEnabled(): boolean {
  return Boolean(
    (process.env.UPSTASH_REDIS_REST_URL || '').trim() &&
      (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim(),
  );
}

async function checkUpstashLimit(key: string, maxRequests: number, windowSeconds: number): Promise<boolean> {
  const baseUrl = (process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/$/, '');
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();

  // Atomic Redis pipeline: INCR key + EXPIRE key windowSeconds NX
  const res = await fetch(`${baseUrl}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([
      ['INCR', key],
      ['EXPIRE', key, String(windowSeconds), 'NX'],
    ]),
  });

  if (!res.ok) {
    throw new Error(`Upstash REST error: ${res.status}`);
  }

  const results = (await res.json()) as Array<{ result?: number }>;
  const count = Number(results?.[0]?.result ?? 1);
  return count <= maxRequests;
}

/**
 * Distributed rate limiter (Upstash Redis REST) with automatic local in-memory fallback.
 * Safe for Vercel Serverless high-concurrency bursts.
 */
export function rateLimit(maxRequests: number, windowMs: number) {
  const windowSeconds = Math.max(1, Math.ceil(windowMs / 1000));

  return async (req: Request, res: Response, next: NextFunction) => {
    const ip = getClientIp(req);
    const key = `rl:${req.path}:${ip}`;

    if (isDistributedRateLimitEnabled()) {
      try {
        const allowed = await checkUpstashLimit(key, maxRequests, windowSeconds);
        if (!allowed) {
          return res.status(429).json({
            error: 'Too many requests. Please wait a moment before trying again.',
          });
        }
        return next();
      } catch (err) {
        console.warn('[RateLimit] Upstash unreachable, falling back to local limiter:', err);
      }
    }

    const now = Date.now();
    const record = localStore.get(key);
    if (!record || record.resetAt < now) {
      localStore.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (record.count >= maxRequests) {
      return res.status(429).json({
        error: 'Too many requests. Please wait a moment before trying again.',
      });
    }
    record.count += 1;
    return next();
  };
}
