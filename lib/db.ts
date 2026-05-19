import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

let cachedSql: NeonQueryFunction<false, false> | null = null;

/**
 * Returns a cached Neon SQL tagged-template function.
 *
 * Uses the HTTP-based Neon serverless driver — perfect for short-lived
 * Vercel functions because it doesn't keep a TCP pool open between invocations.
 */
export function getSql(): NeonQueryFunction<false, false> {
  if (cachedSql) return cachedSql;

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      'DATABASE_URL is not set. Add it to your environment (Vercel project settings or .env.local).',
    );
  }

  cachedSql = neon(url);
  return cachedSql;
}
