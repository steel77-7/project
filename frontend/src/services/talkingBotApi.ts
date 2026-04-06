// Talking Bot API Service - Integrated with FastAPI Backend
import { Conversation, ChatMessage } from '@/types';

const API_BASE_URL = 'http://localhost:8000/api';

class TalkingBotApiService {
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
    options: RequestInit = {},
    retried: boolean = false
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

    if (response.status === 401 && !retried) {
      try {
        const { authApi } = await import('./authApi');
        await authApi.refreshToken();
        return this.request<T>(endpoint, options, true);
      } catch {
        // fall through
      }
    }
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  // Get all talking conversations
  async getTalkingConversations(): Promise<Conversation[]> {
    const conversations = await this.request<any[]>('/chat/talking/conversations');
    return conversations.map(conversation => this.transformConversation(conversation));
  }

  // Create a new talking conversation
  async createTalkingConversation(): Promise<Conversation> {
    const conversation = await this.request<any>('/chat/talking/conversation', {
      method: 'POST',
    });
    return this.transformConversation(conversation);
  }

  // Send a talking message
  async sendTalkingMessage(conversationId: string, message: string): Promise<ChatMessage> {
    const response = await this.request<any>('/chat/talking/message', {
      method: 'POST',
      body: JSON.stringify({ conversation_id: conversationId, message }),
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

  // Save conversation excerpt to journal
  async saveToJournal(conversationId: string, excerpt: string): Promise<void> {
    // This would be a custom endpoint - for now we'll use the journal API
    const journalApi = await import('./journalApi');
    await journalApi.createJournalEntry(`Conversation excerpt:\n\n${excerpt}`, 4);
  }

  // Transform backend response to frontend Conversation format
  private transformConversation(conversation: any): Conversation {
    const messages = Array.isArray(conversation.messages)
      ? conversation.messages.map((m: any) => this.transformChatMessage(m))
      : [];

    const createdAt = new Date(conversation.created_at);
    const updatedAt = conversation.updated_at ? new Date(conversation.updated_at) : createdAt;
    return {
      id: conversation.id,
      title: conversation.title,
      subject: conversation.subject,
      chatType: conversation.chat_type,
      messages,
      createdAt,
      updatedAt,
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
}

export const talkingBotApi = new TalkingBotApiService();

// Conversation starters for the talking bot
export const CONVERSATION_STARTERS = [
  "How are you feeling today?",
  "What's been on your mind lately?",
  "Tell me about something good that happened recently.",
  "Is there anything you'd like to talk about?",
  "How has your day been going?",
  "What's something you're grateful for today?",
  "How are you managing your stress levels?",
  "What's been challenging you lately?",
];

// Export backward compatible functions for existing code
export const getTalkingConversations = () => talkingBotApi.getTalkingConversations();
export const createTalkingConversation = () => talkingBotApi.createTalkingConversation();
export const sendTalkingMessage = (conversationId: string, message: string) => talkingBotApi.sendTalkingMessage(conversationId, message);
export const getConversationMessages = (conversationId: string) => talkingBotApi.getConversationMessages(conversationId);
export const getConversation = (conversationId: string) => talkingBotApi.getConversation(conversationId);
export const deleteConversation = (conversationId: string) => talkingBotApi.deleteConversation(conversationId);
export const saveToJournal = (conversationId: string, excerpt: string) => talkingBotApi.saveToJournal(conversationId, excerpt);
