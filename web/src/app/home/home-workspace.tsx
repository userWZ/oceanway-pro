"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowUp, AudioLines, Bot, FileText, Folder, Image as ImageIcon, Images, Maximize2, MoreHorizontal, Paperclip, Play, Search, SlidersHorizontal, Sparkles, Upload, Video } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState, type MouseEvent } from "react";

import { UserStatusActions } from "@/components/layout/user-status-actions";
import type { Asset, AssetKind } from "@/lib/library-asset-contract";
import { imagePreviewUrl } from "@/lib/media-image-url";
import type { CreateAgentMode } from "@/lib/create-agent-prompt";
import { listCanvasProjectSummaries } from "@/services/api/canvas-projects";
import { listLibraryAssetPage } from "@/services/api/library-assets";
import { useHomeActions } from "./home-actions";
import { LiquidGlassLens } from "./liquid-glass-lens";
import styles from "./home-workspace.module.css";

type SurfaceMode = "agent" | "image" | "video" | "audio";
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

const MODE_OPTIONS: Array<{ id: SurfaceMode; label: string; description: string; icon: typeof Sparkles; agentMode: CreateAgentMode }> = [
    { id: "agent", label: "智能模式", description: "自动拆解需求并匹配创作能力", icon: Sparkles, agentMode: "agent" },
    { id: "image", label: "AI 绘图", description: "生成、改绘与视觉探索", icon: ImageIcon, agentMode: "image" },
    { id: "video", label: "AI 视频", description: "从脚本到动态镜头", icon: Video, agentMode: "video" },
    { id: "audio", label: "AI 音频", description: "旁白、配音与声音内容", icon: AudioLines, agentMode: "audio" },
];

const EXAMPLES: Record<SurfaceMode, string[]> = {
    agent: ["把零散灵感整理成一套创作方案", "生成一张科幻城市概念图", "制作一段产品宣传视频", "在画布里继续完善这个想法"],
    image: ["生成电影感的未来城市概念图", "为美妆新品制作竖版宣传海报", "为电商产品生成详情页", "把参考图改成清透夏日广告"],
    video: ["制作一段 10 秒新品发布短片", "生成竖屏咖啡品牌氛围广告", "让镜头缓慢向前推进", "制作一段产品功能演示视频"],
    audio: ["生成温暖自然的品牌介绍旁白", "制作沉稳的发布会开场音频", "将文案转换为轻快女声配音", "为短片生成自然男声旁白"],
};

const CONTEXT_TABS: Array<{ id: ContextTab; label: string }> = [
    { id: "projects", label: "项目" },
    { id: "image", label: "图片" },
    { id: "video", label: "视频" },
    { id: "audio", label: "音频" },
    { id: "text", label: "文档" },
    { id: "model", label: "模型" },
];

