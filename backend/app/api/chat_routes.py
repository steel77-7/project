from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.services.chat_service import ChatService
from app.schemas.chat_schema import (
    ConversationResponse, ChatMessageResponse,
    StudyMessageRequest, TalkingMessageRequest
)
from app.api.auth_routes import get_current_user
from app.models.user_models import User
from typing import List, Optional

router = APIRouter()

def get_chat_service(db: Session = Depends(get_db)) -> ChatService:
    return ChatService(db)

@router.get("/study/conversations", response_model=List[ConversationResponse])
async def get_study_conversations(
    current_user: User = Depends(get_current_user),
    chat_service: ChatService = Depends(get_chat_service)
):
    return chat_service.get_study_conversations(current_user.id)

@router.get("/talking/conversations", response_model=List[ConversationResponse])
async def get_talking_conversations(
    current_user: User = Depends(get_current_user),
    chat_service: ChatService = Depends(get_chat_service)
):
    return chat_service.get_talking_conversations(current_user.id)

@router.get("/conversation/{conversation_id}", response_model=ConversationResponse)
async def get_conversation(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    chat_service: ChatService = Depends(get_chat_service)
):
    conversation = chat_service.get_conversation_by_id(conversation_id, current_user.id)
    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found"
        )
    return conversation

@router.get("/conversation/{conversation_id}/messages", response_model=List[ChatMessageResponse])
async def get_conversation_messages(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    chat_service: ChatService = Depends(get_chat_service)
):
    messages = chat_service.get_conversation_messages(conversation_id, current_user.id)
    if not messages:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found"
        )
    return messages

@router.post("/study/conversation", response_model=ConversationResponse)
async def create_study_conversation(
    subject: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    chat_service: ChatService = Depends(get_chat_service)
):
    return chat_service.create_study_conversation(subject, current_user.id)

@router.post("/talking/conversation", response_model=ConversationResponse)
async def create_talking_conversation(
    current_user: User = Depends(get_current_user),
    chat_service: ChatService = Depends(get_chat_service)
):
    return chat_service.create_talking_conversation(current_user.id)

@router.post("/study/message", response_model=ChatMessageResponse)
async def send_study_message(
    request: StudyMessageRequest,
    current_user: User = Depends(get_current_user),
    chat_service: ChatService = Depends(get_chat_service)
):
    try:
        return await chat_service.send_study_message(request, current_user.id)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )

@router.post("/talking/message", response_model=ChatMessageResponse)
async def send_talking_message(
    request: TalkingMessageRequest,
    current_user: User = Depends(get_current_user),
    chat_service: ChatService = Depends(get_chat_service)
):
    try:
        return chat_service.send_talking_message(request, current_user.id)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )

@router.delete("/conversation/{conversation_id}")
async def delete_conversation(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    chat_service: ChatService = Depends(get_chat_service)
):
    success = chat_service.delete_conversation(conversation_id, current_user.id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found"
        )
    return {"message": "Conversation deleted successfully"}
