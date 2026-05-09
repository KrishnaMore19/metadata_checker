from datetime import datetime
from typing import List, Dict, Any, Optional


EDITING_TOOLS = [
    "preview", "acrobat", "photoshop", "illustrator", "canva",
    "smallpdf", "ilovepdf", "pdf24", "pdfescape", "sejda",
    "sodapdf", "nitro", "foxit", "online pdf", "pdfzorro",
    "camscanner", "adobe scan", "scanner", "libreoffice",
    "openoffice", "word", "google docs", "pages", "inkscape",
    "gimp", "affinity", "quarkxpress",
]

CREATION_TOOLS = [
    "latex", "tex", "pdflatex", "xelatex", "lualatex",
    "reportlab", "fpdf", "wkhtmltopdf", "weasyprint",
    "prince", "pandoc", "jasper",
]


def _parse_iso(date_str: Optional[str]) -> Optional[datetime]:
    if not date_str:
        return None
    for fmt in ["%Y-%m-%dT%H:%M:%S", "%Y-%m-%dT%H:%M", "%Y-%m-%d",
                "%Y%m%d%H%M%S", "%Y%m%d"]:
        try:
            return datetime.strptime(date_str[:len(fmt)], fmt)
        except Exception:
            continue
    return None


def _tool_match(text: str, tools: List[str]) -> Optional[str]:
    text_lower = text.lower()
    for tool in tools:
        if tool in text_lower:
            return tool
    return None


