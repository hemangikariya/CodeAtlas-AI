import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Search, Sliders, Copy, Check, FileCode, Layers, Database, ArrowLeft, RefreshCw, AlertCircle 
} from 'lucide-react';

interface Chunk {
  id: string;
  file_id: string;
  name: string;
  type: string;
  content: string;
  start_line: number;
  end_line: number;
  file_path: string;
}

interface SearchResponse {
  query: string;
  retrieved_chunks: Chunk[];
  related_nodes: string[];
  graph_context: {
    nodes: any[];
    edges: any[];
  };
  metadata: Record<string, any>;
  final_context: string;
}

export const CodeSearchPage: React.FC = () => {
  const { repositoryId } = useParams<{ repositoryId: string }>();
  const { token } = useAuth();

  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState('ALL');
  const [topK, setTopK] = useState(5);
  
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Copy helpers
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Similar search tracking
  const [similarSearchingId, setSimilarSearchingId] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setSearching(true);
    setError(null);
    try {
      const searchUrl = `/api/v1/repositories/${repositoryId}/search?query=${encodeURIComponent(query)}&search_type=${searchType}&top_k=${topK}`;
      const response = await fetch(searchUrl, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok) {
        if (contentType.includes('application/json')) {
          const errData = await response.json();
          throw new Error(errData.detail || 'Search request failed');
        } else {
          const errText = await response.text();
          throw new Error(`Server Error (${response.status}): ${errText.slice(0, 200)}...`);
        }
      }

      if (contentType.includes('application/json')) {
        const data = await response.json();
        setResults(data);
      } else {
        const text = await response.text();
        throw new Error(`Server returned non-JSON response: ${text.slice(0, 200)}...`);
      }
    } catch (err: any) {
      setError(err.message || 'Verification search query failed');
    } finally {
      setSearching(false);
    }
  };

  const handleTriggerSimilarSearch = async (chunkId: string) => {
    setSimilarSearchingId(chunkId);
    setError(null);
    try {
      const searchUrl = `/api/v1/repositories/${repositoryId}/search/similar?chunk_id=${chunkId}&top_k=${topK}`;
      const response = await fetch(searchUrl, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok) {
        if (contentType.includes('application/json')) {
          const errData = await response.json();
          throw new Error(errData.detail || 'Similar search query failed');
        } else {
          const errText = await response.text();
          throw new Error(`Server Error (${response.status}): ${errText.slice(0, 200)}...`);
        }
      }

      if (contentType.includes('application/json')) {
        const data = await response.json();
        setResults(data);
        // Auto scroll to top of search console
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const text = await response.text();
        throw new Error(`Server returned non-JSON response: ${text.slice(0, 200)}...`);
      }
    } catch (err: any) {
      setError(err.message || 'Trigger similar search failed');
    } finally {
      setSimilarSearchingId(null);
    }
  };

  const handleCopy = (chunkId: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(chunkId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Back & Title Header */}
      <div className="flex items-center gap-3">
        <Link 
          to="/dashboard" 
          className="p-2 rounded-lg bg-surface border border-border hover:bg-border/60 text-textSecondary hover:text-textPrimary transition"
        >
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h2 className="text-3xl font-extrabold text-textPrimary tracking-tight">Hybrid Semantic Search</h2>
          <p className="text-textSecondary text-sm mt-1">Search symbols, directories, and dependencies utilizing vector similarities.</p>
        </div>
      </div>

      {/* Main Console Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8 items-start">
        {/* Left Side: Filter Form */}
        <div className="xl:col-span-1 p-6 rounded-xl bg-surface border border-border shadow-lg space-y-5">
          <h3 className="text-base font-bold text-textPrimary flex items-center gap-2">
            <Sliders size={16} className="text-primary" />
            Search Controls
          </h3>

          <form onSubmit={handleSearch} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-textSecondary uppercase tracking-wider mb-1.5">
                Query String
              </label>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. checkout authentication"
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-textPrimary focus:outline-none focus:border-primary transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-textSecondary uppercase tracking-wider mb-1.5">
                Scope / Search Type
              </label>
              <select
                value={searchType}
                onChange={(e) => setSearchType(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-textPrimary focus:outline-none focus:border-primary transition cursor-pointer"
              >
                <option value="ALL">All Categories</option>
                <option value="FUNCTION">Functions / Methods</option>
                <option value="CLASS">Classes / Interfaces</option>
                <option value="API">API Routes</option>
                <option value="DEPENDENCY">Dependencies / Imports</option>
                <option value="DOCUMENTATION">Documentation / Markdown</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-bold text-textSecondary uppercase tracking-wider mb-1.5">
                <span>Top-K Results</span>
                <span className="text-primary text-sm font-semibold">{topK}</span>
              </div>
              <input
                type="range"
                min="1"
                max="20"
                value={topK}
                onChange={(e) => setTopK(parseInt(e.target.value))}
                className="w-full h-1.5 bg-background rounded-lg appearance-none cursor-pointer accent-primary"
              />
            </div>

            <button
              type="submit"
              disabled={searching}
              className="w-full py-2.5 px-4 bg-primary hover:bg-primaryHover text-white text-sm font-semibold rounded-lg shadow-lg shadow-primary/10 transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {searching ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Search size={16} />
                  Execute Query
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Side: Results Display */}
        <div className="xl:col-span-3 space-y-6">
          {error && (
            <div className="p-4 rounded-lg border border-red-500/20 bg-red-500/10 text-red-400 text-sm flex items-center gap-3">
              <AlertCircle className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {searching ? (
            <div className="flex flex-col items-center justify-center p-20 border border-border/60 bg-surface/20 rounded-xl space-y-3">
              <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
              <p className="text-textSecondary text-xs">Vector matching query...</p>
            </div>
          ) : !results ? (
            <div className="text-center p-16 border border-dashed border-border rounded-xl bg-surface/20 space-y-3">
              <Search size={32} className="mx-auto text-textSecondary" />
              <p className="text-sm text-textSecondary font-semibold">Enter a query string to begin</p>
              <p className="text-xs text-textSecondary/70 max-w-md mx-auto leading-relaxed">
                CodeAtlas AI maps semantic features and resolves matches across files, classes, or dependency trees.
              </p>
            </div>
          ) : results.retrieved_chunks.length === 0 ? (
            <div className="text-center p-16 border border-dashed border-border rounded-xl bg-surface/20 space-y-2">
              <AlertCircle size={28} className="mx-auto text-yellow-500/70" />
              <p className="text-sm text-textSecondary font-semibold">No chunks retrieved</p>
              <p className="text-xs text-textSecondary/70">Try updating your filters or query to resolve matches.</p>
            </div>
          ) : (
            <div className="space-y-6 animate-fade-in">
              {/* Metadata details */}
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-textSecondary bg-surface border border-border/60 p-4 rounded-xl shadow">
                <div className="flex items-center gap-1.5">
                  <Database size={13} className="text-primary" />
                  <span>Embedding: {results.metadata.embedding_provider || "sentence-transformers"} ({results.metadata.embedding_version || "v1"})</span>
                </div>
                <div className="flex items-center gap-1.5 border-l border-border/60 pl-4">
                  <Layers size={13} className="text-primary" />
                  <span>Intent Type: {results.metadata.search_type || "ALL"}</span>
                </div>
              </div>

              {/* Chunks List */}
              <div className="space-y-6">
                {results.retrieved_chunks.map((chunk, index) => (
                  <div key={chunk.id} className="rounded-xl border border-border bg-surface overflow-hidden shadow-lg">
                    {/* Header */}
                    <div className="px-5 py-4 bg-background/40 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">
                            Rank #{index + 1}
                          </span>
                          <span className="bg-border/60 text-textPrimary text-[10px] font-bold px-2 py-0.5 rounded shrink-0 uppercase tracking-wide">
                            {chunk.type}
                          </span>
                          <h4 className="font-bold text-textPrimary text-sm truncate">{chunk.name}</h4>
                        </div>
                        <p className="text-xs text-textSecondary flex items-center gap-1 min-w-0 truncate">
                          <FileCode size={13} className="shrink-0" />
                          <span className="truncate">{chunk.file_path}</span>
                          <span className="text-[10px] text-textSecondary/60 shrink-0 border-l border-border pl-2 ml-1">
                            Lines {chunk.start_line} - {chunk.end_line}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                        <button
                          onClick={() => handleTriggerSimilarSearch(chunk.id)}
                          disabled={similarSearchingId === chunk.id}
                          className="py-1 px-2.5 rounded bg-border hover:bg-border/80 text-textPrimary text-[10px] font-bold flex items-center gap-1 transition"
                          title="Search for chunks similar to this code block"
                        >
                          {similarSearchingId === chunk.id ? (
                            <div className="w-3 h-3 border border-textPrimary border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                            <RefreshCw size={11} />
                          )}
                          Find Similar
                        </button>
                        <button
                          onClick={() => handleCopy(chunk.id, chunk.content)}
                          className="p-1.5 rounded hover:bg-border/60 text-textSecondary hover:text-textPrimary transition"
                          title="Copy Code"
                        >
                          {copiedId === chunk.id ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                        </button>
                      </div>
                    </div>

                    {/* Code Display */}
                    <div className="p-5 overflow-x-auto bg-background/20 font-mono text-xs text-textPrimary leading-relaxed whitespace-pre scrollbar-hide">
                      <code>{chunk.content}</code>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
