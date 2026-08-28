"use client";

import { App, Input, Pagination, Segmented, Select } from "antd";
import { AlertCircle, ArrowUpFromLine, Ban, Compass, Copy, Eye, Film, GalleryVerticalEnd, Image as ImageIcon, Layers3, Pencil, Plus, RefreshCw, Scale, Search, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { OceanContentCard, OceanDialog, OceanGlassCard, OceanLoadingShell, OceanReveal, OceanStatusCluster, OceanUtilityControl } from "@/components/ocean";
import { Button } from "@/components/ui";
import { useCopyText } from "@/hooks/use-copy-text";
import { imagePreviewUrl } from "@/lib/media-image-url";
import {
    deleteWorkPublication,
    listWorkPublications,
    relistWorkPublication,
    revokeWorkPublication,
    submitWorkPublication,
    type WorkPublication,
    type WorkPublicationModerationStatus,
    type WorkPublicationSourceType,
} from "@/services/api/work-publications";
import { submitWorkAppeal } from "@/services/api/work-governance";
import { WorkPublicationEditor } from "./components/work-publication-editor";
import { formatWorkTime, SOURCE_TYPE_LABELS, VISIBILITY_LABELS, workSharePath, workStatusLabel, WORK_STATUS_OPTIONS } from "./work-publication-values";
import styles from "./works-page.module.css";

const PAGE_SIZE = 10;

export default function WorksPage() {
    const { message, modal } = App.useApp();
    const copyText = useCopyText();
    const searchParams = useSearchParams();
    const initialSource = useMemo(() => parseInitialSource(searchParams.get("sourceType"), searchParams.get("sourceId")), [searchParams]);
    const autoOpenedRef = useRef(false);
    const requestIdRef = useRef(0);
    const [items, setItems] = useState<WorkPublication[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState<WorkPublicationModerationStatus | "all">("all");
    const [keyword, setKeyword] = useState("");
    const [debouncedKeyword, setDebouncedKeyword] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionId, setActionId] = useState("");
    const [editorOpen, setEditorOpen] = useState(false);
    const [editingWorkId, setEditingWorkId] = useState<string>();
    const [appealWork, setAppealWork] = useState<WorkPublication>();
    const [appealDescription, setAppealDescription] = useState("");

    useEffect(() => {
        const timer = window.setTimeout(() => setDebouncedKeyword(keyword.trim()), 300);
        return () => window.clearTimeout(timer);
    }, [keyword]);

    const load = useCallback(async () => {
        const requestId = ++requestIdRef.current;
        setLoading(true);
        setError("");
        try {
            const result = await listWorkPublications({ page, pageSize: PAGE_SIZE, status: status === "all" ? undefined : status, keyword: debouncedKeyword || undefined });
            if (requestId !== requestIdRef.current) return;
            setItems(result.items);
            setTotal(result.total);
        } catch (loadError) {
            if (requestId !== requestIdRef.current) return;
            setItems([]);
            setTotal(0);
            setError(loadError instanceof Error ? loadError.message : "作品列表加载失败");
        } finally {
            if (requestId === requestIdRef.current) setLoading(false);
        }
    }, [debouncedKeyword, page, status]);

    useEffect(() => {
        void load();
    }, [load]);

    useEffect(() => {
        if (!initialSource || autoOpenedRef.current) return;
        autoOpenedRef.current = true;
        setEditingWorkId(undefined);
        setEditorOpen(true);
    }, [initialSource]);

    const openCreate = () => {
        setEditingWorkId(undefined);
        setEditorOpen(true);
    };

    const submit = async (work: WorkPublication) => {
        setActionId(work.id);
        try {
            await submitWorkPublication(work.id);
            message.success("作品已提交审核");
            await load();
        } catch (submitError) {
            message.error(submitError instanceof Error ? submitError.message : "提交审核失败");
        } finally {
            setActionId("");
        }
    };

    const takeDown = (work: WorkPublication) => {
        modal.confirm({
            title: "下架这个作品？",
            content: "下架后公开链接和媒体将立即不可访问；需要彻底移除时，可在下架后继续删除作品。",
            okText: "确认下架",
            cancelText: "取消",
            okButtonProps: { danger: true },
            onOk: async () => {
                setActionId(work.id);
                try {
                    await revokeWorkPublication(work.id);
                    message.success("作品已下架");
                    await load();
                } catch (takeDownError) {
                    message.error(takeDownError instanceof Error ? takeDownError.message : "下架失败");
                    throw takeDownError;
                } finally {
                    setActionId("");
                }
            },
        });
    };

    const relist = (work: WorkPublication) => {
        modal.confirm({
            title: "重新上架这个作品？",
            content: "将恢复最近一次已审核通过的公开版本，作品链接和广场展示会重新生效。",
            okText: "确认上架",
            cancelText: "取消",
            onOk: async () => {
                setActionId(work.id);
                try {
                    await relistWorkPublication(work.id);
                    message.success("作品已重新上架");
                    await load();
                } catch (relistError) {
                    message.error(relistError instanceof Error ? relistError.message : "重新上架失败");
                    throw relistError;
                } finally {
                    setActionId("");
                }
            },
        });
    };

    const remove = (work: WorkPublication) => {
        modal.confirm({
            title: "永久删除这个作品？",
            content: "作品发布记录、全部版本快照和互动记录会被永久删除，原始素材、画布或短剧项目不会删除。此操作无法撤销。",
            okText: "永久删除",
            cancelText: "取消",
            okButtonProps: { danger: true },
            onOk: async () => {
                setActionId(work.id);
                try {
                    await deleteWorkPublication(work.id);
                    message.success("作品已永久删除");
                    await load();
                } catch (deleteError) {
                    message.error(deleteError instanceof Error ? deleteError.message : "删除失败");
                    throw deleteError;
                } finally {
                    setActionId("");
                }
            },
        });
    };

    const appeal = async () => {
        const work = appealWork;
        const version = work?.currentVersion;
        if (!work || !version) return;
        if (appealDescription.trim().length < 5) return message.warning("请至少填写 5 个字的申诉说明");
        setActionId(work.id);
        try {
            await submitWorkAppeal(work.id, { versionId: version.id, description: appealDescription.trim() });
            message.success("申诉已提交，管理员会进行复核");
            setAppealWork(undefined);
            setAppealDescription("");
        } catch (appealError) {
            message.error(appealError instanceof Error ? appealError.message : "提交申诉失败");
        } finally {
            setActionId("");
        }
    };

    const publishedCount = items.filter((work) => work.lifecycleStatus === "active" && Boolean(work.publishedVersionId)).length;
    const reviewCount = items.filter((work) => work.lifecycleStatus === "active" && work.currentVersion?.moderationStatus === "pending").length;
    const actionCount = items.filter((work) => work.lifecycleStatus === "active" && (work.currentVersion?.moderationStatus === "draft" || work.currentVersion?.moderationStatus === "rejected")).length;

    return (
        <main className={styles.page} data-ocean-page="works">
            <div className={styles.container}>
                <OceanReveal>
                    <header className={styles.header}>
                        <div className="min-w-0">
                            <div className={styles.eyebrow}>
                                <span className={styles.eyebrowIcon}>
                                    <GalleryVerticalEnd className="size-4" aria-hidden="true" />
                                </span>
                                发布中心
                            </div>
                            <h1 className={styles.title}>作品管理</h1>
                            <p className={styles.description}>管理草稿、审核状态和当前公开版本；作品发布记录与原始创作空间保持独立。</p>
                        </div>
                        <div className={styles.headerActions}>
                            <Link href="/community" className={styles.linkButton} aria-label="浏览作品广场">
                                <Compass className="size-4" aria-hidden="true" />
                                <span>作品广场</span>
                            </Link>
                            <Button variant="ghost" size="icon" leadingIcon={<RefreshCw aria-hidden="true" />} loading={loading} onClick={() => void load()} aria-label="刷新作品列表" title="刷新作品列表" />
                            <Button variant="primary" size="sm" leadingIcon={<Plus aria-hidden="true" />} onClick={openCreate}>
                                发布作品
                            </Button>
                        </div>
                    </header>
                </OceanReveal>

                <OceanStatusCluster
                    className={styles.statusBar}
                    label="作品发布状态"
                    items={[
                        { id: "sync", label: "同步状态", detail: loading ? "同步中" : error ? "需要重试" : `${total} 个作品`, tone: error ? "danger" : loading ? "info" : "success", loading },
                        { id: "review", label: "审核中", detail: `${reviewCount} 个当前页作品`, tone: reviewCount ? "warning" : "neutral" },
                        { id: "published", label: "已公开", detail: `${publishedCount} 个当前页作品`, tone: "neutral" },
                    ]}
                />

                <OceanReveal delay={60}>
                    <section className={styles.overview} aria-label="作品管理概览">
                        <OceanContentCard
                            className={styles.metricCard}
                            title={<span className={styles.metricValue}>{total}</span>}
                            description="全部作品"
                            meta={<span className={styles.metricMeta}>{items.length} 个当前页</span>}
                            media={
                                <span className={styles.metricMedia}>
                                    <GalleryVerticalEnd className="size-4" aria-hidden="true" />
                                </span>
                            }
                        />
                        <OceanContentCard
                            className={styles.metricCard}
                            title={<span className={styles.metricValue}>{reviewCount}</span>}
                            description="审核中"
                            meta={<span className={styles.metricMeta}>{actionCount ? `${actionCount} 个可继续编辑` : "当前页暂无草稿待处理"}</span>}
                            media={
                                <span className={styles.metricMedia}>
                                    <Layers3 className="size-4" aria-hidden="true" />
                                </span>
                            }
                        />
                        <OceanContentCard
                            className={styles.metricCard}
                            title={<span className={styles.metricValue}>{publishedCount}</span>}
                            description="当前页已公开"
                            meta={<span className={styles.metricMeta}>可通过作品广场查看</span>}
                            media={
                                <span className={styles.metricMedia}>
                                    <Compass className="size-4" aria-hidden="true" />
                                </span>
                            }
                        />
                    </section>
                </OceanReveal>

                <OceanReveal delay={100}>
                    <OceanGlassCard as="section" variant="panel" className={styles.toolbar} aria-label="作品列表工具栏">
                        <div className={styles.toolbarTop}>
                            <div className={styles.toolbarCopy}>
                                <p className={styles.toolbarLabel}>发布记录</p>
                                <p className={styles.toolbarHint}>按审核状态筛选，搜索标题或作品链接；筛选和分页继续使用服务端发布契约。</p>
                            </div>
                            <span className={styles.sectionMeta}>{total ? `${Math.min((page - 1) * PAGE_SIZE + 1, total)}–${Math.min(page * PAGE_SIZE, total)} / ${total}` : "暂无记录"}</span>
                        </div>
                        <div className={styles.filters}>
                            <Input
                                className={styles.search}
                                allowClear
                                prefix={<Search className="size-4" aria-hidden="true" />}
                                placeholder="搜索标题或作品链接"
                                value={keyword}
                                onChange={(event) => {
                                    setKeyword(event.target.value);
                                    setPage(1);
                                }}
                                aria-label="搜索作品"
                            />
                            <div className={styles.segmentedWrap}>
                                <div className={styles.segmentedDesktop}>
                                    <Segmented
                                        className={styles.segmented}
                                        value={status}
                                        options={WORK_STATUS_OPTIONS}
                                        onChange={(value) => {
                                            setStatus(value as typeof status);
                                            setPage(1);
                                        }}
                                        aria-label="作品审核状态筛选"
                                    />
                                </div>
                                <div className={styles.selectMobile}>
                                    <Select
                                        className={styles.select}
                                        value={status}
                                        options={WORK_STATUS_OPTIONS}
                                        onChange={(value) => {
                                            setStatus(value);
                                            setPage(1);
                                        }}
                                        aria-label="作品审核状态筛选"
                                    />
                                </div>
                            </div>
                        </div>
                    </OceanGlassCard>
                </OceanReveal>

                <section className={styles.collection} aria-live="polite" aria-labelledby="works-list-title">
                    <div className={styles.sectionHeading}>
                        <div>
                            <p className={styles.sectionLabel}>已保存发布</p>
                            <h2 id="works-list-title" className={styles.sectionTitle}>
                                继续管理你的作品
                            </h2>
                        </div>
                        {total ? <span className={styles.sectionMeta}>{total} 项</span> : null}
                    </div>

                    {error ? (
                        <OceanGlassCard as="section" variant="panel" className={styles.errorCard} role="alert">
                            <span className={styles.errorIcon}>
                                <AlertCircle className="size-5" aria-hidden="true" />
                            </span>
                            <h3 className={styles.errorTitle}>作品列表暂时无法加载</h3>
                            <p className={styles.errorCopy}>{error}</p>
                            <Button variant="secondary" size="sm" className="mt-4" leadingIcon={<RefreshCw aria-hidden="true" />} onClick={() => void load()}>
                                重新加载
                            </Button>
                        </OceanGlassCard>
                    ) : loading && !items.length ? (
                        <OceanGlassCard as="section" variant="panel" className={styles.stateCard} aria-live="polite">
                            <OceanLoadingShell label="正在加载作品…" />
                        </OceanGlassCard>
                    ) : items.length ? (
                        <div className={`${styles.list} ${loading ? styles.refreshing : ""}`} aria-busy={loading || undefined} data-ocean-collection-state={loading ? "refreshing" : "ready"}>
                            {items.map((work, index) => (
                                <OceanReveal key={work.id} className={styles.cardReveal} delay={Math.min(index * 35, 210)}>
                                    <WorkPublicationCard
                                        work={work}
                                        busy={actionId === work.id}
                                        onEdit={() => {
                                            setEditingWorkId(work.id);
                                            setEditorOpen(true);
                                        }}
                                        onSubmit={() => void submit(work)}
                                        onTakeDown={() => takeDown(work)}
                                        onRelist={() => relist(work)}
                                        onDelete={() => remove(work)}
                                        onCopy={() => copyText(new URL(workSharePath(work.slug), window.location.origin).toString(), "作品链接已复制")}
                                        onPreview={() => window.open(workSharePath(work.slug), "_blank", "noopener,noreferrer")}
                                        onAppeal={() => {
                                            setAppealDescription("");
                                            setAppealWork(work);
                                        }}
                                    />
                                </OceanReveal>
                            ))}
                        </div>
                    ) : (
                        <OceanGlassCard as="section" variant="panel" className={styles.emptyCard}>
                            <span className={styles.emptyIcon}>
                                <GalleryVerticalEnd className="size-5" aria-hidden="true" />
                            </span>
                            <h3 className={styles.emptyTitle}>{keyword || status !== "all" ? "没有匹配的作品" : "还没有发布作品"}</h3>
                            <p className={styles.emptyDescription}>{keyword || status !== "all" ? "调整筛选条件后再试一次。" : "从素材、画布或短剧项目创建第一个可审核版本。"}</p>
                            <Button variant="primary" size="sm" className="mt-5" leadingIcon={<Plus aria-hidden="true" />} onClick={openCreate}>
                                发布第一个作品
                            </Button>
                        </OceanGlassCard>
                    )}
                </section>

                {total > PAGE_SIZE ? (
                    <div className={styles.pagination}>
                        <Pagination current={page} pageSize={PAGE_SIZE} total={total} showSizeChanger={false} size="small" onChange={setPage} />
                    </div>
                ) : null}
            </div>

            <WorkPublicationEditor
                open={editorOpen}
                workId={editingWorkId}
                initialSource={editingWorkId ? undefined : initialSource}
                onCancel={() => setEditorOpen(false)}
                onSaved={() => {
                    setEditorOpen(false);
                    void load();
                }}
            />
            <OceanDialog
                title="申诉恢复作品"
                open={Boolean(appealWork)}
                width={480}
                destroyOnHidden
                style={{ maxWidth: "calc(100vw - 24px)" }}
                okText="提交申诉"
                cancelText="取消"
                confirmLoading={Boolean(appealWork && actionId === appealWork.id)}
                okButtonProps={{ disabled: appealDescription.trim().length < 5 }}
                onOk={() => void appeal()}
                onCancel={() => !actionId && setAppealWork(undefined)}
            >
                <p className={styles.dialogCopy}>请说明下架判断需要复核的原因和可验证信息。申诉通过后，仅在没有其他线上版本时恢复该版本。</p>
                <Input.TextArea
                    className={styles.appealInput}
                    value={appealDescription}
                    rows={5}
                    maxLength={1000}
                    showCount
                    placeholder="例如：作品使用的素材均为本人原创，可提供创作记录进行核验"
                    onChange={(event) => setAppealDescription(event.target.value)}
                />
            </OceanDialog>
        </main>
    );
}

function parseInitialSource(sourceType: string | null, sourceId: string | null) {
    if ((sourceType === "media" || sourceType === "canvas" || sourceType === "drama") && sourceId) return { sourceType: sourceType as WorkPublicationSourceType, sourceId };
    return undefined;
}

type WorkPublicationCardProps = {
    work: WorkPublication;
    busy: boolean;
    onEdit: () => void;
    onSubmit: () => void;
    onTakeDown: () => void;
    onRelist: () => void;
    onDelete: () => void;
    onCopy: () => void;
    onPreview: () => void;
    onAppeal: () => void;
};

function WorkPublicationCard({ work, busy, onEdit, onSubmit, onTakeDown, onRelist, onDelete, onCopy, onPreview, onAppeal }: WorkPublicationCardProps) {
    const version = work.currentVersion;
    const [mediaFailed, setMediaFailed] = useState(false);
    const previewUrl = work.currentPreview?.previewUrl || "";

    useEffect(() => setMediaFailed(false), [previewUrl]);

    if (!version) return null;

    const active = work.lifecycleStatus === "active";
    const canSubmit = active && (version.moderationStatus === "draft" || version.moderationStatus === "rejected");
    const canEdit = active && version.moderationStatus !== "pending";
    const shareable = active && Boolean(work.publishedVersionId) && work.publishedVersion?.visibility !== "private";
    const sourceIcon = work.sourceType === "media" ? <ImageIcon className="size-4" aria-hidden="true" /> : work.sourceType === "canvas" ? <GalleryVerticalEnd className="size-4" aria-hidden="true" /> : <Film className="size-4" aria-hidden="true" />;
    const previewKind = work.currentPreview?.mediaType;
    const imageUrl = previewKind === "image" && previewUrl ? imagePreviewUrl(previewUrl, 640) : "";

    return (
        <OceanGlassCard as="section" role="article" variant="card" className={styles.workCard} data-work-id={work.id} data-work-state={active ? version.moderationStatus : "revoked"}>
            <div className={styles.cardGrid}>
                <div className={styles.preview} data-work-preview={previewKind || "empty"}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- the server-provided preview URL is already a bounded WebP variant. */}
                    {!mediaFailed && imageUrl ? <img src={imageUrl} alt={`${version.title} 预览`} loading="lazy" onError={() => setMediaFailed(true)} /> : null}
                    {!mediaFailed && previewKind === "video" && previewUrl ? <video src={previewUrl} muted playsInline preload="metadata" aria-label={`${version.title} 视频预览`} onError={() => setMediaFailed(true)} /> : null}
                    {(!previewUrl || mediaFailed || (previewKind !== "image" && previewKind !== "video")) && (
                        <div className={styles.previewFallback}>
                            <span className={styles.previewFallbackIcon}>{sourceIcon}</span>
                            <span className={styles.previewFallbackLabel}>{previewUrl && mediaFailed ? "预览暂不可用" : `${SOURCE_TYPE_LABELS[work.sourceType]}作品`}</span>
                        </div>
                    )}
                    {previewKind === "image" || previewKind === "video" ? (
                        <span className={styles.previewKind}>
                            {previewKind === "image" ? <ImageIcon className="size-3" aria-hidden="true" /> : <Film className="size-3" aria-hidden="true" />}
                            {previewKind === "image" ? "图片" : "视频"}
                        </span>
                    ) : null}
                </div>

                <div className={styles.cardContent}>
                    <div className={styles.cardHeading}>
                        <div className={styles.cardTitleGroup}>
                            <h2 className={styles.cardTitle} title={version.title}>
                                {version.title}
                            </h2>
                            <div className={styles.statusRow} aria-label="作品状态">
                                <StatusBadge status={active ? version.moderationStatus : "revoked"}>{active ? workStatusLabel(version.moderationStatus) : "已下架"}</StatusBadge>
                                {work.publishedVersion && work.publishedVersion.id !== version.id ? <span className={`${styles.statusBadge} ${styles.versionBadge}`}>线上 v{work.publishedVersion.versionNumber}</span> : null}
                            </div>
                        </div>
                        <span className={styles.cardSource} title={`${SOURCE_TYPE_LABELS[work.sourceType]}来源`}>
                            {sourceIcon}
                            {SOURCE_TYPE_LABELS[work.sourceType]}
                        </span>
                    </div>

                    <p className={styles.cardDescription}>{version.description || "暂未填写作品说明"}</p>
                    <div className={styles.cardMeta} aria-label="作品信息">
                        <span>v{version.versionNumber}</span>
                        <span>{VISIBILITY_LABELS[version.visibility]}</span>
                        <span>{work.viewCount} 次访问</span>
                        <span>更新于 {formatWorkTime(work.updatedAt)}</span>
                    </div>
                    {version.rejectionReason ? <div className={styles.rejection}>驳回原因：{version.rejectionReason}</div> : null}
                </div>
            </div>

            <div className={styles.cardActions} aria-label={`${version.title} 操作`}>
                {shareable ? (
                    <>
                        <OceanUtilityControl size="sm" icon={<Eye aria-hidden="true" />} label="预览" onClick={onPreview} />
                        <OceanUtilityControl size="sm" icon={<Copy aria-hidden="true" />} label="复制链接" onClick={onCopy} />
                    </>
                ) : null}
                {canEdit ? (
                    <Button variant="secondary" size="sm" leadingIcon={<Pencil aria-hidden="true" />} onClick={onEdit} disabled={busy}>
                        {version.moderationStatus === "approved" ? "创建新版本" : "编辑"}
                    </Button>
                ) : null}
                {active && version.moderationStatus === "taken_down" ? (
                    <Button variant="secondary" size="sm" leadingIcon={<Scale aria-hidden="true" />} onClick={onAppeal} disabled={busy}>
                        提交申诉
                    </Button>
                ) : null}
                {canSubmit ? (
                    <Button variant="primary" size="sm" leadingIcon={<Send aria-hidden="true" />} onClick={onSubmit} loading={busy}>
                        提交审核
                    </Button>
                ) : null}
                {active && work.publishedVersionId ? (
                    <Button variant="danger" size="sm" leadingIcon={<Ban aria-hidden="true" />} onClick={onTakeDown} disabled={busy}>
                        下架
                    </Button>
                ) : null}
                {!active ? (
                    <>
                        <Button variant="primary" size="sm" leadingIcon={<ArrowUpFromLine aria-hidden="true" />} onClick={onRelist} loading={busy}>
                            上架
                        </Button>
                        <Button variant="danger" size="sm" leadingIcon={<Trash2 aria-hidden="true" />} onClick={onDelete} disabled={busy}>
                            删除
                        </Button>
                    </>
                ) : null}
            </div>
        </OceanGlassCard>
    );
}

function StatusBadge({ status, children }: { status: WorkPublicationModerationStatus | "revoked"; children: string }) {
    const className = status === "pending" ? styles.statusPending : status === "approved" ? styles.statusApproved : status === "rejected" || status === "taken_down" || status === "revoked" ? styles.statusRejected : styles.statusDraft;
    return <span className={`${styles.statusBadge} ${className}`}>{children}</span>;
}
