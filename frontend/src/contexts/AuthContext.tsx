import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { authApi, User, AuthTokens } from '../services/authApi';

interface AuthContextType {
  user: User | null;
  tokens: AuthTokens | null;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  isAuthenticated: boolean;
  getAccessToken: () => string | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

const SESSION_KEY = 'staichology_session';
const TOKENS_KEY = 'staichology_tokens';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem(SESSION_KEY);
    return stored ? JSON.parse(stored) : null;
  });

  const [tokens, setTokens] = useState<AuthTokens | null>(() => {
    const stored = localStorage.getItem(TOKENS_KEY);
    if (!stored) return null;
    const parsed: AuthTokens = JSON.parse(stored);
    // Check expiry
    const expiresAt = Date.now() + (parsed.expires_in * 1000);
    if (Date.now() > expiresAt) {
      localStorage.removeItem(TOKENS_KEY);
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return parsed;
  });

  const [loading, setLoading] = useState(false);

  const setSession = (u: User, t: AuthTokens) => {
    setUser(u);
    setTokens(t);
    localStorage.setItem(SESSION_KEY, JSON.stringify(u));
    localStorage.setItem(TOKENS_KEY, JSON.stringify(t));
  };

  const clearSession = () => {
    setUser(null);
    setTokens(null);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(TOKENS_KEY);
  };

  // Check authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      if (tokens && !user) {
        try {
          const currentUser = await authApi.getCurrentUser();
          setUser(currentUser);
        } catch {
          clearSession();
        }
      }
    };
    checkAuth();
  }, [tokens, user]);

  const register = async (name: string, email: string, password: string) => {
    setLoading(true);
    try {
      const response = await authApi.register(name, email, password);
      setSession(response.user, response.tokens);
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Registration failed' 
      };
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const response = await authApi.login(email, password);
      setSession(response.user, response.tokens);
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Login failed' 
      };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Continue with logout even if API call fails
    }
    clearSession();
  };

  const getAccessToken = () => {
    if (!tokens) return null;
    const expiresAt = Date.now() + (tokens.expires_in * 1000);
    if (Date.now() > expiresAt) {
      clearSession();
      return null;
    }
    return tokens.access_token;
  };

  const isAuthenticated = authApi.isAuthenticated() && !!user;

  return (
    <AuthContext.Provider
      value={{ 
        user, 
        tokens, 
        login, 
        register, 
        logout, 
        isAuthenticated, 
        getAccessToken,
        loading
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
