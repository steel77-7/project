from sqlalchemy.orm import Session
from app.repositories.notes_repository import NotesRepository
from app.schemas.notes_schema import NoteCreate, NoteUpdate, NoteResponse
from typing import List, Optional

class NotesService:
    def __init__(self, db: Session):
        self.repository = NotesRepository(db)
    
    def get_all_notes(self, user_id: str) -> List[NoteResponse]:
        notes = self.repository.get_notes_by_user(user_id)
        return [NoteResponse.from_orm(note) for note in notes]
    
    def get_note_by_id(self, note_id: str, user_id: str) -> Optional[NoteResponse]:
        note = self.repository.get_note_by_id(note_id, user_id)
        if note:
            return NoteResponse.from_orm(note)
        return None
    
    def create_note(self, note_create: NoteCreate, user_id: str) -> NoteResponse:
        note = self.repository.create_note(note_create, user_id)
        return NoteResponse.from_orm(note)
    
    def update_note(self, note_id: str, note_update: NoteUpdate, user_id: str) -> Optional[NoteResponse]:
        note = self.repository.update_note(note_id, note_update, user_id)
        if note:
            return NoteResponse.from_orm(note)
        return None
    
    def delete_note(self, note_id: str, user_id: str) -> bool:
        return self.repository.delete_note(note_id, user_id)
    
    def search_notes(self, query: str, user_id: str) -> List[NoteResponse]:
        notes = self.repository.search_notes(query, user_id)
        return [NoteResponse.from_orm(note) for note in notes]
    
    def get_all_tags(self, user_id: str) -> List[str]:
        return self.repository.get_all_tags(user_id)
