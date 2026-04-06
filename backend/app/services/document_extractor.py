from __future__ import annotations

from typing import Optional
import io


def _safe_decode(data: bytes) -> str:
    try:
        return data.decode("utf-8")
    except Exception:
        return data.decode("utf-8", errors="ignore")


def extract_text(filename: str, content_type: Optional[str], data: bytes) -> str:
    name = (filename or "").lower()
    ctype = (content_type or "").lower()

    if name.endswith(".txt") or ctype.startswith("text/"):
        return _safe_decode(data).strip()

    if name.endswith(".pdf") or ctype == "application/pdf":
        try:
            from pypdf import PdfReader
        except Exception as e:
            raise RuntimeError(f"PDF parsing dependency missing: {str(e)}")

        reader = PdfReader(io.BytesIO(data))
        parts = []
        for page in reader.pages:
            txt = page.extract_text() or ""
            if txt.strip():
                parts.append(txt)
        return "\n\n".join(parts).strip()

    if name.endswith(".docx") or (
        ctype
        in [
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/msword",
        ]
    ):
        try:
            import docx
        except Exception as e:
            raise RuntimeError(f"DOCX parsing dependency missing: {str(e)}")

        doc = docx.Document(io.BytesIO(data))
        paragraphs = [p.text for p in doc.paragraphs if (p.text or "").strip()]
        return "\n".join(paragraphs).strip()

    if any(name.endswith(ext) for ext in [".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tiff"]) or ctype.startswith(
        "image/"
    ):
        try:
            from PIL import Image
        except Exception as e:
            raise RuntimeError(f"Image parsing dependency missing: {str(e)}")

        try:
            import pytesseract
        except Exception as e:
            raise RuntimeError(f"OCR dependency missing: {str(e)}")

        try:
            image = Image.open(io.BytesIO(data))
        except Exception as e:
            raise RuntimeError(f"Failed to read image: {str(e)}")

        try:
            text = pytesseract.image_to_string(image)
        except Exception as e:
            raise RuntimeError(
                "OCR failed. Ensure the system 'tesseract' binary is installed and available. "
                f"Error: {str(e)}"
            )

        return (text or "").strip()

    raise RuntimeError(f"Unsupported file type: filename={filename} content_type={content_type}")
