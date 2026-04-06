from sqlalchemy import Column, String, DateTime, Text, ForeignKey, Boolean, Integer
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base

class Subject(Base):
    __tablename__ = "subjects"
    
    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(Text)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", back_populates="subjects")
    documents = relationship("StudyDocument", back_populates="subject", cascade="all, delete-orphan")

class StudyDocument(Base):
    __tablename__ = "study_documents"
    
    id = Column(String, primary_key=True, index=True)
    title = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    subject_id = Column(String, ForeignKey("subjects.id"), nullable=False)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", back_populates="documents")
    subject = relationship("Subject", back_populates="documents")


class StudySession(Base):
    __tablename__ = "study_sessions"

    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)

    # Optional metadata
    subject = Column(String, nullable=True)

    started_at = Column(DateTime(timezone=True), nullable=False)
    ended_at = Column(DateTime(timezone=True), nullable=True)

    # Pause tracking
    is_paused = Column(Boolean, nullable=False, default=False)
    paused_at = Column(DateTime(timezone=True), nullable=True)
    total_paused_seconds = Column(Integer, nullable=False, default=0)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="study_sessions")

# Add relationships to User model
from app.models.user_models import User
User.subjects = relationship("Subject", back_populates="user")
User.documents = relationship("StudyDocument", back_populates="user")
User.study_sessions = relationship("StudySession", back_populates="user")

# Tables for future Graph RAG implementation
class DocumentNode(Base):
    __tablename__ = "document_nodes"
    
    id = Column(String, primary_key=True, index=True)
    document_id = Column(String, ForeignKey("study_documents.id"), nullable=False)
    node_type = Column(String, nullable=False)  # 'concept', 'topic', 'entity'
    content = Column(Text, nullable=False)
    node_metadata = Column(Text)  # JSON string for additional metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class DocumentRelationship(Base):
    __tablename__ = "document_relationships"
    
    id = Column(String, primary_key=True, index=True)
    source_node_id = Column(String, ForeignKey("document_nodes.id"), nullable=False)
    target_node_id = Column(String, ForeignKey("document_nodes.id"), nullable=False)
    relationship_type = Column(String, nullable=False)  # 'related_to', 'part_of', 'example_of'
    weight = Column(Text)  # Strength of relationship
    created_at = Column(DateTime(timezone=True), server_default=func.now())
