import os
import shutil
import uuid
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from extractor import extract_pdf_metadata, extract_image_metadata, diff_two_documents
from checker import run_checks
from scorer import calculate_risk

app = FastAPI(
    title="Document Metadata Mutation Checker",
    description="Analyzes document metadata for inconsistencies and suspicious patterns.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "/tmp/metadata_checker_uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

SUPPORTED_TYPES = {
    "application/pdf": ("pdf", extract_pdf_metadata),
    "image/jpeg": ("jpg", extract_image_metadata),
    "image/png": ("png", extract_image_metadata),
}


@app.get("/")
def root():
    return {
        "service": "Document Metadata Mutation Checker",
        "version": "1.0.0",
        "supported_types": ["application/pdf", "image/jpeg", "image/png"],
        "endpoint": "POST /analyze",
    }


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/analyze")
async def analyze_document(file: UploadFile = File(...)):
    content_type = file.content_type or ""

    # Strip params like '; charset=utf-8'
    mime = content_type.split(";")[0].strip()

    if mime not in SUPPORTED_TYPES:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Unsupported file type: '{mime}'. "
                "Supported types: application/pdf, image/jpeg, image/png"
            ),
        )

    ext, extractor_fn = SUPPORTED_TYPES[mime]
    file_id = str(uuid.uuid4())
    tmp_path = os.path.join(UPLOAD_DIR, f"{file_id}.{ext}")

    try:
        with open(tmp_path, "wb") as f:
            shutil.copyfileobj(file.file, f)

        # Extract
        if ext == "pdf":
            metadata = extractor_fn(tmp_path, file.filename)
        else:
            metadata = extractor_fn(tmp_path, file.filename, mime)

        # Check
        findings = run_checks(metadata)

        # Score
        risk = calculate_risk(findings)

        report = {
            "document_name": file.filename,
            "file_type": mime,
            "metadata_risk_score": risk["score"],
            "metadata_risk_level": risk["level"],
            "summary": risk["summary"],
            "extracted_metadata": metadata,
            "findings": findings,
            "recommended_action": risk["recommended_action"],
        }

        return JSONResponse(content=report)

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


@app.post("/compare")
async def compare_documents(
    file_a: UploadFile = File(...),
    file_b: UploadFile = File(...),
):
    """
    Accept two documents, extract metadata from each, and return a structured diff
    along with individual analysis reports for both files.
    """
    results = {}
    tmp_paths = []

    try:
        for label, upload in [("a", file_a), ("b", file_b)]:
            content_type = upload.content_type or ""
            mime = content_type.split(";")[0].strip()

            if mime not in SUPPORTED_TYPES:
                raise HTTPException(
                    status_code=400,
                    detail=f"File {label} has unsupported type: {mime}",
                )

            ext, extractor_fn = SUPPORTED_TYPES[mime]
            file_id = str(uuid.uuid4())
            tmp_path = os.path.join(UPLOAD_DIR, f"{file_id}.{ext}")
            tmp_paths.append(tmp_path)

            with open(tmp_path, "wb") as f:
                shutil.copyfileobj(upload.file, f)

            if ext == "pdf":
                metadata = extractor_fn(tmp_path, upload.filename)
            else:
                metadata = extractor_fn(tmp_path, upload.filename, mime)

            findings = run_checks(metadata)
            risk = calculate_risk(findings)

            results[label] = {
                "document_name": upload.filename,
                "file_type": mime,
                "metadata_risk_score": risk["score"],
                "metadata_risk_level": risk["level"],
                "summary": risk["summary"],
                "extracted_metadata": metadata,
                "findings": findings,
                "recommended_action": risk["recommended_action"],
            }

        diff = diff_two_documents(
            results["a"]["extracted_metadata"],
            results["b"]["extracted_metadata"],
        )

        return JSONResponse(content={
            "document_a": results["a"],
            "document_b": results["b"],
            "diff": diff,
        })

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Comparison failed: {str(e)}")
    finally:
        for p in tmp_paths:
            if os.path.exists(p):
                os.remove(p)
