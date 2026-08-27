"use client";

import { Frame, Image as ImageIcon, Plus, RefreshCw, Type, Video, ZoomIn, ZoomOut } from "lucide-react";
import { type CSSProperties, type ReactNode } from "react";

import { Button, EmptyState, LoadingState, MediaFrame, StatusBadge } from "@/components/ui";
import { cn } from "@/lib/utils";

import { OceanCanvasStage } from "../foundation/ocean-canvas-stage";
import { OceanUtilityControl } from "../foundation/ocean-utility-control";
import { OceanReveal } from "../motion/ocean-reveal";
import { OceanSpotlight } from "../motion/ocean-spotlight";

export type OceanCanvasNodeKind = "text" | "note" | "image" | "video" | "link" | "frame";
export type OceanCanvasNodeStatus = "idle" | "selected" | "related" | "processing" | "needs_review" | "error" | "cancelled" | "unknown";

export type OceanCanvasNodeItem = {
    id: string;
    title: string;
    kind: OceanCanvasNodeKind;
    subtitle?: string;
    thumbnail?: string;
    status?: OceanCanvasNodeStatus;
    position?: { x: number; y: number };
};

export type OceanCanvasConnection = {
    id: string;
    from: string;
    to: string;
    label?: ReactNode;
};

export type OceanCanvasNodeShellProps = {
    node: OceanCanvasNodeItem;
    selected?: boolean;
    onSelect?: (node: OceanCanvasNodeItem) => void;
    className?: string;
};

const NODE_ICON: Record<OceanCanvasNodeKind, typeof Type> = {
    text: Type,
    note: Type,
    image: ImageIcon,
    video: Video,
    link: Frame,
    frame: Frame,
};

const STATUS_LABEL: Record<OceanCanvasNodeStatus, string> = {
    idle: "就绪",
    selected: "已选",
    related: "相关",
    processing: "处理中",
    needs_review: "待检查",
    error: "需要处理",
    cancelled: "已取消",
    unknown: "状态未知",
};

const STATUS_TONE: Record<OceanCanvasNodeStatus, "neutral" | "info" | "success" | "warning" | "danger"> = {
    idle: "neutral",
    selected: "info",
    related: "info",
    processing: "warning",
    needs_review: "warning",
    error: "danger",
    cancelled: "neutral",
    unknown: "danger",
};

function clamp(value: number, min: number, max: number) {
    return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
}

/** Visual node shell; node geometry, selection state and persistence remain in Canvas domain code. */
export function OceanCanvasNodeShell({ node, selected = node.status === "selected", onSelect, className }: OceanCanvasNodeShellProps) {
    const Icon = NODE_ICON[node.kind] ?? Frame;
    const status = selected ? "selected" : (node.status ?? "idle");
    const position = node.position ?? { x: 50, y: 50 };
    const style = { left: `${clamp(position.x, 8, 92)}%`, top: `${clamp(position.y, 12, 88)}%` } as CSSProperties;
    const content = (
        <>
            <div className="flex items-start gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-[11px] bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-primary)]">
                    <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                    <strong className="block truncate text-xs font-semibold text-[var(--ocean-air-text)]">{node.title}</strong>
                    {node.subtitle ? <span className="mt-1 block truncate text-[10px] text-[var(--ocean-air-text-quiet)]">{node.subtitle}</span> : null}
                </span>
                {status !== "idle" ? <StatusBadge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</StatusBadge> : null}
            </div>
            {node.thumbnail ? (
                <MediaFrame aspectRatio={1.75} className="mt-3" kind={node.kind === "video" ? "video" : "image"} src={node.thumbnail} mediaLabel={node.kind === "video" ? "video" : "image"} />
            ) : (
                <div className="mt-3 flex min-h-12 items-center gap-2 rounded-[12px] bg-[var(--ocean-glass-subtle)] px-3 text-[11px] text-[var(--ocean-air-text-muted)]">
                    <span className="size-1.5 rounded-full bg-[var(--ocean-air-primary)]" aria-hidden="true" />
                    {node.kind === "note" ? "可编辑便签" : node.kind === "frame" ? "内容容器" : "节点内容"}
                </div>
            )}
        </>
    );

    return (
        <div className={cn("absolute w-[min(250px,42vw)] -translate-x-1/2 -translate-y-1/2", className)} style={style} data-ocean-pattern="canvas-node-shell" data-node-id={node.id} data-node-status={status}>
            <OceanSpotlight radius={180} intensity={0.56} disabled={!selected}>
                {onSelect ? (
                    <button
                        type="button"
                        className={cn(
                            "block w-full rounded-[18px] border bg-[color-mix(in_srgb,var(--ocean-air-surface)_54%,transparent)] p-3 text-left shadow-[0_12px_30px_var(--ocean-air-shadow)] outline-none transition-[border-color,box-shadow,transform] duration-220 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-[var(--ocean-air-focus)]",
                            selected ? "border-[color-mix(in_srgb,var(--ocean-air-primary)_60%,transparent)] shadow-[0_14px_34px_color-mix(in_srgb,var(--ocean-air-primary)_18%,transparent)]" : "border-[var(--ocean-glass-control-edge)]",
                        )}
                        onClick={() => onSelect(node)}
                        aria-pressed={selected}
                        aria-label={`${selected ? "取消选择" : "选择"}节点 ${node.title}`}
                    >
                        {content}
                    </button>
                ) : (
                    <article className="w-full rounded-[18px] border border-[var(--ocean-glass-control-edge)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_54%,transparent)] p-3 shadow-[0_12px_30px_var(--ocean-air-shadow)]">{content}</article>
                )}
            </OceanSpotlight>
        </div>
    );
}

