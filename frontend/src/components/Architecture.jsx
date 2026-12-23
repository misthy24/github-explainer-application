import React, { useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  MarkerType,
  useNodesState,
  useEdgesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Network, FileCode2, Info, Layers } from 'lucide-react';

const LAYER_STYLES = {
  entry: {
    border: 'border-emerald-500/60',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    glow: 'shadow-emerald-950/40',
  },
  ui: {
    border: 'border-cyan-500/60',
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    glow: 'shadow-cyan-950/40',
  },
  routing: {
    border: 'border-blue-500/60',
    badge: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    glow: 'shadow-blue-950/40',
  },
  middleware: {
    border: 'border-purple-500/60',
    badge: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    glow: 'shadow-purple-950/40',
  },
  core: {
    border: 'border-indigo-500/60',
    badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    glow: 'shadow-indigo-950/40',
  },
  data: {
    border: 'border-amber-500/60',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    glow: 'shadow-amber-950/40',
  },
  config: {
    border: 'border-slate-500/60',
    badge: 'bg-slate-700/60 text-slate-300 border-slate-600',
    glow: 'shadow-slate-950/40',
  },
  external: {
    border: 'border-rose-500/60',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    glow: 'shadow-rose-950/40',
  },
};

function ArchNode({ data, selected }) {
  const style = LAYER_STYLES[data.layer?.toLowerCase()] || LAYER_STYLES.core;

  return (
    <div
      className={`w-[240px] rounded-xl border bg-slate-900/95 p-3.5 shadow-xl transition ${
        style.border
      } ${style.glow} ${selected ? 'ring-2 ring-indigo-400' : ''}`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2.5 !w-2.5 !border-slate-900 !bg-indigo-400"
      />

      <div className="flex items-center justify-between gap-2">
        <span
          className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${style.badge}`}
        >
          {data.layer || 'module'}
        </span>
      </div>

      <h3 className="mt-2 text-sm font-semibold text-white">{data.label}</h3>
      {data.description && (
        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
          {data.description}
        </p>
      )}

      {data.filePaths?.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1">
          {data.filePaths.slice(0, 2).map((fp) => (
            <span
              key={fp}
              className="max-w-full truncate rounded bg-slate-950 px-1.5 py-0.5 font-mono text-[10px] text-indigo-300"
            >
              {fp}
            </span>
          ))}
        </div>
      )}

      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2.5 !w-2.5 !border-slate-900 !bg-purple-400"
      />
    </div>
  );
}

const nodeTypes = { archNode: ArchNode };

function computeLayout(rawNodes = [], rawEdges = []) {
  if (!rawNodes.length) return { nodes: [], edges: [] };

  const inDegree = new Map();
  const adj = new Map();
  for (const n of rawNodes) {
    inDegree.set(n.id, 0);
    adj.set(n.id, []);
  }

  for (const e of rawEdges) {
    if (adj.has(e.source) && inDegree.has(e.target) && e.source !== e.target) {
      adj.get(e.source).push(e.target);
      inDegree.set(e.target, inDegree.get(e.target) + 1);
    }
  }

  const levelMap = new Map();
  const queue = [];
  for (const n of rawNodes) {
    if ((inDegree.get(n.id) || 0) === 0) {
      levelMap.set(n.id, 0);
      queue.push(n.id);
    }
  }

  if (queue.length === 0 && rawNodes.length > 0) {
    levelMap.set(rawNodes[0].id, 0);
    queue.push(rawNodes[0].id);
  }

  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    const currLevel = levelMap.get(curr) ?? 0;
    for (const next of adj.get(curr) || []) {
      if (!levelMap.has(next)) {
        levelMap.set(next, currLevel + 1);
        queue.push(next);
      }
    }
  }

  // Assign fallback level for disconnected or cyclic nodes
  let maxLevel = 0;
  for (const lvl of levelMap.values()) {
    if (lvl > maxLevel) maxLevel = lvl;
  }
  for (const n of rawNodes) {
    if (!levelMap.has(n.id)) {
      maxLevel += 1;
      levelMap.set(n.id, Math.min(maxLevel, 4));
    }
  }

  const rows = new Map();
  for (const n of rawNodes) {
    const lvl = levelMap.get(n.id) ?? 0;
    if (!rows.has(lvl)) rows.set(lvl, []);
    rows.get(lvl).push(n);
  }

  const xSpacing = 290;
  const ySpacing = 195;
  const positionedNodes = [];

  for (const [lvl, rowNodes] of rows.entries()) {
    const rowWidth = (rowNodes.length - 1) * xSpacing;
    rowNodes.forEach((n, idx) => {
      positionedNodes.push({
        id: n.id,
        type: 'archNode',
        position: {
          x: idx * xSpacing - rowWidth / 2 + 380,
          y: lvl * ySpacing + 40,
        },
        data: {
          label: n.label,
          layer: n.layer,
          filePaths: n.filePaths || [],
          description: n.description || '',
        },
      });
    });
  }

  const validIds = new Set(rawNodes.map((n) => n.id));
  const positionedEdges = rawEdges
    .filter((e) => validIds.has(e.source) && validIds.has(e.target))
    .map((e, idx) => ({
      id: e.id || `edge-${idx}`,
      source: e.source,
      target: e.target,
      label: e.label || '',
      animated: true,
      type: 'smoothstep',
      style: { stroke: '#6366f1', strokeWidth: 2 },
      labelStyle: { fill: '#cbd5e1', fontSize: 11, fontWeight: 500 },
      labelBgStyle: { fill: '#0f172a', fillOpacity: 0.9 },
      labelBgPadding: [6, 3],
      labelBgBorderRadius: 6,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: '#818cf8',
      },
    }));

  return { nodes: positionedNodes, edges: positionedEdges };
}

export default function Architecture({ architecture, onSelectFile }) {
  const rawNodes = architecture?.nodes || [];
  const rawEdges = architecture?.edges || [];

  const initialGraph = useMemo(
    () => computeLayout(rawNodes, rawEdges),
    [rawNodes, rawEdges]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialGraph.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialGraph.edges);
  const [selectedNode, setSelectedNode] = useState(null);

  useEffect(() => {
    setNodes(initialGraph.nodes);
    setEdges(initialGraph.edges);
    setSelectedNode(initialGraph.nodes[0]?.data ? { id: initialGraph.nodes[0].id, ...initialGraph.nodes[0].data } : null);
  }, [initialGraph, setNodes, setEdges]);

  return (
    <div className="space-y-5">
      {/* Architecture Summary Header */}
      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Network className="h-5 w-5 text-indigo-400" />
            <h2 className="text-lg font-semibold text-white">
              AI-Generated Architecture Map
            </h2>
          </div>
          {architecture?.pattern && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
              <Layers className="h-3.5 w-3.5" />
              Pattern: {architecture.pattern}
            </span>
          )}
        </div>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
          {architecture?.summary ||
            'Architecture components derived from the repository modules and relationships.'}
        </p>
      </div>

      {/* Interactive React Flow Canvas + Inspector */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="h-[540px] overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 lg:col-span-8 xl:col-span-9">
          {nodes.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center p-8 text-center">
              <Network className="h-10 w-10 text-slate-600" />
              <p className="mt-3 text-sm text-slate-400">
                No architecture graph nodes were returned for this repository.
              </p>
            </div>
          ) : (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              nodeTypes={nodeTypes}
              onNodeClick={(_event, node) =>
                setSelectedNode({ id: node.id, ...node.data })
              }
              fitView
              fitViewOptions={{ padding: 0.25 }}
              minZoom={0.4}
              maxZoom={1.6}
            >
              <Background color="#1e293b" gap={20} size={1} />
              <Controls />
              <MiniMap
                nodeColor="#4f46e5"
                maskColor="rgba(7, 11, 20, 0.75)"
              />
            </ReactFlow>
          )}
        </div>

        {/* Selected Component Inspector */}
        <aside className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-5 lg:col-span-4 xl:col-span-3">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Info className="h-4 w-4 text-indigo-400" />
            <h3 className="text-sm font-semibold text-white">Component Inspector</h3>
          </div>

          {selectedNode ? (
            <div className="mt-4 space-y-4">
              <div>
                <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                  {selectedNode.layer || 'module'}
                </span>
                <h4 className="mt-2 text-base font-bold text-white">
                  {selectedNode.label}
                </h4>
              </div>

              <p className="text-xs leading-relaxed text-slate-300">
                {selectedNode.description}
              </p>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Associated Files
                </p>
                {selectedNode.filePaths?.length > 0 ? (
                  <div className="mt-2 space-y-1.5">
                    {selectedNode.filePaths.map((fp) => (
                      <button
                        key={fp}
                        type="button"
                        onClick={() => onSelectFile(fp)}
                        className="flex w-full items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-left font-mono text-xs text-indigo-300 transition hover:border-indigo-500/50 hover:bg-slate-900"
                      >
                        <FileCode2 className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                        <span className="truncate">{fp}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">No specific file paths mapped.</p>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-4 text-xs text-slate-400">
              Click any node in the diagram to inspect its responsibilities and open its source files.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
