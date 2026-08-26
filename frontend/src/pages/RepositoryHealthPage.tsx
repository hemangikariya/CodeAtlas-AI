import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Activity, ShieldAlert, Cpu, BarChart2, CornerDownRight, 
  ArrowLeft, RefreshCw, AlertCircle, TrendingUp 
} from 'lucide-react';

interface Prediction {
  prediction: number;
  confidence: number;
  top_features: string[];
  prediction_type: string;
  model_version: string;
}

export const RepositoryHealthPage: React.FC = () => {
  const { repositoryId } = useParams<{ repositoryId: string }>();
  const { token } = useAuth();

  const [snapshotId, setSnapshotId] = useState<string | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(true);
  
  // Prediction states
  const [maintainability, setMaintainability] = useState<Prediction | null>(null);
  const [bugRisk, setBugRisk] = useState<Prediction | null>(null);
  const [complexity, setComplexity] = useState<Prediction | null>(null);
  const [healthScore, setHealthScore] = useState<Prediction | null>(null);
  const [features, setFeatures] = useState<Record<string, any> | null>(null);

  const [loadingPredictions, setLoadingPredictions] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resolveSnapshot = async () => {
    setLoadingWorkspace(true);
    setError(null);
    try {
      const snapResp = await fetch(`/api/v1/repositories/${repositoryId}/snapshots`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!snapResp.ok) throw new Error('Failed to load snapshots list');
      const snapData = await snapResp.json();
      const completed = snapData.filter((s: any) => s.status === 'COMPLETED');
      if (completed.length === 0) {
        throw new Error('Repository has no completed indexing snapshots.');
      }
      setSnapshotId(completed[0].id);
    } catch (err: any) {
      setError(err.message || 'Snapshot query failed');
    } finally {
      setLoadingWorkspace(false);
    }
  };

  const fetchMLPredictions = async () => {
    if (!snapshotId) return;
    setLoadingPredictions(true);
    setError(null);

    const payload = {
      repository_id: repositoryId,
      snapshot_id: snapshotId
    };

    try {
      // Execute all ML predictions in parallel
      const [maintResp, bugResp, compResp, healthResp, featResp] = await Promise.all([
        fetch('/api/v1/ml/maintainability', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify(payload)
        }),
        fetch('/api/v1/ml/bug-risk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify(payload)
        }),
        fetch('/api/v1/ml/complexity', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify(payload)
        }),
        fetch('/api/v1/ml/repository-health', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify(payload)
        }),
        fetch(`/api/v1/ml/features?snapshot_id=${snapshotId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (maintResp.ok) setMaintainability(await maintResp.json());
      if (bugResp.ok) setBugRisk(await bugResp.json());
      if (compResp.ok) setComplexity(await compResp.json());
      if (healthResp.ok) setHealthScore(await healthResp.json());
      if (featResp.ok) setFeatures(await featResp.json());
    } catch (err: any) {
      setError(err.message || 'Verification of predictions failed');
    } finally {
      setLoadingPredictions(false);
    }
  };

  useEffect(() => {
    if (token && repositoryId) {
      resolveSnapshot();
    }
  }, [token, repositoryId]);

  useEffect(() => {
    if (snapshotId) {
      fetchMLPredictions();
    }
  }, [snapshotId]);

  const getMetricColor = (val: number) => {
    if (val >= 80) return 'text-success border-success/30 bg-success/5';
    if (val >= 50) return 'text-yellow-400 border-yellow-500/30 bg-yellow-500/5';
    return 'text-danger border-danger/30 bg-danger/5';
  };

  const getMetricProgressColor = (val: number) => {
    if (val >= 80) return 'bg-success';
    if (val >= 50) return 'bg-yellow-500';
    return 'bg-danger';
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link 
            to="/dashboard" 
            className="p-2 rounded-lg bg-surface border border-border hover:bg-border/60 text-textSecondary hover:text-textPrimary transition"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h2 className="text-3xl font-extrabold text-textPrimary tracking-tight">Repository Health Analytics</h2>
            <p className="text-textSecondary text-sm mt-1">Estimations and AST feature extractions driven by local machine learning predictors.</p>
          </div>
        </div>

        <button 
          onClick={fetchMLPredictions}
          disabled={loadingPredictions || !snapshotId}
          className="p-2 rounded-lg bg-surface border border-border hover:bg-border/60 text-textSecondary hover:text-textPrimary transition flex items-center gap-1.5 self-start text-xs font-semibold disabled:opacity-50"
        >
          <RefreshCw size={12} />
          Recalculate Quality
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-lg border border-red-500/20 bg-red-500/10 text-red-400 text-sm flex items-center gap-3">
          <AlertCircle className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loadingWorkspace || loadingPredictions ? (
        <div className="flex flex-col items-center justify-center p-24 border border-border/60 bg-surface/20 rounded-xl space-y-3">
          <div className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-textSecondary text-xs">Executing local ML estimators models...</p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Top Prediction Dials / Progress Bars */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            {/* Maintainability Index */}
            <div className={`p-6 rounded-xl border shadow flex flex-col justify-between h-44 ${maintainability ? getMetricColor(maintainability.prediction) : 'border-border bg-surface'}`}>
              <div>
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-textSecondary">
                  <span>Maintainability Index</span>
                  <Cpu size={14} className="text-primary" />
                </div>
                <span className="text-4xl font-extrabold block mt-2">
                  {maintainability ? `${maintainability.prediction.toFixed(1)}%` : "N/A"}
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="w-full h-1.5 bg-background rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full ${maintainability ? getMetricProgressColor(maintainability.prediction) : 'bg-border'}`}
                    style={{ width: `${maintainability?.prediction || 0}%` }}
                  ></div>
                </div>
                <p className="text-[9px] text-textSecondary truncate">Confidence: {maintainability ? `${(maintainability.confidence * 100).toFixed(0)}%` : "0%"}</p>
              </div>
            </div>

            {/* Complexity Score */}
            <div className={`p-6 rounded-xl border shadow flex flex-col justify-between h-44 ${complexity ? getMetricColor(100 - complexity.prediction) : 'border-border bg-surface'}`}>
              <div>
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-textSecondary">
                  <span>Complexity Index</span>
                  <BarChart2 size={14} className="text-primary" />
                </div>
                <span className="text-4xl font-extrabold block mt-2">
                  {complexity ? `${complexity.prediction.toFixed(1)}/100` : "N/A"}
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="w-full h-1.5 bg-background rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full ${complexity ? getMetricProgressColor(100 - complexity.prediction) : 'bg-border'}`}
                    style={{ width: `${complexity?.prediction || 0}%` }}
                  ></div>
                </div>
                <p className="text-[9px] text-textSecondary truncate">Confidence: {complexity ? `${(complexity.confidence * 100).toFixed(0)}%` : "0%"}</p>
              </div>
            </div>

            {/* Repository Health */}
            <div className={`p-6 rounded-xl border shadow flex flex-col justify-between h-44 ${healthScore ? getMetricColor(healthScore.prediction) : 'border-border bg-surface'}`}>
              <div>
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-textSecondary">
                  <span>Aggregate Health</span>
                  <Activity size={14} className="text-primary" />
                </div>
                <span className="text-4xl font-extrabold block mt-2">
                  {healthScore ? `${healthScore.prediction.toFixed(1)}%` : "N/A"}
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="w-full h-1.5 bg-background rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full ${healthScore ? getMetricProgressColor(healthScore.prediction) : 'bg-border'}`}
                    style={{ width: `${healthScore?.prediction || 0}%` }}
                  ></div>
                </div>
                <p className="text-[9px] text-textSecondary truncate">Confidence: {healthScore ? `${(healthScore.confidence * 100).toFixed(0)}%` : "0%"}</p>
              </div>
            </div>

            {/* Bug Risk */}
            <div className={`p-6 rounded-xl border shadow flex flex-col justify-between h-44 ${bugRisk ? (bugRisk.prediction === 0 ? 'text-success border-success/30 bg-success/5' : 'text-danger border-danger/30 bg-danger/5') : 'border-border bg-surface'}`}>
              <div>
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-textSecondary">
                  <span>Bug Risk Level</span>
                  <ShieldAlert size={14} className="text-primary" />
                </div>
                <span className="text-3xl font-extrabold block mt-3">
                  {bugRisk ? (bugRisk.prediction === 0 ? "LOW RISK" : "HIGH RISK") : "N/A"}
                </span>
              </div>
              <div className="space-y-1">
                <p className="text-[9px] text-textSecondary block">Model version: {bugRisk?.model_version || "1.0"}</p>
                <p className="text-[9px] text-textSecondary">Classification baseline accuracy: {bugRisk ? `${(bugRisk.confidence * 100).toFixed(0)}%` : "0%"}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Explanations block */}
            <div className="lg:col-span-1 p-6 rounded-xl bg-surface border border-border shadow space-y-6">
              <h3 className="text-sm font-bold text-textSecondary uppercase tracking-wider border-b border-border/40 pb-2 flex items-center gap-1.5">
                <TrendingUp size={16} className="text-primary" />
                Feature Explanations
              </h3>

              <div className="space-y-5">
                <div>
                  <span className="text-[10px] font-bold text-textSecondary uppercase block mb-2">Maintainability factors</span>
                  <div className="space-y-2">
                    {maintainability?.top_features.map((feat, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs text-textPrimary">
                        <CornerDownRight size={13} className="text-primary shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-textSecondary uppercase block mb-2">Bug Risk Drivers</span>
                  <div className="space-y-2">
                    {bugRisk?.top_features.map((feat, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs text-textPrimary">
                        <CornerDownRight size={13} className="text-primary shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Calculated Feature Vector Values */}
            <div className="lg:col-span-2 p-6 rounded-xl bg-surface border border-border shadow space-y-4">
              <h3 className="text-sm font-bold text-textSecondary uppercase tracking-wider border-b border-border/40 pb-2">
                AST Feature Vector Details
              </h3>

              {features ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[300px] overflow-y-auto pr-2 scrollbar-hide">
                  {Object.entries(features).map(([key, val]) => (
                    <div key={key} className="p-3 bg-background/50 rounded-lg border border-border/60 flex items-center justify-between">
                      <span className="text-xs text-textSecondary font-semibold truncate pr-3">{key}</span>
                      <span className="text-xs text-textPrimary font-bold">{typeof val === 'number' ? val.toFixed(2).replace(/\.00$/, '') : JSON.stringify(val)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center p-12 text-textSecondary">
                  No features resolved for this completed snapshot.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
