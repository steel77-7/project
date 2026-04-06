from sqlalchemy.orm import Session
from app.repositories.journal_repository import JournalRepository
from app.schemas.journal_schema import JournalEntryCreate, JournalEntryUpdate, JournalEntryResponse
from typing import List, Optional
from datetime import date

class JournalService:
    def __init__(self, db: Session):
        self.repository = JournalRepository(db)
    
    def get_all_entries(self, user_id: str) -> List[JournalEntryResponse]:
        entries = self.repository.get_journal_entries_by_user(user_id)
        return [JournalEntryResponse.from_orm(entry) for entry in entries]
    
    def get_entry_by_id(self, entry_id: str, user_id: str) -> Optional[JournalEntryResponse]:
        entry = self.repository.get_entry_by_id(entry_id, user_id)
        if entry:
            return JournalEntryResponse.from_orm(entry)
        return None
    
    def get_entry_by_date(self, target_date: date, user_id: str) -> Optional[JournalEntryResponse]:
        entry = self.repository.get_entry_by_date(target_date, user_id)
        if entry:
            return JournalEntryResponse.from_orm(entry)
        return None
    
    def create_or_update_entry(self, entry_create: JournalEntryCreate, user_id: str) -> JournalEntryResponse:
        entry = self.repository.create_or_update_entry(entry_create, user_id)
        return JournalEntryResponse.from_orm(entry)
    
    def update_entry(self, entry_id: str, entry_update: JournalEntryUpdate, user_id: str) -> Optional[JournalEntryResponse]:
        entry = self.repository.update_entry(entry_id, entry_update, user_id)
        if entry:
            return JournalEntryResponse.from_orm(entry)
        return None
    
    def delete_entry(self, entry_id: str, user_id: str) -> bool:
        return self.repository.delete_entry(entry_id, user_id)
    
    def search_entries(self, query: str, user_id: str) -> List[JournalEntryResponse]:
        entries = self.repository.search_entries(query, user_id)
        return [JournalEntryResponse.from_orm(entry) for entry in entries]
    
    def get_dates_with_entries(self, user_id: str) -> List[date]:
        return self.repository.get_dates_with_entries(user_id)
    
    def get_journaling_streak(self, user_id: str) -> int:
        return self.repository.get_journaling_streak(user_id)
    
    def get_random_prompt(self) -> str:
        prompts = [
            "What are three things you're grateful for today?",
            "Describe a challenge you faced recently and how you handled it.",
            "What's something you learned this week?",
            "How are you feeling right now, and why?",
            "What's one goal you want to focus on tomorrow?",
            "Describe a moment that made you smile today.",
            "What would you tell your past self from a week ago?",
            "What's something you're looking forward to?",
        ]
        import random
        return random.choice(prompts)
