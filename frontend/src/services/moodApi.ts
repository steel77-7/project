// Mood API Service - Integrated with FastAPI Backend
import { MoodEntry, MoodTrend } from '@/types';

const API_BASE_URL = 'http://localhost:8000/api';

class MoodApiService {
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

  // Get all mood entries
  async getMoodEntries(): Promise<MoodEntry[]> {
    const entries = await this.request<any[]>('/mood/');
    return entries.map(entry => this.transformMoodEntry(entry));
  }

  // Get today's mood
  async getTodaysMood(): Promise<MoodEntry | undefined> {
    try {
      const entry = await this.request<any>('/mood/today');
      return this.transformMoodEntry(entry);
    } catch {
      return undefined;
    }
  }

  // Get mood by date
  async getMoodByDate(date: Date): Promise<MoodEntry | undefined> {
    const dateStr = date.toISOString().split('T')[0];
    try {
      const entry = await this.request<any>(`/mood/date/${dateStr}`);
      return this.transformMoodEntry(entry);
    } catch {
      return undefined;
    }
  }

  // Log mood
  async logMood(value: number, note?: string, timeOfDay?: 'morning' | 'afternoon' | 'evening', date?: Date): Promise<MoodEntry> {
    const targetDate = date || new Date();
    const entry = await this.request<any>('/mood/', {
      method: 'POST',
      body: JSON.stringify({ 
        value, 
        note, 
        time_of_day: timeOfDay || 'evening',
        date: targetDate.toISOString().split('T')[0]
      }),
    });
    return this.transformMoodEntry(entry);
  }

  // Delete mood entry
  async deleteMoodEntry(id: string): Promise<boolean> {
    try {
      await this.request(`/mood/${id}`, {
        method: 'DELETE',
      });
      return true;
    } catch {
      return false;
    }
  }

  // Get mood history for date range
  async getMoodHistory(days: number = 30): Promise<MoodEntry[]> {
    const entries = await this.request<any[]>(`/mood/history?days=${days}`);
    return entries.map(entry => this.transformMoodEntry(entry));
  }

  // Get mood trends
  async getMoodTrends(days: number = 30): Promise<MoodTrend[]> {
    const result = await this.request<any>(`/mood/trends?days=${days}`);
    const trends = Array.isArray(result?.mood_trends) ? result.mood_trends : [];
    return trends.map((trend: any) => ({
      date: trend.date,
      value: trend.value,
    }));
  }

  // Get mood streak
  async getMoodStreak(): Promise<number> {
    const result = await this.request<{ streak: number }>('/mood/streak');
    return result.streak;
  }

  // Get average mood
  async getAverageMood(days: number = 7): Promise<number> {
    const result = await this.request<{ average_mood: number }>(`/mood/average?days=${days}`);
    return result.average_mood;
  }

  // Transform backend response to frontend MoodEntry format
  private transformMoodEntry(entry: any): MoodEntry {
    return {
      id: entry.id,
      value: entry.value,
      note: entry.note,
      timeOfDay: entry.time_of_day,
      date: new Date(entry.date),
      createdAt: new Date(entry.created_at),
    };
  }
}

export const moodApi = new MoodApiService();

// Export backward compatible functions for existing code
export const getMoodEntries = () => moodApi.getMoodEntries();
export const getTodaysMood = () => moodApi.getTodaysMood();
export const getMoodByDate = (date: Date) => moodApi.getMoodByDate(date);
export const logMood = (value: number, note?: string, timeOfDay?: 'morning' | 'afternoon' | 'evening', date?: Date) => 
  moodApi.logMood(value, note, timeOfDay, date);
export const deleteMoodEntry = (id: string) => moodApi.deleteMoodEntry(id);
export const getMoodHistory = (days?: number) => moodApi.getMoodHistory(days);
export const getMoodTrends = (days?: number) => moodApi.getMoodTrends(days);
export const getMoodStreak = () => moodApi.getMoodStreak();
export const getAverageMood = (days?: number) => moodApi.getAverageMood(days);
