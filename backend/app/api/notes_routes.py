from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.services.notes_service import NotesService
from app.schemas.notes_schema import NoteCreate, NoteUpdate, NoteResponse
from app.api.auth_routes import get_current_user
from app.models.user_models import User
from typing import List, Optional

router = APIRouter()

def get_notes_service(db: Session = Depends(get_db)) -> NotesService:
    return NotesService(db)

@router.get("/", response_model=List[NoteResponse])
async def get_notes(
    current_user: User = Depends(get_current_user),
    notes_service: NotesService = Depends(get_notes_service),
    search: Optional[str] = Query(None, description="Search notes by title or content")
):
    if search:
        return notes_service.search_notes(search, current_user.id)
    return notes_service.get_all_notes(current_user.id)

@router.get("/tags", response_model=List[str])
async def get_tags(
    current_user: User = Depends(get_current_user),
    notes_service: NotesService = Depends(get_notes_service)
):
    return notes_service.get_all_tags(current_user.id)

@router.get("/{note_id}", response_model=NoteResponse)
async def get_note(
    note_id: str,
    current_user: User = Depends(get_current_user),
    notes_service: NotesService = Depends(get_notes_service)
):
    note = notes_service.get_note_by_id(note_id, current_user.id)
    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found"
        )
    return note

@router.post("/", response_model=NoteResponse)
async def create_note(
    note_create: NoteCreate,
    current_user: User = Depends(get_current_user),
    notes_service: NotesService = Depends(get_notes_service)
):
    return notes_service.create_note(note_create, current_user.id)

@router.put("/{note_id}", response_model=NoteResponse)
async def update_note(
    note_id: str,
    note_update: NoteUpdate,
    current_user: User = Depends(get_current_user),
    notes_service: NotesService = Depends(get_notes_service)
):
    note = notes_service.update_note(note_id, note_update, current_user.id)
    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found"
        )
    return note

@router.delete("/{note_id}")
async def delete_note(
    note_id: str,
    current_user: User = Depends(get_current_user),
    notes_service: NotesService = Depends(get_notes_service)
):
    success = notes_service.delete_note(note_id, current_user.id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found"
        )
    return {"message": "Note deleted successfully"}
