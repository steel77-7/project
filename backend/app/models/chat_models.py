from sqlalchemy import Column, String, DateTime, Text, ForeignKey, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base
import enum

class ChatType(enum.Enum):
    STUDY = "study"
    TALKING = "talking"

class MessageRole(enum.Enum):
    USER = "user"
    ASSISTANT = "assistant"

class Conversation(Base):
    __tablename__ = "conversations"
    
    id = Column(String, primary_key=True, index=True)
    title = Column(String, nullable=False)
    subject = Column(String)
    chat_type = Column(String, nullable=False)  # 'study' or 'talking'
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", back_populates="conversations")
    messages = relationship("ChatMessage", back_populates="conversation", cascade="all, delete-orphan")

class ChatMessage(Base):
    __tablename__ = "chat_messages"
    
    id = Column(String, primary_key=True, index=True)
    role = Column(String, nullable=False)  # 'user' or 'assistant'
    content = Column(Text, nullable=False)
    references = Column(JSON)  # Document references for study chat
    timestamp = Column(DateTime(timezone=True), server_default=func.now())
    conversation_id = Column(String, ForeignKey("conversations.id"), nullable=False)
    
    # Relationship
    conversation = relationship("Conversation", back_populates="messages")

# Add relationships to User model
from app.models.user_models import User
User.conversations = relationship("Conversation", back_populates="user")