export function HomeWorkspace() {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const [prompt, setPrompt] = useState("");
    const [mode, setMode] = useState<SurfaceMode>("agent");
    const [contextTab, setContextTab] = useState<ContextTab>("projects");
    const { authenticated, openProtectedPath, startCreating } = useHomeActions();
    const projectsQuery = useQuery({ queryKey: ["home", "canvas-projects"], queryFn: () => listCanvasProjectSummaries({ page: 1, pageSize: 6 }), enabled: authenticated, staleTime: 30_000 });
    const assetsQuery = useQuery({
        queryKey: ["home", "library-assets", contextTab],
        queryFn: () => listLibraryAssetPage({ page: 1, pageSize: 6, kind: contextTab === "projects" || contextTab === "model" ? undefined : contextTab }),
        enabled: authenticated && contextTab !== "projects" && contextTab !== "model",
        staleTime: 30_000,
    });

    const selectedMode = MODE_OPTIONS.find((item) => item.id === mode) || MODE_OPTIONS[0];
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

    const submit = () => {
        if (!prompt.trim()) {
            textareaRef.current?.focus();
            return;
        }
        startCreating(prompt, selectedMode.agentMode);
    };

    return (
        <main className={styles.root}>
            <div className={styles.viewport}>
                <header className={styles.workspaceUtility} aria-label="工作空间状态">
                    <div className={styles.desktopStatus}>
                        <span className={styles.serviceStatus}>
                            <i /> 所有服务运行正常
                        </span>
                        <UserStatusActions />
                    </div>
                </header>

                <div className={styles.workspaceGrid}>
                    <LiquidGlassLens className={styles.agentPanel} role="region" aria-label="Agent 指令台" style={{ width: "min(100%, 820px)" }}>
                        <section className={styles.agentPanelContent} aria-label="Agent 指令台内容">
                            <div className={styles.agentHeading}>
                                <span className={styles.agentIdentity}>
                                    <span className={styles.agentGlyph}>
                                        <Sparkles aria-hidden="true" />
                                    </span>
                                    <span>
                                        <strong>Agent 指令台</strong>
                                        <small>{selectedMode.description}</small>
                                    </span>
                                </span>
                                <span className={styles.agentStatus}>
                                    <i aria-hidden="true" /> 智能路由
                                </span>
                            </div>
                            <div className={styles.composerSurface}>
                                <div className={styles.promptRow}>
                                    <label htmlFor="home-workspace-prompt" className={styles.srOnly}>
                                        描述你想创作的内容
                                    </label>
                                    <textarea
                                        ref={textareaRef}
                                        id="home-workspace-prompt"
                                        value={prompt}
                                        maxLength={4000}
                                        onChange={(event) => setPrompt(event.target.value)}
                                        onKeyDown={(event) => {
                                            if (event.nativeEvent.isComposing || event.shiftKey || event.key !== "Enter") return;
                                            event.preventDefault();
                                            submit();
                                        }}
                                        placeholder="输入你的创作想法、脚本或画面要求"
                                        rows={3}
                                    />
                                    <span className={styles.promptHint}>{prompt ? `${prompt.length} / 4000` : "Enter 发送 · Shift + Enter 换行"}</span>
                                </div>

                                <div className={styles.exampleRow} aria-label="示例提示词">
                                    {EXAMPLES[mode].map((example) => (
                                        <button key={example} type="button" onClick={() => setPrompt(example)}>
                                            {example}
                                        </button>
                                    ))}
                                </div>

                                <div className={styles.composerFooter}>
                                    <div className={styles.modeBar} role="group" aria-label="创作模式">
                                        {MODE_OPTIONS.map((item) => {
                                            const Icon = item.icon;
                                            return (
                                                <button key={item.id} type="button" className={mode === item.id ? styles.modeActive : undefined} onClick={() => setMode(item.id)} aria-pressed={mode === item.id}>
                                                    <span className={styles.modeIcon}>
                                                        <Icon aria-hidden="true" />
                                                    </span>
                                                    <span>{item.label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <div className={styles.promptActions}>
                                        <button type="button" className={styles.iconControl} onClick={() => openProtectedPath("/assets")} aria-label="从素材库添加参考" title="从素材库添加参考">
                                            <Paperclip aria-hidden="true" />
                                            <span>添加参考</span>
                                        </button>
                                        <button type="button" className={styles.sendControl} data-ready={prompt.trim() ? "true" : "false"} onClick={submit} aria-label="开始创作" title="开始创作">
                                            <ArrowUp aria-hidden="true" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </LiquidGlassLens>

                    <section className={`${styles.recentPanel} liquid-glass`} aria-labelledby="recent-canvas-title">
                        <div className={styles.panelHeader}>
                            <h2 id="recent-canvas-title">最近画布</h2>
                            <Link href="/canvas" onClick={(event) => guardProtectedLink(event, () => openProtectedPath("/canvas"))}>
                                打开画布 <Maximize2 aria-hidden="true" />
                            </Link>
                            <button type="button" aria-label="画布更多操作" title="画布更多操作">
                                <MoreHorizontal />
                            </button>
                        </div>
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
                                            <Image src={item.preview} alt="" fill loading="eager" fetchPriority={index === 0 ? "high" : "auto"} sizes="(max-width: 760px) 88vw, 240px" />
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
                    </section>

                    <nav className={`${styles.quickDock} liquid-glass`} aria-label="快速创建">
                        <QuickAction icon={Maximize2} label="新建画布" onClick={() => openProtectedPath("/canvas?mode=new")} />
                        <QuickAction icon={Upload} label="导入文件" onClick={() => openProtectedPath("/canvas")} />
                        <QuickAction icon={ImageIcon} label="AI 生图" onClick={() => startCreating("", "image")} />
                        <QuickAction icon={Video} label="AI 视频" onClick={() => startCreating("", "video")} />
                        <QuickAction icon={AudioLines} label="AI 音频" onClick={() => startCreating("", "audio")} />
                    </nav>

                    <aside className={`${styles.contextPanel} liquid-glass`} aria-labelledby="context-title">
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
                    </aside>
                </div>
            </div>
        </main>
    );
}

function QuickAction({ icon: Icon, label, onClick }: { icon: typeof Sparkles; label: string; onClick: () => void }) {
    return (
        <button type="button" onClick={onClick}>
            <span>
                <Icon aria-hidden="true" />
            </span>
            {label}
        </button>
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
                    <img src={item.preview} alt={item.title} />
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
