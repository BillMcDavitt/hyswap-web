"""Optional local preview server with a fixed USGS daily flow relay."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import urlopen
import re
import shutil

class Preview(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path in ('/', '/index.html', '/example.js', '/app.js', '/explorer.js', '/fflate.js', '/workbook.js', '/analysis.js', '/source.zip'):
            return super().do_GET()
        match = re.fullmatch(r'/(daily|monitoring-locations|time-series-metadata)\?([a-zA-Z0-9%_,=&./+-]{1,900})', self.path)
        if not match or '..' in self.path:
            return self.send_error(404)
        collection, query = match.groups()
        url = f'https://api.waterdata.usgs.gov/ogcapi/v0/collections/{collection}/items?{query}'
        try:
            with urlopen(url,timeout=50) as response:
                self.send_response(200)
                self.send_header('Content-Type','application/json')
                self.end_headers()
                shutil.copyfileobj(response,self.wfile)
        except OSError:
            self.send_error(502)

    def do_HEAD(self):
        self.send_error(405)

if __name__ == '__main__':
    ThreadingHTTPServer(('',3000),Preview).serve_forever()
