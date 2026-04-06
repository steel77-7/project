// Journal API Service - Integrated with FastAPI Backend
import { JournalEntry } from '@/types';

const API_BASE_URL = 'http://localhost:8000/api';

class JournalApiService {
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

  // Get all journal entries
  async getJournalEntries(): Promise<JournalEntry[]> {
    const entries = await this.request<any[]>('/journal/');
    return entries.map(this.transformJournalEntry);
  }

  // Get a single journal entry
  async getJournalEntry(id: string): Promise<JournalEntry | undefined> {
    try {
      const entry = await this.request<any>(`/journal/${id}`);
      return this.transformJournalEntry(entry);
    } catch {
      return undefined;
    }
  }

  // Get journal entry by date
  async getJournalEntryByDate(date: Date): Promise<JournalEntry | undefined> {
    const dateStr = date.toISOString().split('T')[0];
    try {
      const entry = await this.request<any>(`/journal/date/${dateStr}`);
      return this.transformJournalEntry(entry);
    } catch {
      return undefined;
    }
  }

  // Create or update a journal entry
  async createJournalEntry(content: string, mood?: number, date?: Date): Promise<JournalEntry> {
    const entry = await this.request<any>('/journal/', {
      method: 'POST',
      body: JSON.stringify({ 
        content, 
        mood, 
        date: (date || new Date()).toISOString().split('T')[0] 
      }),
    });
    return this.transformJournalEntry(entry);
  }

  // Update a journal entry
  async updateJournalEntry(id: string, updates: Partial<JournalEntry>): Promise<JournalEntry | undefined> {
    try {
      const entry = await this.request<any>(`/journal/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
      return this.transformJournalEntry(entry);
    } catch {
      return undefined;
    }
  }

  // Delete a journal entry
  async deleteJournalEntry(id: string): Promise<boolean> {
    try {
      await this.request(`/journal/${id}`, {
        method: 'DELETE',
      });
      return true;
    } catch {
      return false;
    }
  }

  // Search journal entries
  async searchJournalEntries(query: string): Promise<JournalEntry[]> {
    const entries = await this.request<any[]>(`/journal/?search=${encodeURIComponent(query)}`);
    return entries.map(this.transformJournalEntry);
  }

  // Get dates with entries
  async getDatesWithEntries(): Promise<string[]> {
    return this.request<string[]>('/journal/dates');
  }

  // Get journaling streak
  async getJournalingStreak(): Promise<number> {
    const result = await this.request<{ streak: number }>('/journal/streak');
    return result.streak;
  }

  // Get random journal prompt
  async getRandomPrompt(): Promise<string> {
    const result = await this.request<{ prompt: string }>('/journal/prompt');
    return result.prompt;
  }

  // Transform backend response to frontend JournalEntry format
  private transformJournalEntry(entry: any): JournalEntry {
    return {
      id: entry.id,
      content: entry.content,
      mood: entry.mood,
      date: new Date(entry.date),
      wordCount: entry.word_count,
      createdAt: new Date(entry.created_at),
      updatedAt: entry.updated_at ? new Date(entry.updated_at) : new Date(entry.created_at),
    };
  }
}

export const journalApi = new JournalApiService();

// Export backward compatible functions for existing code
export const getJournalEntries = () => journalApi.getJournalEntries();
export const getJournalEntry = (id: string) => journalApi.getJournalEntry(id);
export const getJournalEntryByDate = (date: Date) => journalApi.getJournalEntryByDate(date);
export const getEntryByDate = (date: Date) => journalApi.getJournalEntryByDate(date); // Add this alias
export const createJournalEntry = (content: string, mood?: number, date?: Date) => 
  journalApi.createJournalEntry(content, mood, date);
export const saveJournalEntry = (content: string, mood?: number, date?: Date) => 
  journalApi.createJournalEntry(content, mood, date); // Add this alias
export const updateJournalEntry = (id: string, updates: Partial<JournalEntry>) => 
  journalApi.updateJournalEntry(id, updates);
export const deleteJournalEntry = (id: string) => journalApi.deleteJournalEntry(id);
export const searchJournalEntries = (query: string) => journalApi.searchJournalEntries(query);
export const getDatesWithEntries = () => journalApi.getDatesWithEntries();
export const getJournalingStreak = () => journalApi.getJournalingStreak();
export const getRandomPrompt = () => journalApi.getRandomPrompt();
