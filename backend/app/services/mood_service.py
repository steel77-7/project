from sqlalchemy.orm import Session
from app.repositories.mood_repository import MoodRepository
from app.schemas.mood_schema import MoodEntryCreate, MoodEntryResponse, MoodAnalytics
from typing import List, Optional
from datetime import date, timedelta

class MoodService:
    def __init__(self, db: Session):
        self.repository = MoodRepository(db)
    
    def get_all_entries(self, user_id: str) -> List[MoodEntryResponse]:
        entries = self.repository.get_mood_entries_by_user(user_id)
        return [MoodEntryResponse.from_orm(entry) for entry in entries]
    
    def get_today_mood(self, user_id: str) -> Optional[MoodEntryResponse]:
        entry = self.repository.get_today_mood(user_id)
        if entry:
            return MoodEntryResponse.from_orm(entry)
        return None
    
    def get_mood_by_date(self, target_date: date, user_id: str) -> Optional[MoodEntryResponse]:
        entry = self.repository.get_mood_by_date(target_date, user_id)
        if entry:
            return MoodEntryResponse.from_orm(entry)
        return None
    
    def log_mood(self, mood_create: MoodEntryCreate, user_id: str) -> MoodEntryResponse:
        entry = self.repository.create_or_update_mood(mood_create, user_id)
        return MoodEntryResponse.from_orm(entry)
    
    def delete_entry(self, entry_id: str, user_id: str) -> bool:
        return self.repository.delete_entry(entry_id, user_id)
    
    def get_mood_history(self, days: int, user_id: str) -> List[MoodEntryResponse]:
        end_date = date.today()
        start_date = end_date - timedelta(days=days)
        entries = self.repository.get_mood_entries_for_range(start_date, end_date, user_id)
        return [MoodEntryResponse.from_orm(entry) for entry in entries]
    
    def get_mood_trends(self, days: int, user_id: str) -> MoodAnalytics:
        trends = self.repository.get_mood_trends(days, user_id)
        average_mood = self.repository.get_average_mood(days, user_id)
        streak = self.repository.get_mood_streak(user_id)
        
        return MoodAnalytics(
            mood_trends=trends,
            average_mood=average_mood,
            streak=streak
        )
    
    def get_mood_streak(self, user_id: str) -> int:
        return self.repository.get_mood_streak(user_id)
    
    def get_average_mood(self, days: int, user_id: str) -> Optional[float]:
        return self.repository.get_average_mood(days, user_id)
