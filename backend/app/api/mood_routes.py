from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.services.mood_service import MoodService
from app.schemas.mood_schema import MoodEntryCreate, MoodEntryResponse, MoodAnalytics
from app.api.auth_routes import get_current_user
from app.models.user_models import User
from typing import List, Optional
from datetime import date

router = APIRouter()

def get_mood_service(db: Session = Depends(get_db)) -> MoodService:
    return MoodService(db)

@router.get("/", response_model=List[MoodEntryResponse])
async def get_mood_entries(
    current_user: User = Depends(get_current_user),
    mood_service: MoodService = Depends(get_mood_service)
):
    return mood_service.get_all_entries(current_user.id)

@router.get("/today", response_model=Optional[MoodEntryResponse])
async def get_today_mood(
    current_user: User = Depends(get_current_user),
    mood_service: MoodService = Depends(get_mood_service)
):
    return mood_service.get_today_mood(current_user.id)

@router.get("/date/{target_date}", response_model=Optional[MoodEntryResponse])
async def get_mood_by_date(
    target_date: date,
    current_user: User = Depends(get_current_user),
    mood_service: MoodService = Depends(get_mood_service)
):
    return mood_service.get_mood_by_date(target_date, current_user.id)

@router.get("/history", response_model=List[MoodEntryResponse])
async def get_mood_history(
    days: int = Query(30, ge=1, le=365, description="Number of days to look back"),
    current_user: User = Depends(get_current_user),
    mood_service: MoodService = Depends(get_mood_service)
):
    return mood_service.get_mood_history(days, current_user.id)

@router.get("/trends", response_model=MoodAnalytics)
async def get_mood_trends(
    days: int = Query(30, ge=1, le=365, description="Number of days for trends analysis"),
    current_user: User = Depends(get_current_user),
    mood_service: MoodService = Depends(get_mood_service)
):
    return mood_service.get_mood_trends(days, current_user.id)

@router.get("/streak")
async def get_mood_streak(
    current_user: User = Depends(get_current_user),
    mood_service: MoodService = Depends(get_mood_service)
):
    return {"streak": mood_service.get_mood_streak(current_user.id)}

@router.get("/average")
async def get_average_mood(
    days: int = Query(7, ge=1, le=365, description="Number of days for average calculation"),
    current_user: User = Depends(get_current_user),
    mood_service: MoodService = Depends(get_mood_service)
):
    average = mood_service.get_average_mood(days, current_user.id)
    return {"average_mood": average, "days": days}

@router.post("/", response_model=MoodEntryResponse)
async def log_mood(
    mood_create: MoodEntryCreate,
    current_user: User = Depends(get_current_user),
    mood_service: MoodService = Depends(get_mood_service)
):
    return mood_service.log_mood(mood_create, current_user.id)

@router.delete("/{entry_id}")
async def delete_mood_entry(
    entry_id: str,
    current_user: User = Depends(get_current_user),
    mood_service: MoodService = Depends(get_mood_service)
):
    success = mood_service.delete_entry(entry_id, current_user.id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mood entry not found"
        )
    return {"message": "Mood entry deleted successfully"}
