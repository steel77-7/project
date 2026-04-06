const API_BASE_URL = 'http://localhost:8000/api';

export interface User {
  id: string;
  name: string;
  email: string;
  is_active: boolean;
  created_at: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface AuthResponse {
  user: User;
  tokens: AuthTokens;
}

class AuthApiService {
  private getAccessToken(): string | null {
    const tokens = localStorage.getItem('staichology_tokens');
    if (tokens) {
      const parsedTokens = JSON.parse(tokens);
      return parsedTokens.access_token;
    }
    return null;
  }

  private getRefreshToken(): string | null {
    const tokens = localStorage.getItem('staichology_tokens');
    if (tokens) {
      const parsedTokens = JSON.parse(tokens);
      return parsedTokens.refresh_token;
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

  async login(email: string, password: string): Promise<AuthResponse> {
    const tokens = await this.request<AuthTokens>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    // Store tokens FIRST before getting user info
    localStorage.setItem('staichology_tokens', JSON.stringify(tokens));
    
    // Get user info with the new token
    const user = await this.getCurrentUser();
    
    return { user, tokens };
  }

  async register(name: string, email: string, password: string): Promise<AuthResponse> {
    try {
      const user = await this.request<User>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });

      // Auto-login after registration
      return this.login(email, password);
    } catch (error) {
      // If email already exists, try to login instead
      if (error instanceof Error && error.message.includes('Email already registered')) {
        return this.login(email, password);
      }
      throw error;
    }
  }

  async getCurrentUser(): Promise<User> {
    return this.request<User>('/auth/me');
  }

  async logout(): Promise<void> {
    // In a real implementation, you might want to call a logout endpoint
    // For now, we'll just remove the tokens from localStorage
    localStorage.removeItem('staichology_tokens');
    localStorage.removeItem('staichology_session');
  }

  async refreshToken(): Promise<AuthTokens> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const tokens = await this.request<AuthTokens>('/auth/refresh', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${refreshToken}`,
      },
    });

    localStorage.setItem(
      'staichology_tokens',
      JSON.stringify({ ...tokens, issued_at: Date.now() })
    );
    return tokens;
  }

  isAuthenticated(): boolean {
    const tokens = localStorage.getItem('staichology_tokens');
    if (!tokens) return false;
    
    try {
      const parsedTokens = JSON.parse(tokens);
      const issuedAt = typeof parsedTokens.issued_at === 'number' ? parsedTokens.issued_at : Date.now();
      if (typeof parsedTokens.issued_at !== 'number') {
        localStorage.setItem(
          'staichology_tokens',
          JSON.stringify({ ...parsedTokens, issued_at: issuedAt })
        );
      }
      const expiresAt = issuedAt + (parsedTokens.expires_in * 1000);
      return Date.now() < expiresAt;
    } catch {
      return false;
    }
  }
}

export const authApi = new AuthApiService();
