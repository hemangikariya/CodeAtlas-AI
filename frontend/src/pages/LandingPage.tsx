import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Network, Search, Bot, Activity, Brain, ArrowRight, Shield, Zap, Code, 
  Layers, Terminal, CheckCircle2, ChevronRight 
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const { token } = useAuth();
  const navigate = useNavigate();

  const handleStart = () => {
    if (token) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen w-screen bg-background text-textPrimary overflow-x-hidden flex flex-col font-sans">
      {/* Navbar */}
      <header className="fixed top-0 left-0 right-0 h-20 bg-background/80 backdrop-blur-md border-b border-border/60 z-50 px-6 md:px-12 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <span className="text-3xl">🗺️</span>
          <h1 className="font-extrabold text-xl tracking-wider bg-gradient-to-r from-primary to-violet-400 bg-clip-text text-transparent">
            CodeAtlas AI
          </h1>
        </Link>

        <nav className="flex items-center gap-6">
          {token ? (
            <button
              onClick={() => navigate('/dashboard')}
              className="py-2 px-4 rounded-lg bg-primary hover:bg-primaryHover text-white text-sm font-semibold transition-all duration-200 flex items-center gap-2 shadow-lg shadow-primary/20"
            >
              Console Dashboard
              <ArrowRight size={14} />
            </button>
          ) : (
            <>
              <Link to="/login" className="text-textSecondary hover:text-textPrimary text-sm font-semibold transition">
                Sign In
              </Link>
              <button
                onClick={() => navigate('/register')}
                className="py-2 px-4 rounded-lg bg-primary hover:bg-primaryHover text-white text-sm font-semibold transition-all duration-200 shadow-lg shadow-primary/10"
              >
                Register
              </button>
            </>
          )}
        </nav>
      </header>

      {/* Hero Section */}
      <section className="pt-36 pb-20 px-6 md:px-12 max-w-6xl mx-auto text-center space-y-8 relative">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[120px] pointer-events-none z-0"></div>

        <div className="relative z-10 space-y-6">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary tracking-wide uppercase">
            <Zap size={12} />
            Enterprise Codebase Intelligence Engine
          </span>
          <h2 className="text-4xl md:text-6xl font-extrabold text-textPrimary tracking-tight leading-tight max-w-4xl mx-auto">
            Deep Context Codebase Mapping and Semantic Search
          </h2>
          <p className="text-textSecondary text-base md:text-xl max-w-2xl mx-auto leading-relaxed">
            Ingest repositories, generate structured knowledge graphs, run predictive ML quality models, and interact with your codebase using secure local RAG pipelines.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <button
              onClick={handleStart}
              className="w-full sm:w-auto py-3.5 px-6 rounded-lg bg-primary hover:bg-primaryHover text-white text-base font-bold shadow-xl shadow-primary/25 transition-all duration-200 flex items-center justify-center gap-2"
            >
              Get Started Free
              <ArrowRight size={18} />
            </button>
            <a
              href="#how-it-works"
              className="w-full sm:w-auto py-3.5 px-6 rounded-lg bg-surface hover:bg-border/60 text-textPrimary text-base font-semibold border border-border transition flex items-center justify-center gap-2"
            >
              Explore Platform
              <ChevronRight size={18} />
            </a>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 px-6 md:px-12 bg-surface/30 border-y border-border/40">
        <div className="max-w-6xl mx-auto space-y-16">
          <div className="text-center space-y-4">
            <h3 className="text-2xl md:text-4xl font-extrabold">Complete AI Platform Features</h3>
            <p className="text-textSecondary text-sm md:text-base max-w-xl mx-auto">
              Everything you need to index, query, analyze, and build components from your source workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Knowledge Graph */}
            <div className="p-6 rounded-xl bg-surface border border-border/60 hover:border-primary/50 transition-all duration-200 space-y-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                <Network size={22} />
              </div>
              <h4 className="text-lg font-bold">Interactive Knowledge Graph</h4>
              <p className="text-textSecondary text-sm leading-relaxed">
                Visualizes folder layouts, imports maps, function bindings, and structural dependencies as interactive nodes.
              </p>
            </div>

            {/* Code Search */}
            <div className="p-6 rounded-xl bg-surface border border-border/60 hover:border-primary/50 transition-all duration-200 space-y-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                <Search size={22} />
              </div>
              <h4 className="text-lg font-bold">Hybrid Semantic Search</h4>
              <p className="text-textSecondary text-sm leading-relaxed">
                Performs deep vector similarity searches with custom Top-K scores across parsed function definitions and documentation chunks.
              </p>
            </div>

            {/* AI Assistant */}
            <div className="p-6 rounded-xl bg-surface border border-border/60 hover:border-primary/50 transition-all duration-200 space-y-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                <Bot size={22} />
              </div>
              <h4 className="text-lg font-bold">Conversational RAG Chat</h4>
              <p className="text-textSecondary text-sm leading-relaxed">
                Ask deep technical questions about module flows, security loops, or integrations and receive sources-anchored responses.
              </p>
            </div>

            {/* Health prediction */}
            <div className="p-6 rounded-xl bg-surface border border-border/60 hover:border-primary/50 transition-all duration-200 space-y-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                <Activity size={22} />
              </div>
              <h4 className="text-lg font-bold">Predictive Quality Analysis</h4>
              <p className="text-textSecondary text-sm leading-relaxed">
                Uses ML estimators to predict maintainability indices, bug risk levels, code complexity, and overall snapshot health scores.
              </p>
            </div>

            {/* Engineering Copilot */}
            <div className="p-6 rounded-xl bg-surface border border-border/60 hover:border-primary/50 transition-all duration-200 space-y-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                <Brain size={22} />
              </div>
              <h4 className="text-lg font-bold">AI Engineering Copilot</h4>
              <p className="text-textSecondary text-sm leading-relaxed">
                Generates production blueprints, Architecture Decision Records (ADRs), QA test plans, and refactoring guidelines.
              </p>
            </div>

            {/* Security Architecture */}
            <div className="p-6 rounded-xl bg-surface border border-border/60 hover:border-primary/50 transition-all duration-200 space-y-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                <Shield size={22} />
              </div>
              <h4 className="text-lg font-bold">Isolated Security Sandboxing</h4>
              <p className="text-textSecondary text-sm leading-relaxed">
                Provides isolated sandboxed file ingestion, JWT authorization boundaries, and local directory-based storage security.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works / Workflow */}
      <section id="how-it-works" className="py-20 px-6 md:px-12 max-w-6xl mx-auto space-y-16">
        <div className="text-center space-y-4">
          <h3 className="text-2xl md:text-4xl font-extrabold">Seamless Pipeline Ingestion</h3>
          <p className="text-textSecondary text-sm md:text-base max-w-xl mx-auto">
            CodeAtlas AI translates raw files to structured knowledge vectors in four automated steps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative">
          <div className="space-y-3 relative z-10">
            <div className="text-3xl font-extrabold text-primary bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center border border-primary/20">1</div>
            <h5 className="font-bold text-textPrimary">Ingest payload</h5>
            <p className="text-textSecondary text-xs leading-relaxed">
              Upload a zip archive of your codebase or specify a remote Git repository clone URL.
            </p>
          </div>

          <div className="space-y-3 relative z-10">
            <div className="text-3xl font-extrabold text-primary bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center border border-primary/20">2</div>
            <h5 className="font-bold text-textPrimary">AST parsing</h5>
            <p className="text-textSecondary text-xs leading-relaxed">
              Parser traverses code structures, locating class declarations, imports, and code functions.
            </p>
          </div>

          <div className="space-y-3 relative z-10">
            <div className="text-3xl font-extrabold text-primary bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center border border-primary/20">3</div>
            <h5 className="font-bold text-textPrimary">Knowledge graph</h5>
            <p className="text-textSecondary text-xs leading-relaxed">
              Symbols, files, and import hierarchies are correlated and mapped into SQL graph nodes and edges.
            </p>
          </div>

          <div className="space-y-3 relative z-10">
            <div className="text-3xl font-extrabold text-primary bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center border border-primary/20">4</div>
            <h5 className="font-bold text-textPrimary">AI & ML indexing</h5>
            <p className="text-textSecondary text-xs leading-relaxed">
              Generates embeddings for vector lookups and triggers local ML inference models.
            </p>
          </div>
        </div>
      </section>

      {/* Tech stack / Visual Architecture */}
      <section className="py-20 px-6 md:px-12 bg-surface/20 border-t border-border/40">
        <div className="max-w-4xl mx-auto text-center space-y-12">
          <div className="space-y-4">
            <h3 className="text-2xl md:text-3xl font-extrabold">Enterprise Core Stack</h3>
            <p className="text-textSecondary text-sm">
              CodeAtlas AI runs on state-of-the-art developer operations tools.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 items-center justify-items-center">
            <div className="flex flex-col items-center gap-2 text-textSecondary hover:text-textPrimary transition">
              <Code size={28} className="text-primary" />
              <span className="text-xs font-bold uppercase tracking-wider">FastAPI + Python</span>
            </div>
            <div className="flex flex-col items-center gap-2 text-textSecondary hover:text-textPrimary transition">
              <Layers size={28} className="text-primary" />
              <span className="text-xs font-bold uppercase tracking-wider">React 19 + Vite</span>
            </div>
            <div className="flex flex-col items-center gap-2 text-textSecondary hover:text-textPrimary transition">
              <Terminal size={28} className="text-primary" />
              <span className="text-xs font-bold uppercase tracking-wider">Postgres + pgvector</span>
            </div>
            <div className="flex flex-col items-center gap-2 text-textSecondary hover:text-textPrimary transition">
              <CheckCircle2 size={28} className="text-primary" />
              <span className="text-xs font-bold uppercase tracking-wider">Redis Cache</span>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-border/50 py-10 px-6 md:px-12 bg-background z-10">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-sm text-textSecondary">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🗺️</span>
            <span className="font-semibold text-textPrimary">CodeAtlas AI</span>
          </div>
          <div>
            &copy; {new Date().getFullYear()} CodeAtlas AI. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};
