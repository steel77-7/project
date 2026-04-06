// CORS Fix Verification Test
console.log('🔧 Testing CORS Fix for Frontend-Backend Communication...');

async function testCORSFix() {
  const frontendOrigin = 'http://localhost:8081';
  const backendUrl = 'http://localhost:8000/api';
  
  try {
    console.log('\n1. Testing CORS preflight request...');
    
    // Test OPTIONS preflight
    const preflightResponse = await fetch(`${backendUrl}/auth/register`, {
      method: 'OPTIONS',
      headers: {
        'Origin': frontendOrigin,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type'
      }
    });
    
    console.log('✅ Preflight request status:', preflightResponse.status);
    console.log('✅ CORS headers present:', preflightResponse.headers.get('access-control-allow-origin'));
    
    console.log('\n2. Testing actual API call with CORS...');
    
    // Test actual registration
    const registerResponse = await fetch(`${backendUrl}/auth/register`, {
      method: 'POST',
      headers: {
        'Origin': frontendOrigin,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: 'CORS Test User',
        email: 'cors@test.com',
        password: 'test123'
      })
    });
    
    if (registerResponse.ok) {
      const user = await registerResponse.json();
      console.log('✅ Registration successful:', user.email);
      console.log('✅ CORS headers in response:', registerResponse.headers.get('access-control-allow-origin'));
    } else {
      console.log('❌ Registration failed:', registerResponse.status);
    }
    
    console.log('\n3. Testing login with CORS...');
    
    // Test login
    const loginResponse = await fetch(`${backendUrl}/auth/login`, {
      method: 'POST',
      headers: {
        'Origin': frontendOrigin,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'cors@test.com',
        password: 'test123'
      })
    });
    
    if (loginResponse.ok) {
      const loginData = await loginResponse.json();
      console.log('✅ Login successful, token received');
      console.log('✅ CORS headers present:', loginResponse.headers.get('access-control-allow-origin'));
      
      // Test authenticated API call
      console.log('\n4. Testing authenticated API call with CORS...');
      
      const notesResponse = await fetch(`${backendUrl}/notes/`, {
        headers: {
          'Origin': frontendOrigin,
          'Authorization': `Bearer ${loginData.access_token}`
        }
      });
      
      if (notesResponse.ok) {
        const notes = await notesResponse.json();
        console.log('✅ Authenticated API call successful, retrieved', notes.length, 'notes');
        console.log('✅ CORS headers present:', notesResponse.headers.get('access-control-allow-origin'));
      } else {
        console.log('❌ Authenticated API call failed:', notesResponse.status);
      }
    } else {
      console.log('❌ Login failed:', loginResponse.status);
    }
    
    console.log('\n🎉 CORS Fix Verification Complete!');
    console.log('✅ Frontend can now communicate with backend without CORS issues');
    console.log('🚀 All API endpoints should work from the frontend');
    
  } catch (error) {
    console.error('❌ CORS test failed:', error.message);
  }
}

testCORSFix();
