import http.server
import socketserver
import os
import webbrowser
import threading
import sys

PORT = 3000
DIR = os.path.dirname(os.path.abspath(__file__))

os.chdir(DIR)

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        # Only print errors, not every request
        if args[1] not in ('200', '304'):
            super().log_message(format, *args)

def open_browser():
    import time
    time.sleep(1.5)
    webbrowser.open(f'http://localhost:{PORT}')

print()
print('  ══════════════════════════════════════════')
print('   🤖  Logi AI Prompt Builder — Running')
print('  ══════════════════════════════════════════')
print(f'   http://localhost:{PORT}')
print('   Press Ctrl+C to stop')
print()

threading.Thread(target=open_browser, daemon=True).start()

try:
    with socketserver.TCPServer(('', PORT), Handler) as httpd:
        httpd.allow_reuse_address = True
        print('  ✅ Server started — opening your browser...')
        print()
        httpd.serve_forever()
except OSError as e:
    if 'Address already in use' in str(e) or '10048' in str(e):
        print(f'  ⚠️  Port {PORT} is already in use — opening browser anyway...')
        webbrowser.open(f'http://localhost:{PORT}')
        print('  Try refreshing your browser tab.')
    else:
        print(f'  ❌ Error: {e}')
    input('  Press Enter to exit...')
except KeyboardInterrupt:
    print()
    print('  Server stopped. Goodbye!')
    sys.exit(0)
