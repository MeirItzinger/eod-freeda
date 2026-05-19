import { defineConfig, loadEnv, type PluginOption, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import type { IncomingMessage, ServerResponse } from 'node:http';

/**
 * Mounts the `/api/eod` and `/api/eod/[id]` Vercel-style handlers as Vite
 * dev-server middleware so `npm run dev` runs the full stack locally.
 *
 * In production these same files are deployed as Vercel serverless functions;
 * this plugin only runs during development.
 */
function eodApiPlugin(): PluginOption {
  return {
    name: 'eod-api-dev',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url ?? '';
        if (!rawUrl.startsWith('/api/')) return next();

        const url = new URL(rawUrl, 'http://localhost');
        const pathname = url.pathname;

        let modulePath: string | null = null;
        let idParam: string | undefined;

        if (pathname === '/api/eod' || pathname === '/api/eod/') {
          modulePath = '/api/eod/index.ts';
        } else {
          const m = /^\/api\/eod\/([^/]+)\/?$/.exec(pathname);
          if (m) {
            idParam = decodeURIComponent(m[1]);
            modulePath = '/api/eod/[id].ts';
          }
        }

        if (!modulePath) {
          res.statusCode = 404;
          res.setHeader('content-type', 'application/json');
          return res.end(JSON.stringify({ error: 'API route not found.' }));
        }

        try {
          const mod = await server.ssrLoadModule(modulePath);
          const handler = mod.default as
            | ((req: IncomingMessage, res: ServerResponse) => unknown)
            | undefined;
          if (typeof handler !== 'function') {
            res.statusCode = 500;
            return res.end('Handler missing default export.');
          }

          const query: Record<string, string> = Object.fromEntries(
            url.searchParams.entries(),
          );
          if (idParam) query.id = idParam;

          const body = await readBody(req);

          attachVercelShim(req, res, query, body);

          await handler(req, res);
        } catch (err) {
          console.error(`[api ${rawUrl}]`, err);
          if (!res.writableEnded) {
            res.statusCode = 500;
            res.setHeader('content-type', 'application/json');
            res.end(JSON.stringify({ error: 'Internal server error.' }));
          }
        }
      });
    },
  };
}

function readBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolveBody, rejectBody) => {
    const method = (req.method ?? 'GET').toUpperCase();
    if (method === 'GET' || method === 'HEAD') return resolveBody(null);

    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => {
      if (chunks.length === 0) return resolveBody(null);
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolveBody(null);
      const ct = String(req.headers['content-type'] ?? '');
      if (ct.includes('application/json')) {
        try {
          return resolveBody(JSON.parse(raw));
        } catch {
          return resolveBody(null);
        }
      }
      return resolveBody(raw);
    });
    req.on('error', rejectBody);
  });
}

function attachVercelShim(
  req: IncomingMessage,
  res: ServerResponse,
  query: Record<string, string>,
  body: unknown,
) {
  const rq = req as IncomingMessage & {
    query?: Record<string, string>;
    body?: unknown;
  };
  rq.query = query;
  rq.body = body;

  const rs = res as ServerResponse & {
    status?: (code: number) => ServerResponse;
    json?: (data: unknown) => ServerResponse;
    send?: (data: unknown) => ServerResponse;
  };

  rs.status = (code: number) => {
    rs.statusCode = code;
    return rs;
  };

  rs.json = (data: unknown) => {
    if (!rs.getHeader('content-type')) {
      rs.setHeader('content-type', 'application/json; charset=utf-8');
    }
    rs.end(JSON.stringify(data));
    return rs;
  };

  rs.send = (data: unknown) => {
    if (data === null || data === undefined) {
      rs.end();
    } else if (typeof data === 'string' || Buffer.isBuffer(data)) {
      rs.end(data);
    } else {
      if (!rs.getHeader('content-type')) {
        rs.setHeader('content-type', 'application/json; charset=utf-8');
      }
      rs.end(JSON.stringify(data));
    }
    return rs;
  };
}

export default defineConfig(({ mode }) => {
  // Load .env / .env.local into process.env so the API handlers can read
  // DATABASE_URL when the middleware invokes them.
  const env = loadEnv(mode, process.cwd(), '');
  for (const [k, v] of Object.entries(env)) {
    if (process.env[k] === undefined) process.env[k] = v;
  }

  return {
    plugins: [react(), eodApiPlugin()],
  };
});
