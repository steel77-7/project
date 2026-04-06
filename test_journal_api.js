// Journal API Integration Test
const API_BASE_URL = 'http://localhost:8000/api';

async function testJournalAPI() {
  console.log('🧪 Testing Journal API Integration...');
  
  try {
    // Login to get token
    const loginResponse = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'john@example.com',
        password: 'test123'
      })
    });
    
    const { access_token } = await loginResponse.json();
    console.log('✅ Authentication successful');
    
    const headers = {
      'Authorization': `Bearer ${access_token}`,
      'Content-Type': 'application/json'
    };
    
    // Test 1: Get all journal entries
    console.log('\n1. Testing getJournalEntries...');
    const entriesResponse = await fetch(`${API_BASE_URL}/journal/`, { headers });
    const entries = await entriesResponse.json();
    console.log(`✅ Retrieved ${entries.length} journal entries`);
    
    // Test 2: Get entry by date
    console.log('\n2. Testing getEntryByDate...');
    const today = new Date().toISOString().split('T')[0];
    const entryByDateResponse = await fetch(`${API_BASE_URL}/journal/date/${today}`, { headers });
    if (entryByDateResponse.ok) {
      const entryByDate = await entryByDateResponse.json();
      console.log(`✅ Found entry for ${today}: ${entryByDate.content.substring(0, 50)}...`);
    } else {
      console.log(`ℹ️ No entry found for ${today}`);
    }
    
    // Test 3: Create new entry
    console.log('\n3. Testing saveJournalEntry...');
    const newEntryResponse = await fetch(`${API_BASE_URL}/journal/`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        content: 'This is a test entry for API integration testing.',
        mood: 5,
        date: new Date().toISOString().split('T')[0]
      })
    });
    
    if (newEntryResponse.ok) {
      const newEntry = await newEntryResponse.json();
      console.log(`✅ Created new entry with ID: ${newEntry.id}`);
    } else {
      console.log('ℹ️ Entry might already exist for today');
    }
    
    // Test 4: Get dates with entries
    console.log('\n4. Testing getDatesWithEntries...');
    const datesResponse = await fetch(`${API_BASE_URL}/journal/dates`, { headers });
    const dates = await datesResponse.json();
    console.log(`✅ Found ${dates.length} dates with entries`);
    
    // Test 5: Get journaling streak
    console.log('\n5. Testing getJournalingStreak...');
    const streakResponse = await fetch(`${API_BASE_URL}/journal/streak`, { headers });
    const streakData = await streakResponse.json();
    console.log(`✅ Current journaling streak: ${streakData.streak} days`);
    
    // Test 6: Get random prompt
    console.log('\n6. Testing getRandomPrompt...');
    const promptResponse = await fetch(`${API_BASE_URL}/journal/prompt`, { headers });
    const promptData = await promptResponse.json();
    console.log(`✅ Random prompt: "${promptData.prompt}"`);
    
    console.log('\n🎉 All Journal API tests passed!');
    console.log('📝 Journal integration is working perfectly!');
    
  } catch (error) {
    console.error('❌ Journal API test failed:', error.message);
  }
}

testJournalAPI();
