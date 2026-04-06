// Frontend Authentication Flow Test
console.log('🔧 Testing Complete Frontend Authentication Flow...');

const API_BASE_URL = 'http://localhost:8000/api';

// Simulate localStorage
const mockLocalStorage = {
  data: {},
  setItem(key, value) {
    this.data[key] = value;
    console.log(`📝 Stored ${key} in localStorage`);
  },
  getItem(key) {
    return this.data[key] || null;
  },
  removeItem(key) {
    delete this.data[key];
    console.log(`🗑️ Removed ${key} from localStorage`);
  }
};

// Mock localStorage for Node.js
global.localStorage = mockLocalStorage;

class MockAuthApi {
  getAccessToken() {
    const tokens = mockLocalStorage.getItem('staichology_tokens');
    if (tokens) {
      const parsedTokens = JSON.parse(tokens);
      return parsedTokens.access_token;
    }
    return null;
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = this.getAccessToken();
    
    const config = {
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'http://localhost:8081',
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

  async login(email, password) {
    console.log(`🔑 Attempting login for ${email}...`);
    
    const tokens = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    console.log('✅ Login successful, received tokens');
    
    // Store tokens FIRST before getting user info (this was the fix)
    mockLocalStorage.setItem('staichology_tokens', JSON.stringify(tokens));
    
    // Get user info with the new token
    console.log('👤 Getting user info...');
    const user = await this.getCurrentUser();
    
    return { user, tokens };
  }

  async register(name, email, password) {
    console.log(`📝 Attempting registration for ${email}...`);
    
    try {
      const user = await this.request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });

      console.log('✅ Registration successful, auto-login...');
      return this.login(email, password);
    } catch (error) {
      // If email already exists, try to login instead
      if (error.message.includes('Email already registered')) {
        console.log('ℹ️ Email already registered, attempting login...');
        return this.login(email, password);
      }
      throw error;
    }
  }

  async getCurrentUser() {
    return this.request('/auth/me');
  }
}

async function testAuthFlow() {
  const authApi = new MockAuthApi();
  
  try {
    console.log('\n=== Test 1: Registration with new user ===');
    
    // Test registration with new user
    const registerResult = await authApi.register(
      'Flow Test User',
      'flowtest@example.com',
      'test123'
    );
    
    console.log('✅ Registration flow successful!');
    console.log(`👤 User: ${registerResult.user.email}`);
    console.log(`🔑 Token: ${registerResult.tokens.access_token.substring(0, 20)}...`);
    
    console.log('\n=== Test 2: Registration with existing email ===');
    
    // Test registration with existing email (should fallback to login)
    const registerResult2 = await authApi.register(
      'Another Name',
      'flowtest@example.com', // Same email
      'test123'
    );
    
    console.log('✅ Registration fallback to login successful!');
    console.log(`👤 User: ${registerResult2.user.email}`);
    
    console.log('\n=== Test 3: Direct login ===');
    
    // Clear localStorage and test direct login
    mockLocalStorage.removeItem('staichology_tokens');
    
    const loginResult = await authApi.login('flowtest@example.com', 'test123');
    
    console.log('✅ Direct login successful!');
    console.log(`👤 User: ${loginResult.user.email}`);
    
    console.log('\n=== Test 4: Get current user with stored token ===');
    
    // Test getting current user with stored token
    const currentUser = await authApi.getCurrentUser();
    
    console.log('✅ Get current user successful!');
    console.log(`👤 Current user: ${currentUser.email}`);
    
    console.log('\n🎉 All authentication flow tests passed!');
    console.log('✅ Frontend authentication is working correctly!');
    console.log('🚀 Ready for seamless user registration and login!');
    
  } catch (error) {
    console.error('❌ Authentication flow test failed:', error.message);
    console.error('Stack:', error.stack);
  }
}

testAuthFlow();