export type OceanCanvasControlDockProps = {
    zoom?: number;
    onZoomChange?: (zoom: number) => void;
    onFit?: () => void;
    onAddNode?: () => void;
    disabled?: boolean;
};

/** Small canvas controls; pan/zoom state is owned by the Canvas controller. */
export function OceanCanvasControlDock({ zoom = 1, onZoomChange, onFit, onAddNode, disabled = false }: OceanCanvasControlDockProps) {
    const safeZoom = clamp(zoom, 0.5, 2);
    const updateZoom = (delta: number) => onZoomChange?.(clamp(safeZoom + delta, 0.5, 2));
    return (
        <div className="flex min-w-0 flex-wrap items-center gap-1.5" data-ocean-pattern="canvas-control-dock" role="toolbar" aria-label="画布控制">
            <OceanUtilityControl icon={<ZoomOut />} aria-label="缩小" disabled={disabled || !onZoomChange} onClick={() => updateZoom(-0.1)} />
            <span className="min-w-12 text-center text-[11px] tabular-nums text-[var(--ocean-air-text-muted)]" aria-live="polite">
                {Math.round(safeZoom * 100)}%
            </span>
            <OceanUtilityControl icon={<ZoomIn />} aria-label="放大" disabled={disabled || !onZoomChange} onClick={() => updateZoom(0.1)} />
            <OceanUtilityControl label="适配" disabled={disabled || !onFit} onClick={onFit} />
            <OceanUtilityControl icon={<Plus />} label="添加节点" disabled={disabled || !onAddNode} onClick={onAddNode} />
        </div>
    );
}

export type OceanCanvasKitState = "idle" | "ready" | "loading" | "refreshing" | "empty" | "error" | "forbidden";

export type OceanCanvasKitProps = {
    nodes: readonly OceanCanvasNodeItem[];
    state?: OceanCanvasKitState;
    zoom?: number;
    error?: ReactNode;
    forbidden?: ReactNode;
    selectedNodeId?: string;
    connections?: readonly OceanCanvasConnection[];
    onZoomChange?: (zoom: number) => void;
    onFit?: () => void;
    onAddNode?: () => void;
    onSelectNode?: (node: OceanCanvasNodeItem) => void;
    onRetry?: () => void;
    className?: string;
};

