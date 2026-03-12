import type { Conversation, KnowledgeDocument, Message } from './types';

const BASE_URL = '/api';

// ─── Knowledge Base APIs ──────────────────────────────────────────────────────

/**
 * Upload a PDF document to the knowledge base.
 * POST /api/knowledge-base  (multipart/form-data, field: file)
 */
export async function uploadDocument(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${BASE_URL}/knowledge-base`, {
    method: 'POST',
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
export async function getDocuments(): Promise<KnowledgeDocument[]> {
  const res = await fetch(`${BASE_URL}/knowledge-base`);
  if (!res.ok) {
    throw new Error(`Failed to fetch documents (${res.status}): ${res.statusText}`);
  }
  return res.json();
}

/**
 * Delete a document by docId.
 * DELETE /api/knowledge-base?docId=<id>
 */
export async function deleteDocument(docId: string): Promise<string> {
  const res = await fetch(`${BASE_URL}/knowledge-base?docId=${encodeURIComponent(docId)}`, {
    method: 'DELETE',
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
export async function createConversation(): Promise<{ conversationId: string }> {
  const res = await fetch(`${BASE_URL}/chat/new`, { method: 'POST' });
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
): Promise<void> {
  const body = new URLSearchParams({ conversationId, query: userQuery });

  const res = await fetch(`${BASE_URL}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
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
export async function getChatHistory(conversationId: string): Promise<Message[]> {
  const res = await fetch(`${BASE_URL}/chat/history/${encodeURIComponent(conversationId)}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch history (${res.status}): ${res.statusText}`);
  }
  return res.json();
}

/**
 * List all conversations.
 * GET /api/chat  →  [{ conversationId, title }]
 */
export async function getConversations(): Promise<Conversation[]> {
  const res = await fetch(`${BASE_URL}/chat`);
  if (!res.ok) {
    throw new Error(`Failed to fetch conversations (${res.status}): ${res.statusText}`);
  }
  return res.json();
}

/**
 * Delete a conversation.
 * DELETE /api/chat  (application/x-www-form-urlencoded, body: conversationId=<id>)
 */
export async function deleteConversation(conversationId: string): Promise<string> {
  const body = new URLSearchParams({ conversationId });
  const res = await fetch(`${BASE_URL}/chat`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  if (!res.ok) {
    throw new Error(`Delete conversation failed (${res.status}): ${res.statusText}`);
  }
  return res.text();
}
