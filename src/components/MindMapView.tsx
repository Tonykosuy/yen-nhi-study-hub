import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  List,
  Maximize2,
  Minus,
  Plus,
  GitBranch,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { MindMapNode, ThemeColor } from '../types/study';

interface MindMapViewProps {
  rootNode: MindMapNode;
  colorTheme: ThemeColor;
}

const BRANCH_PALETTE = [
  { bg: '#fdf2f8', border: '#f472b6', text: '#9d174d', stroke: '#ec4899' }, // pink
  { bg: '#f5f3ff', border: '#a78bfa', text: '#5b21b6', stroke: '#8b5cf6' }, // lavender
  { bg: '#ecfdf5', border: '#34d399', text: '#065f46', stroke: '#10b981' }, // mint
  { bg: '#fff7ed', border: '#fb923c', text: '#9a3412', stroke: '#f97316' }, // peach
  { bg: '#f0f9ff', border: '#38bdf8', text: '#075985', stroke: '#0ea5e9' }, // sky
];

interface LayoutNode {
  node: MindMapNode;
  x: number;
  y: number;
  width: number;
  height: number;
  depth: number;
  paletteIdx: number;
  hasChildren: boolean;
  collapsed: boolean;
}

interface LayoutEdge {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  stroke: string;
}

const LEVEL_X_GAP = 255;
const NODE_W_ROOT = 200;
const NODE_W_BRANCH = 185;
const NODE_W_LEAF = 195;
const NODE_H = 58;
const Y_SPACING = 78;

function estimateNodeHeight(label: string): number {
  if (label.length > 38) return 72;
  if (label.length > 24) return 62;
  return NODE_H;
}

function collectExpandableIds(node: MindMapNode, acc: string[] = []): string[] {
  if (node.children && node.children.length > 0) {
    acc.push(node.id);
    for (const c of node.children) collectExpandableIds(c, acc);
  }
  return acc;
}

function buildTreeLayout(
  root: MindMapNode,
  collapsedIds: Set<string>
): { nodes: LayoutNode[]; edges: LayoutEdge[]; width: number; height: number } {
  const nodes: LayoutNode[] = [];
  const edges: LayoutEdge[] = [];

  // Count visible leaf slots for each subtree
  const countLeaves = (n: MindMapNode): number => {
    const kids = n.children || [];
    if (kids.length === 0 || collapsedIds.has(n.id)) return 1;
    return kids.reduce((sum, c) => sum + countLeaves(c), 0);
  };

  let leafCursor = 0;

  const visit = (n: MindMapNode, depth: number, paletteIdx: number): { yCenter: number; x: number; w: number } => {
    const width = depth === 0 ? NODE_W_ROOT : depth === 1 ? NODE_W_BRANCH : NODE_W_LEAF;
    const height = estimateNodeHeight(n.label);
    const x = 40 + depth * LEVEL_X_GAP;
    const kids = n.children || [];
    const isCollapsed = collapsedIds.has(n.id);

    let yCenter: number;
    if (kids.length === 0 || isCollapsed) {
      yCenter = 56 + leafCursor * Y_SPACING;
      leafCursor += 1;
    } else {
      const childCenters: { yCenter: number; x: number; w: number }[] = [];
      kids.forEach((child, idx) => {
        const nextPalette = depth === 0 ? idx % BRANCH_PALETTE.length : paletteIdx;
        childCenters.push(visit(child, depth + 1, nextPalette));
      });
      const firstY = childCenters[0].yCenter;
      const lastY = childCenters[childCenters.length - 1].yCenter;
      yCenter = (firstY + lastY) / 2;

      childCenters.forEach((cc, idx) => {
        const edgePalette = depth === 0 ? idx % BRANCH_PALETTE.length : paletteIdx;
        edges.push({
          fromX: x + width,
          fromY: yCenter,
          toX: cc.x,
          toY: cc.yCenter,
          stroke: BRANCH_PALETTE[edgePalette].stroke,
        });
      });
    }

    nodes.push({
      node: n,
      x,
      y: yCenter - height / 2,
      width,
      height,
      depth,
      paletteIdx,
      hasChildren: kids.length > 0,
      collapsed: isCollapsed,
    });

    return { yCenter, x, w: width };
  };

  // Pre-compute leaves (unused variable guard via visit)
  void countLeaves(root);
  visit(root, 0, 0);

  const maxX = Math.max(...nodes.map((n) => n.x + n.width), 600) + 60;
  const maxY = Math.max(...nodes.map((n) => n.y + n.height), 340) + 60;

  return { nodes, edges, width: maxX, height: maxY };
}

