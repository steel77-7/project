from sqlalchemy.orm import Session
from app.models.chat_models import Conversation, ChatMessage
from app.schemas.chat_schema import ConversationCreate, ChatMessageCreate
from typing import List, Optional
import uuid
from datetime import datetime

class ChatRepository:
    def __init__(self, db: Session):
        self.db = db
    
    def get_conversations_by_user(self, user_id: str, chat_type: str) -> List[Conversation]:
        return self.db.query(Conversation).filter(
            Conversation.user_id == user_id,
            Conversation.chat_type == chat_type
        ).order_by(Conversation.updated_at.desc()).all()
    
    def get_conversation_by_id(self, conversation_id: str, user_id: str) -> Optional[Conversation]:
        return self.db.query(Conversation).filter(
            Conversation.id == conversation_id,
            Conversation.user_id == user_id
        ).first()
    
    def create_conversation(self, conversation_create: ConversationCreate, user_id: str) -> Conversation:
        db_conversation = Conversation(
            id=str(uuid.uuid4()),
            title=conversation_create.title,
            subject=conversation_create.subject,
            chat_type=conversation_create.chat_type,
            user_id=user_id
        )
        self.db.add(db_conversation)
        self.db.commit()
        self.db.refresh(db_conversation)
        return db_conversation
    
    def delete_conversation(self, conversation_id: str, user_id: str) -> bool:
        db_conversation = self.get_conversation_by_id(conversation_id, user_id)
        if not db_conversation:
            return False
        
        self.db.delete(db_conversation)
        self.db.commit()
        return True
    
    def create_message(self, message_create: ChatMessageCreate) -> ChatMessage:
        # Serialize references if they contain Pydantic objects
        references = message_create.references
        if references:
            references = [
                ref.model_dump() if hasattr(ref, "model_dump") 
                else (ref.dict() if hasattr(ref, "dict") else ref) 
                for ref in references
            ]
        
        db_message = ChatMessage(
            id=str(uuid.uuid4()),
            role=message_create.role,
            content=message_create.content,
            references=references,
            conversation_id=message_create.conversation_id
        )
        self.db.add(db_message)
        
        # Update conversation timestamp
        conversation = self.db.query(Conversation).filter(
            Conversation.id == message_create.conversation_id
        ).first()
        if conversation:
            conversation.updated_at = datetime.utcnow()
        
        self.db.commit()
        self.db.refresh(db_message)
        return db_message
    
    def get_messages_by_conversation(self, conversation_id: str, user_id: str) -> List[ChatMessage]:
        # First verify user owns the conversation
        conversation = self.get_conversation_by_id(conversation_id, user_id)
        if not conversation:
            return []
        
        return self.db.query(ChatMessage).filter(
            ChatMessage.conversation_id == conversation_id
        ).order_by(ChatMessage.timestamp.asc()).all()
    
    def update_conversation_title(self, conversation_id: str, title: str, user_id: str) -> Optional[Conversation]:
        conversation = self.get_conversation_by_id(conversation_id, user_id)
        if not conversation:
            return None
        
        conversation.title = title
        self.db.commit()
        self.db.refresh(conversation)
        return conversation
