// npm start: builds the React client (web/) when web/dist is missing or older than its sources, then runs the Python
// server (python -m server) serving web/dist on PORT (default 3000). --open: opens the browser once the server answers.
// The old Node server stays available: npm run start:js
const fs = require('fs'), path = require('path'), http = require('http'), { spawn, spawnSync } = require('child_process');

const ROOT = __dirname, WEB = path.join(ROOT, 'web'), DIST = path.join(WEB, 'dist', 'index.html');
const PORT = process.env.PORT || '3000', PY = process.env.PYTHON || 'python';
const win = process.platform === 'win32';

function newest(p) {
  const st = fs.statSync(p);
  if (!st.isDirectory()) return st.mtimeMs;
  return Math.max(0, ...fs.readdirSync(p).map(f => newest(path.join(p, f))));
}
function run(cmd, args, cwd) {
  const r = spawnSync([cmd, ...args].join(' '), { cwd, stdio: 'inherit', shell: true }); // npm is a .cmd on Windows: needs a shell
  if (r.status !== 0) { console.error(`\n  Echec : ${cmd} ${args.join(' ')}`); process.exit(r.status || 1); }
}

const src = ['src', 'index.html', 'package.json', 'vite.config.ts', 'tsconfig.json'].map(f => path.join(WEB, f)).filter(fs.existsSync);
if (!fs.existsSync(DIST) || fs.statSync(DIST).mtimeMs < Math.max(...src.map(newest))) {
  console.log('\n  Construction de l\'interface (web/dist)...');
  if (!fs.existsSync(path.join(WEB, 'node_modules'))) run('npm', ['install'], WEB);
  run('npm', ['run', 'build'], WEB);
}

const srv = spawn(PY, ['-m', 'server'], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, PORT, STATIC_DIR: 'web/dist' } });
srv.on('error', e => { console.error(`\n  Impossible de lancer Python (${PY}) : ${e.message}\n  Installez Python 3.12 puis : pip install -r server/requirements.txt`); process.exit(1); });
srv.on('exit', code => process.exit(code ?? 0));
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => srv.kill(sig));

if (process.argv.includes('--open')) {
  const url = `http://localhost:${PORT}`, t0 = Date.now();
  const poll = () => http.get(url, res => { res.resume(); spawn(win ? 'cmd' : 'xdg-open', win ? ['/c', 'start', '', url] : [url], { stdio: 'ignore', detached: true }).unref(); })
    .on('error', () => Date.now() - t0 < 60000 && setTimeout(poll, 500));
  poll();
}
