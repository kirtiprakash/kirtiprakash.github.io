"""Start the desktop helper. Dependencies are installed beside the extracted files."""
import argparse
import importlib.util
import os
from pathlib import Path
import subprocess
import sys
import venv

ROOT = Path(__file__).resolve().parent
ENV = ROOT / ".video-environment"
BIN = ENV / ("Scripts" if os.name == "nt" else "bin")
PYTHON = BIN / ("python.exe" if os.name == "nt" else "python")
PACKAGES = ("yt-dlp[default]", "deno", "imageio-ffmpeg")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--folder", type=Path, default=Path.home() / "Downloads" / "Public-domain videos")
    parser.add_argument("--update", action="store_true", help="Update the download components")
    parser.add_argument("--no-browser", action="store_true", help="Keep the current browser tab")
    args = parser.parse_args()
    if sys.version_info < (3, 11):
        sys.exit("Please install Python 3.11 or later, then start the helper again.")
    if not (ROOT / "index.html").is_file():
        sys.exit("Extract the complete video-helper ZIP to a folder before starting it.")
    if Path(sys.prefix).resolve() != ENV.resolve():
        if not PYTHON.is_file():
            print("Creating a private Python environment for the video helper…", flush=True)
            venv.create(ENV, with_pip=True)
        status = subprocess.run([str(PYTHON), str(Path(__file__).resolve()), *sys.argv[1:]])
        return status.returncode
    if args.update or not all(importlib.util.find_spec(name) for name in ("yt_dlp", "yt_dlp_ejs", "imageio_ffmpeg")) or not (BIN / ("deno.exe" if os.name == "nt" else "deno")).exists():
        subprocess.run([sys.executable, "-m", "pip", "install", "--upgrade", *PACKAGES], check=True)
    os.environ["PATH"] = str(BIN) + os.pathsep + os.environ.get("PATH", "")
    from video_helper import serve
    serve(args.folder, open_browser=not args.no_browser)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, subprocess.SubprocessError) as error:
        sys.exit(f"Could not start the helper: {error}")
