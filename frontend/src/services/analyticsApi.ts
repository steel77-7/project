// Analytics API Service - Integrated with FastAPI Backend
import { AnalyticsData, Insight } from '@/types';
import { subjectsApi } from './subjectsApi';

// Re-export from subjectsApi for backward compatibility
export const getAnalytics = (days?: number) => subjectsApi.getAnalytics(days);
export const getCorrelationData = (days?: number) => subjectsApi.getCorrelationData(days);

// Mock data generators for testing (can be removed in production)
export const generateMockInsights = (userProgress: any): Insight[] => {
  const insights: Insight[] = [];
  
  if (userProgress.journalStreak > 7) {
    insights.push({
      id: '1',
      text: `Great job! You've been journaling for ${userProgress.journalStreak} days straight. Consistency is key to mental wellness.`,
      type: 'journal',
      createdAt: new Date()
    });
  }

  if (userProgress.moodAverage > 4) {
    insights.push({
      id: '2',
      text: 'Your mood has been consistently positive lately! Keep up the great work with your self-care routine.',
      type: 'mood',
      createdAt: new Date()
    });
  }

  if (userProgress.studyMinutes > 100) {
    insights.push({
      id: '3',
      text: `You've studied for ${userProgress.studyMinutes} minutes this week. Your dedication to learning is impressive!`,
      type: 'study',
      createdAt: new Date()
    });
  }

  return insights;
};

export const generateMockCorrelationData = (days: number = 30) => {
  const data = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    
    data.push({
      date: date.toISOString().split('T')[0],
      mood: Math.floor(Math.random() * 5) + 1,
      studyMinutes: Math.floor(Math.random() * 180),
      sessions: Math.floor(Math.random() * 6)
    });
  }
  return data;
};
