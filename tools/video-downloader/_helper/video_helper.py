"""Loopback-only companion for the public-domain video downloader."""
import json
import mimetypes
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from urllib.request import urlopen

import imageio_ffmpeg
from yt_dlp import YoutubeDL
from yt_dlp.utils import DownloadError

HOST = "127.0.0.1"
PORT = 18764
LOCAL = f"http://{HOST}:{PORT}"
ORIGINS = {LOCAL, "https://kirtiprakash.github.io"}
ASSETS = {"/": "index.html", "/index.html": "index.html", "/style.css": "style.css", "/downloader.js": "downloader.js"}
ROOT = Path(__file__).resolve().parent
NASA_EXAMPLE = "https://www.youtube.com/watch?v=F7QKD1c_8BE"
NASA_FILM = "https://svs.gsfc.nasa.gov/vis/a010000/a011600/a011606/G2014-023_Lunar_Cal_MASTER_youtube_hq.mov"
# The browser normalises share, mobile and Shorts links before posting to the helper.
VIDEO_URL = re.compile(r"https://(?:www\.youtube\.com/watch\?v=[A-Za-z0-9_-]{11}|x\.com/i/web/status/[0-9]{1,20}(?:/video/[1-4])?)")


def require_recording(info, *, incomplete):
    if info.get("is_live") or info.get("live_status") in ("is_live", "is_upcoming"):
        raise ValueError("This stream is live or upcoming. Try again after the recording is available.")
    if info.get("availability") in ("private", "needs_auth", "premium_only", "subscriber_only"):
        raise ValueError("This recording requires sign-in or a subscription.")
    return None


def publish_file(staged, destination):
    """Expose only completed media and never replace an existing file."""
    target = destination / staged.name
    try:
        os.link(staged, target)
    except FileExistsError:
        raise ValueError(f"A file named {target.name} already exists. Choose another folder to save another copy.") from None
    except OSError:
        # Filesystems such as FAT do not support hard links. Exclusive creation
        # still protects an existing video when another process is writing there.
        try:
            out = target.open("xb")
        except FileExistsError:
            raise ValueError(f"A file named {target.name} already exists. Choose another folder to save another copy.") from None
        with out:
            try:
                with staged.open("rb") as source:
                    shutil.copyfileobj(source, out, 1024 * 1024)
                out.flush()
            except OSError:
                out.close()
                target.unlink(missing_ok=True)
                raise
    return target


class Downloads:
    def __init__(self, folder):
        self.folder = folder.expanduser().resolve()
        self.lock = threading.RLock()
        self.choosing = False
        self.job = {"state": "idle", "message": "", "percent": None}

    def status(self):
        with self.lock:
            return {"folder": str(self.folder), **self.job}

    def update(self, state, message, percent=None):
        with self.lock:
            self.job = {"state": state, "message": message, "percent": percent}

    def require_idle(self):
        if self.choosing or self.job["state"] == "running":
            raise RuntimeError("A download or folder selection is already in progress.")

    def choose_folder(self):
        with self.lock:
            self.require_idle()
            self.choosing = True
            initial = self.folder
        try:
            # Tk must run on a main thread on macOS. A short-lived process also
            # keeps the HTTP server responsive while the native dialog is open.
            dialog = subprocess.run([sys.executable, str(Path(__file__).resolve()), "--pick-folder", str(initial)],
                                    capture_output=True, timeout=285)
            if dialog.returncode:
                raise ValueError('Folder chooser unavailable. Restart with start.py --folder "your folder path" to choose a destination.')
            chosen = json.loads(dialog.stdout)
            with self.lock:
                if chosen:
                    self.folder = Path(chosen).resolve(strict=True)
                    self.update("idle", "")
                return self.status()
        except subprocess.TimeoutExpired:
            raise ValueError("Folder selection timed out. Choose the folder again.") from None
        finally:
            with self.lock:
                self.choosing = False

    def start(self, data):
        if data.get("publicDomain") is not True:
            raise ValueError("Confirm the public-domain status of the video first.")
        url = data.get("url")
        if not isinstance(url, str) or not VIDEO_URL.fullmatch(url):
            raise ValueError("Enter an individual YouTube or X video link.")
        with self.lock:
            self.require_idle()
            self.update("running", "Looking up the video…")
            threading.Thread(target=self.download, args=(url, self.folder), daemon=True).start()
            return self.status()

    def progress(self, item):
        if item["status"] == "downloading":
            total = item.get("total_bytes") or item.get("total_bytes_estimate")
            percent = min(100, round(100 * item.get("downloaded_bytes", 0) / total)) if total else None
            self.update("running", "Downloading " + str(item.get("info_dict", {}).get("title", "video")) + "…", percent)
        elif item["status"] == "finished":
            self.update("running", "Preparing the video file…")

    def download(self, url, folder):
        try:
            folder.mkdir(parents=True, exist_ok=True)
            with tempfile.TemporaryDirectory(prefix=".video-", dir=folder) as temp:
                finished = []
                options = {
                    "allowed_extractors": ["youtube", "twitter"],
                    "noplaylist": True, "playlist_items": "1",
                    "format": "bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/bv*+ba/b/bv",
                    "ffmpeg_location": shutil.which("ffmpeg") or imageio_ffmpeg.get_ffmpeg_exe(),
                    "paths": {"home": temp}, "outtmpl": "%(title).95B [%(id)s].%(ext)s",
                    "windowsfilenames": True, "overwrites": False, "match_filter": require_recording,
                    "progress_hooks": [self.progress], "post_hooks": [finished.append],
                    "compat_opts": {"no-certifi"} if os.environ.get("SSL_CERT_FILE") else set(),
                    "socket_timeout": 25, "retries": 3, "fragment_retries": 3,
                    "quiet": True, "noprogress": True, "nocolor": True,
                }
                source = ""
                try:
                    with YoutubeDL(options) as downloader:
                        downloader.extract_info(url, download=True)
                except DownloadError:
                    if url != NASA_EXAMPLE:
                        raise
                    # NASA publishes the same film and identifies it as public domain.
                    self.update("running", "Downloading the original from NASA…")
                    original = Path(temp) / "Landsat Looks to the Moon [NASA 11606].mov"
                    with urlopen(NASA_FILM, timeout=30) as response, original.open("xb") as output:
                        if response.headers.get_content_type() not in ("video/quicktime", "video/mp4", "application/octet-stream"):
                            raise ValueError("NASA did not return the original video file.")
                        shutil.copyfileobj(response, output, 1024 * 1024)
                        length = response.headers.get("Content-Length")
                        if length and output.tell() != int(length):
                            raise ValueError("NASA's file transfer was incomplete. Try again.")
                    finished = [original]
                    source = " (NASA original)"
                if len(finished) != 1:
                    raise ValueError("No downloadable video was found in this link.")
                staged = Path(finished[0]).resolve(strict=True)
                if staged.parent != Path(temp).resolve() or not staged.is_file() or staged.stat().st_size == 0:
                    raise ValueError("The platform did not return a complete video.")
                final = publish_file(staged, folder)
            self.update("done", f"Saved to {final}{source}", 100)
        except Exception as error:
            detail = str(error).removeprefix("ERROR: ")
            if "HTTP Error 403" in detail:
                detail = "The platform declined the video download. Check the publisher’s original download page, if available."
            self.update("error", detail or "Download failed. Please try again.")


