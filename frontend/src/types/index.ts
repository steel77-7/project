// StAIchology Type Definitions

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  references?: DocumentReference[];
  conversationId: string;
}

export interface DocumentReference {
  id: string;
  title: string;
  excerpt: string;
}

export interface Conversation {
  id: string;
  title: string;
  subject?: string;
  messages: ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
  chatType: 'study' | 'talking';
}

export interface Subject {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
  documents: StudyDocument[];
}

export interface StudyDocument {
  id: string;
  title: string;
  content: string;
  subjectId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  linkedTopics: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface JournalEntry {
  id: string;
  content: string;
  mood?: MoodValue;
  date: Date;
  wordCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export type MoodValue = 1 | 2 | 3 | 4 | 5;

export interface MoodEntry {
  id: string;
  value: MoodValue;
  note?: string;
  timeOfDay: 'morning' | 'afternoon' | 'evening';
  date: Date;
  createdAt: Date;
}

export interface MoodTrend {
  date: string;
  value: number;
  average?: number;
  count?: number;
}

export interface AnalyticsData {
  moodTrends: { date: string; value: number }[];
  studyActivity: { date: string; sessions: number; minutes: number }[];
  insights: Insight[];
}

export interface Insight {
  id: string;
  text: string;
  type: 'mood' | 'study' | 'correlation' | 'streak';
  createdAt: Date;
}

export interface AppData {
  conversations: Conversation[];
  notes: Note[];
  journalEntries: JournalEntry[];
  moodEntries: MoodEntry[];
  documents: StudyDocument[];
  version: string;
}

// Mood emoji mapping
export const MOOD_EMOJIS: Record<MoodValue, string> = {
  1: '😢',
  2: '😔',
  3: '😐',
  4: '🙂',
  5: '😊',
};

export const MOOD_LABELS: Record<MoodValue, string> = {
  1: 'Very Low',
  2: 'Low',
  3: 'Neutral',
  4: 'Good',
  5: 'Great',
};
