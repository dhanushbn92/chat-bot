import { useState, useEffect, useRef, useCallback } from 'react';
import type { Conversation, Message } from '../types';
import { useAuth } from '../AuthContext';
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
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom whenever messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const { getToken, getGoogleAccessToken } = useAuth();

  // Load conversation list
  const loadConversations = useCallback(async () => {
    setSidebarLoading(true);
    try {
      const token = await getToken();
      const data = await getConversations(token || undefined);
      setConversations(data);
    } catch (e: unknown) {
      console.error(e);
    } finally {
      setSidebarLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Load history when active conversation changes
  const selectConversation = useCallback(async (id: string) => {
    setActiveId(id);
    setHistoryLoading(true);
    setError(null);
    try {
      const token = await getToken();
      const history = await getChatHistory(id, token || undefined);
      setMessages(history);
    } catch (e: unknown) {
      setError('Failed to load conversation history.');
    } finally {
      setHistoryLoading(false);
    }
  }, [getToken]);

  // Create new conversation
  const handleNewChat = async () => {
    try {
      const token = await getToken();
      const { conversationId } = await createConversation(token || undefined);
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
      const token = await getToken();
      await deleteConversation(id, token || undefined);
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
      const token = await getToken();
      const googleAccessToken = getGoogleAccessToken() || undefined;
      await sendMessage(activeId, userText, (chunk) => {
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last.role === 'assistant') {
            updated[updated.length - 1] = { role: 'assistant', content: last.content + chunk };
          }
          return updated;
        });
      }, token || undefined, googleAccessToken);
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
    <div className={`chat-screen ${isSidebarOpen ? 'sidebar-open' : ''}`}>
      {/* ── Sidebar Mobile Overlay ── */}
      {isSidebarOpen && (
        <div 
          className="sidebar-overlay" 
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <aside className={`sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <span className="sidebar-title">Your Reflections</span>
          <button className="btn-new-chat" onClick={handleNewChat}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="10" />
              <path d="M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z" />
            </svg>
            Start New Journey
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
                title="Delete reflection"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </aside>

      {/* ── Chat Window ── */}
      <main className="chat-main">
        {/* Mobile Sidebar Toggle */}
        <button 
          className="mobile-sidebar-toggle" 
          onClick={() => setIsSidebarOpen(true)}
          aria-label="Open reflections"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        </button>
        {!activeId ? (
          <div className="chat-empty">
            <div className="chat-empty-icon">🕊️</div>
            <h2>Quiet Your Mind</h2>
            <p>Select a previous reflection or begin a new journey into your documents.</p>
            <button className="btn-primary" onClick={handleNewChat}>
              Begin Reflection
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
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M22 2L11 13M22 2L15 22L11 13L2 9L22 2Z" />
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
