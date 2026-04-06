from sqlalchemy.orm import Session
from app.models.notes_models import Note
from app.schemas.notes_schema import NoteCreate, NoteUpdate
from typing import List, Optional
import uuid

class NotesRepository:
    def __init__(self, db: Session):
        self.db = db
    
    def get_notes_by_user(self, user_id: str) -> List[Note]:
        return self.db.query(Note).filter(Note.user_id == user_id).order_by(Note.updated_at.desc()).all()
    
    def get_note_by_id(self, note_id: str, user_id: str) -> Optional[Note]:
        return self.db.query(Note).filter(Note.id == note_id, Note.user_id == user_id).first()
    
    def create_note(self, note_create: NoteCreate, user_id: str) -> Note:
        db_note = Note(
            id=str(uuid.uuid4()),
            title=note_create.title,
            content=note_create.content,
            tags=note_create.tags,
            linked_topics=note_create.linked_topics,
            user_id=user_id
        )
        self.db.add(db_note)
        self.db.commit()
        self.db.refresh(db_note)
        return db_note
    
    def update_note(self, note_id: str, note_update: NoteUpdate, user_id: str) -> Optional[Note]:
        db_note = self.get_note_by_id(note_id, user_id)
        if not db_note:
            return None
        
        update_data = note_update.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_note, field, value)
        
        self.db.commit()
        self.db.refresh(db_note)
        return db_note
    
    def delete_note(self, note_id: str, user_id: str) -> bool:
        db_note = self.get_note_by_id(note_id, user_id)
        if not db_note:
            return False
        
        self.db.delete(db_note)
        self.db.commit()
        return True
    
    def search_notes(self, query: str, user_id: str) -> List[Note]:
        return self.db.query(Note).filter(
            Note.user_id == user_id,
            (Note.title.ilike(f"%{query}%") | 
             Note.content.ilike(f"%{query}%"))
        ).order_by(Note.updated_at.desc()).all()
    
    def get_all_tags(self, user_id: str) -> List[str]:
        notes = self.db.query(Note).filter(Note.user_id == user_id).all()
        all_tags = set()
        for note in notes:
            all_tags.update(note.tags)
        return sorted(list(all_tags))
