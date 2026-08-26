import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Bot, User as UserIcon, Send, ArrowLeft, AlertCircle, Sparkles 
} from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  plan?: {
    intent: string;
    complexity: string;
    tasks: Array<{
      agent: string;
      tool: string;
      priority: number;
    }>;
  };
  total_tokens?: number;
  total_cost?: number;
}

export const AIChatPage: React.FC = () => {
  const { repositoryId } = useParams<{ repositoryId: string }>();
  const { token } = useAuth();

  const [snapshotId, setSnapshotId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  const resolveSnapshot = async () => {
    setInitializing(true);
    setError(null);
    try {
      const snapResp = await fetch(`/api/v1/repositories/${repositoryId}/snapshots`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!snapResp.ok) throw new Error('Failed to load repository snapshots');
      const snapData = await snapResp.json();
      const completed = snapData.filter((s: any) => s.status === 'COMPLETED');
      if (completed.length === 0) {
        throw new Error('Repository has no completed indexing snapshots.');
      }
      // Use latest completed snapshot ID
      setSnapshotId(completed[0].id);
      
      // Inject initial welcome message
      setMessages([
        {
          role: 'assistant',
          content: "Hello! I am your CodeAtlas AI Assistant. Ask me anything about this repository's layout, classes, dependencies, or payment flow!"
        }
      ]);
    } catch (err: any) {
      setError(err.message || 'Snapshot resolution failed');
    } finally {
      setInitializing(false);
    }
  };

  useEffect(() => {
    if (token && repositoryId) {
      resolveSnapshot();
    }
  }, [token, repositoryId]);

  useEffect(() => {
    // Scroll to bottom when new messages arrive
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !snapshotId || loading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/v1/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          snapshot_id: snapshotId,
          query: userMessage,
          token_limit: 4000
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || 'AI Assistant failed to respond');
      }

      const data = await response.json();
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.response,
        plan: data.plan,
        total_tokens: data.total_tokens,
        total_cost: data.total_cost
      }]);
    } catch (err: any) {
      setError(err.message || 'Chat request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 flex flex-col h-[calc(100vh-10rem)] animate-fade-in">
      {/* Title Header */}
      <div className="flex items-center gap-3 shrink-0">
        <Link 
          to="/dashboard" 
          className="p-2 rounded-lg bg-surface border border-border hover:bg-border/60 text-textSecondary hover:text-textPrimary transition"
        >
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h2 className="text-3xl font-extrabold text-textPrimary tracking-tight">AI Coding Assistant</h2>
          <p className="text-textSecondary text-sm mt-1">Multi-agent dialog workspace powered by codebase RAG context.</p>
        </div>
      </div>

      {initializing ? (
        <div className="flex-1 flex flex-col items-center justify-center border border-border/60 bg-surface/20 rounded-xl">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-textSecondary text-xs">Locating completed vector snapshot index...</p>
        </div>
      ) : error ? (
        <div className="p-5 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 text-sm flex items-center gap-3">
          <AlertCircle className="shrink-0" />
          <span>{error}</span>
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0 border border-border rounded-xl bg-surface/30 overflow-hidden shadow-2xl">
          {/* Chat message display container */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {messages.map((msg, index) => {
              const isUser = msg.role === 'user';
              return (
                <div key={index} className={`flex gap-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
                  {/* Avatar */}
                  {!isUser && (
                    <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 self-start">
                      <Bot size={18} />
                    </div>
                  )}

                  {/* Bubble content */}
                  <div className={`max-w-[75%] space-y-3 p-4 rounded-xl shadow ${
                    isUser 
                      ? 'bg-primary text-white rounded-br-none' 
                      : 'bg-surface border border-border/80 text-textPrimary rounded-bl-none'
                  }`}>
                    <div className="whitespace-pre-wrap text-sm leading-relaxed font-sans">
                      {msg.content}
                    </div>

                    {/* Meta info & Planner Agent workflow info */}
                    {!isUser && (msg.plan || msg.total_tokens) && (
                      <div className="pt-3 border-t border-border/30 mt-3 text-[10px] text-textSecondary flex flex-col gap-2">
                        {msg.plan && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Sparkles size={11} className="text-primary shrink-0" />
                            <span>Intent Classified: <strong className="text-textPrimary uppercase">{msg.plan.intent}</strong></span>
                            <span className="text-border/60">•</span>
                            <span>Complexity: <strong className="text-textPrimary uppercase">{msg.plan.complexity}</strong></span>
                          </div>
                        )}
                        <div className="flex items-center gap-3">
                          <span>Tokens: {msg.total_tokens}</span>
                          <span>Cost: ${msg.total_cost?.toFixed(4)} USD</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div className="w-9 h-9 rounded-lg bg-border border border-border/60 flex items-center justify-center text-textSecondary shrink-0 self-start">
                      <UserIcon size={18} />
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="flex gap-4 justify-start">
                <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 self-start">
                  <Bot size={18} />
                </div>
                <div className="bg-surface border border-border/80 text-textPrimary rounded-xl rounded-bl-none p-4 shadow max-w-[70%] flex items-center gap-3">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 rounded-full bg-primary animate-bounce"></span>
                    <span className="w-2 h-2 rounded-full bg-primary animate-bounce delay-100"></span>
                    <span className="w-2 h-2 rounded-full bg-primary animate-bounce delay-200"></span>
                  </div>
                  <span className="text-xs text-textSecondary font-semibold">AI resolving codebase context...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Form input panel */}
          <div className="p-4 bg-surface/50 border-t border-border shrink-0">
            <form onSubmit={handleSend} className="flex gap-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about components design, API routes, or refactoring loops..."
                disabled={loading}
                className="flex-1 px-4 py-3 bg-background border border-border rounded-lg text-sm text-textPrimary focus:outline-none focus:border-primary disabled:opacity-50 transition duration-200"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="py-3 px-5 rounded-lg bg-primary hover:bg-primaryHover text-white text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-primary/10"
              >
                <Send size={16} />
                Send
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
