from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File, Form
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.services.study_service import StudyService
from app.services.rag_pipeline import RAGService
from app.services.document_extractor import extract_text
from app.schemas.study_schema import (
    SubjectCreate, SubjectUpdate, SubjectResponse,
    StudyDocumentCreate, StudyDocumentUpdate, StudyDocumentResponse,
    AnalyticsData, CorrelationData,
    StudySessionResponse
)
from app.api.auth_routes import get_current_user
from app.models.user_models import User
from typing import List, Optional
from datetime import datetime

router = APIRouter()

def get_study_service(db: Session = Depends(get_db)) -> StudyService:
    return StudyService(db)


def get_rag_service(db: Session = Depends(get_db)) -> RAGService:
    return RAGService(db)


# Study session timer routes
@router.get("/study-sessions/active", response_model=Optional[StudySessionResponse])
async def get_active_study_session(
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service)
):
    session = study_service.get_active_study_session(current_user.id)
    return StudySessionResponse.from_orm(session) if session else None


@router.post("/study-sessions/start", response_model=StudySessionResponse)
async def start_study_session(
    subject: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service)
):
    session = study_service.start_study_session(current_user.id, subject)
    return StudySessionResponse.from_orm(session)


@router.post("/study-sessions/{session_id}/pause", response_model=StudySessionResponse)
async def pause_study_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service)
):
    session = study_service.pause_study_session(session_id, current_user.id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    return StudySessionResponse.from_orm(session)


@router.post("/study-sessions/{session_id}/resume", response_model=StudySessionResponse)
async def resume_study_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service)
):
    session = study_service.resume_study_session(session_id, current_user.id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    return StudySessionResponse.from_orm(session)


@router.post("/study-sessions/{session_id}/finish", response_model=StudySessionResponse)
async def finish_study_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service)
):
    session = study_service.finish_study_session(session_id, current_user.id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    return StudySessionResponse.from_orm(session)

# Subject routes
@router.get("/subjects", response_model=List[SubjectResponse])
async def get_subjects(
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service)
):
    return study_service.get_all_subjects(current_user.id)

@router.get("/subjects/{subject_id}", response_model=SubjectResponse)
async def get_subject(
    subject_id: str,
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service)
):
    subject = study_service.get_subject_by_id(subject_id, current_user.id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )
    return subject

@router.post("/subjects", response_model=SubjectResponse)
async def create_subject(
    subject_create: SubjectCreate,
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service)
):
    return study_service.create_subject(subject_create, current_user.id)

@router.put("/subjects/{subject_id}", response_model=SubjectResponse)
async def update_subject(
    subject_id: str,
    subject_update: SubjectUpdate,
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service)
):
    subject = study_service.update_subject(subject_id, subject_update, current_user.id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )
    return subject

@router.delete("/subjects/{subject_id}")
async def delete_subject(
    subject_id: str,
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service)
):
    success = study_service.delete_subject(subject_id, current_user.id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )
    return {"message": "Subject deleted successfully"}

# Document routes
@router.get("/documents", response_model=List[StudyDocumentResponse])
async def get_documents(
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service),
    search: Optional[str] = Query(None, description="Search documents by title or content")
):
    if search:
        return study_service.search_documents(search, current_user.id)
    return study_service.get_all_documents(current_user.id)

@router.get("/subjects/{subject_id}/documents", response_model=List[StudyDocumentResponse])
async def get_documents_by_subject(
    subject_id: str,
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service)
):
    documents = study_service.get_documents_by_subject(subject_id, current_user.id)
    if not documents:
        # Check if subject exists
        subject = study_service.get_subject_by_id(subject_id, current_user.id)
        if not subject:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Subject not found"
            )
    return documents

@router.get("/documents/{document_id}", response_model=StudyDocumentResponse)
async def get_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service)
):
    document = study_service.get_document_by_id(document_id, current_user.id)
    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found"
        )
    return document

@router.post("/documents", response_model=StudyDocumentResponse)
async def create_document(
    document_create: StudyDocumentCreate,
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service)
):
    try:
        return study_service.create_document(document_create, current_user.id)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )


@router.post("/documents/upload", response_model=StudyDocumentResponse)
async def upload_document(
    subject_id: str = Form(...),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service),
    rag_service: RAGService = Depends(get_rag_service),
):
    try:
        data = await file.read()
        text = extract_text(file.filename or "upload", file.content_type, data)
        if not text.strip():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No text could be extracted")

        title = (file.filename or "Uploaded document").rsplit("/", 1)[-1]
        doc_create = StudyDocumentCreate(title=title, content=text, subject_id=subject_id)
        doc = study_service.create_document(doc_create, current_user.id)

        # Ingest into graph
        try:
            await rag_service.process_document(doc.id, current_user.id)
        except Exception as e:
            print(f"DEBUG: RAG ingestion failed for document_id={doc.id}: {str(e)}")

        return doc
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

@router.put("/documents/{document_id}", response_model=StudyDocumentResponse)
async def update_document(
    document_id: str,
    document_update: StudyDocumentUpdate,
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service)
):
    try:
        document = study_service.update_document(document_id, document_update, current_user.id)
        if not document:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Document not found"
            )
        return document
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )

@router.delete("/documents/{document_id}")
async def delete_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service)
):
    success = study_service.delete_document(document_id, current_user.id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found"
        )
    return {"message": "Document deleted successfully"}

# Analytics routes
@router.get("/analytics", response_model=AnalyticsData)
async def get_analytics(
    days: int = Query(30, ge=1, le=365, description="Number of days for analytics"),
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service)
):
    return study_service.get_analytics(days, current_user.id)

@router.get("/analytics/correlations", response_model=List[CorrelationData])
async def get_correlation_data(
    days: int = Query(30, ge=1, le=365, description="Number of days for correlation analysis"),
    current_user: User = Depends(get_current_user),
    study_service: StudyService = Depends(get_study_service)
):
    return study_service.get_correlation_data(days, current_user.id)
