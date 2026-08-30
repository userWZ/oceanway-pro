"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, AudioLines, Bot, FileText, Folder, Image as ImageIcon, Images, Maximize2, MoreHorizontal, Play, Search, SlidersHorizontal, Upload, Video, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState, type MouseEvent } from "react";

import { OceanGlassCard, OceanMagnetic, OceanReveal, OceanShinyText, OceanTilt } from "@/components/ocean";
import { UserStatusActions } from "@/components/layout/user-status-actions";
import type { Asset, AssetKind } from "@/lib/library-asset-contract";
import { imagePreviewUrl } from "@/lib/media-image-url";
import { listCanvasProjectSummaries } from "@/services/api/canvas-projects";
import { listLibraryAssetPage } from "@/services/api/library-assets";
import { useUserStore } from "@/stores/use-user-store";
import { createConversationIdFromSearch } from "@/app/(user)/create/create-conversation-navigation";
import { useHomeActions } from "./home-actions";
import styles from "./home-workspace.module.css";
import { HomeAgentPanel } from "./home-agent-panel";
import { HomeAgentWorkspace } from "./home-agent-workspace";

type ContextTab = "projects" | AssetKind | "model";
type HomeCanvasCard = { id: string; title: string; updatedAt: string; nodeCount: number; href: string; preview: (typeof PREVIEWS)[number] };

const PREVIEWS = ["/oceanway-workspace/brand-visual-board.webp", "/oceanway-workspace/product-concept-board.webp", "/oceanway-workspace/concept-sketch-board.webp"] as const;

const FALLBACK_CANVASES = [
    { id: "brand", title: "品牌视觉探索", updatedAt: "今天 14:32", nodeCount: 12 },
    { id: "product", title: "产品概念图", updatedAt: "今天 11:08", nodeCount: 8 },
    { id: "concept", title: "新项目构思", updatedAt: "昨天 17:45", nodeCount: 15 },
] as const;

const FALLBACK_PROJECTS = [
    { id: "brand", title: "品牌升级计划", meta: "12 个画布 · 更新于今天 14:20" },
    { id: "product", title: "产品设计探索", meta: "8 个画布 · 更新于昨天 18:30" },
    { id: "content", title: "内容创作计划", meta: "6 个画布 · 更新于 5 月 20 日" },
] as const;

const CONTEXT_TABS: Array<{ id: ContextTab; label: string }> = [
    { id: "projects", label: "项目" },
    { id: "image", label: "图片" },
    { id: "video", label: "视频" },
    { id: "audio", label: "音频" },
    { id: "text", label: "文档" },
    { id: "model", label: "模型" },
];

