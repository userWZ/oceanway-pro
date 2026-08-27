"use client";

import { Clapperboard, MessageSquare, Plus, RefreshCw } from "lucide-react";
import { type ReactNode } from "react";

import { OceanAnimatedList } from "../motion/ocean-animated-list";
import { OceanGlareHover } from "../motion/ocean-glare-hover";
import { OceanReveal } from "../motion/ocean-reveal";
import { Badge, Button, EmptyState, MediaFrame, StatusBadge, type MediaFrameKind } from "@/components/ui";
import { cn } from "@/lib/utils";

export type OceanDramaShotState = "draft" | "content_review" | "approved" | "visual_ready" | "processing" | "error" | "cancelled" | "unknown";

export type OceanDramaShot = {
    id: string;
    title: string;
    duration?: string;
    dialogue?: string;
    thumbnail?: string;
    mediaKind?: MediaFrameKind;
    poster?: string;
    state?: OceanDramaShotState;
};

export type OceanDramaScene = {
    id: string;
    title: string;
    index?: number;
    summary?: string;
    shots: readonly OceanDramaShot[];
};

export type OceanDramaStoryboardCardProps = {
    shot: OceanDramaShot;
    selected?: boolean;
    onSelect?: (shot: OceanDramaShot) => void;
};

const SHOT_STATUS: Record<OceanDramaShotState, { label: string; tone: "neutral" | "success" | "warning" | "danger" }> = {
    draft: { label: "草稿", tone: "neutral" },
    content_review: { label: "内容检查", tone: "warning" },
    approved: { label: "已通过", tone: "success" },
    visual_ready: { label: "画面就绪", tone: "success" },
    processing: { label: "处理中", tone: "warning" },
    error: { label: "需处理", tone: "danger" },
    cancelled: { label: "已取消", tone: "neutral" },
    unknown: { label: "状态未知", tone: "danger" },
};

/** Single storyboard shot card; media generation and script persistence stay outside. */
export function OceanDramaStoryboardCard({ shot, selected = false, onSelect }: OceanDramaStoryboardCardProps) {
    const status = SHOT_STATUS[shot.state ?? "draft"];
    const content = (
        <>
            <OceanGlareHover className="rounded-[14px]" intensity={0.12}>
                <MediaFrame
                    aspectRatio={1.48}
                    state={shot.state === "error" ? "error" : shot.state === "processing" ? "loading" : "ready"}
                    kind={shot.mediaKind ?? "image"}
                    src={shot.thumbnail}
                    poster={shot.poster}
                    mediaLabel={shot.mediaKind ?? "image"}
                />
            </OceanGlareHover>
            <div className="mt-2 grid gap-1">
                <div className="flex items-start justify-between gap-2">
                    <h4 className="line-clamp-2 text-xs font-medium text-[var(--ocean-air-text)]">{shot.title}</h4>
                    <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                </div>
                <p className="truncate text-[10px] text-[var(--ocean-air-text-quiet)]">{[shot.duration, shot.dialogue].filter(Boolean).join(" · ") || "未设置镜头信息"}</p>
            </div>
        </>
    );
    return (
        <article
            className={cn(
                "min-w-0 rounded-[16px] border p-2.5 transition-[border-color,background-color,box-shadow] duration-200",
                selected
                    ? "border-[color-mix(in_srgb,var(--ocean-air-primary)_55%,transparent)] bg-[color-mix(in_srgb,var(--ocean-air-primary)_7%,transparent)] shadow-[0_12px_26px_color-mix(in_srgb,var(--ocean-air-primary)_12%,transparent)]"
                    : "border-[var(--ocean-glass-control-edge)] bg-[var(--ocean-glass-subtle)]",
            )}
            data-ocean-pattern="drama-storyboard-card"
            data-shot-state={shot.state ?? "draft"}
        >
            {onSelect ? (
                <button
                    type="button"
                    className="block w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-air-focus)]"
                    onClick={() => onSelect(shot)}
                    aria-pressed={selected}
                    aria-label={`${selected ? "取消选择" : "选择"}镜头 ${shot.title}`}
                >
                    {content}
                </button>
            ) : (
                content
            )}
        </article>
    );
}

