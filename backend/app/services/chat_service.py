from sqlalchemy.orm import Session
from app.repositories.chat_repository import ChatRepository
from app.schemas.chat_schema import (
    ConversationCreate, ConversationResponse, 
    ChatMessageCreate, ChatMessageResponse,
    StudyMessageRequest, TalkingMessageRequest
)
from typing import List, Optional
from datetime import datetime
from app.config import settings
from app.services.gemini_client import GeminiClient
import random
from app.services.rag_pipeline import RAGService

class ChatService:
    def __init__(self, db: Session):
        self.repository = ChatRepository(db)
    
    def get_study_conversations(self, user_id: str) -> List[ConversationResponse]:
        conversations = self.repository.get_conversations_by_user(user_id, "study")
        return [ConversationResponse.from_orm(conv) for conv in conversations]
    
    def get_talking_conversations(self, user_id: str) -> List[ConversationResponse]:
        conversations = self.repository.get_conversations_by_user(user_id, "talking")
        return [ConversationResponse.from_orm(conv) for conv in conversations]
    
    def get_conversation_by_id(self, conversation_id: str, user_id: str) -> Optional[ConversationResponse]:
        conversation = self.repository.get_conversation_by_id(conversation_id, user_id)
        if conversation:
            return ConversationResponse.from_orm(conversation)
        return None
    
    def create_study_conversation(self, subject: Optional[str], user_id: str) -> ConversationResponse:
        title = f"{subject} Study Session" if subject else "New Study Session"
        conversation_create = ConversationCreate(
            title=title,
            subject=subject,
            chat_type="study"
        )
        conversation = self.repository.create_conversation(conversation_create, user_id)
        return ConversationResponse.from_orm(conversation)
    
    def create_talking_conversation(self, user_id: str) -> ConversationResponse:
        conversation_create = ConversationCreate(
            title="Support Session",
            chat_type="talking"
        )
        conversation = self.repository.create_conversation(conversation_create, user_id)
        
        # Add initial greeting message
        greeting_create = ChatMessageCreate(
            role="assistant",
            content="""Hello! I'm here to listen and support you. This is a safe space to share how you're feeling.

Before we begin, I want to remind you that while I'm here to provide support, I'm not a replacement for professional mental health care. If you're experiencing a crisis, please reach out to a mental health professional or crisis helpline.

How are you feeling today? You can share whatever's on your mind, or if you're not sure where to start, I can offer some prompts.""",
            conversation_id=conversation.id
        )
        self.repository.create_message(greeting_create)
        
        # Refresh conversation to include the message
        conversation = self.repository.get_conversation_by_id(conversation.id, user_id)
        return ConversationResponse.from_orm(conversation)
    
    async def send_study_message(self, request: StudyMessageRequest, user_id: str) -> ChatMessageResponse:
        try:
            print(f"DEBUG: send_study_message called with conversation_id={request.conversation_id}, user_id={user_id}")
            # Verify user owns the conversation
            conversation = self.repository.get_conversation_by_id(request.conversation_id, user_id)
            print(f"DEBUG: conversation from repo: {conversation}")
            if not conversation:
                raise ValueError("Conversation not found")
            
            # Add user message
            user_message_create = ChatMessageCreate(
                role="user",
                content=request.message,
                conversation_id=request.conversation_id
            )
            user_message = self.repository.create_message(user_message_create)

            # Graph-RAG answer from user's study documents
            rag_service = RAGService(self.repository.db)
            context_filter = None
            if request.document_ids:
                context_filter = {"document_ids": request.document_ids}
            print(f"DEBUG: Calling RAG search_with_rag with query={request.message[:60]!r}, filter={context_filter}")
            rag_result = await rag_service.search_with_rag(request.message, user_id, context_filter)
            print(f"DEBUG: RAG result keys: {list(rag_result.keys())}")
            ai_response_content = rag_result.get("response") or ""
            references = rag_result.get("sources_used") or []
            print(f"DEBUG: references type: {type(references)}, len: {len(references)}")
            if references:
                print(f"DEBUG: first reference type: {type(references[0])}, sample: {str(references[0])[:200]}")
            # Convert DocumentReference objects to dicts for JSON storage
            references_serializable = [ref.model_dump() if hasattr(ref, "model_dump") else (ref.dict() if hasattr(ref, "dict") else ref) for ref in references]
            print(f"DEBUG: references_serializable type: {type(references_serializable)}, len: {len(references_serializable)}")
            if references_serializable:
                print(f"DEBUG: first serialized reference type: {type(references_serializable[0])}")
            
            # Add AI response
            ai_message_create = ChatMessageCreate(
                role="assistant",
                content=ai_response_content,
                conversation_id=request.conversation_id,
                references=references  # Use the original references - will be converted by Pydantic
            )
            print("DEBUG: About to create_message in repository")
            ai_message = self.repository.create_message(ai_message_create)
            print("DEBUG: create_message succeeded")
            
            # Update conversation title if this is the first exchange
            messages = self.repository.get_messages_by_conversation(request.conversation_id, user_id)
            if len(messages) == 2:  # User message + AI response
                title = request.message[:50] + ("..." if len(request.message) > 50 else "")
                self.repository.update_conversation_title(request.conversation_id, title, user_id)
            
            return ChatMessageResponse.from_orm(ai_message)
        except Exception as e:
            import traceback, json
            error_details = {
                "error": str(e),
                "traceback": traceback.format_exc(),
                "request": {
                    "conversation_id": getattr(request, "conversation_id", None),
                    "message": getattr(request, "message", None),
                    "document_ids": getattr(request, "document_ids", None)
                },
                "user_id": user_id
            }
            print("ERROR: send_study_message failed:", json.dumps(error_details, indent=2))
            raise
    
    def send_talking_message(self, request: TalkingMessageRequest, user_id: str) -> ChatMessageResponse:
        # Verify user owns the conversation
        conversation = self.repository.get_conversation_by_id(request.conversation_id, user_id)
        if not conversation:
            raise ValueError("Conversation not found")
        
        # Add user message
        user_message_create = ChatMessageCreate(
            role="user",
            content=request.message,
            conversation_id=request.conversation_id
        )
        user_message = self.repository.create_message(user_message_create)

        # Generate supportive response via Gemini (if configured)
        ai_response_content = ""
        used_gemini = False
        system_instruction = (
            "You are an emotional support assistant. Be warm, validating, and practical. "
            "Ask gentle follow-up questions. Do not claim to be a licensed therapist. "
            "If the user indicates self-harm or immediate danger, encourage seeking professional help or local emergency services."
        )

        try:
            if settings.gemini_api_key:
                client = GeminiClient(api_key=settings.gemini_api_key)

                # Build a short conversation context (latest messages)
                history = self.repository.get_messages_by_conversation(request.conversation_id, user_id)
                history = history[-12:] if len(history) > 12 else history

                contents = []
                for msg in history:
                    role = "user" if msg.role == "user" else "model"
                    contents.append({"role": role, "parts": [{"text": msg.content}]})

                ai_response_content = client.generate(
                    contents=contents,
                    system_instruction=system_instruction,
                )
                used_gemini = True

        except Exception as e:
            print(
                "DEBUG: Gemini talking bot generation failed: "
                f"key_present={bool(settings.gemini_api_key)} error={str(e)}"
            )
            ai_response_content = ""

        if not ai_response_content:
            # Non-repetitive fallback (in case Gemini is unavailable)
            msg = (request.message or "").strip().lower()
            if any(k in msg for k in ["sad", "down", "depressed", "unhappy", "cry"]):
                options = [
                    "I'm really sorry you're feeling sad. Want to share what happened or what might be contributing to it today?",
                    "That sounds heavy. When did you start feeling this way—was there something that triggered it?",
                    "I hear you. If it's okay, can you tell me what the sadness feels like right now—more like emptiness, overwhelm, or something else?",
                ]
            elif any(k in msg for k in ["anx", "panic", "worried", "stress", "stressed", "overwhelm"]):
                options = [
                    "That sounds stressful. What part feels most urgent or scary right now?",
                    "I'm here with you. Would it help to break this into what's in your control vs what isn't?",
                    "When the anxiety spikes, where do you notice it most—in your thoughts, chest, stomach, breathing?",
                ]
            elif len(msg.split()) <= 2:
                options = [
                    "Got it. Do you want to tell me a bit more about what's going on?",
                    "I'm listening—what's been on your mind lately?",
                    "Thanks for replying. If you could describe your day in one sentence, what would it be?",
                ]
            else:
                options = [
                    "Thank you for sharing that. What feels like the hardest part about it right now?",
                    "That makes sense. What kind of support would feel most helpful—listening, advice, or helping you sort thoughts?",
                    "I'm here with you. What have you tried so far to cope, even a little?",
                ]

            ai_response_content = random.choice(options)
            if used_gemini:
                ai_response_content = ai_response_content
        
        # Add AI response
        ai_message_create = ChatMessageCreate(
            role="assistant",
            content=ai_response_content,
            conversation_id=request.conversation_id
        )
        ai_message = self.repository.create_message(ai_message_create)
        
        # Update conversation title if this is the first user message
        messages = self.repository.get_messages_by_conversation(request.conversation_id, user_id)
        if len(messages) == 3:  # Greeting + User message + AI response
            title = request.message[:40] + ("..." if len(request.message) > 40 else "")
            self.repository.update_conversation_title(request.conversation_id, title, user_id)
        
        return ChatMessageResponse.from_orm(ai_message)
    
    def delete_conversation(self, conversation_id: str, user_id: str) -> bool:
        return self.repository.delete_conversation(conversation_id, user_id)
    
    def get_conversation_messages(self, conversation_id: str, user_id: str) -> List[ChatMessageResponse]:
        messages = self.repository.get_messages_by_conversation(conversation_id, user_id)
        return [ChatMessageResponse.from_orm(msg) for msg in messages]