export function HomeWorkspace() {
    const [contextTab, setContextTab] = useState<ContextTab>("projects");
    const { authenticated, openProtectedPath, startCreating } = useHomeActions();
    const searchParams = useSearchParams();
    const conversationId = createConversationIdFromSearch(searchParams.toString());
    const displayName = useUserStore((state) => state.user?.displayName || state.user?.username || "创作者");
    const projectsQuery = useQuery({ queryKey: ["home", "canvas-projects"], queryFn: () => listCanvasProjectSummaries({ page: 1, pageSize: 6 }), enabled: authenticated, staleTime: 30_000 });
    const assetsQuery = useQuery({
        queryKey: ["home", "library-assets", contextTab],
        queryFn: () => listLibraryAssetPage({ page: 1, pageSize: 6, kind: contextTab === "projects" || contextTab === "model" ? undefined : contextTab }),
        enabled: authenticated && contextTab !== "projects" && contextTab !== "model",
        staleTime: 30_000,
    });

    const recentCanvases = useMemo<HomeCanvasCard[]>(() => {
        if (authenticated && projectsQuery.isLoading) return [];
        const projects = projectsQuery.data?.projects || [];
        if (!authenticated) return FALLBACK_CANVASES.map((item, index) => ({ ...item, href: "/canvas", preview: PREVIEWS[index] }));
        const cards: HomeCanvasCard[] = projects
            .slice(0, 3)
            .map((item, index) => ({ id: item.id, title: item.title, updatedAt: formatRelativeTime(item.updatedAt), nodeCount: item.nodeCount, href: `/canvas/${item.id}`, preview: PREVIEWS[index % PREVIEWS.length] }));
        if (!projectsQuery.isError && cards.length < 3) cards.push({ id: "create-new", title: "开始新项目", updatedAt: "创建新的创作画布", nodeCount: 0, href: "/canvas?mode=new", preview: PREVIEWS[2] });
        return cards;
    }, [authenticated, projectsQuery.data?.projects, projectsQuery.isError, projectsQuery.isLoading]);
    const contextProjects = useMemo(() => {
        const projects = projectsQuery.data?.projects || [];
        if (!authenticated) return FALLBACK_PROJECTS.map((item) => ({ ...item, href: "/canvas" }));
        return projects.slice(0, 3).map((item) => ({ id: item.id, title: item.title, meta: `${item.nodeCount} 个节点 · ${formatRelativeTime(item.updatedAt)}`, href: `/canvas/${item.id}` }));
    }, [authenticated, projectsQuery.data?.projects]);

    // Home is the single Agent surface. A conversation query switches the
    // landing workspace to the result stream without reviving `/create`.
    if (authenticated && conversationId) return <HomeAgentWorkspace />;

    return (
        <main className={styles.root} data-ocean-home-scroll-root="true">
            <div className={styles.viewport}>
                <header className={styles.workspaceUtility} aria-label="工作空间状态">
                    <div className={styles.desktopStatus}>
                        <span className={styles.serviceStatus}>
                            <i /> 所有服务运行正常
                        </span>
                        <UserStatusActions showThemeToggle={false} />
                    </div>
                </header>

                <div className={styles.workspaceIntro}>
                    <OceanReveal className={styles.introCopy} distance={14}>
                        <OceanShinyText className={styles.introKicker} tone="quiet" speed={6.5}>
                            OCEANWAY AI STUDIO
                        </OceanShinyText>
                        <h1>
                            欢迎回来，<span>{displayName}</span>
                        </h1>
                        <p>让灵感在图片、视频、音频与画布之间自由流动</p>
                    </OceanReveal>
                    <OceanReveal className={styles.introSignal} axis="x" delay={100} distance={12}>
                        <span className={styles.signalDot} aria-hidden="true" />
                        <span>实时创作场</span>
                        <i aria-hidden="true" />
                        <span>4 种媒介</span>
                    </OceanReveal>
                </div>

                <div className={styles.workspaceGrid}>
                    <section className={styles.agentPanel} role="region" aria-label="Agent 指令台">
                        <HomeAgentPanel />
                    </section>

                    <OceanGlassCard as="section" variant="panel" className={styles.recentPanel} aria-labelledby="recent-canvas-title">
                        <OceanReveal className={styles.panelReveal} distance={12}>
                            <div className={styles.panelHeader}>
                                <h2 id="recent-canvas-title">最近画布</h2>
                                <Link href="/canvas" onClick={(event) => guardProtectedLink(event, () => openProtectedPath("/canvas"))}>
                                    打开画布 <Maximize2 aria-hidden="true" />
                                </Link>
                                <button type="button" aria-label="画布更多操作" title="画布更多操作">
                                    <MoreHorizontal />
                                </button>
                            </div>
                        </OceanReveal>
                        <OceanReveal className={styles.panelRevealBody} delay={80} distance={14}>
                            {authenticated && projectsQuery.isLoading ? (
                                <div className={styles.canvasSkeleton} aria-label="画布加载中">
                                    {Array.from({ length: 3 }, (_, index) => (
                                        <span key={index} />
                                    ))}
                                </div>
                            ) : authenticated && projectsQuery.isError ? (
                                <div className={styles.recentState}>
                                    <strong>画布暂时无法加载</strong>
                                    <button type="button" onClick={() => void projectsQuery.refetch()}>
                                        重新加载
                                    </button>
                                </div>
                            ) : (
                                <div className={styles.canvasGrid}>
                                    {recentCanvases.map((item, index) => (
                                        <Link key={item.id} href={item.href} className={styles.canvasCard} onClick={(event) => guardProtectedLink(event, () => openProtectedPath(item.href))}>
                                            <span className={styles.canvasPreview}>
                                                <OceanTilt className={styles.canvasPreviewTilt}>
                                                    <Image src={item.preview} alt="" fill loading="eager" fetchPriority={index === 0 ? "high" : "auto"} sizes="(max-width: 760px) 88vw, 240px" />
                                                </OceanTilt>
                                            </span>
                                            <span className={styles.canvasMeta}>
                                                <strong>{item.title}</strong>
                                                <small>{item.updatedAt}</small>
                                            </span>
                                            <MoreHorizontal aria-hidden="true" />
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </OceanReveal>
                    </OceanGlassCard>

                    <OceanGlassCard as="nav" variant="control" className={styles.quickDock} aria-label="快速创建">
                        <QuickAction icon={Maximize2} label="新建画布" onClick={() => openProtectedPath("/canvas?mode=new")} />
                        <QuickAction icon={Upload} label="导入文件" onClick={() => openProtectedPath("/canvas")} />
                        <QuickAction icon={ImageIcon} label="AI 生图" onClick={() => startCreating("", "image")} />
                        <QuickAction icon={Video} label="AI 视频" onClick={() => startCreating("", "video")} />
                        <QuickAction icon={AudioLines} label="AI 音频" onClick={() => startCreating("", "audio")} />
                    </OceanGlassCard>

                    <OceanGlassCard as="aside" variant="panel" className={styles.contextPanel} aria-labelledby="context-title">
                        <OceanReveal className={styles.panelReveal} distance={12}>
                            <div className={styles.panelHeader}>
                                <h2 id="context-title">项目与素材</h2>
                                <button type="button" aria-label="搜索素材" title="搜索素材" onClick={() => openProtectedPath("/assets")}>
                                    <Search />
                                </button>
                                <button
                                    type="button"
                                    aria-label={contextTab === "image" ? "查看项目" : "筛选图片素材"}
                                    title={contextTab === "image" ? "查看项目" : "筛选图片素材"}
                                    onClick={() => setContextTab((value) => (value === "image" ? "projects" : "image"))}
                                >
                                    <SlidersHorizontal />
                                </button>
                            </div>
                        </OceanReveal>
                        <OceanReveal className={styles.panelRevealBody} delay={120} distance={14}>
                            <div className={styles.contextTabs} role="tablist" aria-label="项目与素材分类">
                                {CONTEXT_TABS.map((tab) => (
                                    <button key={tab.id} type="button" role="tab" aria-selected={contextTab === tab.id} className={contextTab === tab.id ? styles.contextTabActive : undefined} onClick={() => setContextTab(tab.id)}>
                                        {tab.label}
                                    </button>
                                ))}
                            </div>
                            <div className={styles.contextContent}>
                                {contextTab === "projects" ? (
                                    authenticated && projectsQuery.isLoading ? (
                                        <div className={styles.projectSkeleton} aria-label="项目加载中">
                                            {Array.from({ length: 3 }, (_, index) => (
                                                <span key={index} />
                                            ))}
                                        </div>
                                    ) : contextProjects.length ? (
                                        <div className={styles.projectList}>
                                            {contextProjects.map((item, index) => (
                                                <Link key={item.id} href={item.href} onClick={(event) => guardProtectedLink(event, () => openProtectedPath(item.href))}>
                                                    <span className={styles.projectIcon} data-tone={index % 3}>
                                                        <Folder aria-hidden="true" />
                                                    </span>
                                                    <span>
                                                        <strong>{item.title}</strong>
                                                        <small>{item.meta}</small>
                                                    </span>
                                                    <MoreHorizontal aria-hidden="true" />
                                                </Link>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className={styles.emptyContext}>
                                            <Folder />
                                            <strong>还没有项目</strong>
                                            <button type="button" onClick={() => openProtectedPath("/canvas?mode=new")}>
                                                新建画布
                                            </button>
                                        </div>
                                    )
                                ) : contextTab === "model" ? (
                                    <div className={styles.emptyContext}>
                                        <Bot />
                                        <strong>模型由 Agent 智能匹配</strong>
                                        <p>进入创作时按任务能力、质量与速度选择公开模型。</p>
                                        <button type="button" onClick={() => startCreating("", "agent")}>
                                            开始创作
                                        </button>
                                    </div>
                                ) : assetsQuery.isLoading ? (
                                    <div className={styles.assetSkeleton} aria-label="素材加载中">
                                        {Array.from({ length: 6 }, (_, index) => (
                                            <span key={index} />
                                        ))}
                                    </div>
                                ) : assetsQuery.isError ? (
                                    <div className={styles.emptyContext}>
                                        <Images />
                                        <strong>素材暂时无法加载</strong>
                                        <button type="button" onClick={() => void assetsQuery.refetch()}>
                                            重新加载
                                        </button>
                                    </div>
                                ) : (
                                    <AssetGrid assets={assetsQuery.data?.assets || []} kind={contextTab} onOpen={() => openProtectedPath("/assets")} />
                                )}
                            </div>
                            <button type="button" className={styles.contextFooter} onClick={() => openProtectedPath(contextTab === "projects" ? "/canvas" : "/assets")}>
                                查看全部{contextTab === "projects" ? "项目" : "素材"} <ArrowRight />
                            </button>
                        </OceanReveal>
                    </OceanGlassCard>
                </div>
            </div>
        </main>
    );
}

function QuickAction({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
    return (
        <OceanMagnetic>
            <button type="button" onClick={onClick}>
                <span>
                    <Icon aria-hidden="true" />
                </span>
                {label}
            </button>
        </OceanMagnetic>
    );
}

function AssetGrid({ assets, kind, onOpen }: { assets: Asset[]; kind: Exclude<ContextTab, "projects" | "model">; onOpen: () => void }) {
    const fallback = Array.from({ length: 6 }, (_, index) => ({
        id: `${kind}-${index}`,
        title: ["品牌视觉参考", "产品概念素材", "项目构思草图"][index % PREVIEWS.length],
        preview: PREVIEWS[index % PREVIEWS.length],
        kind,
    }));
    const items = assets.length ? assets.slice(0, 6).map((asset, index) => ({ id: asset.id, title: asset.title, preview: assetPreview(asset) || PREVIEWS[index % PREVIEWS.length], kind: asset.kind })) : fallback;
    return (
        <button type="button" className={styles.assetGrid} onClick={onOpen} aria-label="打开素材库">
            {items.map((item) => (
                <span key={item.id} className={styles.assetItem}>
                    <OceanTilt className={styles.assetTilt}>
                        <img src={item.preview} alt={item.title} />
                    </OceanTilt>
                    {item.kind === "video" ? <Play aria-hidden="true" /> : item.kind === "audio" ? <AudioLines aria-hidden="true" /> : item.kind === "text" ? <FileText aria-hidden="true" /> : null}
                    <small>{item.title}</small>
                </span>
            ))}
        </button>
    );
}

function assetPreview(asset: Asset) {
    if (asset.coverUrl) return imagePreviewUrl(asset.coverUrl, 480);
    if (asset.kind === "image") return imagePreviewUrl(asset.data.serverUrl || asset.data.dataUrl, 480);
    return "";
}

function formatRelativeTime(value: string) {
    const timestamp = new Date(value).getTime();
    if (!Number.isFinite(timestamp)) return "最近更新";
    const minutes = Math.max(0, Math.round((Date.now() - timestamp) / 60_000));
    if (minutes < 60) return `${Math.max(1, minutes)} 分钟前`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} 小时前`;
    const days = Math.round(hours / 24);
    return days === 1 ? "昨天" : `${days} 天前`;
}

function guardProtectedLink(event: MouseEvent<HTMLAnchorElement>, navigate: () => void) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate();
}
