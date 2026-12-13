import pg from 'pg';

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.warn('DATABASE_URL is not configured');
}

// Reuse the pool across warm Vercel invocations and keep the per-instance
// connection count modest. Use Neon’s pooled connection string in production.
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl:
    process.env.NODE_ENV === 'production'
      ? { rejectUnauthorized: false }
      : undefined,
  max: 3,
  idleTimeoutMillis: 20_000,
  connectionTimeoutMillis: 10_000,
  keepAlive: true,
});

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error);
});
