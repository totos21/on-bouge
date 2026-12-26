# Petit serveur local pour le jeu (la caméra ne fonctionne que sur http://localhost).
import http.server
import os
import socket
import sys
import threading
import webbrowser

# --port=8700 : autre port, pour les essais, sans gêner le jeu
PORT = int(next((a[7:] for a in sys.argv if a.startswith("--port=")), 0) or os.environ.get("PORT") or 8642)
URL = f"http://localhost:{PORT}/"
os.chdir(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".html": "text/html; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".mjs": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json",
        ".wasm": "application/wasm",
        ".wav": "audio/wav",
        ".webp": "image/webp",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    # le navigateur demande beaucoup de fichiers d'un coup : avec la file d'attente par défaut (5), certains sont refusés
    request_queue_size = 128


def port_busy():
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(("127.0.0.1", PORT)) == 0


if __name__ == "__main__":
    if port_busy():
        print("Le jeu tourne déjà : ouverture du navigateur.")
        webbrowser.open(URL)
    else:
        server = Server(("127.0.0.1", PORT), Handler)
        if "--no-browser" not in sys.argv:
            threading.Timer(1.0, lambda: webbrowser.open(URL)).start()
        print("La grande aventure est lancée sur", URL)
        print("Laissez cette fenêtre ouverte pendant le jeu. Fermez-la pour arrêter.")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
