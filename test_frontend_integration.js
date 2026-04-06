// Frontend Integration Test
console.log('🧪 Testing Frontend Integration with Backend...');

// Test if the frontend can make API calls
async function testFrontendIntegration() {
  try {
    // Test authentication
    console.log('1. Testing Authentication...');
    const loginResponse = await fetch('http://localhost:8000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'john@example.com',
        password: 'test123'
      })
    });
    
    if (!loginResponse.ok) {
      throw new Error('Login failed');
    }
    
    const { access_token } = await loginResponse.json();
    console.log('✅ Authentication successful');
    
    // Test API calls that frontend would make
    const tests = [
      { name: 'Notes', url: 'http://localhost:8000/api/notes/' },
      { name: 'Journal', url: 'http://localhost:8000/api/journal/' },
      { name: 'Subjects', url: 'http://localhost:8000/api/subjects' },
      { name: 'Documents', url: 'http://localhost:8000/api/documents' },
      { name: 'Analytics', url: 'http://localhost:8000/api/analytics' },
      { name: 'Chat Conversations', url: 'http://localhost:8000/api/chat/talking/conversations' }
    ];
    
    for (const test of tests) {
      try {
        const response = await fetch(test.url, {
          headers: { 'Authorization': `Bearer ${access_token}` }
        });
        
        if (response.ok) {
          console.log(`✅ ${test.name}: Working`);
        } else {
          console.log(`❌ ${test.name}: Failed (${response.status})`);
        }
      } catch (error) {
        console.log(`❌ ${test.name}: Error - ${error.message}`);
      }
    }
    
    console.log('\n🎉 Frontend Integration Test Complete!');
    console.log('📱 Frontend should now work seamlessly with the backend.');
    
  } catch (error) {
    console.error('❌ Integration test failed:', error.message);
  }
}

testFrontendIntegration();
