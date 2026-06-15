'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type NodeMouseHandler,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useTheme } from 'next-themes';
import { apiFetch, truncateAddress } from '@/lib/utils';
import type { GraphResponse, GraphNode, GraphEdge } from '@bri/shared';

const RISK_COLORS: Record<string, string> = {
  CRITICAL: '#ef4444',
  HIGH: '#f97316',
  MEDIUM: '#eab308',
  LOW: '#22c55e',
};

interface WalletNodeData extends Record<string, unknown> {
  label: string;
  address: string;
  riskCategory?: string;
  labels?: string[];
  isCenter?: boolean;
  clickable?: boolean;
}

type WalletFlowNode = Node<WalletNodeData, 'wallet'>;

function WalletNode({ data }: { data: WalletNodeData }) {
  const color = RISK_COLORS[data.riskCategory || 'LOW'] || '#6366f1';
  return (
    <div
      className={`px-3 py-2 rounded-lg border-2 text-xs font-mono bg-card shadow-lg min-w-[120px] transition-shadow ${
        data.isCenter ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : ''
      } ${data.clickable ? 'cursor-pointer hover:shadow-xl hover:scale-[1.02]' : ''}`}
      style={{ borderColor: color }}
    >
      <Handle type="target" position={Position.Top} className="!bg-primary !w-2 !h-2" />
      <Handle type="source" position={Position.Bottom} className="!bg-primary !w-2 !h-2" />
      <Handle type="target" position={Position.Left} className="!bg-primary !w-2 !h-2" />
      <Handle type="source" position={Position.Right} className="!bg-primary !w-2 !h-2" />
      <div style={{ color }} className="font-semibold">
        {data.label}
      </div>
      {data.labels && data.labels.length > 0 && (
        <div className="text-[10px] text-muted mt-1">{data.labels.join(', ')}</div>
      )}
      {data.isCenter && <div className="text-[10px] text-primary mt-1">searched wallet</div>}
      {data.clickable && !data.isCenter && (
        <div className="text-[10px] text-muted mt-1">click to open</div>
      )}
    </div>
  );
}
const nodeTypes = { wallet: WalletNode };

/** Place center wallet in the middle; 1-hop neighbors on inner ring; others on outer ring */
function layoutNodes(centerAddress: string, nodes: GraphNode[], edges: GraphEdge[]): WalletFlowNode[] {  const center = centerAddress.toLowerCase();
  const neighbors = new Set<string>();
  for (const e of edges) {
    if (e.source === center) neighbors.add(e.target);
    if (e.target === center) neighbors.add(e.source);
  }

  const cx = 400;
  const cy = 280;
  const innerR = 180;
  const outerR = 320;

  const inner = nodes.filter((n) => neighbors.has(n.address));
  const outer = nodes.filter((n) => n.address !== center && !neighbors.has(n.address));

  const positioned: WalletFlowNode[] = [];

  const nodeData = (n: GraphNode, isCenter: boolean): WalletNodeData => ({
    label: `${n.address.slice(0, 6)}...${n.address.slice(-4)}`,
    address: n.address,
    riskCategory: n.riskCategory,
    labels: n.labels,
    isCenter,
    clickable: !isCenter && !!n.hasProfile,
  });

  const centerNode = nodes.find((n) => n.address === center);
  if (centerNode) {
    positioned.push({
      id: centerNode.id,
      type: 'wallet',
      position: { x: cx - 60, y: cy - 30 },
      data: nodeData(centerNode, true),
    });
  }

  inner.forEach((n, i) => {
    const angle = (2 * Math.PI * i) / Math.max(inner.length, 1) - Math.PI / 2;
    positioned.push({
      id: n.id,
      type: 'wallet',
      position: { x: cx + innerR * Math.cos(angle) - 60, y: cy + innerR * Math.sin(angle) - 30 },
      data: nodeData(n, false),
    });
  });

  outer.forEach((n, i) => {
    const angle = (2 * Math.PI * i) / Math.max(outer.length, 1);
    positioned.push({
      id: n.id,
      type: 'wallet',
      position: { x: cx + outerR * Math.cos(angle) - 60, y: cy + outerR * Math.sin(angle) - 30 },
      data: nodeData(n, false),
    });
  });

  return positioned;
}

