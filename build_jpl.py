"""Build Joplin .jpl plugin archive (uncompressed POSIX/USTAR tar) from src/."""
import json
import os
import tarfile

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC_DIR = os.path.join(ROOT, "src")
OUT_DIR = os.path.join(ROOT, "publish")

FILES = [
    "manifest.json",
    "index.js",
    "webview.js",
    "webview.css",
    "icon.png",
]


def main():
    manifest_path = os.path.join(SRC_DIR, "manifest.json")
    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    plugin_id = manifest["id"]
    os.makedirs(OUT_DIR, exist_ok=True)
    out_jpl = os.path.join(OUT_DIR, f"{plugin_id}.jpl")

    with tarfile.open(out_jpl, "w", format=tarfile.USTAR_FORMAT) as tf:
        for rel in FILES:
            full = os.path.join(SRC_DIR, rel)
            if not os.path.isfile(full):
                raise FileNotFoundError(f"Missing required plugin file: {full}")
            info = tf.gettarinfo(full, arcname=rel)
            info.uid = 0
            info.gid = 0
            info.uname = ""
            info.gname = ""
            info.mode = 0o644
            with open(full, "rb") as fh:
                tf.addfile(info, fh)

    print(f"Built {out_jpl} ({os.path.getsize(out_jpl)} bytes)")
    with tarfile.open(out_jpl, "r") as tf:
        for m in tf.getmembers():
            print(f"  - {m.name} ({m.size} bytes)")


if __name__ == "__main__":
    main()