export type OceanDramaKitState = "idle" | "ready" | "loading" | "refreshing" | "empty" | "error" | "forbidden" | "not_found";

export type OceanDramaEditorProps = {
    scenes: readonly OceanDramaScene[];
    selectedSceneId?: string;
    selectedShotId?: string;
    state?: OceanDramaKitState;
    error?: ReactNode;
    forbidden?: ReactNode;
    scriptSummary?: ReactNode;
    scriptState?: "ready" | "loading" | "error";
    onSceneSelect?: (scene: OceanDramaScene) => void;
    onShotSelect?: (shot: OceanDramaShot) => void;
    onOpenScript?: () => void;
    onAddScene?: () => void;
    onRetry?: () => void;
    className?: string;
};

/**
 * Drama visual contract: scene rail + storyboard cards + script summary. The
 * Drama state machine, render jobs and version persistence stay in the domain.
 */
export function OceanDramaEditor({
    scenes,
    selectedSceneId,
    selectedShotId,
    state,
    error = "短剧项目暂时无法加载",
    forbidden = "当前账号没有访问该短剧项目的权限。",
    scriptSummary = "对白和镜头参数由 Drama 页面适配器提供",
    scriptState = "ready",
    onSceneSelect,
    onShotSelect,
    onOpenScript,
    onAddScene,
    onRetry,
    className,
}: OceanDramaEditorProps) {
    const resolvedState = state ?? (scenes.length ? "ready" : "empty");
    const selectedScene = scenes.find((scene) => scene.id === selectedSceneId) ?? scenes[0];
    const canRenderScenes = resolvedState === "ready" || resolvedState === "refreshing" || (resolvedState === "loading" && scenes.length > 0);
    const isBusy = resolvedState === "loading" || resolvedState === "refreshing";
    const canAddScene = Boolean(onAddScene) && (resolvedState === "ready" || resolvedState === "empty");
    return (
        <section
            className={cn("grid min-w-0 gap-3 rounded-[24px] border border-[var(--ocean-glass-control-edge)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_30%,transparent)] p-4", className)}
            data-ocean-pattern="drama-editor"
            data-drama-state={resolvedState}
            aria-busy={isBusy || undefined}
        >
            <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                    <span className="grid size-8 shrink-0 place-items-center rounded-[11px] bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-primary)]">
                        <Clapperboard className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-[var(--ocean-air-text)]">短剧分镜</h3>
                        <p className="mt-0.5 truncate text-[11px] text-[var(--ocean-air-text-quiet)]">场景、镜头和脚本摘要的视觉壳</p>
                    </div>
                </div>
                {onAddScene ? (
                    <Button variant="secondary" size="sm" leadingIcon={<Plus />} onClick={onAddScene} disabled={!canAddScene}>
                        新场景
                    </Button>
                ) : null}
            </div>
            <p className="sr-only" aria-live="polite">
                {resolvedState === "refreshing" ? "正在刷新短剧" : resolvedState === "loading" ? "正在加载短剧" : ""}
            </p>
            {resolvedState === "idle" ? (
                <p className="text-[11px] text-[var(--ocean-air-text-quiet)]" role="status">
                    等待短剧查询条件…
                </p>
            ) : null}
            {resolvedState === "loading" && !scenes.length ? (
                <div className="grid min-h-40 place-items-center text-xs text-[var(--ocean-air-text-muted)]" role="status">
                    正在准备分镜…
                </div>
            ) : null}
            {resolvedState === "loading" && scenes.length ? (
                <div className="text-[11px] text-[var(--ocean-air-text-quiet)]" role="status">
                    正在同步场景列表…
                </div>
            ) : null}
            {resolvedState === "refreshing" ? (
                <div className="text-[11px] text-[var(--ocean-air-text-quiet)]" role="status">
                    正在刷新场景列表…
                </div>
            ) : null}
            {resolvedState === "error" ? (
                <EmptyState
                    title="短剧暂不可用"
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
            {resolvedState === "forbidden" ? <EmptyState title="无法访问短剧" description={forbidden} /> : null}
            {resolvedState === "not_found" ? <EmptyState title="短剧不存在" description="项目可能已被移动或删除。" /> : null}
            {resolvedState === "empty" ? (
                <EmptyState
                    title="还没有场景"
                    description="添加第一个场景后，镜头会按顺序排列。"
                    action={
                        onAddScene ? (
                            <Button variant="primary" size="sm" leadingIcon={<Plus />} onClick={onAddScene}>
                                添加场景
                            </Button>
                        ) : undefined
                    }
                />
            ) : null}
            {canRenderScenes && selectedScene ? (
                <div className="grid min-w-0 gap-3 md:grid-cols-[148px_minmax(0,1fr)]">
                    <nav className="grid content-start gap-1.5" aria-label="短剧场景">
                        {scenes.map((scene, index) => {
                            const selected = scene.id === selectedScene.id;
                            return (
                                <button
                                    key={scene.id}
                                    type="button"
                                    className={cn(
                                        "flex min-w-0 items-start gap-2 rounded-[14px] px-2.5 py-2 text-left text-xs outline-none transition-colors hover:bg-[var(--ocean-glass-subtle)] focus-visible:ring-2 focus-visible:ring-[var(--ocean-air-focus)]",
                                        selected && "bg-[color-mix(in_srgb,var(--ocean-air-primary)_9%,transparent)]",
                                    )}
                                    onClick={() => onSceneSelect?.(scene)}
                                    disabled={!onSceneSelect || isBusy}
                                    aria-current={selected ? "true" : undefined}
                                >
                                    <span className="grid size-6 shrink-0 place-items-center rounded-[9px] bg-[var(--ocean-glass-subtle)] text-[10px] tabular-nums text-[var(--ocean-air-text-quiet)]">{scene.index ?? index + 1}</span>
                                    <span className="min-w-0">
                                        <strong className="block truncate font-medium text-[var(--ocean-air-text)]">{scene.title}</strong>
                                        <span className="mt-0.5 block truncate text-[10px] text-[var(--ocean-air-text-quiet)]">{scene.shots.length} 个镜头</span>
                                    </span>
                                </button>
                            );
                        })}
                    </nav>
                    <OceanReveal className="min-w-0" distance={8}>
                        <div className="grid min-w-0 gap-3 rounded-[18px] bg-[var(--ocean-glass-subtle)] p-3">
                            <div className="flex min-w-0 items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <h4 className="truncate text-sm font-semibold text-[var(--ocean-air-text)]">{selectedScene.title}</h4>
                                    <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-[var(--ocean-air-text-muted)]">{selectedScene.summary ?? "场景摘要由脚本 view model 提供。"}</p>
                                </div>
                                <Badge>{selectedScene.shots.length} 镜头</Badge>
                            </div>
                            <OceanAnimatedList
                                items={selectedScene.shots}
                                getKey={(shot) => shot.id}
                                className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3"
                                maxAnimatedItems={9}
                                renderItem={(shot) => <OceanDramaStoryboardCard shot={shot} selected={shot.id === selectedShotId} onSelect={onShotSelect} />}
                            />
                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ocean-glass-divider)] pt-3 text-[11px] text-[var(--ocean-air-text-quiet)]">
                                <MessageSquare className="size-3.5" aria-hidden="true" />
                                <span className="min-w-0 flex-1">{scriptState === "loading" ? "正在读取脚本摘要…" : scriptState === "error" ? "脚本摘要暂不可用" : scriptSummary}</span>
                                {onOpenScript ? (
                                    <Button variant="ghost" size="sm" onClick={onOpenScript}>
                                        打开脚本
                                    </Button>
                                ) : null}
                            </div>
                        </div>
                    </OceanReveal>
                </div>
            ) : null}
        </section>
    );
}
