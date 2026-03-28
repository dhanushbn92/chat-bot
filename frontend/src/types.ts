// ─── Shared Types ────────────────────────────────────────────────────────────

export interface Conversation {
  conversationId: string;
  title: string;
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export interface KnowledgeDocument {
  fileName: string;
  docId: string;
  uploadedAt: string;
  visibility: 'public' | 'private';
}