/** Collapse multiple txs between same pair into one edge with count */
function dedupeEdges(edges: GraphEdge[]): Edge[] {
  const map = new Map<string, { edge: GraphEdge; count: number }>();
  for (const e of edges) {
    const key = `${e.source}->${e.target}`;
    const existing = map.get(key);
    if (existing) existing.count++;
    else map.set(key, { edge: e, count: 1 });
  }
  return Array.from(map.values()).map(({ edge, count }, i) => ({
    id: `edge-${i}-${edge.source}-${edge.target}`,
    source: edge.source,
    target: edge.target,
    label: count > 1 ? `${count} txs` : `${parseFloat(edge.value).toFixed(4)} ETH`,
    animated: true,
    style: { stroke: '#818cf8', strokeWidth: 2 },
    markerEnd: { type: MarkerType.ArrowClosed, color: '#818cf8' },
  }));
}

export function WalletGraph({ address }: { address: string }) {
  const router = useRouter();
  const [depth, setDepth] = useState(1);
  const [nodes, setNodes, onNodesChange] = useNodesState<WalletFlowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ nodes: 0, edges: 0, truncated: false });
  const [hint, setHint] = useState('');
  const { resolvedTheme } = useTheme();
  const center = useMemo(() => address.toLowerCase(), [address]);
  const flowColorMode = resolvedTheme === 'dark' ? 'dark' : 'light';

  const onNodeClick: NodeMouseHandler = useCallback(
    (_event, node) => {
      const data = node.data as WalletNodeData;
      if (data.isCenter) return;
      if (data.clickable) {
        router.push(`/wallets/${data.address}`);
        return;
      }
      setHint(
        `${truncateAddress(data.address)} hasn't been analyzed yet — search it on the dashboard first.`,
      );
    },
    [router],
  );

  const loadGraph = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<GraphResponse>(`/wallets/${address}/graph?depth=${depth}`);
      setNodes(layoutNodes(center, data.nodes, data.edges));
      setEdges(dedupeEdges(data.edges));
      setStats({
        nodes: data.nodes.length,
        edges: data.edges.length,
        truncated: data.edges.length >= 150,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [address, center, depth, setNodes, setEdges]);

  useEffect(() => {
    loadGraph();
  }, [loadGraph]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted">Graph depth:</span>
        {[1, 2].map((d) => (
          <button
            key={d}
            onClick={() => setDepth(d)}
            className={`px-3 py-1 text-sm rounded-lg border ${
              depth === d ? 'border-primary text-primary bg-primary/10' : 'border-border text-muted'
            }`}
          >
            {d}-hop
          </button>
        ))}
        {loading && <span className="text-sm text-muted animate-pulse">Loading graph...</span>}
        {!loading && (
          <span className="text-sm text-muted">
            {stats.nodes} wallets · {stats.edges} transactions shown
          </span>
        )}
      </div>

      <div className="text-sm text-muted bg-card/30 border border-border/40 rounded-xl px-4 py-3">
        Arrows show fund flow. Click a wallet with &quot;click to open&quot; to explore its saved profile.
      </div>
      {hint && <p className="text-xs text-warning">{hint}</p>}

      <div className="h-[480px] rounded-2xl border border-border/60 overflow-hidden bg-card/20">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={onNodeClick}
          nodesDraggable={false}
          nodeTypes={nodeTypes}
          colorMode={flowColorMode}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          defaultEdgeOptions={{ type: 'smoothstep' }}
        >
          <Background gap={20} color="var(--border)" />
          <Controls />
          <MiniMap
            nodeColor={(n) =>
              RISK_COLORS[(n.data as { riskCategory?: string }).riskCategory || 'LOW']
            }
          />
        </ReactFlow>
      </div>

      {stats.truncated && (
        <p className="text-xs text-muted">
          Showing first 150 transactions for performance — this wallet has thousands more.
        </p>
      )}
    </div>
  );
}
