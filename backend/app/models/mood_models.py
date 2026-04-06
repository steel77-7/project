from sqlalchemy import Column, String, DateTime, Text, Integer, ForeignKey, Enum
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base
import enum

class TimeOfDay(enum.Enum):
    MORNING = "morning"
    AFTERNOON = "afternoon"
    EVENING = "evening"

class MoodEntry(Base):
    __tablename__ = "mood_entries"
    
    id = Column(String, primary_key=True, index=True)
    value = Column(Integer, nullable=False)  # 1-5 scale
    note = Column(Text)
    time_of_day = Column(Enum(TimeOfDay), nullable=False)
    date = Column(DateTime(timezone=True), nullable=False)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationship
    user = relationship("User", back_populates="mood_entries")

# Add relationship to User model
from app.models.user_models import User
User.mood_entries = relationship("MoodEntry", back_populates="user")
