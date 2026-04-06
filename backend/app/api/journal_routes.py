from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.services.journal_service import JournalService
from app.schemas.journal_schema import JournalEntryCreate, JournalEntryUpdate, JournalEntryResponse
from app.api.auth_routes import get_current_user
from app.models.user_models import User
from typing import List, Optional
from datetime import date

router = APIRouter()

def get_journal_service(db: Session = Depends(get_db)) -> JournalService:
    return JournalService(db)

@router.get("/", response_model=List[JournalEntryResponse])
async def get_journal_entries(
    current_user: User = Depends(get_current_user),
    journal_service: JournalService = Depends(get_journal_service),
    search: Optional[str] = Query(None, description="Search journal entries by content")
):
    if search:
        return journal_service.search_entries(search, current_user.id)
    return journal_service.get_all_entries(current_user.id)

@router.get("/dates")
async def get_dates_with_entries(
    current_user: User = Depends(get_current_user),
    journal_service: JournalService = Depends(get_journal_service)
):
    return journal_service.get_dates_with_entries(current_user.id)

@router.get("/streak")
async def get_journaling_streak(
    current_user: User = Depends(get_current_user),
    journal_service: JournalService = Depends(get_journal_service)
):
    return {"streak": journal_service.get_journaling_streak(current_user.id)}

@router.get("/prompt")
async def get_random_prompt(
    journal_service: JournalService = Depends(get_journal_service)
):
    return {"prompt": journal_service.get_random_prompt()}

@router.get("/{entry_id}", response_model=JournalEntryResponse)
async def get_journal_entry(
    entry_id: str,
    current_user: User = Depends(get_current_user),
    journal_service: JournalService = Depends(get_journal_service)
):
    entry = journal_service.get_entry_by_id(entry_id, current_user.id)
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Journal entry not found"
        )
    return entry

@router.get("/date/{target_date}", response_model=Optional[JournalEntryResponse])
async def get_entry_by_date(
    target_date: date,
    current_user: User = Depends(get_current_user),
    journal_service: JournalService = Depends(get_journal_service)
):
    return journal_service.get_entry_by_date(target_date, current_user.id)

@router.post("/", response_model=JournalEntryResponse)
async def create_or_update_journal_entry(
    entry_create: JournalEntryCreate,
    current_user: User = Depends(get_current_user),
    journal_service: JournalService = Depends(get_journal_service)
):
    return journal_service.create_or_update_entry(entry_create, current_user.id)

@router.put("/{entry_id}", response_model=JournalEntryResponse)
async def update_journal_entry(
    entry_id: str,
    entry_update: JournalEntryUpdate,
    current_user: User = Depends(get_current_user),
    journal_service: JournalService = Depends(get_journal_service)
):
    entry = journal_service.update_entry(entry_id, entry_update, current_user.id)
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Journal entry not found"
        )
    return entry

@router.delete("/{entry_id}")
async def delete_journal_entry(
    entry_id: str,
    current_user: User = Depends(get_current_user),
    journal_service: JournalService = Depends(get_journal_service)
):
    success = journal_service.delete_entry(entry_id, current_user.id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Journal entry not found"
        )
    return {"message": "Journal entry deleted successfully"}
