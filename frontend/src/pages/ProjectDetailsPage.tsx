import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  FolderGit, Plus, Upload, GitBranch, ArrowLeft, Search, Network, 
  Bot, Activity, Trash2, Calendar, AlertCircle, RefreshCw 
} from 'lucide-react';

interface Repository {
  id: string;
  project_id: string;
  name: string;
  url: string | null;
  created_at: string;
}

interface Snapshot {
  id: string;
  repository_id: string;
  branch: string;
  commit_sha: string | null;
  status: string;
  upload_time: string;
}

interface Project {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
}

export const ProjectDetailsPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [snapshots, setSnapshots] = useState<Record<string, Snapshot[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [repoName, setRepoName] = useState('');
  const [gitUrl, setGitUrl] = useState('');
  const [branch, setBranch] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadMode, setUploadMode] = useState<'zip' | 'git'>('zip');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollIntervalRef = useRef<any>(null);

  const fetchProjectData = async () => {
    try {
      // 1. Fetch Project Details
      const projResp = await fetch(`/api/v1/projects/${projectId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!projResp.ok) throw new Error('Project not found');
      const projData = await projResp.json();
      setProject(projData);

      // 2. Fetch Project Repositories
      const reposResp = await fetch(`/api/v1/repositories/?project_id=${projectId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!reposResp.ok) throw new Error('Failed to retrieve repository list');
      const reposData = await reposResp.json();
      setRepositories(reposData);

      // 3. Fetch snapshots for each repository
      const snapshotMap: Record<string, Snapshot[]> = {};
      for (const repo of reposData) {
        const snapResp = await fetch(`/api/v1/repositories/${repo.id}/snapshots`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (snapResp.ok) {
          const snapData = await snapResp.json();
          snapshotMap[repo.id] = snapData;
        }
      }
      setSnapshots(snapshotMap);
    } catch (err: any) {
      setError(err.message || 'Failed to query workspace');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token && projectId) {
      fetchProjectData();
      
      // Start background status polling loop
      pollIntervalRef.current = setInterval(() => {
        pollSnapshotStatuses();
      }, 5000);
    }

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [token, projectId]);

  const pollSnapshotStatuses = async () => {
    if (repositories.length === 0) return;
    try {
      const snapshotMap: Record<string, Snapshot[]> = { ...snapshots };
      let changed = false;

      for (const repo of repositories) {
        const snapResp = await fetch(`/api/v1/repositories/${repo.id}/snapshots`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (snapResp.ok) {
          const snapData = await snapResp.json();
          // Check if status changed
          const prevStatus = snapshots[repo.id]?.[0]?.status;
          const currentStatus = snapData[0]?.status;
          if (prevStatus !== currentStatus) {
            changed = true;
          }
          snapshotMap[repo.id] = snapData;
        }
      }

      if (changed) {
        setSnapshots(snapshotMap);
      }
    } catch (err) {
      console.error("Status polling failed:", err);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!repoName.trim()) {
      setFormError("Repository Name is required.");
      return;
    }

    setSubmitting(true);
    try {
      if (uploadMode === 'zip') {
        if (!selectedFile) {
          setFormError("Please select a target repository ZIP archive file.");
          setSubmitting(false);
          return;
        }

        const formData = new FormData();
        formData.append('project_id', projectId || '');
        formData.append('name', repoName);
        if (branch) formData.append('branch', branch);
        formData.append('file', selectedFile);

        const response = await fetch('/api/v1/repositories/upload', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.detail || 'Upload process failed');
        }
      } else {
        if (!gitUrl.trim()) {
          setFormError("Git URL is required.");
          setSubmitting(false);
          return;
        }

        const formData = new FormData();
        formData.append('project_id', projectId || '');
        formData.append('name', repoName);
        formData.append('git_url', gitUrl);
        if (branch) formData.append('branch', branch);

        const response = await fetch('/api/v1/repositories/git', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.detail || 'Git import failed');
        }
      }

      // Reset forms
      setRepoName('');
      setGitUrl('');
      setBranch('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      
      await fetchProjectData();
    } catch (err: any) {
      setFormError(err.message || 'Action failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRepository = async (repoId: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this repository and all of its snapshot metrics?")) {
      return;
    }
    try {
      const response = await fetch(`/api/v1/repositories/${repoId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) {
        throw new Error('Deletion failed.');
      }
      await fetchProjectData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-success/10 text-success border border-success/20';
      case 'FAILED':
        return 'bg-danger/10 text-danger border border-danger/20';
      case 'PENDING':
      case 'UPLOADING':
        return 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20';
      default:
        return 'bg-primary/10 text-primary border border-primary/20 animate-pulse';
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Back to Hub Header */}
      <div className="flex items-center gap-3">
        <Link to="/dashboard" className="p-2 rounded-lg bg-surface border border-border hover:bg-border/60 text-textSecondary hover:text-textPrimary transition">
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h2 className="text-3xl font-extrabold text-textPrimary tracking-tight flex items-center gap-2">
            {project?.name || "Workspace Console"}
          </h2>
          <p className="text-textSecondary text-sm mt-1">{project?.description || "Manage repositories within this project."}</p>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center p-24 border border-border/60 bg-surface/20 rounded-xl">
          <div className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-textSecondary text-xs">Querying project workspace details...</p>
        </div>
      ) : error ? (
        <div className="p-5 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 text-sm flex items-center gap-3">
          <AlertCircle className="shrink-0" />
          <span>{error}</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Form Panel */}
          <div className="lg:col-span-1 p-6 rounded-xl bg-surface border border-border shadow-xl space-y-5">
            <h3 className="text-lg font-bold text-textPrimary flex items-center gap-2">
              <Plus size={18} className="text-primary" />
              Add Repository
            </h3>

            {/* Mode Selector Tabs */}
            <div className="flex bg-background p-1 rounded-lg border border-border/80">
              <button
                onClick={() => { setUploadMode('zip'); setFormError(null); }}
                className={`flex-1 py-1.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                  uploadMode === 'zip' ? 'bg-surface text-textPrimary shadow' : 'text-textSecondary hover:text-textPrimary'
                }`}
              >
                <Upload size={13} />
                Upload ZIP
              </button>
              <button
                onClick={() => { setUploadMode('git'); setFormError(null); }}
                className={`flex-1 py-1.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                  uploadMode === 'git' ? 'bg-surface text-textPrimary shadow' : 'text-textSecondary hover:text-textPrimary'
                }`}
              >
                <GitBranch size={13} />
                Import Git
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                <AlertCircle size={14} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleImport} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-textSecondary uppercase tracking-wider mb-1.5">
                  Repository Name
                </label>
                <input
                  type="text"
                  value={repoName}
                  onChange={(e) => setRepoName(e.target.value)}
                  placeholder="e.g. core-engine"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-textPrimary focus:outline-none focus:border-primary transition"
                />
              </div>

              {uploadMode === 'zip' ? (
                <div>
                  <label className="block text-xs font-bold text-textSecondary uppercase tracking-wider mb-1.5">
                    Zip File Payload
                  </label>
                  <input
                    type="file"
                    accept=".zip"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="w-full text-xs text-textSecondary file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-border/60 file:text-textPrimary hover:file:bg-border file:cursor-pointer"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-textSecondary uppercase tracking-wider mb-1.5">
                    Git Repository URL
                  </label>
                  <input
                    type="text"
                    value={gitUrl}
                    onChange={(e) => setGitUrl(e.target.value)}
                    placeholder="https://github.com/org/repo.git"
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-textPrimary focus:outline-none focus:border-primary transition"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-textSecondary uppercase tracking-wider mb-1.5">
                  Target Branch <span className="text-[10px] text-textSecondary/60">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="e.g. main"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-textPrimary focus:outline-none focus:border-primary transition"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 bg-primary hover:bg-primaryHover text-white text-sm font-semibold rounded-lg shadow-lg shadow-primary/10 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Plus size={16} />
                    Add Repository
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Repositories List */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-textPrimary">Project Repositories</h3>
              <button 
                onClick={fetchProjectData}
                className="p-2 rounded-lg bg-surface border border-border hover:bg-border/60 text-textSecondary hover:text-textPrimary transition"
                title="Refresh Repositories Status"
              >
                <RefreshCw size={14} />
              </button>
            </div>

            {repositories.length === 0 ? (
              <div className="text-center p-12 border border-dashed border-border rounded-xl bg-surface/20 space-y-2">
                <FolderGit size={36} className="mx-auto text-textSecondary" />
                <p className="text-sm text-textSecondary font-medium">No repositories inside project workspace</p>
                <p className="text-xs text-textSecondary/70">Upload a codebase ZIP archive or clone a remote Git repo to trigger analysis.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {repositories.map((repo) => {
                  const latestSnap = snapshots[repo.id]?.[0];
                  const status = latestSnap?.status || 'PENDING';

                  return (
                    <div key={repo.id} className="p-6 rounded-xl bg-surface border border-border shadow flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="space-y-2.5 min-w-0 max-w-sm">
                        <div className="flex items-center gap-3">
                          <h4 className="font-bold text-textPrimary text-base truncate">{repo.name}</h4>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${getStatusBadgeClass(status)}`}>
                            {status}
                          </span>
                        </div>
                        {repo.url ? (
                          <p className="text-xs text-primary truncate underline">{repo.url}</p>
                        ) : (
                          <p className="text-xs text-textSecondary/60">ZIP File Upload</p>
                        )}
                        <p className="text-[10px] text-textSecondary/80 flex items-center gap-1">
                          <Calendar size={12} />
                          Added {new Date(repo.created_at).toLocaleString()}
                        </p>
                      </div>

                      {/* Action Shortcuts */}
                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        {status === 'COMPLETED' ? (
                          <>
                            <button
                              onClick={() => navigate(`/repositories/${repo.id}/search`)}
                              className="py-1.5 px-3 rounded bg-border hover:bg-border/80 text-textPrimary text-xs font-semibold flex items-center gap-1.5 transition"
                            >
                              <Search size={13} />
                              Search
                            </button>
                            <button
                              onClick={() => navigate(`/repositories/${repo.id}/graph`)}
                              className="py-1.5 px-3 rounded bg-border hover:bg-border/80 text-textPrimary text-xs font-semibold flex items-center gap-1.5 transition"
                            >
                              <Network size={13} />
                              Graph
                            </button>
                            <button
                              onClick={() => navigate(`/repositories/${repo.id}/chat`)}
                              className="py-1.5 px-3 rounded bg-border hover:bg-border/80 text-textPrimary text-xs font-semibold flex items-center gap-1.5 transition"
                            >
                              <Bot size={13} />
                              AI Chat
                            </button>
                            <button
                              onClick={() => navigate(`/repositories/${repo.id}/health`)}
                              className="py-1.5 px-3 rounded bg-border hover:bg-border/80 text-textPrimary text-xs font-semibold flex items-center gap-1.5 transition"
                            >
                              <Activity size={13} />
                              Health
                            </button>
                          </>
                        ) : status === 'FAILED' ? (
                          <div className="text-xs text-danger/80 flex items-center gap-1 px-3 py-1.5 rounded bg-danger/10 border border-danger/20">
                            <AlertCircle size={13} />
                            Ingestion Failed
                          </div>
                        ) : (
                          <div className="text-xs text-textSecondary/80 flex items-center gap-2 px-3 py-1.5 rounded bg-border/40 border border-border">
                            <div className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                            Analyzing payload...
                          </div>
                        )}

                        <button
                          onClick={() => handleDeleteRepository(repo.id)}
                          className="p-2 rounded text-red-400 hover:bg-red-500/10 hover:text-red-300 transition"
                          title="Delete Repository"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
