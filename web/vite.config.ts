import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import http from 'node:http';

// dev: /api (HTTP + SSE) is relayed to the game server (Node server.js now, the Python one later) on API_PORT.
// A plain pipe: Vite's built-in proxy cut large responses short under Node 26 (/api/cards stopped mid-body).
const API_PORT = Number(process.env.API_PORT) || 3001;
const apiRelay = (): Plugin => ({
  name: 'api-relay',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (!req.url || !req.url.startsWith('/api/')) return next();
      const up = http.request({ host: 'localhost', port: API_PORT, path: req.url, method: req.method, headers: { ...req.headers, host: `localhost:${API_PORT}` } }, r => {
        res.writeHead(r.statusCode || 502, r.headers);
        r.pipe(res);
      });
      up.on('error', e => { res.statusCode = 502; res.end(JSON.stringify({ error: 'Serveur de jeu injoignable : ' + e.message })); });
      res.on('close', () => { if (!res.writableEnded) up.destroy(); }); // SSE: the browser left
      req.pipe(up);
    });
  },
});

// build: relative paths, so any server can serve web/dist as its static folder
export default defineConfig({
  plugins: [react(), apiRelay()],
  base: './',
  server: { port: 5173 },
});
