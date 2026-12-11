"""python -m server [--exit-on-eof]: the Riftbound Training Center server on PORT (default 3000), like `node server.js`.
--exit-on-eof: stop when stdin closes (a parent process that spawned it with a pipe has died)."""
import os
import sys
import threading
import time

import uvicorn

from .app import PORT, app, lan_urls


def _watch_stdin():
    if os.name == 'nt':  # a blocking read on a stdin pipe makes DLL loads (torch, for the learning AI) hang on Windows: poll it
        import ctypes
        import msvcrt
        h = msvcrt.get_osfhandle(sys.stdin.fileno())
        while ctypes.windll.kernel32.PeekNamedPipe(h, None, 0, None, None, None):
            time.sleep(0.5)
    else:
        sys.stdin.read()
    os._exit(0)


if '--exit-on-eof' in sys.argv:
    threading.Thread(target=_watch_stdin, daemon=True).start()
print(f'\n  Riftbound Training Center (Python)\n  -> http://localhost:{PORT}', flush=True)
for u in lan_urls():
    print(f'  -> {u}  (autre PC sur le reseau local)', flush=True)
print('', flush=True)
uvicorn.run(app, host='0.0.0.0', port=PORT, log_level='warning')
