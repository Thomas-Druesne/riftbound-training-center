"""python -m server [--exit-on-eof]: the Riftbound Training Center server on PORT (default 3000), like `node server.js`.
--exit-on-eof: stop when stdin closes (a parent process that spawned it with a pipe has died)."""
import os
import sys
import threading

import uvicorn

from .app import PORT, app, lan_urls

if '--exit-on-eof' in sys.argv:
    threading.Thread(target=lambda: (sys.stdin.read(), os._exit(0)), daemon=True).start()
print(f'\n  Riftbound Training Center (Python)\n  -> http://localhost:{PORT}', flush=True)
for u in lan_urls():
    print(f'  -> {u}  (autre PC sur le reseau local)', flush=True)
print('', flush=True)
uvicorn.run(app, host='0.0.0.0', port=PORT, log_level='warning')
