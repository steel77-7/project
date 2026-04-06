from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date

class JournalEntryBase(BaseModel):
    content: str
    mood: Optional[int] = None  # 1-5 scale

class JournalEntryCreate(JournalEntryBase):
    date: date

class JournalEntryUpdate(BaseModel):
    content: Optional[str] = None
    mood: Optional[int] = None

class JournalEntryResponse(JournalEntryBase):
    id: str
    date: datetime
    word_count: int
    user_id: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True
