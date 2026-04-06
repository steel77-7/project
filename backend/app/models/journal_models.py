from sqlalchemy import Column, String, DateTime, Text, Integer, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base

class JournalEntry(Base):
    __tablename__ = "journal_entries"
    
    id = Column(String, primary_key=True, index=True)
    content = Column(Text, nullable=False)
    mood = Column(Integer)  # 1-5 scale
    date = Column(DateTime(timezone=True), nullable=False)
    word_count = Column(Integer, default=0)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationship
    user = relationship("User", back_populates="journal_entries")

# Add relationship to User model
from app.models.user_models import User
User.journal_entries = relationship("JournalEntry", back_populates="user")
