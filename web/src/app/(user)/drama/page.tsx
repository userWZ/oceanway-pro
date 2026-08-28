"use client";

import { useEffect, useState } from "react";
import { App, Input, InputNumber, Segmented } from "antd";
import { Activity, Archive, Clapperboard, Film, Layers3, Plus, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useUserStore } from "@/stores/use-user-store";
import { OceanContentCard, OceanDialog, OceanGlassCard, OceanLoadingShell, OceanReveal, OceanStatusCluster } from "@/components/ocean";
import { Button } from "@/components/ui";
import { normalizeDramaImageSize } from "@/lib/drama-image-size";

import { DramaProjectCard } from "./components/drama-project-card";
import { useDramaStore } from "./stores/use-drama-store";

import styles from "./drama-list.module.css";

export default function DramaPage() {
    const router = useRouter();
    const { message } = App.useApp();
    const hydrated = useDramaStore((state) => state.hydrated);
    const hydrate = useDramaStore((state) => state.hydrate);
    const syncError = useDramaStore((state) => state.syncError);
    const projects = useDramaStore((state) => state.summaries);
    const projectTotal = useDramaStore((state) => state.summaryTotal);
    const loadingMore = useDramaStore((state) => state.summaryLoadingMore);
    const loadMore = useDramaStore((state) => state.loadMore);
    const createProject = useDramaStore((state) => state.createProject);
    const userId = useUserStore((state) => state.user?.id || "");
    const [open, setOpen] = useState(false);
    const [title, setTitle] = useState("");
    const [summary, setSummary] = useState("");
    const [style, setStyle] = useState("电影感国漫");
    const [ratio, setRatio] = useState("9:16");
    const [customWidth, setCustomWidth] = useState(1080);
    const [customHeight, setCustomHeight] = useState(1920);
    const [creating, setCreating] = useState(false);
    const episodeCount = projects.reduce((total, project) => total + project.episodeCount, 0);
    const pendingCount = projects.reduce((total, project) => total + project.pendingTaskCount, 0);
    useEffect(() => {
        void hydrate();
    }, [hydrate, userId]);
    const create = async () => {
        if (!title.trim()) return message.warning("请输入项目名称");
        const normalizedSize = normalizeDramaImageSize(ratio);
        if (!normalizedSize) return message.warning("请输入有效的短剧尺寸");
        setCreating(true);
        try {
            const id = await createProject({ title: title.trim(), summary: summary.trim(), style: style.trim(), ratio: normalizedSize });
            setOpen(false);
            setTitle("");
            setSummary("");
            router.push(`/drama/${id}`);
        } catch (error) {
            message.error(error instanceof Error ? error.message : "短剧项目创建失败");
        } finally {
            setCreating(false);
        }
    };
    const activeCount = projects.filter((project) => project.status === "active").length;
    const archivedCount = projects.filter((project) => project.status === "archived").length;

    return (
        <main className={styles.page} data-ocean-page="drama-list">
            <div className={styles.container}>
                <OceanReveal>
                    <header className={styles.header}>
                        <div className="min-w-0">
                            <div className={styles.eyebrow}>
                                <span className={styles.eyebrowIcon}>
                                    <Clapperboard className="size-4" aria-hidden="true" />
                                </span>
                                内容工作室
                            </div>
                            <h1 className={styles.title}>短剧项目</h1>
                            <p className={styles.description}>从故事结构、角色与场景开始，集中管理每条短剧生产线。打开项目后继续编辑脚本、分镜和生成任务。</p>
                        </div>
                        <OceanStatusCluster
                            label="短剧项目状态"
                            items={[
                                { id: "sync", label: "同步状态", detail: hydrated ? "已同步" : syncError ? "需要重试" : "同步中", tone: hydrated ? "success" : syncError ? "danger" : "info", loading: !hydrated && !syncError },
                                { id: "active", label: "进行中", detail: `${activeCount} 个项目`, tone: "neutral" },
                                { id: "tasks", label: "执行任务", detail: `${pendingCount} 个待处理`, tone: pendingCount ? "warning" : "neutral" },
                            ]}
                        />
                    </header>
                </OceanReveal>

                <OceanReveal delay={60}>
                    <section className={styles.overview} aria-label="短剧项目概览">
                        <OceanContentCard
                            className={styles.metricCard}
                            title={<span className={styles.metricValue}>{projectTotal}</span>}
                            description="全部项目"
                            meta={<span className={styles.metricMeta}>{projects.length} 个已加载</span>}
                            media={
                                <span className={styles.metricMedia}>
                                    <Layers3 className="size-4" aria-hidden="true" />
                                </span>
                            }
                        />
                        <OceanContentCard
                            className={styles.metricCard}
                            title={<span className={styles.metricValue}>{episodeCount}</span>}
                            description="已规划集数"
                            meta={<span className={styles.metricMeta}>按当前页项目汇总</span>}
                            media={
                                <span className={styles.metricMedia}>
                                    <Film className="size-4" aria-hidden="true" />
                                </span>
                            }
                        />
                        <OceanContentCard
                            className={styles.metricCard}
                            title={<span className={styles.metricValue}>{pendingCount}</span>}
                            description="执行中任务"
                            meta={<span className={styles.metricMeta}>{pendingCount ? "需要继续关注" : "当前没有排队任务"}</span>}
                            media={
                                <span className={styles.metricMedia}>
                                    <Activity className="size-4" aria-hidden="true" />
                                </span>
                            }
                        />
                        <OceanGlassCard as="section" variant="panel" className={styles.actionPanel} aria-label="短剧项目操作">
                            <div className={styles.actionCopy}>
                                <p className={styles.actionLabel}>短剧生产线</p>
                                <p className={styles.actionHint}>{archivedCount ? `${archivedCount} 个项目已归档 · ` : ""}创建项目后即可进入脚本与分镜工作区。</p>
                            </div>
                            <Button variant="primary" size="sm" leadingIcon={<Plus aria-hidden="true" />} disabled={!hydrated} onClick={() => setOpen(true)}>
                                新建短剧
                            </Button>
                        </OceanGlassCard>
                    </section>
                </OceanReveal>

                {syncError ? (
                    <div className={styles.syncError} role="alert">
                        <TriangleAlert className={styles.syncIcon} size={15} aria-hidden="true" />
                        <span>项目服务暂不可用：{syncError}</span>
                    </div>
                ) : null}

                {!hydrated ? (
                    <OceanGlassCard as="section" variant="panel" className={styles.stateCard} aria-live="polite">
                        <OceanLoadingShell label="正在加载短剧项目…" />
                    </OceanGlassCard>
                ) : projects.length ? (
                    <>
                        <section className={styles.projectSection} aria-labelledby="drama-list-title">
                            <div className={styles.sectionHeading}>
                                <div>
                                    <p className={styles.sectionLabel}>项目列表</p>
                                    <h2 id="drama-list-title" className={styles.sectionTitle}>
                                        继续你的短剧创作
                                    </h2>
                                </div>
                                <span className={styles.sectionMeta}>
                                    {projects.length} / {projectTotal} 个项目
                                </span>
                            </div>
                            <div className={styles.grid}>
                                {projects.map((project, index) => (
                                    <OceanReveal key={project.id} className={styles.cardReveal} delay={Math.min(index * 35, 210)}>
                                        <DramaProjectCard project={project} />
                                    </OceanReveal>
                                ))}
                            </div>
                        </section>
                        {projects.length < projectTotal ? (
                            <div className={styles.pagination}>
                                <Button variant="secondary" loading={loadingMore} onClick={() => void loadMore()}>
                                    加载更多
                                </Button>
                            </div>
                        ) : null}
                    </>
                ) : (
                    <OceanGlassCard as="section" variant="panel" className={styles.emptyCard}>
                        <span className={styles.emptyIcon}>
                            <Archive className="size-5" aria-hidden="true" />
                        </span>
                        <h2 className={styles.emptyTitle}>还没有短剧项目</h2>
                        <p className={styles.emptyDescription}>从剧本结构开始创建第一条短剧生产线，角色、场景和分镜会在项目内继续展开。</p>
                        <Button variant="primary" size="sm" className="mt-5" leadingIcon={<Plus aria-hidden="true" />} onClick={() => setOpen(true)}>
                            新建第一个项目
                        </Button>
                    </OceanGlassCard>
                )}
            </div>
            <OceanDialog
                title="新建短剧项目"
                open={open}
                width={520}
                destroyOnHidden
                style={{ maxWidth: "calc(100vw - 24px)" }}
                styles={{ body: { paddingTop: 4 } }}
                confirmLoading={creating}
                onCancel={() => setOpen(false)}
                onOk={() => void create()}
                okText="创建并进入"
                cancelText="取消"
                okButtonProps={{ className: "!h-9" }}
                cancelButtonProps={{ className: "!h-9" }}
            >
                <div className={styles.form}>
                    <div className={styles.field}>
                        <label htmlFor="drama-project-title" className={styles.fieldLabel}>
                            项目名称
                        </label>
                        <Input id="drama-project-title" className="!h-9" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="例如：月影长安" />
                    </div>
                    <div className={styles.field}>
                        <label htmlFor="drama-project-summary" className={styles.fieldLabel}>
                            故事简介
                        </label>
                        <Input.TextArea id="drama-project-summary" value={summary} onChange={(event) => setSummary(event.target.value)} autoSize={{ minRows: 2, maxRows: 3 }} placeholder="一句话说明人物、冲突和目标" />
                    </div>
                    <div className={styles.field}>
                        <label htmlFor="drama-project-style" className={styles.fieldLabel}>
                            视觉风格
                        </label>
                        <Input id="drama-project-style" className="!h-9" value={style} onChange={(event) => setStyle(event.target.value)} />
                    </div>
                    <div className={styles.field}>
                        <span className={styles.fieldLabel}>生成尺寸</span>
                        <div className="min-w-0">
                            <Segmented
                                block
                                className="!w-full"
                                value={ratio.includes("x") ? "custom" : ratio}
                                options={[
                                    { label: "9:16", value: "9:16" },
                                    { label: "16:9", value: "16:9" },
                                    { label: "自定义", value: "custom" },
                                ]}
                                onChange={(value) => setRatio(value === "custom" ? `${customWidth}x${customHeight}` : String(value))}
                            />
                        </div>
                        {ratio.includes("x") ? (
                            <div className={styles.customSize}>
                                <InputNumber
                                    className="!w-full"
                                    min={256}
                                    value={customWidth}
                                    prefix="W"
                                    onChange={(value) => {
                                        const width = Number(value) || 256;
                                        setCustomWidth(width);
                                        setRatio(`${width}x${customHeight}`);
                                    }}
                                />
                                <span className={styles.sizeSeparator}>×</span>
                                <InputNumber
                                    className="!w-full"
                                    min={256}
                                    value={customHeight}
                                    prefix="H"
                                    onChange={(value) => {
                                        const height = Number(value) || 256;
                                        setCustomHeight(height);
                                        setRatio(`${customWidth}x${height}`);
                                    }}
                                />
                            </div>
                        ) : null}
                    </div>
                </div>
            </OceanDialog>
        </main>
    );
}
