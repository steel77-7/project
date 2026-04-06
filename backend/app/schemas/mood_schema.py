from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date
from enum import Enum

class TimeOfDay(str, Enum):
    MORNING = "morning"
    AFTERNOON = "afternoon"
    EVENING = "evening"

class MoodEntryBase(BaseModel):
    value: int  # 1-5 scale
    note: Optional[str] = None
    time_of_day: TimeOfDay

class MoodEntryCreate(MoodEntryBase):
    date: date

class MoodEntryResponse(MoodEntryBase):
    id: str
    date: datetime
    user_id: str
    created_at: datetime
    
    class Config:
        from_attributes = True

class MoodTrend(BaseModel):
    date: str
    value: int

class MoodAnalytics(BaseModel):
    mood_trends: list[MoodTrend]
    average_mood: Optional[float] = None
    streak: int
