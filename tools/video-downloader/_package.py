"""Build the optional, self-contained browser ZIP from the published assets."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parent
with ZipFile(root / "video-downloader.zip", "w") as bundle:
    for name in ("index.html", "downloader.js", "style.css"):
        entry = ZipInfo(name)
        entry.compress_type = ZIP_DEFLATED
        entry.external_attr = 0o100644 << 16
        bundle.writestr(entry, (root / name).read_bytes())
