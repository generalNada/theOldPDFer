# theOldPDFer

A standalone, PDF-only reader. No JSON library. Drop files into `theOldPDFholder` and choose them from the landing screen.

## Structure

```text
theOldPDFer/
  index.html          # GitHub Pages entry
  app.js
  styles.css
  theOldPDFholder/    # PDFs + manifest.json
  update_manifest.py  # rebuilds the PDF list
  serve.py            # local server
  README.md
```

## GitHub Pages workflow (drop → push → pull)

1. Drop PDFs into `theOldPDFholder/`
2. Commit and push the new PDFs
3. The **Update PDF manifest** Action regenerates `theOldPDFholder/manifest.json` and commits it
4. `git pull` so your local copy has the updated manifest

Pages needs that manifest because it does not expose folder listings. The Action keeps discovery in sync after each push.

You can also regenerate locally anytime:

```bash
python3 update_manifest.py
```

## Local run

```bash
cd theOldPDFer
python3 serve.py
```

Open [http://127.0.0.1:8010/](http://127.0.0.1:8010/)

`serve.py` refreshes the manifest on start. Locally, Refresh can also discover PDFs from the folder listing if the manifest is stale.

## Naming / categories

Use a trailing underscore tag:

| Tag | Dropdown group |
|---|---|
| `ARTI` | Articles |
| `FOOD` | Food Stuff |
| `HLTH` | Health |
| `MISC` | Misc |
| `POEMS` | Poetry |
| `RCPT` | Receipts |
| `STORY` | Stories |

Example: `thinCrustPizza_FOOD.pdf` → **Food Stuff → Thin Crust Pizza**

## Detach later

This folder is intentionally self-contained. You can move `theOldPDFer/` out of the parent project and commit it as its own repo with no dependency on `mdList` or `thePDFer`.
