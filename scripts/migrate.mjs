#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { neon } from '@neondatabase/serverless';

async function loadEnv() {
  const here = dirname(fileURLToPath(import.meta.url));
  const root = resolve(here, '..');
  const candidates = ['.env.local', '.env'];
  for (const name of candidates) {
    try {
      const raw = await readFile(resolve(root, name), 'utf8');
      for (const line of raw.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eq = trimmed.indexOf('=');
        if (eq === -1) continue;
        const key = trimmed.slice(0, eq).trim();
        let value = trimmed.slice(eq + 1).trim();
        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1);
        }
        if (!(key in process.env)) {
          process.env[key] = value;
        }
      }
    } catch {
      // file doesn't exist — ignore
    }
  }
  return root;
}

async function main() {
  const root = await loadEnv();
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error(
      'DATABASE_URL is not set. Add it to .env.local or export it before running.',
    );
    process.exit(1);
  }

  const sql = neon(url);
  const schemaPath = resolve(root, 'db', 'schema.sql');
  const schema = await readFile(schemaPath, 'utf8');

  const statements = schema
    .split(/;\s*\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  for (const stmt of statements) {
    console.log(`> ${stmt.split('\n')[0].slice(0, 80)}…`);
    await sql.query(stmt);
  }

  console.log('Migration complete.');
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
