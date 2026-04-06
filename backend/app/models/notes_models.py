from sqlalchemy import Column, String, DateTime, Text, ARRAY, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base

class Note(Base):
    __tablename__ = "notes"
    
    id = Column(String, primary_key=True, index=True)
    title = Column(String, nullable=False)
    content = Column(Text, default="")
    tags = Column(ARRAY(String), default=[])
    linked_topics = Column(ARRAY(String), default=[])
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationship
    user = relationship("User", back_populates="notes")

# Add relationship to User model
from app.models.user_models import User
User.notes = relationship("Note", back_populates="user")
