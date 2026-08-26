import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Network, ArrowLeft, RefreshCw, AlertCircle, Info, ZoomIn, ZoomOut 
} from 'lucide-react';

interface Node {
  id: string;
  name: string;
  type: string;
  properties: Record<string, any>;
  entity_id: string | null;
  // Layout coordinates
  x?: number;
  y?: number;
}

interface Edge {
  id: string;
  source_node_id: string;
  target_node_id: string;
  type: string;
  properties: Record<string, any>;
}

interface GraphStats {
  total_nodes: number;
  total_edges: number;
  average_degree: number;
  connected_components: number;
}

export const KnowledgeGraphPage: React.FC = () => {
  const { repositoryId } = useParams<{ repositoryId: string }>();
  const { token } = useAuth();

  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [stats, setStats] = useState<GraphStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Selected node tracking
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [selectedNodeDetails, setSelectedNodeDetails] = useState<any | null>(null);
  const [loadingNodeDetails, setLoadingNodeDetails] = useState(false);

  // SVG Pan & Zoom states
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  // Node Drag tracking
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);

  const fetchGraphData = async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch Stats
      const statsResp = await fetch(`/api/v1/repositories/${repositoryId}/graph/statistics`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (statsResp.ok) {
        const statsData = await statsResp.json();
        setStats(statsData);
      }

      // 2. Fetch Graph Nodes & Edges
      const graphResp = await fetch(`/api/v1/repositories/${repositoryId}/graph`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!graphResp.ok) {
        throw new Error('Failed to retrieve graph model mappings');
      }
      const graphData = await graphResp.json();
      
      // Initialize layout positions
      const width = 800;
      const height = 500;
      const initialNodes = graphData.nodes.map((n: any, idx: number) => {
        // Place nodes in a circle by default to start layout nicely
        const angle = (idx / graphData.nodes.length) * 2 * Math.PI;
        const radius = 150 + Math.random() * 50;
        return {
          ...n,
          x: width / 2 + radius * Math.cos(angle),
          y: height / 2 + radius * Math.sin(angle)
        };
      });

      // Run a simple Force-Directed Layout algorithm in memory
      runForceDirectedLayout(initialNodes, graphData.edges, width, height);

      setNodes(initialNodes);
      setEdges(graphData.edges);
    } catch (err: any) {
      setError(err.message || 'Failed to query graph details');
    } finally {
      setLoading(false);
    }
  };

  const runForceDirectedLayout = (layoutNodes: Node[], layoutEdges: Edge[], width: number, height: number) => {
    const iterations = 50;
    const k = Math.sqrt((width * height) / layoutNodes.length) * 0.7; // Ideal distance

    // Run simple force iterations
    for (let iter = 0; iter < iterations; iter++) {
      // 1. Calculate repulsion forces between all node pairs
      for (let i = 0; i < layoutNodes.length; i++) {
        const nodeA = layoutNodes[i];
        if (nodeA.x === undefined || nodeA.y === undefined) continue;

        let forceX = 0;
        let forceY = 0;

        for (let j = 0; j < layoutNodes.length; j++) {
          if (i === j) continue;
          const nodeB = layoutNodes[j];
          if (nodeB.x === undefined || nodeB.y === undefined) continue;

          const dx = nodeA.x - nodeB.x;
          const dy = nodeA.y - nodeB.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;

          // Repulsion force
          const repForce = (k * k) / dist;
          forceX += (dx / dist) * repForce;
          forceY += (dy / dist) * repForce;
        }

        // Apply temporary displacements
        nodeA.x += forceX * 0.1;
        nodeA.y += forceY * 0.1;
      }

      // 2. Calculate attraction forces along edges
      for (const edge of layoutEdges) {
        const source = layoutNodes.find(n => n.id === edge.source_node_id);
        const target = layoutNodes.find(n => n.id === edge.target_node_id);

        if (!source || !target || source.x === undefined || source.y === undefined || target.x === undefined || target.y === undefined) continue;

        const dx = target.x - source.x;
        const dy = target.y - source.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;

        // Attraction force
        const attForce = (dist * dist) / k;
        const forceX = (dx / dist) * attForce;
        const forceY = (dy / dist) * attForce;

        source.x += forceX * 0.05;
        source.y += forceY * 0.05;
        target.x -= forceX * 0.05;
        target.y -= forceY * 0.05;
      }

      // 3. Gravity and boundary constraints
      for (const node of layoutNodes) {
        if (node.x === undefined || node.y === undefined) continue;
        // Gravity towards center
        node.x += (width / 2 - node.x) * 0.02;
        node.y += (height / 2 - node.y) * 0.02;

        // Constrain to borders
        node.x = Math.max(30, Math.min(width - 30, node.x));
        node.y = Math.max(30, Math.min(height - 30, node.y));
      }
    }
  };

  useEffect(() => {
    if (token && repositoryId) {
      fetchGraphData();
    }
  }, [token, repositoryId]);

  const handleNodeClick = async (node: Node) => {
    setSelectedNode(node);
    setLoadingNodeDetails(true);
    setSelectedNodeDetails(null);
    try {
      const detailsUrl = `/api/v1/repositories/${repositoryId}/graph/node/${node.id}`;
      const response = await fetch(detailsUrl, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const detailsData = await response.json();
        setSelectedNodeDetails(detailsData);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingNodeDetails(false);
    }
  };

  // Canvas Drag Handlers (Pan)
  const handleCanvasMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    // If clicking on node or link, ignore
    if (draggedNodeId) return;
    setIsDraggingCanvas(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (isDraggingCanvas) {
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    } else if (draggedNodeId) {
      // Update dragged node position
      const bounds = e.currentTarget.getBoundingClientRect();
      const clientX = e.clientX - bounds.left;
      const clientY = e.clientY - bounds.top;

      // Unproject mouse coordinates considering pan and zoom
      const nodeX = (clientX - pan.x) / zoom;
      const nodeY = (clientY - pan.y) / zoom;

      setNodes(prev => prev.map(n => {
        if (n.id === draggedNodeId) {
          return { ...n, x: nodeX, y: nodeY };
        }
        return n;
      }));
    }
  };

  const handleCanvasMouseUp = () => {
    setIsDraggingCanvas(false);
    setDraggedNodeId(null);
  };

  const getNodeColor = (type: string) => {
    switch (type.toUpperCase()) {
      case 'FILE':
        return '#3b82f6'; // Blue
      case 'CLASS':
        return '#a855f7'; // Purple
      case 'FUNCTION':
        return '#10b981'; // Green
      default:
        return '#f59e0b'; // Amber
    }
  };

  return (
    <div className="space-y-8 animate-fade-in flex flex-col h-[calc(100vh-10rem)]">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link 
            to="/dashboard" 
            className="p-2 rounded-lg bg-surface border border-border hover:bg-border/60 text-textSecondary hover:text-textPrimary transition"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h2 className="text-3xl font-extrabold text-textPrimary tracking-tight">AST Knowledge Graph</h2>
            <p className="text-textSecondary text-sm mt-1">Interactive code hierarchy mappings and class connections.</p>
          </div>
        </div>

        <button 
          onClick={fetchGraphData}
          className="p-2 rounded-lg bg-surface border border-border hover:bg-border/60 text-textSecondary hover:text-textPrimary transition flex items-center gap-1.5 self-start text-xs font-semibold"
        >
          <RefreshCw size={12} />
          Reload Graph
        </button>
      </div>

      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center border border-border/60 bg-surface/20 rounded-xl">
          <div className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-textSecondary text-xs">Computing topological layout coordinates...</p>
        </div>
      ) : error ? (
        <div className="p-5 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 text-sm flex items-center gap-3">
          <AlertCircle className="shrink-0" />
          <span>{error}</span>
        </div>
      ) : (
        <div className="flex-1 grid grid-cols-1 xl:grid-cols-4 gap-8 min-h-0">
          {/* Main Visual SVG Container */}
          <div className="xl:col-span-3 border border-border rounded-xl bg-background/40 relative overflow-hidden flex flex-col min-h-[400px]">
            {/* Legend Overlay */}
            <div className="absolute top-4 left-4 bg-surface/90 border border-border/80 p-3 rounded-lg text-xs space-y-1.5 shadow z-10">
              <h4 className="font-bold text-textPrimary text-[10px] uppercase tracking-wider mb-2">Symbol Legend</h4>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: getNodeColor('FILE') }}></span>
                <span>File Module</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: getNodeColor('CLASS') }}></span>
                <span>Class / Interface</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: getNodeColor('FUNCTION') }}></span>
                <span>Function</span>
              </div>
            </div>

            {/* Scale controls */}
            <div className="absolute top-4 right-4 bg-surface/90 border border-border/80 p-1.5 rounded-lg flex items-center gap-1 shadow z-10">
              <button 
                onClick={() => setZoom(z => Math.max(0.5, z - 0.1))}
                className="p-1.5 rounded hover:bg-border text-textSecondary hover:text-textPrimary transition"
                title="Zoom Out"
              >
                <ZoomOut size={14} />
              </button>
              <button 
                onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
                className="p-1 text-[10px] font-bold px-2 rounded hover:bg-border text-textSecondary hover:text-textPrimary transition"
                title="Reset View"
              >
                Reset
              </button>
              <button 
                onClick={() => setZoom(z => Math.min(3, z + 0.1))}
                className="p-1.5 rounded hover:bg-border text-textSecondary hover:text-textPrimary transition"
                title="Zoom In"
              >
                <ZoomIn size={14} />
              </button>
            </div>

            {/* SVG Renderer */}
            <svg
              className="flex-1 w-full cursor-grab active:cursor-grabbing select-none"
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={handleCanvasMouseUp}
              onMouseLeave={handleCanvasMouseUp}
            >
              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {/* Edges */}
                {edges.map((edge) => {
                  const source = nodes.find(n => n.id === edge.source_node_id);
                  const target = nodes.find(n => n.id === edge.target_node_id);
                  
                  if (!source || !target || source.x === undefined || source.y === undefined || target.x === undefined || target.y === undefined) return null;

                  return (
                    <g key={edge.id}>
                      <line
                        x1={source.x}
                        y1={source.y}
                        x2={target.x}
                        y2={target.y}
                        stroke="#242c46"
                        strokeWidth="1.5"
                      />
                    </g>
                  );
                })}

                {/* Nodes */}
                {nodes.map((node) => {
                  if (node.x === undefined || node.y === undefined) return null;
                  const isSelected = selectedNode?.id === node.id;
                  const color = getNodeColor(node.type);

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${node.x}, ${node.y})`}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNodeClick(node);
                      }}
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        setDraggedNodeId(node.id);
                      }}
                    >
                      <circle
                        r={isSelected ? "14" : "10"}
                        fill={color}
                        stroke={isSelected ? "#f8fafc" : "#0b0f19"}
                        strokeWidth={isSelected ? "2.5" : "1.5"}
                        className="transition-all duration-150 hover:scale-125"
                      />
                      <text
                        y="-16"
                        textAnchor="middle"
                        fill={isSelected ? "#f8fafc" : "#94a3b8"}
                        className="text-[9px] font-semibold tracking-wide font-sans select-none pointer-events-none"
                      >
                        {node.name}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          {/* Right Side: Graph stats & Details */}
          <div className="xl:col-span-1 flex flex-col gap-6 overflow-y-auto">
            {/* Stats card */}
            <div className="p-5 rounded-xl bg-surface border border-border shadow space-y-4">
              <h3 className="text-sm font-bold text-textSecondary uppercase tracking-wider border-b border-border/40 pb-2">
                Graph Statistics
              </h3>
              {stats ? (
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-background/40 p-3 rounded-lg border border-border/40">
                    <span className="text-textSecondary text-[10px] block font-bold uppercase">Total Nodes</span>
                    <span className="text-textPrimary text-lg font-bold">{stats.total_nodes}</span>
                  </div>
                  <div className="bg-background/40 p-3 rounded-lg border border-border/40">
                    <span className="text-textSecondary text-[10px] block font-bold uppercase">Total Edges</span>
                    <span className="text-textPrimary text-lg font-bold">{stats.total_edges}</span>
                  </div>
                  <div className="bg-background/40 p-3 rounded-lg border border-border/40">
                    <span className="text-textSecondary text-[10px] block font-bold uppercase">Avg Degree</span>
                    <span className="text-textPrimary text-lg font-bold">{stats.average_degree.toFixed(2)}</span>
                  </div>
                  <div className="bg-background/40 p-3 rounded-lg border border-border/40">
                    <span className="text-textSecondary text-[10px] block font-bold uppercase">Components</span>
                    <span className="text-textPrimary text-lg font-bold">{stats.connected_components}</span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-textSecondary">Loading statistics...</p>
              )}
            </div>

            {/* Selected Node Details Card */}
            <div className="flex-1 p-5 rounded-xl bg-surface border border-border shadow flex flex-col justify-between min-h-[300px]">
              <div>
                <h3 className="text-sm font-bold text-textSecondary uppercase tracking-wider border-b border-border/40 pb-2 mb-4">
                  Selected Node
                </h3>

                {loadingNodeDetails ? (
                  <div className="flex flex-col items-center justify-center p-8 space-y-2">
                    <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-textSecondary text-[10px]">Fetching AST details...</p>
                  </div>
                ) : selectedNodeDetails ? (
                  <div className="space-y-4 text-xs leading-relaxed animate-fade-in">
                    <div>
                      <span className="text-textSecondary font-bold text-[10px] uppercase block mb-1">Symbol Name</span>
                      <p className="text-textPrimary font-bold text-sm bg-background/50 p-2 rounded border border-border/40 truncate">
                        {selectedNodeDetails.name}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-textSecondary font-bold text-[10px] uppercase block">Type</span>
                        <span className="text-textPrimary font-semibold">{selectedNodeDetails.type}</span>
                      </div>
                      <div>
                        <span className="text-textSecondary font-bold text-[10px] uppercase block">Entity ID</span>
                        <span className="text-textSecondary truncate block">{selectedNodeDetails.entity_id || "None"}</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-textSecondary font-bold text-[10px] uppercase block mb-1">AST Properties</span>
                      <div className="bg-background/80 p-3 rounded-lg border border-border/60 font-mono text-[10px] text-textSecondary overflow-x-auto space-y-1 scrollbar-hide max-h-48 overflow-y-auto">
                        {Object.entries(selectedNodeDetails.properties || {}).length === 0 ? (
                          <span className="text-textSecondary/50">No attributes declared</span>
                        ) : (
                          Object.entries(selectedNodeDetails.properties || {}).map(([key, val]) => (
                            <div key={key} className="flex justify-between border-b border-border/40 pb-1">
                              <span className="text-primary font-bold pr-2">{key}:</span>
                              <span className="text-textPrimary truncate max-w-xs">{JSON.stringify(val)}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center p-6 text-textSecondary/80 space-y-2">
                    <Network size={28} className="mx-auto text-textSecondary/40" />
                    <p className="text-xs font-semibold">Select a node in the graph</p>
                    <p className="text-[10px] text-textSecondary/70">Click nodes inside the visualization area to display their declaration structures.</p>
                  </div>
                )}
              </div>

              {selectedNodeDetails && (
                <div className="pt-4 border-t border-border/40 mt-4 text-[10px] text-textSecondary flex items-center gap-1.5">
                  <Info size={12} className="text-primary" />
                  <span>Interactive topological node views.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
