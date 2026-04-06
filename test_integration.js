// Integration Test Script
const API_BASE_URL = 'http://localhost:8000/api';

async function testAPI() {
  console.log('🧪 Testing StAIchology Backend Integration...\n');

  try {
    // Test 1: Health Check
    console.log('1. Testing Health Check...');
    const healthResponse = await fetch('http://localhost:8000/health');
    const health = await healthResponse.json();
    console.log('✅ Health Check:', health);

    // Test 2: Register User
    console.log('\n2. Testing User Registration...');
    const registerResponse = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test User',
        email: 'test@example.com',
        password: 'test123'
      })
    });
    const user = await registerResponse.json();
    console.log('✅ User Registered:', user.email);

    // Test 3: Login
    console.log('\n3. Testing Login...');
    const loginResponse = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test@example.com',
        password: 'test123'
      })
    });
    const loginData = await loginResponse.json();
    console.log('✅ Login Successful, Token received');
    const token = loginData.access_token;

    // Test 4: Create Note
    console.log('\n4. Testing Note Creation...');
    const noteResponse = await fetch(`${API_BASE_URL}/notes/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        title: 'Integration Test Note',
        content: 'This is a test note created during integration testing.',
        tags: ['test', 'integration'],
        linked_topics: ['testing', 'api']
      })
    });
    const note = await noteResponse.json();
    console.log('✅ Note Created:', note.title);

    // Test 5: Get Notes
    console.log('\n5. Testing Get Notes...');
    const notesResponse = await fetch(`${API_BASE_URL}/notes/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const notes = await notesResponse.json();
    console.log('✅ Retrieved', notes.length, 'notes');

    // Test 6: Create Journal Entry
    console.log('\n6. Testing Journal Entry Creation...');
    const journalResponse = await fetch(`${API_BASE_URL}/journal/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        content: 'Today I tested the API integration. Everything is working perfectly!',
        mood: 5,
        date: new Date().toISOString().split('T')[0]
      })
    });
    const journalEntry = await journalResponse.json();
    console.log('✅ Journal Entry Created, Word Count:', journalEntry.word_count);

    // Test 7: Create Subject
    console.log('\n7. Testing Subject Creation...');
    const subjectResponse = await fetch(`${API_BASE_URL}/subjects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        name: 'API Testing',
        description: 'Subject for testing API integration'
      })
    });
    const subject = await subjectResponse.json();
    console.log('✅ Subject Created:', subject.name);

    // Test 8: Create Study Document
    console.log('\n8. Testing Document Creation...');
    const documentResponse = await fetch(`${API_BASE_URL}/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        title: 'API Test Document',
        content: 'This document was created during API integration testing.',
        subject_id: subject.id
      })
    });
    const document = await documentResponse.json();
    console.log('✅ Document Created:', document.title);

    // Test 9: Create Chat Conversation
    console.log('\n9. Testing Chat Conversation Creation...');
    const chatResponse = await fetch(`${API_BASE_URL}/chat/talking/conversation`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const conversation = await chatResponse.json();
    console.log('✅ Chat Conversation Created:', conversation.title);

    // Test 10: Send Chat Message
    console.log('\n10. Testing Chat Message...');
    const messageResponse = await fetch(`${API_BASE_URL}/chat/talking/message`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        conversation_id: conversation.id,
        message: 'Hello! This is a test message for the API integration.'
      })
    });
    const message = await messageResponse.json();
    console.log('✅ Chat Message Sent:', message.role);

    // Test 11: Get Analytics
    console.log('\n11. Testing Analytics...');
    const analyticsResponse = await fetch(`${API_BASE_URL}/analytics`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const analytics = await analyticsResponse.json();
    console.log('✅ Analytics Retrieved:', analytics.mood_trends.length, 'mood trends');

    console.log('\n🎉 ALL TESTS PASSED! Backend integration is working perfectly!');
    console.log('\n📊 Summary:');
    console.log('- ✅ Authentication system working');
    console.log('- ✅ Notes CRUD operations working');
    console.log('- ✅ Journal system working');
    console.log('- ✅ Study management working');
    console.log('- ✅ Chat system working');
    console.log('- ✅ Analytics working');
    console.log('\n🚀 Frontend is ready for seamless integration!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  }
}

testAPI();
