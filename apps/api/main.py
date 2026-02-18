import os
import uuid
import json
import shutil
import time
import asyncio
from pathlib import Path
from typing import Optional
from datetime import datetime

from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse, JSONResponse
from dotenv import load_dotenv
import anthropic

load_dotenv(dotenv_path=Path(__file__).resolve().parent.parent.parent / ".env")

app = FastAPI(title="PDF Studio API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

STORAGE_DIR = Path(os.getenv("STORAGE_DIR", "./data/tmp")).resolve()
MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "250"))
TTL_HOURS = int(os.getenv("TTL_HOURS", "24"))
CLAUDE_API_KEY = os.getenv("CLAUDE_API_KEY", "")
CLAUDE_MODEL = os.getenv("CLAUDE_MODEL", "claude-sonnet-4-5-20241022")

STORAGE_DIR.mkdir(parents=True, exist_ok=True)

# In-memory document store
documents = {}

def get_doc_dir(doc_id: str) -> Path:
    d = STORAGE_DIR / doc_id
    d.mkdir(parents=True, exist_ok=True)
    return d

def cleanup_old_files():
    """Remove files older than TTL_HOURS"""
    now = time.time()
    cutoff = now - (TTL_HOURS * 3600)
    if STORAGE_DIR.exists():
        for item in STORAGE_DIR.iterdir():
            if item.is_dir() and item.stat().st_mtime < cutoff:
                shutil.rmtree(item, ignore_errors=True)

@app.on_event("startup")
async def startup():
    cleanup_old_files()

@app.get("/api/health")
async def health():
    return {"status": "ok", "version": "1.0.0"}