def run_checks(metadata: dict) -> List[Dict[str, Any]]:
    findings = []

    created_str = metadata.get("created_date")
    modified_str = metadata.get("modified_date")
    creator = metadata.get("creator") or ""
    producer = metadata.get("producer") or ""
    author = metadata.get("author")
    is_encrypted = metadata.get("is_encrypted", False)
    xmp_present = metadata.get("xmp_present", False)
    incremental = metadata.get("incremental_updates", 0)

    created_dt = _parse_iso(created_str)
    modified_dt = _parse_iso(modified_str)

    # ── DATE CHECKS ──────────────────────────────────────────────────────────

    if modified_str and not created_str:
        findings.append({
            "title": "Modification date present but creation date is missing",
            "severity": "Medium",
            "confidence": 0.70,
            "explanation": (
                "The document carries a modification timestamp but no creation date. "
                "This can occur when metadata is stripped during conversion or when "
                "a tool only preserves modification information. It warrants attention "
                "if the document is used in a sensitive context."
            ),
        })

    if not created_str and not modified_str:
        findings.append({
            "title": "All date metadata is absent",
            "severity": "Low",
            "confidence": 0.50,
            "explanation": (
                "Neither a creation date nor a modification date is embedded in this "
                "document. Some PDF generators intentionally omit timestamps, but the "
                "absence of all date information reduces traceability."
            ),
        })

    if created_dt and modified_dt:
        delta_days = (modified_dt - created_dt).days

        if delta_days < 0:
            findings.append({
                "title": "Modification timestamp precedes creation timestamp",
                "severity": "High",
                "confidence": 0.85,
                "explanation": (
                    f"The modification date ({modified_str}) is earlier than the creation "
                    f"date ({created_str}). This is logically inconsistent and is a notable "
                    "indicator of metadata manipulation. Timezone misconfiguration can "
                    "occasionally produce this pattern, but it should be investigated."
                ),
            })
        elif delta_days > 365:
            findings.append({
                "title": f"Document modified {delta_days} days after creation",
                "severity": "Medium",
                "confidence": 0.60,
                "explanation": (
                    f"The gap between creation and last modification is approximately "
                    f"{delta_days} days. While long-lived documents are common, a large "
                    "gap can indicate the document was re-exported or edited significantly "
                    "after its original creation."
                ),
            })
        elif delta_days > 30:
            findings.append({
                "title": f"Document modified {delta_days} days after creation",
                "severity": "Low",
                "confidence": 0.40,
                "explanation": (
                    f"The document was last modified approximately {delta_days} days after "
                    "creation. This falls within a range that is common for normal document "
                    "revisions and is noted here for completeness."
                ),
            })

    # ── TOOL / SOFTWARE CHECKS ───────────────────────────────────────────────

    creator_edit = _tool_match(creator, EDITING_TOOLS)
    producer_edit = _tool_match(producer, EDITING_TOOLS)
    creator_create = _tool_match(creator, CREATION_TOOLS)

    if creator_edit and producer_edit and creator_edit != producer_edit:
        findings.append({
            "title": "Multiple editing tools referenced across metadata fields",
            "severity": "Medium",
            "confidence": 0.65,
            "explanation": (
                f"The creator field references '{creator}' and the producer field "
                f"references '{producer}'. Both are associated with document editing "
                "or conversion workflows. This pattern is common when a document is "
                "prepared in one application and then processed by another, but it "
                "indicates the document passed through multiple tools."
            ),
        })
    elif creator_edit or producer_edit:
        field = "creator" if creator_edit else "producer"
        val = creator if creator_edit else producer
        findings.append({
            "title": f"Editing or export tool detected in {field} field",
            "severity": "Low",
            "confidence": 0.40,
            "explanation": (
                f"The {field} field contains '{val}', which is commonly associated "
                "with document editing, export, or conversion. Many legitimate documents "
                "carry this signature and it should not be treated as evidence of "
                "tampering on its own."
            ),
        })

    if creator and producer and creator.strip().lower() != producer.strip().lower():
        findings.append({
            "title": "Creator and producer fields reference different tools",
            "severity": "Low",
            "confidence": 0.50,
            "explanation": (
                f"The document was created with '{creator}' but the PDF was produced "
                f"by '{producer}'. Creator/producer mismatches are normal when documents "
                "are printed to PDF, converted between formats, or post-processed."
            ),
        })

    # ── MISSING METADATA ─────────────────────────────────────────────────────

    if not author:
        findings.append({
            "title": "Author field is empty or missing",
            "severity": "Low",
            "confidence": 0.35,
            "explanation": (
                "The author metadata field is not populated. Many tools do not set "
                "this field by default, so its absence alone is not a meaningful "
                "indicator of document manipulation."
            ),
        })

    if not metadata.get("title"):
        findings.append({
            "title": "Title field is empty or missing",
            "severity": "Low",
            "confidence": 0.30,
            "explanation": (
                "No document title is present in the metadata. This is common and "
                "is included for completeness rather than as a meaningful risk signal."
            ),
        })

    # ── STRUCTURAL CHECKS ────────────────────────────────────────────────────

    if is_encrypted:
        findings.append({
            "title": "Document is encrypted or access-restricted",
            "severity": "Medium",
            "confidence": 0.55,
            "explanation": (
                "The PDF has encryption flags set. While encryption is a legitimate "
                "security measure, it can also limit the depth of metadata inspection "
                "and may be used to obscure other modifications."
            ),
        })

    if incremental > 0:
        sev = "High" if incremental >= 2 else "Medium"
        conf = 0.80 if incremental >= 2 else 0.65
        findings.append({
            "title": f"PDF contains {incremental} incremental update(s)",
            "severity": sev,
            "confidence": conf,
            "explanation": (
                f"The PDF file contains {incremental} incremental revision(s) appended "
                "after its initial save. Incremental updates are used by legitimate "
                "signing workflows, but they are also the mechanism by which a document "
                "can be modified after signing. This warrants review if the document "
                "claims to be unmodified or carries a digital signature."
            ),
        })

    if xmp_present:
        findings.append({
            "title": "XMP metadata block is present alongside document info",
            "severity": "Low",
            "confidence": 0.30,
            "explanation": (
                "The document contains an XMP metadata block in addition to the "
                "standard document info dictionary. XMP is widely used and its presence "
                "is normal. However, a mismatch between XMP fields and document info "
                "fields can indicate that one was altered independently of the other."
            ),
        })

    # ── XMP vs DOCINFO FIELD-LEVEL MISMATCH ─────────────────────────────────

    xmp_mismatches = metadata.get("xmp_mismatches", [])
    if xmp_mismatches:
        mismatch_fields = [m["field"] for m in xmp_mismatches]
        critical_fields = [f for f in mismatch_fields
                           if f in {"created_date", "modified_date", "producer", "creator"}]

        if critical_fields:
            sev = "High"
            conf = 0.80
            explanation = (
                f"The XMP metadata block and the document info dictionary carry different "
                f"values for critical fields: {', '.join(critical_fields)}. "
                "This discrepancy is a notable indicator that one metadata layer was "
                "updated independently of the other, which can occur during tampering, "
                "format conversion, or signing workflows. It warrants careful review."
            )
        else:
            sev = "Medium"
            conf = 0.60
            explanation = (
                f"The XMP metadata block and the document info dictionary disagree on "
                f"{len(xmp_mismatches)} field(s): {', '.join(mismatch_fields)}. "
                "Metadata layer mismatches can result from editing tools that update "
                "only one metadata source, or from deliberate alteration of one layer. "
                "This pattern is worth noting if the document is used in a sensitive context."
            )

        findings.append({
            "title": f"XMP and DocInfo metadata layers disagree on {len(xmp_mismatches)} field(s)",
            "severity": sev,
            "confidence": conf,
            "explanation": explanation,
            "xmp_mismatch_details": xmp_mismatches,
        })

    return findings
