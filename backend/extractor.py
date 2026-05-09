import os
from datetime import datetime
from typing import Optional


def parse_pdf_date(val):
    if not val:
        return None
    val = str(val).strip()
    if val.startswith("D:"):
        val = val[2:]
    for sep in ["+", "-", "Z"]:
        idx = val.find(sep)
        if idx > 0:
            val = val[:idx]
            break
    formats = [("%Y%m%d%H%M%S", 14), ("%Y%m%d%H%M", 12), ("%Y%m%d", 8)]
    for fmt, length in formats:
        try:
            return datetime.strptime(val[:length], fmt).isoformat()
        except Exception:
            continue
    return val


def _extract_xmp_fields(reader):
    xmp_fields = {}
    try:
        xmp = reader.xmp_metadata
        if xmp is None:
            return xmp_fields
        mappings = {
            "dc_title": "title", "dc_creator": "author",
            "dc_description": "subject", "pdf_keywords": "keywords",
            "pdf_producer": "producer", "xmp_creator_tool": "creator",
            "xmp_create_date": "created_date", "xmp_modify_date": "modified_date",
        }
        for attr, label in mappings.items():
            try:
                val = getattr(xmp, attr, None)
                if val is None:
                    continue
                if isinstance(val, list):
                    val = "; ".join(str(v) for v in val if v)
                elif isinstance(val, dict):
                    val = str(next(iter(val.values()), ""))
                else:
                    val = str(val).strip()
                if val:
                    xmp_fields[label] = val
            except Exception:
                pass
    except Exception:
        pass
    return xmp_fields


def _normalize_for_compare(field, val):
    """Normalize a metadata value for comparison, avoiding false positives."""
    if not val:
        return ""
    val = str(val).strip().lower()
    # For date fields: normalize ISO variants so '2026-05-04T04:29:53' == '2026-05-04 04:29:53'
    if "date" in field:
        val = val.replace("t", " ").replace("z", "").rstrip("+00:00").rstrip("+0000").strip()
        # Truncate to minute precision to absorb rounding differences
        val = val[:16]
    # Strip trailing whitespace and common punctuation differences
    val = val.strip(".").strip()
    return val


def compare_xmp_vs_docinfo(docinfo_fields, xmp_fields):
    mismatches = []
    comparable = ["title", "author", "creator", "producer", "subject",
                  "keywords", "created_date", "modified_date"]
    for field in comparable:
        di_raw = docinfo_fields.get(field) or ""
        xmp_raw = xmp_fields.get(field) or ""
        di_norm = _normalize_for_compare(field, di_raw)
        xmp_norm = _normalize_for_compare(field, xmp_raw)
        if not di_norm and not xmp_norm:
            continue
        if di_norm == xmp_norm:
            continue
        mismatches.append({
            "field": field,
            "docinfo_value": di_raw.strip() or "(empty)",
            "xmp_value": xmp_raw.strip() or "(empty)",
        })
    return mismatches