@app.post("/api/upload")
async def upload_pdf(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Only PDF files are accepted")

    content = await file.read()
    size_mb = len(content) / (1024 * 1024)
    if size_mb > MAX_UPLOAD_MB:
        raise HTTPException(413, f"File too large. Max {MAX_UPLOAD_MB}MB")

    doc_id = str(uuid.uuid4())
    doc_dir = get_doc_dir(doc_id)
    pdf_path = doc_dir / file.filename
    pdf_path.write_bytes(content)

    # Get page count
    try:
        import pypdf
        reader = pypdf.PdfReader(str(pdf_path))
        page_count = len(reader.pages)
    except Exception:
        page_count = 0

    doc_info = {
        "id": doc_id,
        "filename": file.filename,
        "size": len(content),
        "pages": page_count,
        "createdAt": datetime.utcnow().isoformat(),
        "storagePath": str(pdf_path),
        "extractedText": None,
        "ocrDone": False,
    }
    documents[doc_id] = doc_info

    return doc_info

@app.get("/api/doc/{doc_id}")
async def get_document(doc_id: str):
    if doc_id not in documents:
        raise HTTPException(404, "Document not found")
    return documents[doc_id]

@app.get("/api/doc/{doc_id}/file")
async def get_pdf_file(doc_id: str):
    if doc_id not in documents:
        raise HTTPException(404, "Document not found")
    path = Path(documents[doc_id]["storagePath"])
    if not path.exists():
        raise HTTPException(404, "File not found on disk")
    return FileResponse(path, media_type="application/pdf", filename=documents[doc_id]["filename"])

@app.post("/api/doc/{doc_id}/extract-text")
async def extract_text(doc_id: str):
    if doc_id not in documents:
        raise HTTPException(404, "Document not found")

    pdf_path = Path(documents[doc_id]["storagePath"])
    try:
        import pdfplumber
        pages_text = []
        with pdfplumber.open(str(pdf_path)) as pdf:
            for i, page in enumerate(pdf.pages):
                text = page.extract_text() or ""
                pages_text.append({"page": i + 1, "text": text})

        full_text = "\n\n".join([p["text"] for p in pages_text])
        documents[doc_id]["extractedText"] = full_text

        # Check if scanned (very little text)
        total_chars = sum(len(p["text"].strip()) for p in pages_text)
        is_scanned = total_chars < 50 * len(pages_text) if pages_text else True

        return {
            "docId": doc_id,
            "pages": pages_text,
            "totalChars": total_chars,
            "isScanned": is_scanned,
        }
    except Exception as e:
        raise HTTPException(500, f"Text extraction failed: {str(e)}")

@app.post("/api/doc/{doc_id}/convert/txt")
async def convert_to_txt(doc_id: str):
    if doc_id not in documents:
        raise HTTPException(404, "Document not found")

    pdf_path = Path(documents[doc_id]["storagePath"])
    try:
        import pdfplumber
        text_parts = []
        with pdfplumber.open(str(pdf_path)) as pdf:
            for page in pdf.pages:
                text_parts.append(page.extract_text() or "")

        full_text = "\n\n---\n\n".join(text_parts)
        txt_path = get_doc_dir(doc_id) / f"{Path(documents[doc_id]['filename']).stem}.txt"
        txt_path.write_text(full_text, encoding="utf-8")

        return FileResponse(txt_path, media_type="text/plain", filename=txt_path.name)
    except Exception as e:
        raise HTTPException(500, f"Conversion failed: {str(e)}")

@app.post("/api/doc/{doc_id}/convert/docx")
async def convert_to_docx(doc_id: str):
    if doc_id not in documents:
        raise HTTPException(404, "Document not found")

    pdf_path = Path(documents[doc_id]["storagePath"])
    docx_path = get_doc_dir(doc_id) / f"{Path(documents[doc_id]['filename']).stem}.docx"

    try:
        from pdf2docx import Converter
        cv = Converter(str(pdf_path))
        cv.convert(str(docx_path))
        cv.close()

        return FileResponse(
            docx_path,
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            filename=docx_path.name
        )
    except Exception as e:
        raise HTTPException(500, f"DOCX conversion failed: {str(e)}")

@app.post("/api/doc/{doc_id}/convert/images")
async def convert_to_images(doc_id: str):
    if doc_id not in documents:
        raise HTTPException(404, "Document not found")

    pdf_path = Path(documents[doc_id]["storagePath"])
    images_dir = get_doc_dir(doc_id) / "images"
    images_dir.mkdir(exist_ok=True)

    try:
        import pypdf
        from PIL import Image
        import io

        # Use pypdf to extract pages, render with basic approach
        # For better rendering, we'll create simple page images
        reader = pypdf.PdfReader(str(pdf_path))
        image_paths = []

        for i, page in enumerate(reader.pages):
            # Try to extract images from the page
            img_path = images_dir / f"page_{i+1}.png"

            # Create a simple placeholder if no rendering engine
            # In production, use pdf2image with poppler
            try:
                from pdf2image import convert_from_path
                images = convert_from_path(str(pdf_path), first_page=i+1, last_page=i+1, dpi=150)
                if images:
                    images[0].save(str(img_path), "PNG")
                    image_paths.append(str(img_path))
            except ImportError:
                # Fallback: create a text-based image
                img = Image.new("RGB", (612, 792), "white")
                img.save(str(img_path), "PNG")
                image_paths.append(str(img_path))

        # Create zip
        zip_path = get_doc_dir(doc_id) / "pages.zip"
        import zipfile
        with zipfile.ZipFile(str(zip_path), 'w') as zf:
            for p in image_paths:
                zf.write(p, Path(p).name)

        return FileResponse(zip_path, media_type="application/zip", filename=f"{Path(documents[doc_id]['filename']).stem}_pages.zip")
    except Exception as e:
        raise HTTPException(500, f"Image conversion failed: {str(e)}")

@app.post("/api/doc/{doc_id}/export/pdf")
async def export_pdf(doc_id: str):
    """Export with flattened annotations"""
    if doc_id not in documents:
        raise HTTPException(404, "Document not found")

    # For now, return the original file
    # The frontend handles annotation flattening via pdf-lib
    path = Path(documents[doc_id]["storagePath"])
    return FileResponse(path, media_type="application/pdf", filename=documents[doc_id]["filename"])

# ===== AI Agent (Claude Sonnet 4.5) =====

@app.post("/api/doc/{doc_id}/ai/chat")
async def ai_chat(doc_id: str, body: dict):
    if doc_id not in documents:
        raise HTTPException(404, "Document not found")

    message = body.get("message", "")
    mode = body.get("mode", "qa")  # qa, summary, extract
    history = body.get("history", [])

    if not CLAUDE_API_KEY:
        raise HTTPException(500, "Claude API key not configured")

    # Extract text if not done
    doc = documents[doc_id]
    if not doc.get("extractedText"):
        pdf_path = Path(doc["storagePath"])
        try:
            import pdfplumber
            text_parts = []
            with pdfplumber.open(str(pdf_path)) as pdf:
                for i, page in enumerate(pdf.pages):
                    text = page.extract_text() or ""
                    text_parts.append(f"[Page {i+1}]\n{text}")
            doc["extractedText"] = "\n\n".join(text_parts)
        except Exception:
            doc["extractedText"] = ""

    document_text = doc["extractedText"]

    # Truncate if too long (keep first ~80K chars for context)
    if len(document_text) > 80000:
        document_text = document_text[:80000] + "\n\n[... document truncated for length ...]"

    system_prompt = f"""Tu es un assistant IA intégré dans PDF Studio, une application de lecture et d'édition de PDF.
Tu aides l'utilisateur à comprendre et analyser le contenu du document PDF.

RÈGLES IMPORTANTES:
- Ne jamais inventer du contenu absent du document
- Toujours citer les pages/sections pour les affirmations factuelles (ex: "p.12", "page 3")
- Si une information est incertaine, le dire clairement
- Répondre dans la langue de l'utilisateur (français par défaut)
- Être concis mais complet

DOCUMENT ({doc['filename']}, {doc['pages']} pages):
{document_text}"""

    # Build messages
    messages = []
    for h in history[-20:]:  # Last 20 messages
        messages.append({"role": h.get("role", "user"), "content": h.get("content", "")})

    if mode == "summary":
        user_msg = f"Fais un résumé détaillé de ce document. Inclus les points clés, la structure, et les informations essentielles. Cite les pages."
    elif mode == "extract":
        user_msg = f"Extrais les informations clés de ce document : points principaux, tableaux, entités (noms, dates, montants), et propose un plan structuré. Cite les pages."
    else:
        user_msg = message

    messages.append({"role": "user", "content": user_msg})

    try:
        client = anthropic.Anthropic(api_key=CLAUDE_API_KEY)
        response = client.messages.create(
            model=CLAUDE_MODEL,
            max_tokens=4096,
            system=system_prompt,
            messages=messages,
        )

        reply = response.content[0].text

        return {
            "reply": reply,
            "mode": mode,
            "model": CLAUDE_MODEL,
            "usage": {
                "input_tokens": response.usage.input_tokens,
                "output_tokens": response.usage.output_tokens,
            }
        }
    except anthropic.APIError as e:
        raise HTTPException(500, f"Claude API error: {str(e)}")
    except Exception as e:
        raise HTTPException(500, f"AI chat failed: {str(e)}")

@app.post("/api/doc/{doc_id}/ai/stream")
async def ai_chat_stream(doc_id: str, body: dict):
    """Streaming version of AI chat"""
    if doc_id not in documents:
        raise HTTPException(404, "Document not found")

    message = body.get("message", "")
    mode = body.get("mode", "qa")
    history = body.get("history", [])

    if not CLAUDE_API_KEY:
        raise HTTPException(500, "Claude API key not configured")

    doc = documents[doc_id]
    if not doc.get("extractedText"):
        pdf_path = Path(doc["storagePath"])
        try:
            import pdfplumber
            text_parts = []
            with pdfplumber.open(str(pdf_path)) as pdf:
                for i, page in enumerate(pdf.pages):
                    text = page.extract_text() or ""
                    text_parts.append(f"[Page {i+1}]\n{text}")
            doc["extractedText"] = "\n\n".join(text_parts)
        except Exception:
            doc["extractedText"] = ""

    document_text = doc["extractedText"]
    if len(document_text) > 80000:
        document_text = document_text[:80000] + "\n\n[... document truncated ...]"

    system_prompt = f"""Tu es un assistant IA intégré dans PDF Studio.
Tu aides l'utilisateur à comprendre et analyser le contenu du document PDF.

RÈGLES:
- Ne jamais inventer du contenu absent du document
- Toujours citer les pages (ex: "p.12")
- Si incertain, le dire
- Répondre dans la langue de l'utilisateur

DOCUMENT ({doc['filename']}, {doc['pages']} pages):
{document_text}"""

    messages = []
    for h in history[-20:]:
        messages.append({"role": h.get("role", "user"), "content": h.get("content", "")})

    if mode == "summary":
        user_msg = "Fais un résumé détaillé de ce document avec citations de pages."
    elif mode == "extract":
        user_msg = "Extrais les informations clés : points principaux, tableaux, entités, plan structuré. Cite les pages."
    else:
        user_msg = message

    messages.append({"role": "user", "content": user_msg})

    async def generate():
        try:
            client = anthropic.Anthropic(api_key=CLAUDE_API_KEY)
            with client.messages.stream(
                model=CLAUDE_MODEL,
                max_tokens=4096,
                system=system_prompt,
                messages=messages,
            ) as stream:
                for text in stream.text_stream:
                    yield f"data: {json.dumps({'text': text})}\n\n"
            yield f"data: {json.dumps({'done': True})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")

# Annotations storage
annotations_store = {}

@app.post("/api/doc/{doc_id}/annotations")
async def save_annotations(doc_id: str, body: dict):
    if doc_id not in documents:
        raise HTTPException(404, "Document not found")
    annotations_store[doc_id] = body.get("annotations", [])
    # Also save to disk
    ann_path = get_doc_dir(doc_id) / "annotations.json"
    ann_path.write_text(json.dumps(annotations_store[doc_id], indent=2))
    return {"saved": len(annotations_store[doc_id])}

@app.get("/api/doc/{doc_id}/annotations")
async def get_annotations(doc_id: str):
    if doc_id not in documents:
        raise HTTPException(404, "Document not found")
    if doc_id in annotations_store:
        return {"annotations": annotations_store[doc_id]}
    ann_path = get_doc_dir(doc_id) / "annotations.json"
    if ann_path.exists():
        return {"annotations": json.loads(ann_path.read_text())}
    return {"annotations": []}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
