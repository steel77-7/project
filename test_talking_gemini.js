// End-to-end test: Talking bot should reply via Gemini (not placeholder)
// Usage: node test_talking_gemini.js

const API_BASE = 'http://localhost:8000/api';

async function request(path, options = {}, token) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const text = await res.text();
  let json;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }

  if (!res.ok) {
    throw new Error(`${options.method || 'GET'} ${path} -> ${res.status} ${res.statusText}: ${JSON.stringify(json)}`);
  }
  return json;
}

(async () => {
  console.log('🧪 Talking Bot Gemini Test');

  const email = `gemini_test_${Date.now()}@example.com`;
  const password = 'TestPassword123!';
  const name = 'Gemini Test';

  try {
    await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  } catch (e) {
    // ignore if already exists
  }

  const tokens = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  const access = tokens.access_token;

  const convo = await request('/chat/talking/conversation', { method: 'POST' }, access);
  console.log('✅ conversation:', convo.id);

  const msg = await request('/chat/talking/message', {
    method: 'POST',
    body: JSON.stringify({ conversation_id: convo.id, message: 'I feel anxious about exams. Can you help?' }),
  }, access);

  console.log('✅ assistant reply:', msg.content);

  const looksPlaceholder = typeof msg.content === 'string' && msg.content.includes('LLM service later');
  if (looksPlaceholder) {
    throw new Error('Still returning placeholder response, Gemini not being used.');
  }

  console.log('🎉 OK: Talking bot is returning non-placeholder content');
})().catch((e) => {
  console.error('❌ FAILED:', e.message);
  process.exit(1);
});
