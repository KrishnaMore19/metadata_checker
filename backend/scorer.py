from typing import List, Dict, Any

SEVERITY_BASE = {"High": 28, "Medium": 14, "Low": 5}


def calculate_risk(findings: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Scoring logic:
    - Each finding contributes: severity_base * confidence
    - Multiple medium+ findings reinforce each other (1.2x multiplier)
    - Any High finding triggers a floor of 45 to prevent under-reporting
    - Score is capped at 100
    """
    if not findings:
        return {
            "score": 0,
            "level": "Low",
            "summary": (
                "No suspicious metadata patterns were detected. The document metadata "
                "appears consistent with a normal creation and handling lifecycle."
            ),
            "recommended_action": (
                "No action required. The metadata does not indicate any inconsistencies."
            ),
        }

    raw = 0.0
    for f in findings:
        base = SEVERITY_BASE.get(f.get("severity", "Low"), 5)
        conf = float(f.get("confidence", 0.5))
        raw += base * conf

    high_count = sum(1 for f in findings if f["severity"] == "High")
    medium_count = sum(1 for f in findings if f["severity"] == "Medium")

    # Correlation boost: multiple medium+ signals reinforce each other
    if high_count >= 1 and medium_count >= 1:
        raw *= 1.3
    elif medium_count >= 2 or high_count >= 1:
        raw *= 1.2

    # Enforce a floor when a High-severity finding is present
    if high_count >= 1:
        raw = max(raw, 45.0)

    score = min(int(round(raw)), 100)

    if score <= 30:
        level = "Low"
        summary = (
            "The document metadata shows only minor or expected inconsistencies. "
            "No strong indicators of deliberate metadata manipulation were found. "
            "The findings below may reflect normal document handling, format conversion, "
            "or tool defaults rather than intentional alteration."
        )
        action = (
            "No immediate action required. If this document is part of a sensitive "
            "process, routine verification is still advisable."
        )
    elif score <= 65:
        level = "Medium"
        summary = (
            "The document contains metadata patterns that may indicate post-creation "
            "processing or modification. These signals do not confirm tampering, but "
            "they suggest the document passed through one or more tools after its "
            "original creation. Manual review is recommended for high-value use cases."
        )
        action = (
            "Review the document manually if it is part of a sensitive, legal, or "
            "financial process. Where possible, compare it with a known authentic "
            "version or request the original source file."
        )
    else:
        level = "High"
        summary = (
            "The document contains multiple metadata indicators that are inconsistent "
            "with a straightforward document lifecycle. While these findings do not "
            "conclusively prove tampering, they represent a combination of signals "
            "that warrants careful scrutiny and independent corroboration."
        )
        action = (
            "Do not rely on this document for high-stakes decisions without independent "
            "verification. If used in a legal, financial, or compliance context, consider "
            "requesting the original source file, cross-checking with other evidence, "
            "or consulting a qualified document forensics specialist."
        )

    return {
        "score": score,
        "level": level,
        "summary": summary,
        "recommended_action": action,
    }