def extract_pdf_metadata(file_path, file_name):
    file_size = os.path.getsize(file_path)
    base = {"file_name": file_name, "file_size": file_size, "file_type": "application/pdf"}
    try:
        from pypdf import PdfReader
        reader = PdfReader(file_path)
        info = reader.metadata or {}
        def safe(key):
            val = info.get(key)
            if val is None:
                return None
            s = str(val).strip()
            return s if s else None
        pdf_version = None
        try:
            with open(file_path, "rb") as fh:
                header = fh.read(10).decode("latin-1", errors="ignore")
                if header.startswith("%PDF-"):
                    pdf_version = header[5:].split("\n")[0].strip()
        except Exception:
            pass
        xmp_present = False
        xmp_fields = {}
        try:
            xmp = reader.xmp_metadata
            xmp_present = xmp is not None
            if xmp_present:
                xmp_fields = _extract_xmp_fields(reader)
        except Exception:
            pass
        incremental_updates = 0
        try:
            with open(file_path, "rb") as fh:
                content = fh.read()
                incremental_updates = content.count(b"%%EOF") - 1
        except Exception:
            pass
        created_raw = safe("/CreationDate")
        modified_raw = safe("/ModDate")
        docinfo_fields = {
            "created_date": parse_pdf_date(created_raw),
            "modified_date": parse_pdf_date(modified_raw),
            "author": safe("/Author"),
            "creator": safe("/Creator"),
            "producer": safe("/Producer"),
            "title": safe("/Title"),
            "subject": safe("/Subject"),
            "keywords": safe("/Keywords"),
        }
        xmp_mismatches = []
        if xmp_present and xmp_fields:
            xmp_mismatches = compare_xmp_vs_docinfo(docinfo_fields, xmp_fields)
        return {
            **base,
            "pdf_version": pdf_version,
            "page_count": len(reader.pages),
            "is_encrypted": reader.is_encrypted,
            "xmp_present": xmp_present,
            "xmp_fields": xmp_fields if xmp_present else {},
            "xmp_mismatches": xmp_mismatches,
            "incremental_updates": max(incremental_updates, 0),
            **docinfo_fields,
            "raw_info": {k: str(v) for k, v in info.items()},
        }
    except Exception as e:
        return {**base, "extraction_error": str(e)}


def extract_image_metadata(file_path, file_name, mime):
    file_size = os.path.getsize(file_path)
    base = {"file_name": file_name, "file_size": file_size, "file_type": mime}
    try:
        from PIL import Image
        from PIL.ExifTags import TAGS
        img = Image.open(file_path)
        base["width"] = img.width
        base["height"] = img.height
        base["format"] = img.format
        base["mode"] = img.mode
        exif_data = {}
        raw_exif = img._getexif() if hasattr(img, "_getexif") else None
        if raw_exif:
            for tag_id, value in raw_exif.items():
                tag = TAGS.get(tag_id, str(tag_id))
                try:
                    exif_data[tag] = str(value)
                except Exception:
                    exif_data[tag] = "[unreadable]"
        base["exif"] = exif_data
        base["created_date"] = exif_data.get("DateTime") or exif_data.get("DateTimeOriginal")
        base["modified_date"] = exif_data.get("DateTimeDigitized")
        base["make"] = exif_data.get("Make")
        base["model"] = exif_data.get("Model")
        base["software"] = exif_data.get("Software")
        base["gps_present"] = "GPSInfo" in exif_data
        base["xmp_mismatches"] = []
        return base
    except Exception as e:
        return {**base, "extraction_error": str(e)}


def diff_two_documents(meta_a, meta_b):
    COMPARABLE_FIELDS = [
        "pdf_version", "page_count", "is_encrypted", "xmp_present",
        "incremental_updates", "created_date", "modified_date",
        "author", "creator", "producer", "title", "subject", "keywords",
        "file_size", "file_type",
    ]
    SUSPICIOUS = {"creator", "producer", "author", "created_date", "modified_date", "page_count", "is_encrypted"}
    matched, changed, only_a, only_b = [], [], [], []
    for field in sorted(COMPARABLE_FIELDS):
        val_a = meta_a.get(field)
        val_b = meta_b.get(field)
        in_a = field in meta_a
        in_b = field in meta_b
        if not in_a and not in_b:
            continue
        elif not in_a:
            only_b.append({"field": field, "value": val_b})
        elif not in_b:
            only_a.append({"field": field, "value": val_a})
        elif str(val_a or "").strip() == str(val_b or "").strip():
            matched.append({"field": field, "value": val_a})
        else:
            changed.append({"field": field, "value_a": val_a, "value_b": val_b, "suspicious": field in SUSPICIOUS})
    return {
        "matched": matched,
        "changed": changed,
        "only_in_a": only_a,
        "only_in_b": only_b,
        "changed_count": len(changed),
        "suspicious_count": sum(1 for c in changed if c.get("suspicious")),
    }