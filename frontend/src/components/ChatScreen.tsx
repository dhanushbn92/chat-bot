import { useState, useEffect, useRef, useCallback } from 'react';
import type { Conversation, Message } from '../types';
import {
  createConversation,
  deleteConversation,
  getConversations,
  getChatHistory,
  sendMessage,
} from '../api';

export default function ChatScreen() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [sidebarLoading, setSidebarLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom whenever messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Load conversation list
  const loadConversations = useCallback(async () => {
    setSidebarLoading(true);
    try {
      const data = await getConversations();
      setConversations(data);
    } catch (e: unknown) {
      console.error(e);
    } finally {
      setSidebarLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Load history when active conversation changes
  const selectConversation = useCallback(async (id: string) => {
    setActiveId(id);
    setHistoryLoading(true);
    setError(null);
    try {
      const history = await getChatHistory(id);
      setMessages(history);
    } catch (e: unknown) {
      setError('Failed to load conversation history.');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  // Create new conversation
  const handleNewChat = async () => {
    try {
      const { conversationId } = await createConversation();
      await loadConversations();
      setMessages([]);
      setActiveId(conversationId);
    } catch (e: unknown) {
      setError('Failed to create a new conversation.');
    }
  };

  // Delete a conversation
  const handleDeleteConversation = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      await deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.conversationId !== id));
      if (activeId === id) {
        setActiveId(null);
        setMessages([]);
      }
    } catch (e: unknown) {
      setError('Failed to delete conversation.');
    }
  };

  // Send message with streaming
  const handleSend = async () => {
    if (!input.trim() || !activeId || streaming) return;

    const userText = input.trim();
    setInput('');
    setError(null);

    // Append user message immediately
    setMessages((prev) => [...prev, { role: 'user', content: userText }]);

    // Append empty assistant placeholder
    setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);
    setStreaming(true);

    try {
      await sendMessage(activeId, userText, (chunk) => {
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last.role === 'assistant') {
            updated[updated.length - 1] = { role: 'assistant', content: last.content + chunk };
          }
          return updated;
        });
      });
      // Refresh sidebar titles after response (AI generates title)
      loadConversations();
    } catch (e: unknown) {
      setError('Failed to send message. Is the backend running?');
      setMessages((prev) => prev.slice(0, -1)); // remove empty assistant bubble
    } finally {
      setStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="chat-screen">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <span className="sidebar-title">Conversations</span>
          <button className="btn-new-chat" onClick={handleNewChat} title="New Chat">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            New Chat
          </button>
        </div>

        <div className="conversation-list">
          {sidebarLoading && <p className="sidebar-hint">Loading…</p>}
          {!sidebarLoading && conversations.length === 0 && (
            <p className="sidebar-hint">No conversations yet.</p>
          )}
          {conversations.map((c) => (
            <div
              key={c.conversationId}
              className={`conversation-item ${activeId === c.conversationId ? 'active' : ''}`}
              onClick={() => selectConversation(c.conversationId)}
            >
              <span className="conversation-title">{c.title || 'Untitled'}</span>
              <button
                className="btn-delete-conv"
                onClick={(e) => handleDeleteConversation(e, c.conversationId)}
                title="Delete conversation"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  <path d="M10 11v6M14 11v6" />
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </aside>

      {/* ── Chat Window ── */}
      <main className="chat-main">
        {!activeId ? (
          <div className="chat-empty">
            <div className="chat-empty-icon">💬</div>
            <h2>Reflection Guide</h2>
            <p>Select a conversation or start a new one.</p>
            <button className="btn-primary" onClick={handleNewChat}>
              Start New Chat
            </button>
          </div>
        ) : (
          <>
            <div className="messages-container">
              {historyLoading && <p className="loader-text">Loading messages…</p>}

              {messages.map((msg, i) => (
                <div key={i} className={`message-row ${msg.role}`}>
                  <div className={`message-bubble ${msg.role}`}>
                    {msg.role === 'assistant' && msg.content === '' && streaming ? (
                      <span className="typing-dots">
                        <span /><span /><span />
                      </span>
                    ) : (
                      <pre className="message-text">{msg.content}</pre>
                    )}
                  </div>
                </div>
              ))}

              {error && <div className="error-banner">{error}</div>}
              <div ref={messagesEndRef} />
            </div>

            {/* ── Input ── */}
            <div className="input-area">
              <textarea
                className="chat-input"
                placeholder="Type your message… (Enter to send, Shift+Enter for newline)"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={streaming}
                rows={1}
              />
              <button
                className="btn-send"
                onClick={handleSend}
                disabled={streaming || !input.trim()}
              >
                {streaming ? (
                  <span className="spinner" />
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                )}
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
