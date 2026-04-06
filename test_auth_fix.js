// Authentication Fix Test
console.log('🔧 Testing Fixed Authentication Flow...');

const API_BASE_URL = 'http://localhost:8000/api';

async function testAuthFix() {
  try {
    console.log('\n1. Testing registration with existing email...');
    
    // Test registration with existing email (should fallback to login)
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Origin': 'http://localhost:8081',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: 'Test User',
          email: 'newuser@example.com', // This email already exists
          password: 'test123'
        })
      });
      
      if (response.ok) {
        console.log('✅ Registration/login fallback successful');
      } else {
        const error = await response.json();
        console.log('❌ Registration failed:', error.detail);
      }
    } catch (error) {
      console.log('❌ Registration error:', error.message);
    }
    
    console.log('\n2. Testing login flow...');
    
    // Test login
    const loginResponse = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Origin': 'http://localhost:8081',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'newuser@example.com',
        password: 'test123'
      })
    });
    
    if (loginResponse.ok) {
      const loginData = await loginResponse.json();
      console.log('✅ Login successful, token received');
      
      // Simulate storing token and getting current user
      localStorage.setItem('staichology_tokens', JSON.stringify(loginData));
      
      console.log('\n3. Testing getCurrentUser...');
      
      const userResponse = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          'Origin': 'http://localhost:8081',
          'Authorization': `Bearer ${loginData.access_token}`
        }
      });
      
      if (userResponse.ok) {
        const user = await userResponse.json();
        console.log('✅ getCurrentUser successful:', user.email);
        console.log('✅ Authentication flow working correctly!');
      } else {
        console.log('❌ getCurrentUser failed:', userResponse.status);
      }
      
    } else {
      const error = await loginResponse.json();
      console.log('❌ Login failed:', error.detail);
    }
    
    console.log('\n🎉 Authentication Fix Test Complete!');
    
  } catch (error) {
    console.error('❌ Auth test failed:', error.message);
  }
}

testAuthFix();
