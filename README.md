# theOldPDFer

A standalone, PDF-only reader (mdList PDF UX, no providers / Special views). Drop files into `theOldPDFholder` and choose them from the landing screen.

## Structure

```text
theOldPDFer/
  index.html          # GitHub Pages entry (root, not public/)
  app.js
  styles.css
  theOldPDFholder/    # PDFs + manifest.json
  update_manifest.py  # rebuilds the PDF list for Pages
  serve.py            # local server
  README.md
```

App files stay at repo root so GitHub Pages can launch them. Locally: `python3 serve.py` → [http://127.0.0.1:8010/](http://127.0.0.1:8010/)

## Landing / reader

- Sticky category tabs (Articles, Food Stuff, Health, Misc, Poetry, Receipts, Stories)
- Greeting + dropdown + Refresh on open (no category auto-selected)
- Click a tab to list that category; click again to collapse
- Compact dark chrome when a PDF is open; light PDF pane

## GitHub Pages workflow (drop → push → pull)

1. Drop PDFs into `theOldPDFholder/`
2. Commit and push the new PDFs
3. The **Update PDF manifest** Action regenerates `theOldPDFholder/manifest.json` and commits it
4. `git pull` so your local copy has the updated manifest

Pages needs that manifest because it does not expose folder listings. Locally, live folder discovery is preferred so deletes disappear immediately.

You can also regenerate locally anytime:

```bash
python3 update_manifest.py
```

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
