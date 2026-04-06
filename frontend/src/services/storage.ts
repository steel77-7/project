// Local Storage Service - Handles all data persistence
// TODO: Replace with FastAPI endpoints when backend is ready

import { AppData, Conversation, Note, JournalEntry, MoodEntry, StudyDocument } from '@/types';

const STORAGE_KEY = 'staichology_data';
const CURRENT_VERSION = '1.0.0';

// Initialize empty app data
const getDefaultData = (): AppData => ({
  conversations: [],
  notes: [],
  journalEntries: [],
  moodEntries: [],
  documents: [],
  version: CURRENT_VERSION,
});

// Get all app data from localStorage
export const getAppData = (): AppData => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return getDefaultData();
    
    const data = JSON.parse(stored) as AppData;
    // TODO: Add migration logic when version changes
    return data;
  } catch (error) {
    console.error('Error reading from localStorage:', error);
    return getDefaultData();
  }
};

// Save all app data to localStorage
export const saveAppData = (data: AppData): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Error saving to localStorage:', error);
  }
};

// Generate unique ID
export const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Export data as JSON file
export const exportData = (): void => {
  const data = getAppData();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `staichology-export-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

// Clear all data
export const clearAllData = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};