class Handler(BaseHTTPRequestHandler):
    def allowed(self, *, require_origin=False):
        origin = self.headers.get("Origin")
        if self.headers.get("Host") != f"{HOST}:{PORT}" or (origin is not None and origin not in ORIGINS) or (require_origin and not origin):
            self.send_error(403)
            return False
        return True

    def end_headers(self):
        origin = self.headers.get("Origin")
        if origin in ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def reply(self, data, code=200):
        self.send_bytes(json.dumps(data).encode(), "application/json", code)

    def send_bytes(self, body, mime, code=200):
        self.send_response(code)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        if self.allowed(require_origin=True):
            self.send_response(204)
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.end_headers()

    def do_GET(self):
        if not self.allowed():
            return
        path = urlsplit(self.path).path
        if path == "/api/status":
            self.reply(self.server.downloads.status())
        elif path in ASSETS:
            asset = ROOT / ASSETS[path]
            self.send_bytes(asset.read_bytes(), mimetypes.guess_type(asset.name)[0] or "application/octet-stream")
        else:
            self.send_error(404)

    def do_POST(self):
        if not self.allowed(require_origin=True):
            return
        if self.headers.get_content_type() != "application/json":
            self.reply({"error": "JSON required."}, 415)
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 4096:
                raise ValueError("Invalid request size.")
            data = json.loads(self.rfile.read(size))
            if not isinstance(data, dict):
                raise ValueError("Invalid request body.")
            if self.path == "/api/download":
                self.reply(self.server.downloads.start(data), 202)
            elif self.path == "/api/folder":
                self.reply(self.server.downloads.choose_folder())
            else:
                self.reply({"error": "Unknown route."}, 404)
        except (ValueError, OSError) as error:
            self.reply({"error": str(error)}, 400)
        except RuntimeError as error:
            self.reply({"error": str(error)}, 409)

    def log_message(self, fmt, *args):
        pass


def serve(folder, *, open_browser):
    with ThreadingHTTPServer((HOST, PORT), Handler) as server:
        server.downloads = Downloads(folder)
        print(f"Local video downloader: {LOCAL}/\nSave folder: {server.downloads.folder}\nPress Ctrl+C to stop.", flush=True)
        if open_browser:
            webbrowser.open(LOCAL + "/")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__" and sys.argv[1:2] == ["--pick-folder"]:
    import tkinter as tk
    from tkinter import filedialog
    root = tk.Tk()
    root.withdraw()
    root.attributes("-topmost", True)
    initial = Path(sys.argv[2])
    selected = filedialog.askdirectory(parent=root, title="Choose where to save videos", mustexist=True,
                                       initialdir=str(initial if initial.is_dir() else Path.home()))
    print(json.dumps(selected))
    root.destroy()
