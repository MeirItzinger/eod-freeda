#!/usr/bin/env node
/**
 * One-shot helper to push DATABASE_URL from .env.local to a Vercel project's
 * `preview` environment via the REST API.
 *
 * We need this because Windows' npx.cmd wrapper mangles values containing `&`,
 * which the Neon connection string has (channel_binding=require, etc).
 *
 * Reads:
 *   - .env.local for the DATABASE_URL value
 *   - .vercel/repo.json for projectId + orgId
 *   - %APPDATA%/com.vercel.cli/Data/auth.json for the auth token
 *
 * Usage:
 *   node scripts/push-env.mjs preview
 *   node scripts/push-env.mjs preview production development
 *   node scripts/push-env.mjs --project=eod-freeda-nhri production preview development
 */

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');

const ALLOWED = new Set(['production', 'preview', 'development']);
const args = process.argv.slice(2);
const projectArg = args
  .find((a) => a.startsWith('--project='))
  ?.split('=')[1];
const targets = args.filter((t) => ALLOWED.has(t));
if (targets.length === 0) {
  console.error(
    'Usage: node scripts/push-env.mjs [--project=name] <production|preview|development> [...more]',
  );
  process.exit(1);
}

const envFile = await readFile(resolve(root, '.env.local'), 'utf8');
const match = envFile.match(/^DATABASE_URL=(.+)$/m);
if (!match) {
  console.error('DATABASE_URL not found in .env.local');
  process.exit(1);
}
const value = match[1].trim();

const repoJson = JSON.parse(
  await readFile(resolve(root, '.vercel', 'repo.json'), 'utf8'),
);
const linkedProject = repoJson.projects?.[0];
if (!linkedProject?.id) {
  console.error('No linked project found in .vercel/repo.json');
  process.exit(1);
}
const teamId = linkedProject.orgId;

const authPath =
  process.env.APPDATA && `${process.env.APPDATA}\\com.vercel.cli\\Data\\auth.json`;
if (!authPath) {
  console.error('APPDATA env var not set; cannot locate Vercel auth.json');
  process.exit(1);
}
const auth = JSON.parse(await readFile(authPath, 'utf8'));
const token = auth.token;
if (!token) {
  console.error('No token in Vercel auth.json — run `vercel login` first.');
  process.exit(1);
}

let projectId = linkedProject.id;
let projectName = linkedProject.name;
if (projectArg && projectArg !== linkedProject.name) {
  const teamQ = teamId ? `?teamId=${encodeURIComponent(teamId)}` : '';
  const lookup = await fetch(
    `https://api.vercel.com/v9/projects/${encodeURIComponent(projectArg)}${teamQ}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!lookup.ok) {
    console.error(
      `Could not find project "${projectArg}": HTTP ${lookup.status}`,
    );
    console.error(await lookup.text());
    process.exit(1);
  }
  const proj = await lookup.json();
  projectId = proj.id;
  projectName = proj.name;
}

const teamQuery = teamId
  ? `?teamId=${encodeURIComponent(teamId)}&upsert=true`
  : '?upsert=true';
const url = `https://api.vercel.com/v10/projects/${projectId}/env${teamQuery}`;

const body = {
  key: 'DATABASE_URL',
  value,
  type: 'encrypted',
  target: targets,
};

const res = await fetch(url, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(body),
});

const text = await res.text();
let json;
try {
  json = JSON.parse(text);
} catch {
  json = text;
}

if (!res.ok) {
  console.error(`Vercel API ${res.status}:`);
  console.error(json);
  process.exit(1);
}

console.log(
  `Set DATABASE_URL on ${targets.join(', ')} for project ${projectName}.`,
);
