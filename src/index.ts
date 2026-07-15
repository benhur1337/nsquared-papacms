import { neon, neonConfig } from '@neondatabase/serverless';
import { buildRelations } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './db/schema';

const RETRYABLE_FETCH_ATTEMPTS = 3;

// Neon's serverless driver issues one HTTPS fetch per query with no retry of
// its own. A cold compute (autosuspend) or a transient network blip surfaces
// as a bare `fetch failed` / connect-timeout error on the very first query,
// which Drizzle then wraps as an opaque DrizzleQueryError. Retry transport
// failures here so a cold start doesn't crash the page.
neonConfig.fetchFunction = async (input: RequestInfo | URL, init?: RequestInit) => {
  for (let attempt = 1; attempt <= RETRYABLE_FETCH_ATTEMPTS; attempt++) {
    try {
      return await fetch(input, init);
    } catch (error) {
      if (attempt === RETRYABLE_FETCH_ATTEMPTS) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 300));
    }
  }
  throw new Error('unreachable');
};

const sql = neon(process.env.DATABASE_URL!);
const relations = buildRelations(schema, {});

export const db = drizzle({ client: sql, relations });
