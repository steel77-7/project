from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from enum import Enum

class ChatType(str, Enum):
    STUDY = "study"
    TALKING = "talking"

class MessageRole(str, Enum):
    USER = "user"
    ASSISTANT = "assistant"

class DocumentReference(BaseModel):
    id: str
    title: str
    excerpt: str

class ChatMessageBase(BaseModel):
    role: MessageRole
    content: str
    references: Optional[List[DocumentReference]] = None

class ChatMessageCreate(ChatMessageBase):
    conversation_id: str

class ChatMessageResponse(ChatMessageBase):
    id: str
    timestamp: datetime
    conversation_id: str
    
    class Config:
        from_attributes = True

class ConversationBase(BaseModel):
    title: str
    subject: Optional[str] = None
    chat_type: ChatType

class ConversationCreate(ConversationBase):
    pass

class ConversationResponse(ConversationBase):
    id: str
    user_id: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    messages: List[ChatMessageResponse] = []
    
    class Config:
        from_attributes = True

class StudyMessageRequest(BaseModel):
    conversation_id: str
    message: str
    document_ids: Optional[List[str]] = None

class TalkingMessageRequest(BaseModel):
    conversation_id: str
    message: str
