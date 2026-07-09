import { neon } from '@neondatabase/serverless';
import { buildRelations } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './db/schema';

const sql = neon(process.env.DATABASE_URL!);
const relations = buildRelations(schema, {});

export const db = drizzle({ client: sql, relations });
