// Notes API Service - Integrated with FastAPI Backend
import { Note } from '@/types';

const API_BASE_URL = 'http://localhost:8000/api';

class NotesApiService {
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
        // fall through to normal error handling
      }
    }
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  // Get all notes
  async getNotes(): Promise<Note[]> {
    const notes = await this.request<any[]>('/notes/');
    return notes.map(this.transformNote);
  }

  // Get a single note
  async getNote(id: string): Promise<Note | undefined> {
    try {
      const note = await this.request<any>(`/notes/${id}`);
      return this.transformNote(note);
    } catch {
      return undefined;
    }
  }

  // Create a new note
  async createNote(title: string, content: string = '', tags: string[] = [], linkedTopics: string[] = []): Promise<Note> {
    const note = await this.request<any>('/notes/', {
      method: 'POST',
      body: JSON.stringify({ title, content, tags, linked_topics: linkedTopics }),
    });
    return this.transformNote(note);
  }

  // Update a note
  async updateNote(id: string, updates: Partial<Omit<Note, 'id' | 'createdAt'>>): Promise<Note | undefined> {
    try {
      const body: any = {};
      if (typeof (updates as any).title !== 'undefined') body.title = (updates as any).title;
      if (typeof (updates as any).content !== 'undefined') body.content = (updates as any).content;
      if (typeof (updates as any).tags !== 'undefined') body.tags = (updates as any).tags;
      if (typeof (updates as any).linkedTopics !== 'undefined') body.linked_topics = (updates as any).linkedTopics;

      const note = await this.request<any>(`/notes/${id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      });
      return this.transformNote(note);
    } catch {
      return undefined;
    }
  }

  // Delete a note
  async deleteNote(id: string): Promise<boolean> {
    try {
      await this.request(`/notes/${id}`, {
        method: 'DELETE',
      });
      return true;
    } catch {
      return false;
    }
  }

  // Search notes
  async searchNotes(query: string): Promise<Note[]> {
    const notes = await this.request<any[]>(`/notes/?search=${encodeURIComponent(query)}`);
    return notes.map(this.transformNote);
  }

  // Get all unique tags
  async getAllTags(): Promise<string[]> {
    return this.request<string[]>('/notes/tags');
  }

  // Transform backend response to frontend Note format
  private transformNote(note: any): Note {
    const safeCreateDate = (dateString: string | null | undefined) => {
      if (!dateString) return new Date();
      const date = new Date(dateString);
      return isNaN(date.getTime()) ? new Date() : date;
    };

    return {
      id: note.id,
      title: note.title,
      content: note.content,
      tags: note.tags || [],
      linkedTopics: note.linked_topics || [],
      createdAt: safeCreateDate(note.created_at),
      updatedAt: note.updated_at ? safeCreateDate(note.updated_at) : safeCreateDate(note.created_at),
    };
  }
}

export const notesApi = new NotesApiService();

// Export backward compatible functions for existing code
export const getNotes = () => notesApi.getNotes();
export const getNote = (id: string) => notesApi.getNote(id);
export const createNote = (title: string, content?: string, tags?: string[], linkedTopics?: string[]) => 
  notesApi.createNote(title, content, tags || [], linkedTopics || []);
export const updateNote = (id: string, updates: Partial<Omit<Note, 'id' | 'createdAt'>>) => 
  notesApi.updateNote(id, updates);
export const deleteNote = (id: string) => notesApi.deleteNote(id);
export const searchNotes = (query: string) => notesApi.searchNotes(query);
export const getAllTags = () => notesApi.getAllTags();
