# MetaCheck — Document Metadata Mutation Analyzer

A full-stack tool to extract document metadata and detect inconsistencies
that may indicate post-creation modification. Built with FastAPI (Python)
and React (Vite).

---

## Tech Stack

| Layer    | Technology                           |
|----------|--------------------------------------|
| Backend  | Python 3.11+, FastAPI, uvicorn       |
| Frontend | React 18, Vite 5                     |
| PDF      | pypdf 4.x                            |
| Images   | Pillow (EXIF for JPG/PNG)            |

---

## Metadata Fields Extracted

### PDF
- File name, size, type
- PDF version (from raw header)
- Created date, modified date
- Author, creator, producer, title, subject, keywords
- Page count
- Encryption status
- XMP metadata presence
- Incremental update count (post-save revisions)
- Raw PDF info dictionary

### JPG / PNG (bonus)
- Image dimensions, format, mode
- EXIF tags (DateTime, Make, Model, Software, GPS presence)
- Software field

---

## Rules Implemented

### Date Checks
| Rule | Severity |
|------|----------|
| Modified date present, creation date missing | Medium |
| Both dates absent | Low |
| Modification date precedes creation date | High |
| Modification >365 days after creation | Medium |
| Modification 30–365 days after creation | Low |

### Software / Tool Checks
| Rule | Severity |
|------|----------|
| Both creator and producer are known editing tools (different) | Medium |
| Single editing/export tool in creator or producer | Low |
| Creator ≠ producer (general mismatch) | Low |

### Structural Checks
| Rule | Severity |
|------|----------|
| Document is encrypted | Medium |
| PDF contains incremental updates (1) | Medium |
| PDF contains incremental updates (2+) | High |
| XMP metadata block present | Low |

### Missing Metadata
| Rule | Severity |
|------|----------|
| Author field empty | Low |
| Title field empty | Low |

---

## Scoring Logic

Each finding contributes: `severity_base × confidence`

| Severity | Base Score |
|----------|-----------|
| High     | 28        |
| Medium   | 14        |
| Low      | 5         |

Multipliers:
- `×1.3` if High + Medium findings both present (correlation boost)
- `×1.2` if 2+ Medium findings or 1 High finding
- Floor of 45 enforced when any High finding exists
- Score capped at 100

Risk levels:

| Score | Level  |
|-------|--------|
| 0–30  | Low    |
| 31–65 | Medium |
| 66–100| High   |

These thresholds were chosen to prevent weak signals (missing author, tool
mismatch alone) from triggering Medium or High risk without additional
corroborating signals.

---

## Project Structure

```
metadata-checker/
├── backend/
│   ├── main.py         # FastAPI app, /analyze endpoint
│   ├── extractor.py    # PDF + image metadata extraction
│   ├── checker.py      # Rule-based mutation checks
│   ├── scorer.py       # Risk scoring and level assignment
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── index.css
│       └── components/
│           ├── FileUpload.jsx
│           ├── ReportView.jsx
│           ├── FindingCard.jsx
│           ├── RiskMeter.jsx
│           └── MetadataTable.jsx
└── README.md
```

---

## Setup Instructions

### 1. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

The API is now running at `http://localhost:8000`.

#### Test via curl:
```bash
curl -X POST http://localhost:8000/analyze \
  -F "file=@your_document.pdf" | python -m json.tool
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

The Vite dev server proxies `/analyze` and `/health` to `http://localhost:8000`
automatically — no CORS configuration needed during development.

### 3. Production (optional)

```bash
# Build frontend
cd frontend && npm run build

# Serve static files from FastAPI
# Or deploy frontend to Vercel/Netlify and set VITE_API_URL env var
```

---

## API Reference

### `POST /analyze`

Accepts a multipart file upload.

**Supported MIME types:** `application/pdf`, `image/jpeg`, `image/png`

**Response:**
```json
{
  "document_name": "invoice.pdf",
  "file_type": "application/pdf",
  "metadata_risk_score": 42,
  "metadata_risk_level": "Medium",
  "summary": "...",
  "extracted_metadata": { ... },
  "findings": [
    {
      "title": "...",
      "severity": "Medium",
      "confidence": 0.70,
      "explanation": "..."
    }
  ],
  "recommended_action": "..."
}
```

---

## Limitations

- **PDF only for full analysis.** JPG/PNG EXIF analysis is present but does
  not run mutation checks (no date/tool rules are applied to images yet).
- **Metadata is not ground truth.** Metadata can be legitimately absent,
  unusual, or inconsistent without indicating any tampering.
- **No deep binary analysis.** The tool reads metadata fields and counts
  `%%EOF` markers; it does not parse PDF object streams or verify digital
  signatures cryptographically.
- **No XMP vs DocInfo comparison.** XMP presence is detected but field-level
  cross-validation is not yet implemented.
- **No file authentication.** MetaCheck cannot determine whether a file is
  "real" — only whether its metadata is internally consistent.

---

## What I Would Improve With More Time

1. **XMP vs DocInfo field comparison** — parse XMP XML and flag per-field
   mismatches (e.g. XMP creation date differs from DocInfo creation date).
2. **Digital signature verification** — detect and validate PDF digital
   signatures; flag if the document was modified after signing.
3. **Side-by-side file comparison** — upload two documents and diff their
   metadata fields to detect cloning or derivative documents.
4. **Image mutation checks** — extend the rule engine to cover EXIF patterns
   (GPS stripped, software mismatch, DateTime anomalies).
5. **PDF stream analysis** — count objects, detect unusual object ID patterns
   that suggest injection or object replacement.
6. **Downloadable PDF report** — generate a formatted summary PDF in addition
   to the JSON export.
7. **Batch upload** — accept a ZIP of files and produce a multi-document
   risk summary.

---

## Important Disclaimer

MetaCheck is a metadata analysis aid, not a forensic authority. All findings
represent possible inconsistencies, not evidence of tampering. The tool uses
deliberate language ("may indicate", "warrants review") to reflect the
inherent uncertainty of metadata-based analysis.

A document with Medium or High risk may be entirely legitimate. A document
with Low risk may still have been tampered with through means that leave no
metadata trace. Always evaluate findings alongside other evidence.
