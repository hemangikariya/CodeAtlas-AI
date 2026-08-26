import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  FileText, Trash2, Calendar, Database, 
  X, Copy, Check, Download, AlertCircle, RefreshCw, CheckCircle2 
} from 'lucide-react';

interface HistoricalArtifact {
  id: string;
  repository_id: string;
  snapshot_id: string;
  artifact_type: string;
  generator: string;
  artifact_version: string;
  prompt_version: string;
  llm_provider: string;
  model_name: string;
  created_at: string;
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

export const HistoryPage: React.FC = () => {
  const { token } = useAuth();

  const [artifacts, setArtifacts] = useState<HistoricalArtifact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal detail view states
  const [selectedArtifactId, setSelectedArtifactId] = useState<string | null>(null);
  const [artifactDetail, setArtifactDetail] = useState<CopilotResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchArtifacts = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/v1/copilot/artifacts', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) {
        throw new Error('Failed to query historical artifacts list');
      }
      const data = await response.json();
      setArtifacts(data);
    } catch (err: any) {
      setError(err.message || 'Query error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchArtifacts();
    }
  }, [token]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to permanently delete this generated artifact?")) {
      return;
    }
    try {
      const response = await fetch(`/api/v1/copilot/artifacts/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) {
        throw new Error('Deletion failed.');
      }
      await fetchArtifacts();
      if (selectedArtifactId === id) {
        setSelectedArtifactId(null);
        setArtifactDetail(null);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleOpenDetail = async (id: string) => {
    setSelectedArtifactId(id);
    setLoadingDetail(true);
    setArtifactDetail(null);
    try {
      const response = await fetch(`/api/v1/copilot/artifacts/${id}?export_format=markdown`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setArtifactDetail(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleCopy = () => {
    if (!artifactDetail) return;
    const content = artifactDetail.exported_content || JSON.stringify(artifactDetail, null, 2);
    navigator.clipboard.writeText(content);
    setCopiedId(artifactDetail.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDownload = () => {
    if (!artifactDetail) return;
    const content = artifactDetail.exported_content || JSON.stringify(artifactDetail, null, 2);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `copilot_artifact_${artifactDetail.id}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 animate-fade-in relative">
      {/* Title Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-textPrimary tracking-tight">Generation History</h2>
          <p className="text-textSecondary text-sm mt-1">Review, export, and manage your historical generated Copilot blueprints.</p>
        </div>

        <button 
          onClick={fetchArtifacts}
          className="p-2 rounded-lg bg-surface border border-border hover:bg-border/60 text-textSecondary hover:text-textPrimary transition"
          title="Refresh History"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-lg border border-red-500/20 bg-red-500/10 text-red-400 text-sm flex items-center gap-3">
          <AlertCircle className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center p-24 border border-border/60 bg-surface/20 rounded-xl space-y-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-textSecondary text-xs">Querying database artifacts registry...</p>
        </div>
      ) : artifacts.length === 0 ? (
        <div className="text-center p-20 border border-dashed border-border rounded-xl bg-surface/20 space-y-3">
          <FileText size={36} className="mx-auto text-textSecondary" />
          <p className="text-sm text-textSecondary font-semibold">No blueprints generated yet</p>
          <p className="text-xs text-textSecondary/70 max-w-sm mx-auto leading-relaxed">
            Navigate to the Copilot Workspace to compile your first blueprint ADR, sprint, or API design schema.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {artifacts.map((art) => (
            <div 
              key={art.id}
              onClick={() => handleOpenDetail(art.id)}
              className="p-5 rounded-xl bg-surface border border-border/80 shadow hover:border-primary/50 hover:shadow-lg transition duration-200 cursor-pointer flex flex-col justify-between h-48"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wide">
                    {art.artifact_type.replace(/_/g, ' ')}
                  </span>
                  <button
                    onClick={(e) => handleDelete(art.id, e)}
                    className="p-1 rounded hover:bg-red-500/10 text-red-400 hover:text-red-300 transition shrink-0"
                    title="Delete Artifact"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <h4 className="font-bold text-textPrimary text-sm line-clamp-1">{art.generator}</h4>
                <p className="text-[10px] text-textSecondary/80 flex items-center gap-1">
                  <Database size={11} className="text-primary" />
                  <span>LLM: {art.llm_provider} ({art.model_name})</span>
                </p>
              </div>

              <div className="pt-3 border-t border-border/40 mt-3 flex items-center justify-between text-[10px] text-textSecondary/80">
                <span className="flex items-center gap-1">
                  <Calendar size={12} />
                  {new Date(art.created_at).toLocaleString()}
                </span>
                <span className="text-[9px] bg-background border border-border px-2 py-0.5 rounded-full font-bold">
                  v{art.artifact_version}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Details View Modal Backdrop */}
      {selectedArtifactId && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl h-[85vh] rounded-2xl bg-surface border border-border flex flex-col overflow-hidden shadow-2xl animate-fade-in">
            {/* Modal Header */}
            <div className="p-5 border-b border-border flex items-center justify-between bg-background/25">
              <div className="space-y-1">
                <h3 className="font-bold text-textPrimary text-base">
                  {artifactDetail ? artifactDetail.title : "Loading Artifact details..."}
                </h3>
                {artifactDetail && (
                  <p className="text-textSecondary text-xs">Generator: {artifactDetail.generator} (v{artifactDetail.generator_version})</p>
                )}
              </div>

              <div className="flex items-center gap-3">
                {artifactDetail && (
                  <>
                    <button
                      onClick={handleCopy}
                      className="p-1.5 rounded bg-border hover:bg-border/80 text-textPrimary text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      {copiedId === artifactDetail.id ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                      Copy
                    </button>
                    <button
                      onClick={handleDownload}
                      className="p-1.5 rounded bg-border hover:bg-border/80 text-textPrimary text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <Download size={14} />
                      Download
                    </button>
                  </>
                )}
                <button 
                  onClick={() => { setSelectedArtifactId(null); setArtifactDetail(null); }}
                  className="p-1.5 rounded hover:bg-border/60 text-textSecondary hover:text-textPrimary transition"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Modal Content Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {loadingDetail ? (
                <div className="flex flex-col items-center justify-center h-full space-y-2">
                  <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-textSecondary text-xs">Querying artifact segments details...</p>
                </div>
              ) : artifactDetail ? (
                <div className="space-y-6 animate-fade-in">
                  {/* Summary Box */}
                  <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 text-xs leading-relaxed space-y-1.5">
                    <h5 className="font-bold text-primary uppercase tracking-wider text-[10px]">Summary Overview</h5>
                    <p className="text-textSecondary font-medium">{artifactDetail.summary}</p>
                  </div>

                  {/* Sections List */}
                  <div className="space-y-5">
                    {artifactDetail.sections.map((section, idx) => (
                      <div key={idx} className="p-5 rounded-xl bg-background/50 border border-border shadow space-y-2">
                        <h6 className="font-bold text-textPrimary text-xs flex items-center gap-1.5">
                          <CheckCircle2 size={13} className="text-success shrink-0" />
                          {section.heading}
                        </h6>
                        <p className="text-xs text-textSecondary leading-relaxed whitespace-pre-wrap font-mono">
                          {section.content}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* References Box */}
                  {artifactDetail.references.length > 0 && (
                    <div className="p-4 rounded-xl bg-background/20 border border-border/80 space-y-2">
                      <h5 className="text-[10px] font-bold text-textSecondary uppercase tracking-wider">
                        Referenced codebase structures
                      </h5>
                      <div className="flex flex-wrap gap-2">
                        {artifactDetail.references.map((ref, idx) => (
                          <span key={idx} className="bg-surface text-textPrimary text-[9px] font-bold px-2 py-0.5 rounded border border-border">
                            {ref}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center p-12 text-textSecondary">
                  Artifact payload was empty.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
