from sqlalchemy.orm import Session
from app.models.study_models import Subject, StudyDocument, StudySession
from app.schemas.study_schema import SubjectCreate, SubjectUpdate, StudyDocumentCreate, StudyDocumentUpdate
from typing import List, Optional
import uuid
from datetime import datetime

class StudyRepository:
    def __init__(self, db: Session):
        self.db = db
    
    # Subject operations
    def get_subjects_by_user(self, user_id: str) -> List[Subject]:
        return self.db.query(Subject).filter(
            Subject.user_id == user_id
        ).order_by(Subject.name).all()
    
    def get_subject_by_id(self, subject_id: str, user_id: str) -> Optional[Subject]:
        return self.db.query(Subject).filter(
            Subject.id == subject_id,
            Subject.user_id == user_id
        ).first()
    
    def create_subject(self, subject_create: SubjectCreate, user_id: str) -> Subject:
        db_subject = Subject(
            id=str(uuid.uuid4()),
            name=subject_create.name,
            description=subject_create.description,
            user_id=user_id
        )
        self.db.add(db_subject)
        self.db.commit()
        self.db.refresh(db_subject)
        return db_subject
    
    def update_subject(self, subject_id: str, subject_update: SubjectUpdate, user_id: str) -> Optional[Subject]:
        db_subject = self.get_subject_by_id(subject_id, user_id)
        if not db_subject:
            return None
        
        update_data = subject_update.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_subject, field, value)
        
        self.db.commit()
        self.db.refresh(db_subject)
        return db_subject
    
    def delete_subject(self, subject_id: str, user_id: str) -> bool:
        db_subject = self.get_subject_by_id(subject_id, user_id)
        if not db_subject:
            return False
        
        self.db.delete(db_subject)
        self.db.commit()
        return True
    
    # Document operations
    def get_documents_by_user(self, user_id: str) -> List[StudyDocument]:
        return self.db.query(StudyDocument).filter(
            StudyDocument.user_id == user_id
        ).order_by(StudyDocument.updated_at.desc()).all()

    # Study session timer
    def get_active_study_session(self, user_id: str) -> Optional[StudySession]:
        return self.db.query(StudySession).filter(
            StudySession.user_id == user_id,
            StudySession.ended_at.is_(None)
        ).order_by(StudySession.started_at.desc()).first()

    def start_study_session(self, user_id: str, subject: Optional[str] = None) -> StudySession:
        session = StudySession(
            id=str(uuid.uuid4()),
            user_id=user_id,
            subject=subject,
            started_at=datetime.utcnow(),
            ended_at=None,
            is_paused=False,
            paused_at=None,
            total_paused_seconds=0,
        )
        self.db.add(session)
        self.db.commit()
        self.db.refresh(session)
        return session

    def pause_study_session(self, session_id: str, user_id: str) -> Optional[StudySession]:
        session = self.db.query(StudySession).filter(
            StudySession.id == session_id,
            StudySession.user_id == user_id,
            StudySession.ended_at.is_(None)
        ).first()
        if not session or session.is_paused:
            return session
        session.is_paused = True
        session.paused_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(session)
        return session

    def resume_study_session(self, session_id: str, user_id: str) -> Optional[StudySession]:
        session = self.db.query(StudySession).filter(
            StudySession.id == session_id,
            StudySession.user_id == user_id,
            StudySession.ended_at.is_(None)
        ).first()
        if not session or not session.is_paused:
            return session
        now = datetime.utcnow()
        if session.paused_at:
            session.total_paused_seconds += int((now - session.paused_at).total_seconds())
        session.is_paused = False
        session.paused_at = None
        self.db.commit()
        self.db.refresh(session)
        return session

    def finish_study_session(self, session_id: str, user_id: str) -> Optional[StudySession]:
        session = self.db.query(StudySession).filter(
            StudySession.id == session_id,
            StudySession.user_id == user_id,
            StudySession.ended_at.is_(None)
        ).first()
        if not session:
            return None
        now = datetime.utcnow()
        # If paused, accumulate paused seconds up to now
        if session.is_paused and session.paused_at:
            session.total_paused_seconds += int((now - session.paused_at).total_seconds())
            session.is_paused = False
            session.paused_at = None
        session.ended_at = now
        self.db.commit()
        self.db.refresh(session)
        return session

    def get_study_sessions_for_range(self, user_id: str, start_dt: datetime, end_dt: datetime) -> List[StudySession]:
        return self.db.query(StudySession).filter(
            StudySession.user_id == user_id,
            StudySession.started_at >= start_dt,
            StudySession.started_at <= end_dt,
        ).order_by(StudySession.started_at.asc()).all()
    
    def get_documents_by_subject(self, subject_id: str, user_id: str) -> List[StudyDocument]:
        # First verify user owns the subject
        subject = self.get_subject_by_id(subject_id, user_id)
        if not subject:
            return []
        
        return self.db.query(StudyDocument).filter(
            StudyDocument.subject_id == subject_id,
            StudyDocument.user_id == user_id
        ).order_by(StudyDocument.title).all()
    
    def get_document_by_id(self, document_id: str, user_id: str) -> Optional[StudyDocument]:
        return self.db.query(StudyDocument).filter(
            StudyDocument.id == document_id,
            StudyDocument.user_id == user_id
        ).first()
    
    def create_document(self, document_create: StudyDocumentCreate, user_id: str) -> StudyDocument:
        # Verify user owns the subject
        subject = self.get_subject_by_id(document_create.subject_id, user_id)
        if not subject:
            raise ValueError("Subject not found")
        
        db_document = StudyDocument(
            id=str(uuid.uuid4()),
            title=document_create.title,
            content=document_create.content,
            subject_id=document_create.subject_id,
            user_id=user_id
        )
        self.db.add(db_document)
        self.db.commit()
        self.db.refresh(db_document)
        return db_document
    
    def update_document(self, document_id: str, document_update: StudyDocumentUpdate, user_id: str) -> Optional[StudyDocument]:
        db_document = self.get_document_by_id(document_id, user_id)
        if not db_document:
            return None
        
        # If updating subject_id, verify user owns the new subject
        if document_update.subject_id and document_update.subject_id != db_document.subject_id:
            subject = self.get_subject_by_id(document_update.subject_id, user_id)
            if not subject:
                raise ValueError("Subject not found")
        
        update_data = document_update.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_document, field, value)
        
        self.db.commit()
        self.db.refresh(db_document)
        return db_document
    
    def delete_document(self, document_id: str, user_id: str) -> bool:
        db_document = self.get_document_by_id(document_id, user_id)
        if not db_document:
            return False
        
        self.db.delete(db_document)
        self.db.commit()
        return True
    
    def search_documents(self, query: str, user_id: str) -> List[StudyDocument]:
        return self.db.query(StudyDocument).filter(
            StudyDocument.user_id == user_id,
            (StudyDocument.title.ilike(f"%{query}%") | 
             StudyDocument.content.ilike(f"%{query}%"))
        ).order_by(StudyDocument.updated_at.desc()).all()
