// Study Bot API Service - Integrated with FastAPI Backend
import { Conversation, ChatMessage, StudyDocument } from '@/types';

const API_BASE_URL = 'http://localhost:8000/api';

class StudyBotApiService {
  private getAccessToken(): string | null {
    const tokens = localStorage.getItem('staichology_tokens');
    if (tokens) {
      const parsedTokens = JSON.parse(tokens);
      return parsedTokens.access_token;
    }
    return null;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = this.getAccessToken();
    
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    const response = await fetch(url, config);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  private async multipartRequest<T>(endpoint: string, formData: FormData): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = this.getAccessToken();

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  // Get all study conversations
  async getStudyConversations(): Promise<Conversation[]> {
    const conversations = await this.request<any[]>('/chat/study/conversations');
    return conversations.map(this.transformConversation);
  }

  // Create a new study conversation
  async createStudyConversation(subject?: string): Promise<Conversation> {
    const endpoint = subject
      ? `/chat/study/conversation?subject=${encodeURIComponent(subject)}`
      : '/chat/study/conversation';
    const conversation = await this.request<any>(endpoint, {
      method: 'POST',
    });
    return this.transformConversation(conversation);
  }

  // Send a study message
  async sendStudyMessage(
    conversationId: string,
    message: string,
    documentIds?: string[]
  ): Promise<ChatMessage> {
    const response = await this.request<any>('/chat/study/message', {
      method: 'POST',
      body: JSON.stringify({
        conversation_id: conversationId,
        message,
        document_ids: documentIds && documentIds.length > 0 ? documentIds : undefined,
      }),
    });
    return this.transformChatMessage(response);
  }

  // Get conversation messages
  async getConversationMessages(conversationId: string): Promise<ChatMessage[]> {
    const messages = await this.request<any[]>(`/chat/conversation/${conversationId}/messages`);
    return messages.map(this.transformChatMessage);
  }

  // Get a single conversation
  async getConversation(conversationId: string): Promise<Conversation | undefined> {
    try {
      const conversation = await this.request<any>(`/chat/conversation/${conversationId}`);
      return this.transformConversation(conversation);
    } catch {
      return undefined;
    }
  }

  // Delete a conversation
  async deleteConversation(conversationId: string): Promise<boolean> {
    try {
      await this.request(`/chat/conversation/${conversationId}`, {
        method: 'DELETE',
      });
      return true;
    } catch {
      return false;
    }
  }

  // Get all study documents
  async getStudyDocuments(): Promise<StudyDocument[]> {
    const documents = await this.request<any[]>('/documents');
    return documents.map(this.transformStudyDocument);
  }

  // Get documents by subject
  async getDocumentsBySubject(subjectId: string): Promise<StudyDocument[]> {
    const documents = await this.request<any[]>(`/subjects/${subjectId}/documents`);
    return documents.map(this.transformStudyDocument);
  }

  // Create a study document
  async createStudyDocument(title: string, content: string, subjectId: string): Promise<StudyDocument> {
    const document = await this.request<any>('/documents', {
      method: 'POST',
      body: JSON.stringify({ title, content, subject_id: subjectId }),
    });
    return this.transformStudyDocument(document);
  }

  async uploadStudyDocument(file: File, subjectId: string): Promise<StudyDocument> {
    const formData = new FormData();
    formData.append('subject_id', subjectId);
    formData.append('file', file);
    const document = await this.multipartRequest<any>('/documents/upload', formData);
    return this.transformStudyDocument(document);
  }

  // Transform backend response to frontend Conversation format
  private transformConversation(conversation: any): Conversation {
    return {
      id: conversation.id,
      title: conversation.title,
      subject: conversation.subject,
      chatType: conversation.chat_type,
      messages: [], // Will be loaded separately
      createdAt: new Date(conversation.created_at),
      updatedAt: new Date(conversation.updated_at),
    };
  }

  // Transform backend response to frontend ChatMessage format
  private transformChatMessage(message: any): ChatMessage {
    return {
      id: message.id,
      role: message.role,
      content: message.content,
      references: message.references || [],
      timestamp: new Date(message.timestamp),
      conversationId: message.conversation_id,
    };
  }

  // Transform backend response to frontend StudyDocument format
  private transformStudyDocument(document: any): StudyDocument {
    return {
      id: document.id,
      title: document.title,
      content: document.content,
      subjectId: document.subject_id,
      createdAt: new Date(document.created_at),
      updatedAt: document.updated_at ? new Date(document.updated_at) : new Date(document.created_at),
    };
  }
}

export const studyBotApi = new StudyBotApiService();

// Export backward compatible functions for existing code
export const getStudyConversations = () => studyBotApi.getStudyConversations();
export const createStudyConversation = (subject?: string) => studyBotApi.createStudyConversation(subject);
export const sendStudyMessage = (conversationId: string, message: string, documentIds?: string[]) => 
  studyBotApi.sendStudyMessage(conversationId, message, documentIds);
export const getConversationMessages = (conversationId: string) => studyBotApi.getConversationMessages(conversationId);
export const getConversation = (conversationId: string) => studyBotApi.getConversation(conversationId);
export const deleteConversation = (conversationId: string) => studyBotApi.deleteConversation(conversationId);
export const getStudyDocuments = () => studyBotApi.getStudyDocuments();
export const getDocuments = () => studyBotApi.getStudyDocuments(); // Add this alias
export const getDocumentsBySubject = (subjectId: string) => studyBotApi.getDocumentsBySubject(subjectId);
export const createStudyDocument = (title: string, content: string, subjectId: string) => 
  studyBotApi.createStudyDocument(title, content, subjectId);

export const uploadStudyDocument = (file: File, subjectId: string) =>
  studyBotApi.uploadStudyDocument(file, subjectId);