/** Canvas visual contract: stage, node shell and control dock without geometry/persistence side effects. */
export function OceanCanvasKit({
    nodes,
    state,
    zoom = 1,
    error = "画布内容暂时无法加载",
    forbidden = "当前账号没有访问该画布的权限。",
    selectedNodeId,
    connections = [],
    onZoomChange,
    onFit,
    onAddNode,
    onSelectNode,
    onRetry,
    className,
}: OceanCanvasKitProps) {
    const resolvedState = state ?? (nodes.length ? "ready" : "empty");
    const canRenderNodes = resolvedState === "ready" || resolvedState === "refreshing" || (resolvedState === "loading" && nodes.length > 0);
    const isBusy = resolvedState === "loading" || resolvedState === "refreshing";
    const visibleNodes = nodes.slice(0, 12);
    const nodePositions = new Map(visibleNodes.map((node) => [node.id, node.position ?? { x: 50, y: 50 }]));
    return (
        <section className={cn("min-w-0", className)} data-ocean-pattern="canvas-kit" data-canvas-state={resolvedState} aria-busy={isBusy || undefined}>
            <OceanCanvasStage toolbar={<OceanCanvasControlDock zoom={zoom} onZoomChange={onZoomChange} onFit={onFit} onAddNode={onAddNode} disabled={resolvedState !== "ready"} />}>
                {resolvedState === "loading" && !nodes.length ? <LoadingCanvas /> : null}
                {resolvedState === "loading" && nodes.length ? <LoadingState label="正在同步画布" compact /> : null}
                {resolvedState === "refreshing" ? <LoadingState label="正在刷新画布" compact /> : null}
                {resolvedState === "idle" ? (
                    <p className="p-6 text-center text-[11px] text-[var(--ocean-air-text-quiet)]" role="status">
                        等待画布查询条件…
                    </p>
                ) : null}
                {resolvedState === "error" ? (
                    <EmptyState
                        title="画布暂不可用"
                        description={error}
                        action={
                            onRetry ? (
                                <Button variant="secondary" size="sm" leadingIcon={<RefreshCw />} onClick={onRetry}>
                                    重试
                                </Button>
                            ) : undefined
                        }
                    />
                ) : null}
                {resolvedState === "forbidden" ? <EmptyState title="无法访问画布" description={forbidden} /> : null}
                {resolvedState === "empty" ? (
                    <EmptyState
                        title="从一个节点开始"
                        description="文本、便签、图片、视频和 Frame 都可以由页面适配器添加。"
                        action={
                            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ocean-air-text-quiet)]">
                                <Plus className="size-3.5" aria-hidden="true" />
                                使用上方工具添加
                            </span>
                        }
                    />
                ) : null}
                {canRenderNodes ? (
                    <div className="relative min-h-[300px] w-full min-w-[520px] overflow-hidden rounded-[18px]" data-ocean-canvas-scene="true" aria-label="画布节点区域">
                        <div className="absolute inset-0 origin-center transition-transform duration-300 motion-reduce:transition-none" style={{ transform: `scale(${clamp(zoom, 0.5, 2)})` }}>
                            {connections.length ? (
                                <svg
                                    className="pointer-events-none absolute inset-0 size-full overflow-visible"
                                    viewBox="0 0 100 100"
                                    preserveAspectRatio="none"
                                    role={connections.some((connection) => typeof connection.label === "string" || typeof connection.label === "number") ? "img" : undefined}
                                    aria-label={connections.some((connection) => typeof connection.label === "string" || typeof connection.label === "number") ? "画布节点关系" : undefined}
                                    aria-hidden={connections.some((connection) => typeof connection.label === "string" || typeof connection.label === "number") ? undefined : true}
                                >
                                    {connections.map((connection) => {
                                        const from = nodePositions.get(connection.from);
                                        const to = nodePositions.get(connection.to);
                                        if (!from || !to) return null;
                                        const label = typeof connection.label === "string" || typeof connection.label === "number" ? String(connection.label) : "";
                                        return (
                                            <g key={connection.id}>
                                                {label ? <title>{label}</title> : null}
                                                <line
                                                    x1={clamp(from.x, 8, 92)}
                                                    y1={clamp(from.y, 12, 88)}
                                                    x2={clamp(to.x, 8, 92)}
                                                    y2={clamp(to.y, 12, 88)}
                                                    stroke="var(--ocean-air-primary)"
                                                    strokeOpacity="0.28"
                                                    strokeWidth="0.45"
                                                    strokeDasharray="1.5 1.5"
                                                />
                                                {label ? (
                                                    <text x={(clamp(from.x, 8, 92) + clamp(to.x, 8, 92)) / 2} y={(clamp(from.y, 12, 88) + clamp(to.y, 12, 88)) / 2 - 1.5} fill="var(--ocean-air-text-quiet)" fontSize="2.2" textAnchor="middle">
                                                        {label}
                                                    </text>
                                                ) : null}
                                            </g>
                                        );
                                    })}
                                </svg>
                            ) : null}
                            {visibleNodes.map((node, index) => (
                                <OceanReveal key={node.id} delay={Math.min(360, index * 45)} distance={8} scale={0.99} className="absolute inset-0 pointer-events-none [&>*]:pointer-events-auto">
                                    <OceanCanvasNodeShell node={node} selected={selectedNodeId ? node.id === selectedNodeId : node.status === "selected"} onSelect={onSelectNode} />
                                </OceanReveal>
                            ))}
                        </div>
                    </div>
                ) : null}
            </OceanCanvasStage>
        </section>
    );
}

function LoadingCanvas() {
    return (
        <div className="grid min-h-[220px] place-items-center text-center" role="status" aria-live="polite">
            <div className="grid gap-2 text-xs text-[var(--ocean-air-text-muted)]">
                <span className="mx-auto size-8 animate-pulse rounded-[12px] bg-[var(--ocean-glass-subtle)]" />
                <span>正在准备画布空间…</span>
            </div>
        </div>
    );
}
