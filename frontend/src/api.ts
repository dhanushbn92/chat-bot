import type { Conversation, KnowledgeDocument, Message } from './types';

const BASE_URL = '/api';

// ─── Knowledge Base APIs ──────────────────────────────────────────────────────

/**
 * Upload a PDF document to the knowledge base.
 * POST /api/knowledge-base  (multipart/form-data, field: file)
 */
export async function uploadDocument(file: File, token?: string, visibility: 'public' | 'private' = 'public'): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('visibility', visibility);

  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}/knowledge-base`, {
    method: 'POST',
    headers: headers,
    body: formData,
  });

  if (!res.ok) {
    throw new Error(`Upload failed (${res.status}): ${res.statusText}`);
  }
  return res.text();
}

/**
 * Fetch all uploaded documents.
 * GET /api/knowledge-base
 */
export async function getDocuments(token?: string): Promise<KnowledgeDocument[]> {
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}/knowledge-base`, {
    headers: headers
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch documents (${res.status}): ${res.statusText}`);
  }
  return res.json();
}

/**
 * Delete a document by docId.
 * DELETE /api/knowledge-base?docId=<id>
 */
export async function deleteDocument(docId: string, token?: string): Promise<string> {
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}/knowledge-base?docId=${encodeURIComponent(docId)}`, {
    method: 'DELETE',
    headers: headers
  });
  if (!res.ok) {
    throw new Error(`Delete failed (${res.status}): ${res.statusText}`);
  }
  return res.text();
}

// ─── Chat APIs ────────────────────────────────────────────────────────────────

/**
 * Create a new conversation.
 * POST /api/chat/new  →  { conversationId: string }
 */
export async function createConversation(token?: string): Promise<{ conversationId: string }> {
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}/chat/new`, { 
    method: 'POST',
    headers: headers
  });
  if (!res.ok) {
    throw new Error(`Failed to create conversation (${res.status}): ${res.statusText}`);
  }
  return res.json();
}

/**
 * Send a user message and stream the assistant response incrementally.
 * POST /api/chat  (application/x-www-form-urlencoded)
 * onChunk is called for each text chunk as it arrives.
 */
export async function sendMessage(
  conversationId: string,
  userQuery: string,
  onChunk: (chunk: string) => void,
  token?: string,
  googleAccessToken?: string
): Promise<void> {
  const body = new URLSearchParams({ conversationId, query: userQuery });

  const headers: Record<string, string> = { 
    'Content-Type': 'application/x-www-form-urlencoded' 
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (googleAccessToken) headers['X-Google-Access-Token'] = googleAccessToken;

  const res = await fetch(`${BASE_URL}/chat`, {
    method: 'POST',
    headers: headers,
    body: body.toString(),
  });

  if (!res.ok) {
    throw new Error(`Chat request failed (${res.status}): ${res.statusText}`);
  }
  if (!res.body) {
    throw new Error('No response body for streaming');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    onChunk(chunk);
  }
}

/**
 * Load message history for a conversation.
 * GET /api/chat/history/{conversationId}
 */
export async function getChatHistory(conversationId: string, token?: string): Promise<Message[]> {
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}/chat/history/${encodeURIComponent(conversationId)}`, {
    headers: headers
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch history (${res.status}): ${res.statusText}`);
  }
  return res.json();
}

/**
 * List all conversations.
 * GET /api/chat  →  [{ conversationId, title }]
 */
export async function getConversations(token?: string): Promise<Conversation[]> {
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}/chat`, {
    headers: headers
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch conversations (${res.status}): ${res.statusText}`);
  }
  return res.json();
}

/**
 * Delete a conversation.
 * DELETE /api/chat  (application/x-www-form-urlencoded, body: conversationId=<id>)
 */
export async function deleteConversation(conversationId: string, token?: string): Promise<string> {
  const body = new URLSearchParams({ conversationId });
  const headers: Record<string, string> = { 
    'Content-Type': 'application/x-www-form-urlencoded' 
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}/chat`, {
    method: 'DELETE',
    headers: headers,
    body: body.toString(),
  });
  if (!res.ok) {
    throw new Error(`Delete conversation failed (${res.status}): ${res.statusText}`);
  }
  return res.text();
}
