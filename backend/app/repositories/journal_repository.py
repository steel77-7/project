from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from app.models.journal_models import JournalEntry
from app.schemas.journal_schema import JournalEntryCreate, JournalEntryUpdate
from typing import List, Optional
import uuid
from datetime import datetime, date

class JournalRepository:
    def __init__(self, db: Session):
        self.db = db
    
    def get_journal_entries_by_user(self, user_id: str) -> List[JournalEntry]:
        return self.db.query(JournalEntry).filter(
            JournalEntry.user_id == user_id
        ).order_by(JournalEntry.date.desc()).all()
    
    def get_entry_by_id(self, entry_id: str, user_id: str) -> Optional[JournalEntry]:
        return self.db.query(JournalEntry).filter(
            JournalEntry.id == entry_id,
            JournalEntry.user_id == user_id
        ).first()
    
    def get_entry_by_date(self, target_date: date, user_id: str) -> Optional[JournalEntry]:
        return self.db.query(JournalEntry).filter(
            func.date(JournalEntry.date) == target_date,
            JournalEntry.user_id == user_id
        ).first()
    
    def create_or_update_entry(self, entry_create: JournalEntryCreate, user_id: str) -> JournalEntry:
        # Check if entry exists for this date
        existing_entry = self.get_entry_by_date(entry_create.date, user_id)
        
        word_count = len(entry_create.content.strip().split()) if entry_create.content.strip() else 0
        
        if existing_entry:
            # Update existing entry
            existing_entry.content = entry_create.content
            existing_entry.mood = entry_create.mood
            existing_entry.word_count = word_count
            existing_entry.updated_at = datetime.utcnow()
            self.db.commit()
            self.db.refresh(existing_entry)
            return existing_entry
        else:
            # Create new entry
            db_entry = JournalEntry(
                id=str(uuid.uuid4()),
                content=entry_create.content,
                mood=entry_create.mood,
                date=datetime.combine(entry_create.date, datetime.min.time()),
                word_count=word_count,
                user_id=user_id
            )
            self.db.add(db_entry)
            self.db.commit()
            self.db.refresh(db_entry)
            return db_entry
    
    def update_entry(self, entry_id: str, entry_update: JournalEntryUpdate, user_id: str) -> Optional[JournalEntry]:
        db_entry = self.get_entry_by_id(entry_id, user_id)
        if not db_entry:
            return None
        
        update_data = entry_update.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_entry, field, value)
        
        # Recalculate word count if content was updated
        if 'content' in update_data:
            db_entry.word_count = len(db_entry.content.strip().split()) if db_entry.content.strip() else 0
        
        db_entry.updated_at = datetime.utcnow()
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
    
    def search_entries(self, query: str, user_id: str) -> List[JournalEntry]:
        return self.db.query(JournalEntry).filter(
            JournalEntry.user_id == user_id,
            JournalEntry.content.ilike(f"%{query}%")
        ).order_by(JournalEntry.date.desc()).all()
    
    def get_dates_with_entries(self, user_id: str) -> List[date]:
        entries = self.db.query(JournalEntry.date).filter(
            JournalEntry.user_id == user_id
        ).distinct().all()
        return [entry.date.date() for entry in entries]
    
    def get_journaling_streak(self, user_id: str) -> int:
        entries = self.db.query(JournalEntry.date).filter(
            JournalEntry.user_id == user_id
        ).order_by(JournalEntry.date.desc()).all()
        
        if not entries:
            return 0
        
        streak = 0
        current_date = date.today()
        
        for entry in entries:
            entry_date = entry.date.date()
            days_diff = (current_date - entry_date).days
            
            if days_diff == streak:
                streak += 1
                current_date = entry_date
            else:
                break
        
        return streak
