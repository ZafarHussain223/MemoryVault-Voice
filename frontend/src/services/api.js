const BASE = '';

export async function queryMemory(text, conversationId) {
  try {
    const res = await fetch(`${BASE}/api/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, conversation_id: conversationId }),
    });
    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Query failed (${res.status}): ${errBody}`);
    }
    return await res.json();
  } catch (err) {
    if (err.name === 'TypeError') {
      throw new Error('Cannot reach the server. Make sure the backend is running.');
    }
    throw err;
  }
}

export async function getDocuments() {
  try {
    const res = await fetch(`${BASE}/api/documents`);
    if (!res.ok) throw new Error(`Failed to load documents (${res.status})`);
    return await res.json();
  } catch (err) {
    if (err.name === 'TypeError') {
      throw new Error('Cannot reach the server. Make sure the backend is running.');
    }
    throw err;
  }
}

export async function getDocument(docId) {
  try {
    const res = await fetch(`${BASE}/api/documents/${encodeURIComponent(docId)}`);
    if (!res.ok) throw new Error(`Failed to load document (${res.status})`);
    return await res.json();
  } catch (err) {
    if (err.name === 'TypeError') {
      throw new Error('Cannot reach the server. Make sure the backend is running.');
    }
    throw err;
  }
}

export async function healthCheck() {
  try {
    const res = await fetch(`${BASE}/api/health`);
    if (!res.ok) throw new Error(`Health check failed (${res.status})`);
    return await res.json();
  } catch (err) {
    if (err.name === 'TypeError') {
      throw new Error('Cannot reach the server. Make sure the backend is running.');
    }
    throw err;
  }
}
