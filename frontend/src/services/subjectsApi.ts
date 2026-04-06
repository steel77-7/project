// Subjects and Analytics API Service - Integrated with FastAPI Backend
import { Subject, StudyDocument, AnalyticsData, Insight } from '@/types';

const API_BASE_URL = 'http://localhost:8000/api';

class SubjectsApiService {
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

  // Subject Management
  async getSubjects(): Promise<Subject[]> {
    const subjects = await this.request<any[]>('/subjects');
    return subjects.map((subject: any) => this.transformSubject(subject));
  }

  async getSubject(id: string): Promise<Subject | undefined> {
    try {
      const subject = await this.request<any>(`/subjects/${id}`);
      return this.transformSubject(subject);
    } catch {
      return undefined;
    }
  }

  async createSubject(name: string, description?: string): Promise<Subject> {
    const subject = await this.request<any>('/subjects', {
      method: 'POST',
      body: JSON.stringify({ name, description }),
    });
    return this.transformSubject(subject);
  }

  async updateSubject(id: string, updates: Partial<Subject>): Promise<Subject | undefined> {
    try {
      const subject = await this.request<any>(`/subjects/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
      return this.transformSubject(subject);
    } catch {
      return undefined;
    }
  }

  async deleteSubject(id: string): Promise<boolean> {
    try {
      await this.request(`/subjects/${id}`, {
        method: 'DELETE',
      });
      return true;
    } catch {
      return false;
    }
  }

  // Document Management
  async getDocuments(search?: string): Promise<StudyDocument[]> {
    const endpoint = search ? `/documents?search=${encodeURIComponent(search)}` : '/documents';
    const documents = await this.request<any[]>(endpoint);
    return documents.map((doc: any) => this.transformStudyDocument(doc));
  }

  async getDocument(id: string): Promise<StudyDocument | undefined> {
    try {
      const document = await this.request<any>(`/documents/${id}`);
      return this.transformStudyDocument(document);
    } catch {
      return undefined;
    }
  }

  async getDocumentsBySubject(subjectId: string): Promise<StudyDocument[]> {
    const documents = await this.request<any[]>(`/subjects/${subjectId}/documents`);
    return documents.map((doc: any) => this.transformStudyDocument(doc));
  }

  async createDocument(title: string, content: string, subjectId: string): Promise<StudyDocument> {
    const document = await this.request<any>('/documents', {
      method: 'POST',
      body: JSON.stringify({ title, content, subject_id: subjectId }),
    });
    return this.transformStudyDocument(document);
  }

  async updateDocument(id: string, updates: Partial<StudyDocument>): Promise<StudyDocument | undefined> {
    try {
      const body: any = {};
      if (typeof (updates as any).title !== 'undefined') body.title = (updates as any).title;
      if (typeof (updates as any).content !== 'undefined') body.content = (updates as any).content;
      if (typeof (updates as any).subjectId !== 'undefined') body.subject_id = (updates as any).subjectId;

      const document = await this.request<any>(`/documents/${id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      });
      return this.transformStudyDocument(document);
    } catch {
      return undefined;
    }
  }

  async deleteDocument(id: string): Promise<boolean> {
    try {
      await this.request(`/documents/${id}`, {
        method: 'DELETE',
      });
      return true;
    } catch {
      return false;
    }
  }

  // Analytics
  async getAnalytics(days: number = 30): Promise<AnalyticsData> {
    const analytics = await this.request<any>(`/analytics?days=${days}`);
    return {
      moodTrends: analytics.mood_trends.map((trend: any) => ({
        date: trend.date,
        value: trend.value
      })),
      studyActivity: analytics.study_activity.map((activity: any) => ({
        date: activity.date,
        sessions: activity.sessions,
        minutes: activity.minutes
      })),
      insights: analytics.insights.map((insight: any) => ({
        id: insight.id,
        text: insight.text,
        type: insight.type,
        createdAt: new Date(insight.created_at)
      }))
    };
  }

  async getCorrelationData(days: number = 30): Promise<any[]> {
    return this.request<any[]>(`/analytics/correlations?days=${days}`);
  }

  // Transform backend response to frontend Subject format
  private transformSubject(subject: any): Subject {
    return {
      id: subject.id,
      name: subject.name,
      description: subject.description,
      createdAt: new Date(subject.created_at),
      updatedAt: subject.updated_at ? new Date(subject.updated_at) : new Date(subject.created_at),
      documents: subject.documents ? subject.documents.map((doc: any) => this.transformStudyDocument(doc)) : []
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

export const subjectsApi = new SubjectsApiService();

// Export backward compatible functions for existing code
export const getSubjects = () => subjectsApi.getSubjects();
export const getSubject = (id: string) => subjectsApi.getSubject(id);
export const createSubject = (name: string, description?: string) => subjectsApi.createSubject(name, description);
export const updateSubject = (id: string, updates: Partial<Subject>) => subjectsApi.updateSubject(id, updates);
export const deleteSubject = (id: string) => subjectsApi.deleteSubject(id);
export const getDocuments = (search?: string) => subjectsApi.getDocuments(search);
export const getDocument = (id: string) => subjectsApi.getDocument(id);
export const getDocumentsBySubject = (subjectId: string) => subjectsApi.getDocumentsBySubject(subjectId);
export const createDocument = (title: string, content: string, subjectId: string) => 
  subjectsApi.createDocument(title, content, subjectId);
export const updateDocument = (id: string, updates: Partial<StudyDocument>) => 
  subjectsApi.updateDocument(id, updates);
export const deleteDocument = (id: string) => subjectsApi.deleteDocument(id);
export const getAnalytics = (days?: number) => subjectsApi.getAnalytics(days);
export const getCorrelationData = (days?: number) => subjectsApi.getCorrelationData(days);
