// e2e.js starts `node $SERVER`: this shim starts the Python server instead (SERVER=server/e2e-shim.js node e2e.js).
// stdin is a pipe: when e2e.js kills the shim, the pipe closes and the Python server exits (--exit-on-eof).
const { spawn } = require('child_process');
const path = require('path');
const py = spawn(process.env.PYTHON || 'python', ['-m', 'server', '--exit-on-eof'], { cwd: path.join(__dirname, '..'), stdio: ['pipe', 'inherit', 'inherit'] });
py.on('exit', code => process.exit(code || 0));
