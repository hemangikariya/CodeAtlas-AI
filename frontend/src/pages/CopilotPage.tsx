import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Brain, FileText, Download, Copy, Check, Database,
  Settings, AlertCircle, CornerDownRight 
} from 'lucide-react';

interface Project {
  id: string;
  name: string;
}

interface Repository {
  id: string;
  project_id: string;
  name: string;
}

interface ArtifactSection {
  heading: string;
  content: string;
}

interface CopilotResponse {
  id: string;
  title: string;
  summary: string;
  sections: ArtifactSection[];
  references: string[];
  generator: string;
  generator_version: string;
  exported_content: string | null;
}

export const CopilotPage: React.FC = () => {
  const { token } = useAuth();

  // Project/Repository selectors
  const [projects, setProjects] = useState<Project[]>([]);
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedRepoId, setSelectedRepoId] = useState('');
  const [selectedSnapshotId, setSelectedSnapshotId] = useState('');

  const [loadingWorkspace, setLoadingWorkspace] = useState(true);

  // Form states
  const [artifactType, setArtifactType] = useState('adr');
  const [query, setQuery] = useState('');
  const [exportFormat, setExportFormat] = useState('markdown');
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<CopilotResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // UI status helpers
  const [copied, setCopied] = useState(false);

  const fetchWorkspace = async () => {
    setLoadingWorkspace(true);
    setError(null);
    try {
      const projResp = await fetch('/api/v1/projects/', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!projResp.ok) throw new Error('Failed to load projects list');
      const projData = await projResp.json();
      setProjects(projData);

      if (projData.length > 0) {
        setSelectedProjectId(projData[0].id);
      }
    } catch (err: any) {
      setError(err.message || 'Workspace initialization failed');
    } finally {
      setLoadingWorkspace(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchWorkspace();
    }
  }, [token]);

  // Load repositories when selected project changes
  useEffect(() => {
    if (!selectedProjectId) return;
    const fetchRepos = async () => {
      try {
        const reposResp = await fetch(`/api/v1/repositories/?project_id=${selectedProjectId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (reposResp.ok) {
          const reposData = await reposResp.json();
          setRepositories(reposData);
          if (reposData.length > 0) {
            setSelectedRepoId(reposData[0].id);
          } else {
            setSelectedRepoId('');
            setSelectedSnapshotId('');
          }
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchRepos();
  }, [selectedProjectId]);

  // Load snapshot when repository changes
  useEffect(() => {
    if (!selectedRepoId) return;
    const fetchSnapshot = async () => {
      try {
        const snapResp = await fetch(`/api/v1/repositories/${selectedRepoId}/snapshots`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (snapResp.ok) {
          const snapData = await snapResp.json();
          const completed = snapData.filter((s: any) => s.status === 'COMPLETED');
          if (completed.length > 0) {
            setSelectedSnapshotId(completed[0].id);
          } else {
            setSelectedSnapshotId('');
          }
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchSnapshot();
  }, [selectedRepoId]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRepoId || !selectedSnapshotId) {
      setError("Please select a target repository and completed snapshot first.");
      return;
    }
    if (!query.trim()) {
      setError("Please input context instructions/guidelines for the Copilot.");
      return;
    }

    setGenerating(true);
    setError(null);
    setResult(null);

    try {
      // Map selector parameter keys to match Copilot pipeline schema
      const endpoint = `/api/v1/copilot/${artifactType}`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          repository_id: selectedRepoId,
          snapshot_id: selectedSnapshotId,
          query: query,
          export_format: exportFormat
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || 'Copilot artifact generation failed');
      }

      const data = await response.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'AI pipeline execution failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    const textToCopy = result.exported_content || JSON.stringify(result, null, 2);
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!result) return;
    const content = result.exported_content || JSON.stringify(result, null, 2);
    const extension = exportFormat === 'json' ? 'json' : exportFormat === 'html' ? 'html' : 'md';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${artifactType}_artifact.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const artifactTypes = [
    { value: 'adr', label: 'Architecture Decision Record (ADR)' },
    { value: 'architecture', label: 'Architecture Doc Blueprint' },
    { value: 'api-design', label: 'API Schema Designer' },
    { value: 'documentation', label: 'Module Documentation' },
    { value: 'test-plan', label: 'QA Test Plan Framework' },
    { value: 'refactor', label: 'Refactoring Advisor' },
    { value: 'code-review', label: 'PR Code Review' },
    { value: 'sprint', label: 'Agile Sprint Planner' },
    { value: 'implementation-plan', label: 'Implementation Roadmap' },
    { value: 'onboarding', label: 'Onboarding Guide' },
    { value: 'dependency-analysis', label: 'Dependency Analyzer' },
    { value: 'repository', label: 'Repository Explainer' }
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header Title */}
      <div>
        <h2 className="text-3xl font-extrabold text-textPrimary tracking-tight">AI Copilot Workspace</h2>
        <p className="text-textSecondary text-sm mt-1">Generate production blueprints, sprint logs, architecture records, and documentation.</p>
      </div>

      {loadingWorkspace ? (
        <div className="flex flex-col items-center justify-center p-20 border border-border/60 bg-surface/20 rounded-xl">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-textSecondary text-xs">Accessing project registry details...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Controls Panel */}
          <div className="lg:col-span-1 p-6 rounded-xl bg-surface border border-border shadow-lg space-y-5">
            <h3 className="text-base font-bold text-textPrimary flex items-center gap-2">
              <Settings size={18} className="text-primary" />
              Artifact Generator
            </h3>

            <form onSubmit={handleGenerate} className="space-y-4">
              {/* Project Select */}
              <div>
                <label className="block text-xs font-bold text-textSecondary uppercase tracking-wider mb-1.5">
                  Select Project
                </label>
                <select
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-textPrimary focus:outline-none focus:border-primary transition cursor-pointer"
                >
                  <option value="">-- Choose Project --</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              {/* Repository Select */}
              <div>
                <label className="block text-xs font-bold text-textSecondary uppercase tracking-wider mb-1.5">
                  Select Repository
                </label>
                <select
                  value={selectedRepoId}
                  onChange={(e) => setSelectedRepoId(e.target.value)}
                  disabled={repositories.length === 0}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-textPrimary focus:outline-none focus:border-primary transition cursor-pointer disabled:opacity-50"
                >
                  <option value="">-- Choose Repository --</option>
                  {repositories.map(r => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>

              {/* Snapshot confirmation info */}
              {selectedRepoId && (
                <div className="p-3 bg-background/50 rounded-lg border border-border/80 text-[11px] text-textSecondary space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <Database size={13} className="text-primary" />
                    <span>
                      Active Snapshot: {selectedSnapshotId ? (
                        <strong className="text-success">COMPLETED</strong>
                      ) : (
                        <strong className="text-danger">None Completed</strong>
                      )}
                    </span>
                  </div>
                </div>
              )}

              {/* Artifact Type */}
              <div>
                <label className="block text-xs font-bold text-textSecondary uppercase tracking-wider mb-1.5">
                  Artifact Type
                </label>
                <select
                  value={artifactType}
                  onChange={(e) => setArtifactType(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-textPrimary focus:outline-none focus:border-primary transition cursor-pointer"
                >
                  {artifactTypes.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>

              {/* Export format */}
              <div>
                <label className="block text-xs font-bold text-textSecondary uppercase tracking-wider mb-1.5">
                  Export Format
                </label>
                <select
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-textPrimary focus:outline-none focus:border-primary transition cursor-pointer"
                >
                  <option value="markdown">Markdown (.md)</option>
                  <option value="html">HTML Code (.html)</option>
                  <option value="json">JSON Schema (.json)</option>
                </select>
              </div>

              {/* Instructions Query */}
              <div>
                <label className="block text-xs font-bold text-textSecondary uppercase tracking-wider mb-1.5">
                  Context Instructions
                </label>
                <textarea
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. Design details for payment service, mapping trade-offs on PostgreSQL locking."
                  rows={4}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-textPrimary focus:outline-none focus:border-primary transition resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={generating || !selectedSnapshotId}
                className="w-full py-2.5 px-4 bg-primary hover:bg-primaryHover text-white text-sm font-semibold rounded-lg shadow-lg shadow-primary/10 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {generating ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Brain size={16} />
                    Generate Blueprint
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Results Workspace Display */}
          <div className="lg:col-span-2 space-y-6">
            {error && (
              <div className="p-4 rounded-lg border border-red-500/20 bg-red-500/10 text-red-400 text-sm flex items-center gap-3">
                <AlertCircle className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {generating ? (
              <div className="flex flex-col items-center justify-center p-24 border border-border/60 bg-surface/20 rounded-xl space-y-3">
                <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
                <p className="text-textSecondary text-xs">Engineering LLM generating artifact sections...</p>
              </div>
            ) : !result ? (
              <div className="text-center p-20 border border-dashed border-border rounded-xl bg-surface/20 space-y-3">
                <FileText size={36} className="mx-auto text-textSecondary" />
                <p className="text-sm text-textSecondary font-semibold">Ready for compilation</p>
                <p className="text-xs text-textSecondary/70 max-w-sm mx-auto leading-relaxed">
                  Select a repository source, specify targets, and click Generate to trigger the multi-agent builder.
                </p>
              </div>
            ) : (
              <div className="space-y-6 animate-fade-in">
                {/* Header Controls */}
                <div className="p-4 bg-surface border border-border/80 rounded-xl flex items-center justify-between shadow flex-wrap gap-3">
                  <div className="space-y-1">
                    <h4 className="font-bold text-textPrimary text-base">{result.title}</h4>
                    <p className="text-textSecondary text-xs">Generator: {result.generator} (v{result.generator_version})</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCopy}
                      className="p-2 rounded bg-background border border-border hover:bg-border/60 text-textSecondary hover:text-textPrimary transition flex items-center gap-1.5 text-xs font-semibold"
                      title="Copy Artifact content"
                    >
                      {copied ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                      Copy
                    </button>
                    <button
                      onClick={handleDownload}
                      className="p-2 rounded bg-background border border-border hover:bg-border/60 text-textSecondary hover:text-textPrimary transition flex items-center gap-1.5 text-xs font-semibold"
                      title="Download File"
                    >
                      <Download size={14} />
                      Download
                    </button>
                  </div>
                </div>

                {/* Summary Box */}
                <div className="p-5 rounded-xl bg-primary/5 border border-primary/20 text-xs leading-relaxed space-y-2">
                  <h5 className="font-bold text-primary flex items-center gap-1.5 uppercase tracking-wide">
                    Summary Overview
                  </h5>
                  <p className="text-textSecondary font-medium">{result.summary}</p>
                </div>

                {/* Sections View */}
                <div className="space-y-6">
                  {result.sections.map((section, idx) => (
                    <div key={idx} className="p-6 rounded-xl bg-surface border border-border/80 shadow space-y-3">
                      <h5 className="font-bold text-textPrimary text-sm border-b border-border/40 pb-2 flex items-center gap-2">
                        <CornerDownRight size={14} className="text-primary shrink-0" />
                        {section.heading}
                      </h5>
                      <div className="text-xs text-textSecondary font-mono leading-relaxed whitespace-pre-wrap">
                        {section.content}
                      </div>
                    </div>
                  ))}
                </div>

                {/* References Box */}
                {result.references.length > 0 && (
                  <div className="p-5 rounded-xl bg-surface border border-border/60 space-y-2">
                    <h5 className="text-xs font-bold text-textSecondary uppercase tracking-wider">
                      References & Dependencies
                    </h5>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {result.references.map((ref, idx) => (
                        <span key={idx} className="bg-background/80 text-textPrimary text-[10px] font-bold px-2.5 py-1 rounded border border-border">
                          {ref}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
