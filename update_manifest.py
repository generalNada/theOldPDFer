#!/usr/bin/env python3
"""Scan theOldPDFholder and write manifest.json for GitHub Pages discovery."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HOLDER = ROOT / "theOldPDFholder"
MANIFEST = HOLDER / "manifest.json"


def list_pdfs() -> list[str]:
    if not HOLDER.is_dir():
        HOLDER.mkdir(parents=True, exist_ok=True)
        return []
    return sorted(
        (p.name for p in HOLDER.iterdir() if p.is_file() and p.suffix.lower() == ".pdf"),
        key=lambda name: name.casefold(),
    )


def write_manifest(pdfs: list[str] | None = None) -> Path:
    names = list_pdfs() if pdfs is None else pdfs
    payload = {
        "generated_by": "update_manifest.py",
        "pdfs": names,
    }
    MANIFEST.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    return MANIFEST


def main() -> int:
    path = write_manifest()
    count = len(json.loads(path.read_text(encoding="utf-8"))["pdfs"])
    print(f"Wrote {path.relative_to(ROOT)} ({count} PDF{'s' if count != 1 else ''})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
