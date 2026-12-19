import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Local stand-in for the Vercel function api/localization.js so `npm run dev`
// shows the same currency behaviour. Dev only; never part of the build.
const localizationDevApi = () => ({
  name: 'zanvrox-localization-dev-api',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/api/localization', async (req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      if (req.method !== 'GET') {
        res.statusCode = 405;
        res.end(JSON.stringify({ error: 'Method not allowed' }));
        return;
      }
      const { localize } = await server.ssrLoadModule('/src/utils/localization.js');
      const params = new URL(req.url, 'http://localhost').searchParams;
      // There is no x-vercel-ip-country header locally. Simulate one with
      // `?country=ES` on any page (forwarded by the dev client) or with
      // ZANVROX_DEV_COUNTRY=ES in the environment or .env.local. Without either,
      // the hosting country is unknown and prices stay in CAD (Canada).
      const devEnv = loadEnv(server.config.mode, server.config.envDir || server.config.root, 'ZANVROX_DEV_');
      const result = await localize({
        override: params.get('region'),
        geo: params.get('country') || devEnv.ZANVROX_DEV_COUNTRY || process.env.ZANVROX_DEV_COUNTRY,
      });
      res.end(JSON.stringify(result));
    });
  },
});

// Local stand-in for api/quote-request.js and api/demo-access.js. Runs the real handler in
// QUOTE_LOCAL_MODE: in-memory store and storage, emails only logged (never
// sent). Also serves the one-time upload URLs that Supabase Storage provides
// in production. Dev only; never part of the build.
const readRaw = (req, limit) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error('too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });

const vercelResponse = (res) => {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(data));
    return res;
  };
  return res;
};

const quoteDevApi = () => ({
  name: 'zanvrox-quote-dev-api',
  apply: 'serve',
  configureServer(server) {
    process.env.QUOTE_LOCAL_MODE ??= '1';
    server.httpServer?.once('listening',()=>{const address=server.httpServer.address();if(address && typeof address==='object')process.env.DEMO_LOCAL_ORIGIN ??= `http://127.0.0.1:${address.port}`;});
    const runtime = () => server.ssrLoadModule('/src/server/quote/quoteRuntime.js');

    const routes = [
      ['/api/quote-request', '/src/server/quote/quoteRuntime.js', 'createQuoteRequestHandler'],
      ['/api/demo-access', '/src/server/demo/demoRuntime.js', 'createDemoAccessHandler'],
    ];
    for (const [route, modulePath, factory] of routes) {
      server.middlewares.use(route, async (req, res) => {
        try {
          const raw = await readRaw(req, 70 * 1024);
          let body = null;
          try {
            body = raw.length ? JSON.parse(raw.toString('utf8')) : null;
          } catch {
            body = 'invalid';
          }
          req.body = body;
          const mod = await server.ssrLoadModule(modulePath);
          await mod[factory]()(req, vercelResponse(res));
        } catch (error) {
          res.statusCode = error.status || 500;
          res.end();
        }
      });
    }

    // Local outbox viewer (dev only): emails are never sent locally, this is
    // how a developer reads the demo link that would have been emailed.
    server.middlewares.use('/api/_dev/outbox', async (req, res) => {
      const { getLocalBackends } = await runtime();
      const to = new URL(req.url, 'http://localhost').searchParams.get('to');
      const messages = getLocalBackends().mailer.outbox.filter((m) => !to || m.to === to);
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(messages.map(({ to: rcpt, subject, text }) => ({ to: rcpt, subject, text }))));
    });

    server.middlewares.use('/api/_dev/quote-upload', async (req, res) => {
      if (req.method !== 'PUT') {
        res.statusCode = 405;
        res.end();
        return;
      }
      const max = 20 * 1024 * 1024;
      try {
        const bytes = await readRaw(req, max);
        const token = req.url.replace(/^\//, '').split('?')[0];
        const { getLocalBackends } = await runtime();
        res.statusCode = getLocalBackends().storage.acceptUpload(token, bytes, req.headers['content-type'], max);
      } catch (error) {
        res.statusCode = error.status || 500;
      }
      res.end();
    });
  },
});

// https://vite.dev/config/
// Performance: `/` renders the lazily loaded corporate home. Preloading its
// chunk (and CSS) from index.html removes a request waterfall on slow mobile
// connections. Build only; on erp./workforce. hosts it is a small unused fetch.
function preloadCorporateHome() {
  return {
    name: 'zanvrox-preload-corporate-home',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const chunk = Object.values(ctx.bundle || {}).find(
          (c) => c.type === 'chunk' && c.facadeModuleId?.replaceAll(String.fromCharCode(92), '/').endsWith('/src/corporate/CorporateHomePage.jsx')
        );
        if (!chunk) return html;
        const css = [...(chunk.viteMetadata?.importedCss || [])];
        return [
          { tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `/${chunk.fileName}` }, injectTo: 'head' },
          ...css.map((href) => ({ tag: 'link', attrs: { rel: 'preload', as: 'style', href: `/${href}` }, injectTo: 'head' })),
        ];
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), localizationDevApi(), quoteDevApi(), preloadCorporateHome()],
  test: {
    environment: 'happy-dom',
    globals: true,
    setupFiles: './src/test/setupTests.js',
  },
});