function OutlineBranch({
  node,
  depth,
  paletteIdx,
  selectedId,
  collapsedIds,
  onSelect,
  onToggleCollapse,
}: {
  node: MindMapNode;
  depth: number;
  paletteIdx: number;
  selectedId: string;
  collapsedIds: Set<string>;
  onSelect: (n: MindMapNode) => void;
  onToggleCollapse: (id: string) => void;
}) {
  const kids = node.children || [];
  const hasChildren = kids.length > 0;
  const isCollapsed = collapsedIds.has(node.id);
  const selected = selectedId === node.id;
  const pal = BRANCH_PALETTE[paletteIdx % BRANCH_PALETTE.length];

  return (
    <div className={depth > 0 ? 'ml-5 pl-3 border-l-2 border-pink-100 mt-2' : ''}>
      <div
        onClick={() => onSelect(node)}
        className={`flex items-start gap-2.5 p-3 rounded-2xl border-2 cursor-pointer transition-all ${
          selected
            ? 'shadow-md scale-[1.01] border-rose-400 bg-white'
            : 'hover:bg-white bg-white/80 border-pink-100'
        }`}
        style={depth === 1 && !selected ? { borderColor: pal.border, backgroundColor: pal.bg } : undefined}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollapse(node.id);
            }}
            className="w-6 h-6 rounded-full bg-pink-100 hover:bg-pink-200 text-rose-600 flex items-center justify-center shrink-0 mt-0.5 cursor-pointer"
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        ) : (
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0 mt-2 ml-1.5"
            style={{ backgroundColor: pal.border }}
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="font-display font-bold text-sm sm:text-base text-rose-900 flex items-center gap-1.5">
            {node.emoji && <span>{node.emoji}</span>}
            <span>{node.label}</span>
          </div>
          {node.note && (
            <p className="text-xs text-rose-700/80 mt-0.5 leading-relaxed">{node.note}</p>
          )}
        </div>
      </div>

      {hasChildren && !isCollapsed && (
        <div className="space-y-1">
          {kids.map((child, idx) => (
            <OutlineBranch
              key={child.id}
              node={child}
              depth={depth + 1}
              paletteIdx={depth === 0 ? idx : paletteIdx}
              selectedId={selectedId}
              collapsedIds={collapsedIds}
              onSelect={onSelect}
              onToggleCollapse={onToggleCollapse}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function MindMapView({ rootNode }: MindMapViewProps) {
  const [viewMode, setViewMode] = useState<'visual' | 'outline'>('visual');
  const [zoom, setZoom] = useState(0.95);
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const [selectedNode, setSelectedNode] = useState<MindMapNode>(rootNode);

  const layout = useMemo(
    () => buildTreeLayout(rootNode, collapsedIds),
    [rootNode, collapsedIds]
  );

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => setCollapsedIds(new Set());
  const collapseSubBranches = () => {
    const firstLevelIds = (rootNode.children || []).map((c) => c.id);
    setCollapsedIds(new Set(firstLevelIds));
  };
  void collectExpandableIds;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="cute-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-pink-50 p-1 rounded-full border border-pink-100">
          <button
            onClick={() => setViewMode('visual')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
              viewMode === 'visual'
                ? 'bg-white text-rose-700 shadow-sm'
                : 'text-rose-600/75 hover:text-rose-800'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            Sơ đồ nhánh
          </button>
          <button
            onClick={() => setViewMode('outline')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
              viewMode === 'outline'
                ? 'bg-white text-rose-700 shadow-sm'
                : 'text-rose-600/75 hover:text-rose-800'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            Dạng danh sách
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={expandAll}
            className="text-xs font-bold text-rose-700 bg-white hover:bg-pink-50 border border-pink-200 px-3 py-1.5 rounded-full cursor-pointer"
          >
            Mở rộng hết
          </button>
          <button
            onClick={collapseSubBranches}
            className="text-xs font-bold text-rose-700 bg-white hover:bg-pink-50 border border-pink-200 px-3 py-1.5 rounded-full cursor-pointer"
          >
            Thu gọn nhánh
          </button>
          {viewMode === 'visual' && (
            <div className="inline-flex items-center gap-1 bg-white border border-pink-200 rounded-full px-1.5 py-1">
              <button
                onClick={() => setZoom((z) => Math.max(0.55, +(z - 0.1).toFixed(2)))}
                className="p-1 hover:bg-pink-50 rounded-full cursor-pointer text-rose-700"
                title="Thu nhỏ"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-bold text-rose-700 w-10 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={() => setZoom((z) => Math.min(1.4, +(z + 0.1).toFixed(2)))}
                className="p-1 hover:bg-pink-50 rounded-full cursor-pointer text-rose-700"
                title="Phóng to"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setZoom(0.95)}
                className="p-1 hover:bg-pink-50 rounded-full cursor-pointer text-rose-700"
                title="Đặt lại góc nhìn"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Visual Mind Map Canvas */}
      {viewMode === 'visual' ? (
        <div className="cute-card overflow-auto bg-[#fffcfa] p-2 sm:p-4 max-h-[560px]">
          <div
            style={{
              width: layout.width * zoom,
              height: layout.height * zoom,
              position: 'relative',
              margin: '0 auto',
            }}
          >
            <div
              style={{
                width: layout.width,
                height: layout.height,
                transform: `scale(${zoom})`,
                transformOrigin: 'top left',
                position: 'relative',
              }}
            >
              {/* Curved pastel connectors */}
              <svg
                width={layout.width}
                height={layout.height}
                className="absolute inset-0 pointer-events-none"
              >
                {layout.edges.map((e, i) => {
                  const midX = (e.fromX + e.toX) / 2;
                  const d = `M ${e.fromX} ${e.fromY} C ${midX} ${e.fromY}, ${midX} ${e.toY}, ${e.toX} ${e.toY}`;
                  return (
                    <path
                      key={i}
                      d={d}
                      fill="none"
                      stroke={e.stroke}
                      strokeWidth={3}
                      strokeLinecap="round"
                      opacity={0.55}
                    />
                  );
                })}
              </svg>

              {/* Node cards */}
              {layout.nodes.map((ln) => {
                const isSelected = selectedNode.id === ln.node.id;
                const pal = BRANCH_PALETTE[ln.paletteIdx % BRANCH_PALETTE.length];
                const isRoot = ln.depth === 0;
                return (
                  <div
                    key={ln.node.id}
                    onClick={() => setSelectedNode(ln.node)}
                    style={{
                      left: ln.x,
                      top: ln.y,
                      width: ln.width,
                      minHeight: ln.height,
                      backgroundColor: isRoot ? '#fff' : pal.bg,
                      borderColor: isSelected ? '#e11d48' : isRoot ? '#f472b6' : pal.border,
                      color: isRoot ? '#881337' : pal.text,
                    }}
                    className={`absolute rounded-2xl border-2 px-3.5 py-2.5 flex items-center gap-2 cursor-pointer transition-all select-none ${
                      isRoot
                        ? 'shadow-lg shadow-pink-200/80 bg-gradient-to-br from-pink-100 via-white to-violet-100'
                        : 'shadow-sm hover:shadow-md'
                    } ${isSelected ? 'ring-4 ring-rose-200/80 scale-[1.03] z-20' : 'z-10'}`}
                  >
                    {ln.node.emoji && <span className="text-lg shrink-0">{ln.node.emoji}</span>}
                    <span
                      className={`font-display leading-snug text-xs sm:text-[13px] ${
                        isRoot ? 'font-bold text-sm' : ln.depth === 1 ? 'font-bold' : 'font-semibold'
                      }`}
                    >
                      {ln.node.label}
                    </span>

                    {ln.hasChildren && ln.depth > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCollapse(ln.node.id);
                        }}
                        className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white border-2 text-xs font-bold flex items-center justify-center shadow-sm cursor-pointer hover:scale-110 transition-transform"
                        style={{ borderColor: pal.border, color: pal.text }}
                        title={ln.collapsed ? 'Mở nhánh' : 'Thu gọn nhánh'}
                      >
                        {ln.collapsed ? '+' : '−'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="cute-card p-4 sm:p-6">
          <OutlineBranch
            node={rootNode}
            depth={0}
            paletteIdx={0}
            selectedId={selectedNode.id}
            collapsedIds={collapsedIds}
            onSelect={setSelectedNode}
            onToggleCollapse={toggleCollapse}
          />
        </div>
      )}

      {/* Selected Node Detail Card */}
      <div className="cute-card p-5 bg-gradient-to-r from-white via-pink-50/60 to-violet-50/50 flex items-start gap-3">
        <div className="w-10 h-10 rounded-2xl bg-pink-100 flex items-center justify-center text-xl shrink-0">
          {selectedNode.emoji || <Sparkles className="w-5 h-5 text-pink-500" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
              Ghi chú chi tiết nút đang chọn
            </span>
            <Maximize2 className="w-3 h-3 text-rose-300" />
          </div>
          <h3 className="font-display font-bold text-lg text-rose-900 mt-0.5">
            {selectedNode.label}
          </h3>
          <p className="text-sm text-rose-800/85 mt-1 leading-relaxed">
            {selectedNode.note ||
              'Bấm vào từng nhánh khác trên sơ đồ để xem ghi chú giải thích nhanh nhé em bé!'}
          </p>
        </div>
      </div>
    </div>
  );
}
