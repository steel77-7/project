from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from app.models.mood_models import MoodEntry, TimeOfDay
from app.schemas.mood_schema import MoodEntryCreate
from typing import List, Optional
import uuid
from datetime import datetime, date, timedelta

class MoodRepository:
    def __init__(self, db: Session):
        self.db = db
    
    def get_mood_entries_by_user(self, user_id: str) -> List[MoodEntry]:
        return self.db.query(MoodEntry).filter(
            MoodEntry.user_id == user_id
        ).order_by(MoodEntry.date.desc()).all()
    
    def get_entry_by_id(self, entry_id: str, user_id: str) -> Optional[MoodEntry]:
        return self.db.query(MoodEntry).filter(
            MoodEntry.id == entry_id,
            MoodEntry.user_id == user_id
        ).first()
    
    def get_today_mood(self, user_id: str) -> Optional[MoodEntry]:
        today = date.today()
        return self.db.query(MoodEntry).filter(
            func.date(MoodEntry.date) == today,
            MoodEntry.user_id == user_id
        ).first()
    
    def get_mood_by_date(self, target_date: date, user_id: str) -> Optional[MoodEntry]:
        return self.db.query(MoodEntry).filter(
            func.date(MoodEntry.date) == target_date,
            MoodEntry.user_id == user_id
        ).first()
    
    def create_or_update_mood(self, mood_create: MoodEntryCreate, user_id: str) -> MoodEntry:
        # Check if mood exists for this date
        existing_entry = self.get_mood_by_date(mood_create.date, user_id)
        
        # Convert time_of_day to proper enum value
        time_of_day_value = mood_create.time_of_day.value if hasattr(mood_create.time_of_day, 'value') else mood_create.time_of_day
        
        if existing_entry:
            # Update existing entry
            existing_entry.value = mood_create.value
            existing_entry.note = mood_create.note
            existing_entry.time_of_day = time_of_day_value.upper()
            self.db.commit()
            self.db.refresh(existing_entry)
            return existing_entry
        else:
            # Create new entry
            db_entry = MoodEntry(
                id=str(uuid.uuid4()),
                value=mood_create.value,
                note=mood_create.note,
                time_of_day=time_of_day_value.upper(),
                date=datetime.combine(mood_create.date, datetime.min.time()),
                user_id=user_id
            )
            self.db.add(db_entry)
            self.db.commit()
            self.db.refresh(db_entry)
            return db_entry
    
    def delete_entry(self, entry_id: str, user_id: str) -> bool:
        db_entry = self.get_entry_by_id(entry_id, user_id)
        if not db_entry:
            return False
        
        self.db.delete(db_entry)
        self.db.commit()
        return True
    
    def get_mood_entries_for_range(self, start_date: date, end_date: date, user_id: str) -> List[MoodEntry]:
        return self.db.query(MoodEntry).filter(
            MoodEntry.user_id == user_id,
            func.date(MoodEntry.date) >= start_date,
            func.date(MoodEntry.date) <= end_date
        ).order_by(MoodEntry.date.asc()).all()
    
    def get_average_mood(self, days: int, user_id: str) -> Optional[float]:
        start_date = date.today() - timedelta(days=days)
        entries = self.db.query(MoodEntry.value).filter(
            MoodEntry.user_id == user_id,
            func.date(MoodEntry.date) >= start_date
        ).all()
        
        if not entries:
            return None
        
        values = [entry.value for entry in entries]
        return sum(values) / len(values)
    
    def get_mood_streak(self, user_id: str) -> int:
        entries = self.db.query(func.date(MoodEntry.date)).filter(
            MoodEntry.user_id == user_id
        ).distinct().order_by(func.date(MoodEntry.date).desc()).all()
        
        if not entries:
            return 0
        
        streak = 0
        current_date = date.today()
        
        # Check if today has an entry
        today_entry = self.get_today_mood(user_id)
        if not today_entry:
            # Check yesterday
            current_date = current_date - timedelta(days=1)
        
        for entry in entries:
            entry_date = entry[0]
            days_diff = (current_date - entry_date).days
            
            if days_diff == 0:
                streak += 1
                current_date = entry_date - timedelta(days=1)
            else:
                break
        
        return streak
    
    def get_mood_trends(self, days: int, user_id: str) -> List[dict]:
        start_date = date.today() - timedelta(days=days-1)
        end_date = date.today()
        
        # Get all entries in the range
        entries = self.get_mood_entries_for_range(start_date, end_date, user_id)
        
        # Create date map for quick lookup
        entry_map = {entry.date.date(): entry.value for entry in entries}
        
        # Generate trends data
        trends = []
        current_date = start_date
        while current_date <= end_date:
            trends.append({
                "date": current_date.isoformat(),
                "value": entry_map.get(current_date, 0)
            })
            current_date += timedelta(days=1)
        
        return trends
