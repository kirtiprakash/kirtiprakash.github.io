"""Rebuild the downloadable helper from the tracked page and Python sources."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

source = Path(__file__).resolve().parent
page = source.parent
files = [page / name for name in ("index.html", "style.css", "downloader.js")]
files += [source / name for name in ("start.py", "video_helper.py", "Start Windows.cmd")]
with ZipFile(page / "video-helper.zip", "w") as archive:
    for path in files:
        entry = ZipInfo(path.name)
        entry.compress_type = ZIP_DEFLATED
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        content = path.read_bytes()
        if path.suffix == ".cmd":
            content = content.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
        archive.writestr(entry, content)
