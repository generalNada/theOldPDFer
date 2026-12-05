# theOldPDFer

A standalone, PDF-only reader. No JSON. No provider directory. Drop files into `theOldPDFholder` and choose them from the landing screen.

## Structure

```text
theOldPDFer/
  public/             # html, css, js
  theOldPDFholder/    # PDFs only
  serve.py
  README.md
```

## Run

```bash
cd theOldPDFer
python3 serve.py
```

Open [http://127.0.0.1:8010/public/](http://127.0.0.1:8010/public/)

## Naming / categories

Use a trailing underscore tag:

| Tag | Dropdown group |
|---|---|
| `FOOD` | Food Stuff |
| `RCPT` | Receipts |
| `ARTI` | Articles |
| `HLTH` | Health |

Example: `thinCrustPizza_FOOD.pdf` → **Food Stuff → Thin Crust Pizza**

## Detach later

This folder is intentionally self-contained. You can move `theOldPDFer/` out of the parent project and commit it as its own repo with no dependency on `mdList` or `thePDFer`.
