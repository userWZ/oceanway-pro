"use client";

import { FileAudio, FileDown, FileUp, Film, FolderOpen, Plus, Search, Upload } from "lucide-react";
import { useRef, useState, type DragEvent as ReactDragEvent } from "react";
import { App, Button as AntButton, Form, Input, Pagination, Segmented, Select, Space, Typography } from "antd";
import { saveAs } from "file-saver";
import { useRouter } from "next/navigation";

import { OceanDialog, OceanGlassCard, OceanLoadingShell, OceanReveal, OceanStatusCluster } from "@/components/ocean";
import { Button, EmptyState } from "@/components/ui";
import { useCopyText } from "@/hooks/use-copy-text";
import { droppedFiles, leftDropTarget, preventFileDragEvent } from "@/lib/file-drop";
import { formatBytes } from "@/lib/image-utils";
import { mediaDownloadFileName } from "@/lib/media-file";
import { imagePreviewUrl, originalImageDownloadUrl, originalImageExtension, originalMediaDownloadUrl } from "@/lib/media-image-url";
import { uploadImage } from "@/services/image-storage";
import { uploadMediaFile } from "@/services/file-storage";
import { isPermanentServerMedia, serverMediaUrl } from "@/services/server-media-storage";
import { listAllLibraryAssets } from "@/services/api/library-assets";
import { cn } from "@/lib/utils";
import { useAssetStore, type Asset, type AssetKind, type AudioAsset, type ImageAsset, type VideoAsset } from "@/stores/use-asset-store";
import { useUserStore } from "@/stores/use-user-store";
import { exportAssets, readAssetPackage } from "./asset-transfer";
import styles from "./assets-page.module.css";

type AssetFormValues = {
    kind: AssetKind;
    title: string;
    coverUrl: string;
    tags: string[];
    source?: string;
    note?: string;
    content?: string;
};

type MediaDraft = ImageAsset["data"] | VideoAsset["data"] | AudioAsset["data"] | null;

const kindOptions = [
    { label: "全部", value: "all" },
    { label: "文本", value: "text" },
    { label: "图片", value: "image" },
    { label: "视频", value: "video" },
    { label: "音频", value: "audio" },
];

import { AssetCard, AssetPreviewModal } from "./asset-elements";
import { useAssetPage } from "./use-asset-page";

export default function AssetsPage() {
    const { message } = App.useApp();
    const router = useRouter();
    const copyText = useCopyText();
    const [form] = Form.useForm<AssetFormValues>();
    const coverInputRef = useRef<HTMLInputElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const assetInputRef = useRef<HTMLInputElement>(null);
    const userId = useUserStore((state) => state.user?.id || "");
    const addAsset = useAssetStore((state) => state.addAsset);
    const updateAsset = useAssetStore((state) => state.updateAsset);
    const removeAsset = useAssetStore((state) => state.removeAsset);
    const [keyword, setKeyword] = useState("");
    const [kindFilter, setKindFilter] = useState<AssetKind | "all">("all");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
    const [isAssetOpen, setIsAssetOpen] = useState(false);
    const [previewAsset, setPreviewAsset] = useState<Asset | null>(null);
    const [deletingAsset, setDeletingAsset] = useState<Asset | null>(null);
    const [isCoverDragActive, setIsCoverDragActive] = useState(false);
    const [isImageDragActive, setIsImageDragActive] = useState(false);
    const [formKind, setFormKind] = useState<AssetKind>("text");
    const [mediaDraft, setMediaDraft] = useState<MediaDraft>(null);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [importing, setImporting] = useState(false);
    const coverUrl = Form.useWatch("coverUrl", form) || "";
    const title = Form.useWatch("title", form) || "";
    const tags = Form.useWatch("tags", form) || [];
    const content = Form.useWatch("content", form) || "";
    const { assets, total, loading, error, reload } = useAssetPage({ userId, page, pageSize, kind: kindFilter, keyword });
    const ready = Boolean(userId);

    const openCreate = () => {
        setEditingAsset(null);
        setMediaDraft(null);
        setFormKind("text");
        form.setFieldsValue({ kind: "text", title: "", coverUrl: "", tags: [], source: "手动添加", note: "", content: "" });
        setIsAssetOpen(true);
    };

    const openEdit = (asset: Asset) => {
        setEditingAsset(asset);
        setFormKind(asset.kind);
        setMediaDraft(asset.kind === "text" ? null : asset.data);
        form.setFieldsValue({
            kind: asset.kind,
            title: asset.title,
            coverUrl: asset.coverUrl,
            tags: asset.tags || [],
            source: asset.source,
            note: asset.note,
            content: asset.kind === "text" ? asset.data.content : "",
        });
        setIsAssetOpen(true);
    };

    const saveAsset = async () => {
        setSaving(true);
        try {
            const values = await form.validateFields();
            let nextCover = values.coverUrl?.trim() || (values.kind === "image" && mediaDraft && "dataUrl" in mediaDraft ? mediaDraft.dataUrl : "");
            if (nextCover && !isPermanentServerMedia(undefined, nextCover)) nextCover = (await uploadImage(nextCover)).url;
            else nextCover = serverMediaUrl(undefined, nextCover);
            const base = {
                title: values.title.trim(),
                coverUrl: nextCover,
                tags: values.tags || [],
                source: values.source?.trim(),
                note: values.note?.trim(),
                metadata: editingAsset?.metadata || { source: "manual" },
            };

            if (values.kind === "text") {
                const asset = { ...base, kind: "text" as const, data: { content: (values.content || "").trim() } };
                await (editingAsset ? updateAsset(editingAsset.id, asset) : addAsset(asset));
            } else {
                if (!mediaDraft) throw new Error(`请选择${values.kind === "image" ? "图片" : values.kind === "video" ? "视频" : "音频"}文件`);
                const asset = { ...base, kind: values.kind, data: mediaDraft } as Parameters<typeof addAsset>[0];
                await (editingAsset ? updateAsset(editingAsset.id, asset) : addAsset(asset));
            }

            message.success(editingAsset ? "素材已更新" : "素材已保存");
            setIsAssetOpen(false);
            reload();
        } catch (error) {
            message.error(error instanceof Error ? error.message : "素材保存失败");
        } finally {
            setSaving(false);
        }
    };

    const readCoverFile = async (file?: File) => {
        if (!file) return;
        const image = await uploadImage(file);
        form.setFieldValue("coverUrl", image.url);
    };

    const readMediaFile = async (file?: File) => {
        if (!file || formKind === "text" || !file.type.startsWith(`${formKind}/`)) return message.warning(`请选择${formKind === "image" ? "图片" : formKind === "video" ? "视频" : "音频"}格式文件`);
        const media = formKind === "image" ? await uploadImage(file) : await uploadMediaFile(file, formKind);
        const draft: MediaDraft =
            formKind === "image"
                ? { dataUrl: media.url, storageKey: media.storageKey, serverUrl: media.url, width: media.width || 0, height: media.height || 0, bytes: media.bytes, mimeType: media.mimeType }
                : formKind === "video"
                  ? { url: media.url, storageKey: media.storageKey, serverUrl: media.url, width: media.width || 0, height: media.height || 0, bytes: media.bytes, mimeType: media.mimeType }
                  : { url: media.url, storageKey: media.storageKey, serverUrl: media.url, durationMs: "durationMs" in media ? media.durationMs : undefined, bytes: media.bytes, mimeType: media.mimeType };
        setMediaDraft(draft);
        if (formKind === "image" && !form.getFieldValue("coverUrl") && "dataUrl" in draft) form.setFieldValue("coverUrl", draft.dataUrl);
        if (!form.getFieldValue("title")) form.setFieldValue("title", file.name);
    };

    const handleCoverDragOver = (event: ReactDragEvent<HTMLDivElement>) => {
        if (!preventFileDragEvent(event)) return;
        setIsCoverDragActive(true);
    };

    const handleCoverDragLeave = (event: ReactDragEvent<HTMLDivElement>) => {
        if (!preventFileDragEvent(event) || !leftDropTarget(event)) return;
        setIsCoverDragActive(false);
    };

    const handleCoverDrop = (event: ReactDragEvent<HTMLDivElement>) => {
        if (!preventFileDragEvent(event)) return;
        setIsCoverDragActive(false);
        const [file] = droppedFiles(event, (item) => item.type.startsWith("image/"));
        if (file) void readCoverFile(file);
    };

    const handleImageDragOver = (event: ReactDragEvent<HTMLDivElement>) => {
        if (!preventFileDragEvent(event)) return;
        setIsImageDragActive(true);
    };

    const handleImageDragLeave = (event: ReactDragEvent<HTMLDivElement>) => {
        if (!preventFileDragEvent(event) || !leftDropTarget(event)) return;
        setIsImageDragActive(false);
    };

    const handleImageDrop = (event: ReactDragEvent<HTMLDivElement>) => {
        if (!preventFileDragEvent(event)) return;
        setIsImageDragActive(false);
        const [file] = droppedFiles(event, (item) => formKind !== "text" && item.type.startsWith(`${formKind}/`));
        if (file) void readMediaFile(file);
    };

    const copyAssetText = async (asset: Asset) => {
        if (asset.kind !== "text") return;
        copyText(asset.data.content, "文本已复制");
    };

    const downloadImage = (asset: Asset) => {
        if (asset.kind === "text") return;
        const url = asset.kind === "image" ? originalImageDownloadUrl(asset.data.dataUrl) : originalMediaDownloadUrl(asset.data.url);
        const mediaUrl = asset.kind === "image" ? asset.data.dataUrl : asset.data.url;
        const media = asset.data;
        saveAs(url, mediaDownloadFileName(asset.id, media.mimeType, media.storageKey || media.serverUrl || mediaUrl));
    };

    const exportAllAssets = async () => {
        try {
            const exportable = await listAllLibraryAssets();
            if (!exportable.length) {
                message.warning("暂无素材可导出");
                return;
            }
            await exportAssets(exportable);
        } catch (error) {
            message.error(error instanceof Error ? error.message : "素材导出失败");
        }
    };

    const importAssetZip = async (file?: File) => {
        if (!file) return;
        setImporting(true);
        try {
            const importedAssets = await readAssetPackage(file);
            await Promise.all(
                importedAssets.map((asset) => {
                    const payload = { ...asset } as Record<string, unknown>;
                    delete payload.id;
                    delete payload.createdAt;
                    delete payload.updatedAt;
                    return addAsset(payload as Parameters<typeof addAsset>[0]);
                }),
            );
            message.success(`已导入 ${importedAssets.length} 个素材`);
            reload();
        } catch {
            message.error("导入失败，请选择有效的素材压缩包");
        } finally {
            setImporting(false);
            if (assetInputRef.current) assetInputRef.current.value = "";
        }
    };

    const confirmDelete = async () => {
        if (!deletingAsset) return;
        setDeleting(true);
        try {
            await removeAsset(deletingAsset.id);
            message.success("素材已删除");
            setDeletingAsset(null);
            if (assets.length === 1 && page > 1) setPage((value) => Math.max(1, value - 1));
            else reload();
        } catch (error) {
            message.error(error instanceof Error ? error.message : "素材删除失败");
        } finally {
            setDeleting(false);
        }
    };

    return (
        <main className={styles.page} data-ocean-page="assets">
            <div className={styles.container}>
                <OceanReveal>
                    <header className={styles.header}>
                        <div className="min-w-0">
                            <div className={styles.eyebrow}>
                                <span className={styles.eyebrowIcon}>
                                    <FolderOpen className="size-4" aria-hidden="true" />
                                </span>
                                创作空间
                            </div>
                            <h1 className={styles.title}>我的素材</h1>
                            <p className={styles.description}>{total ? `${total} 项素材可复用` : "集中管理创作中复用的文本、图片、视频和音频。"}</p>
                        </div>
                        <OceanStatusCluster
                            className="shrink-0"
                            label="素材库状态"
                            items={[
                                {
                                    id: "sync",
                                    label: "同步状态",
                                    detail: !ready ? "等待登录" : loading ? "同步中" : error ? "需要重试" : `${total} 项素材`,
                                    tone: !ready ? "neutral" : error ? "danger" : loading ? "info" : "success",
                                    loading: ready && loading,
                                },
                                { id: "types", label: "支持类型", detail: "文本 · 图片 · 视频 · 音频", tone: "neutral" },
                            ]}
                        />
                    </header>
                </OceanReveal>

                <OceanReveal delay={60}>
                    <OceanGlassCard as="section" variant="panel" className={styles.toolbar} aria-label="素材库工具栏">
                        <div className={styles.toolbarTop}>
                            <div className={styles.toolbarCopy}>
                                <p className={styles.toolbarLabel}>内容资产</p>
                                <p className={styles.toolbarHint}>上传、整理并在创作流程中继续引用；原有归属和媒体地址保持不变。</p>
                            </div>
                            <div className={styles.toolbarActions}>
                                <Button variant="secondary" size="sm" leadingIcon={<FileDown aria-hidden="true" />} onClick={() => void exportAllAssets()}>
                                    导出
                                </Button>
                                <Button variant="secondary" size="sm" disabled={!ready || importing} loading={importing} leadingIcon={<FileUp aria-hidden="true" />} onClick={() => assetInputRef.current?.click()}>
                                    {importing ? "导入中" : "导入"}
                                </Button>
                                <Button variant="primary" size="sm" disabled={!ready} leadingIcon={<Plus aria-hidden="true" />} onClick={openCreate}>
                                    新增素材
                                </Button>
                            </div>
                        </div>
                        <div className={styles.filters}>
                            <Input.Search
                                className={styles.search}
                                size="middle"
                                allowClear
                                prefix={<Search className="size-4" aria-hidden="true" />}
                                value={keyword}
                                placeholder="搜索标题、内容、标签或来源"
                                onChange={(event) => {
                                    setPage(1);
                                    setKeyword(event.target.value);
                                }}
                                onSearch={(value) => {
                                    setPage(1);
                                    setKeyword(value);
                                }}
                                aria-label="搜索素材"
                            />
                            <div className={styles.segmentedWrap}>
                                <Segmented
                                    className={styles.segmented}
                                    block
                                    value={kindFilter}
                                    options={kindOptions}
                                    onChange={(value) => {
                                        setPage(1);
                                        setKindFilter(value as AssetKind | "all");
                                    }}
                                    aria-label="素材类型筛选"
                                />
                            </div>
                        </div>
                    </OceanGlassCard>
                </OceanReveal>

                <section className={styles.collection} aria-live="polite" aria-labelledby="assets-list-title">
                    <div className={styles.sectionHeading}>
                        <div>
                            <p className={styles.sectionLabel}>已保存素材</p>
                            <h2 id="assets-list-title" className={styles.sectionTitle}>
                                继续使用你的内容
                            </h2>
                        </div>
                        {total ? <span className={styles.sectionMeta}>{total} 项</span> : null}
                    </div>

                    {assets.length ? (
                        <div className={cn(styles.grid, loading && styles.refreshing)} aria-busy={loading || undefined} data-ocean-collection-state={loading ? "refreshing" : "ready"}>
                            {assets.map((asset, index) => (
                                <OceanReveal key={asset.id} className={styles.cardReveal} delay={Math.min(index * 35, 210)}>
                                    <AssetCard
                                        asset={asset}
                                        onOpen={() => setPreviewAsset(asset)}
                                        onEdit={() => openEdit(asset)}
                                        onCopy={copyAssetText}
                                        onDownload={downloadImage}
                                        onDelete={() => setDeletingAsset(asset)}
                                        onPublish={asset.kind === "text" ? undefined : () => router.push(`/works?sourceType=media&sourceId=${encodeURIComponent(asset.id)}`)}
                                    />
                                </OceanReveal>
                            ))}
                        </div>
                    ) : null}

                    {loading && !assets.length ? (
                        <OceanGlassCard as="section" variant="panel" className={styles.stateCard} aria-busy="true" data-ocean-page-state="loading">
                            <OceanLoadingShell label="正在读取素材" />
                        </OceanGlassCard>
                    ) : error ? (
                        <OceanGlassCard as="section" variant="panel" className={styles.errorCard} role="alert" data-ocean-page-state="error">
                            <p className={styles.errorCopy}>{error}</p>
                            <Button variant="secondary" size="sm" className="mt-4" onClick={reload}>
                                重新加载
                            </Button>
                        </OceanGlassCard>
                    ) : !assets.length ? (
                        <OceanGlassCard as="section" variant="panel" className={styles.emptyCard} data-ocean-page-state="empty">
                            <span className={styles.emptyIcon}>
                                <FolderOpen className="size-5" aria-hidden="true" />
                            </span>
                            <h2 className={styles.emptyTitle}>{keyword || kindFilter !== "all" ? "没有匹配素材" : "还没有素材"}</h2>
                            <p className={styles.emptyDescription}>{keyword || kindFilter !== "all" ? "调整筛选条件，或新增一条常用素材。" : "新增一条素材后，它会出现在这里并可在创作流程中引用。"}</p>
                            {ready ? (
                                <Button variant="primary" size="sm" className="mt-5" leadingIcon={<Plus aria-hidden="true" />} onClick={openCreate}>
                                    新增素材
                                </Button>
                            ) : null}
                        </OceanGlassCard>
                    ) : null}

                    {total > 0 ? (
                        <div className={styles.pagination} aria-label="素材分页">
                            <Pagination
                                current={page}
                                pageSize={pageSize}
                                total={total}
                                showSizeChanger
                                pageSizeOptions={[10, 20, 50, 100]}
                                onChange={(nextPage, nextPageSize) => {
                                    setPage(nextPage);
                                    setPageSize(nextPageSize);
                                }}
                            />
                        </div>
                    ) : null}
                </section>
            </div>

            <OceanDialog
                title={editingAsset ? "编辑素材" : "新增素材"}
                open={isAssetOpen}
                width={980}
                onCancel={() => setIsAssetOpen(false)}
                onOk={() => void saveAsset()}
                confirmLoading={saving}
                okText="保存"
                cancelText="取消"
                destroyOnHidden
                className={styles.dialog}
                rootClassName={styles.dialogRoot}
            >
                <div className={styles.formGrid}>
                    <Form form={form} className={styles.formColumn} layout="vertical" requiredMark={false} initialValues={{ kind: "text", tags: [] }}>
                        <Form.Item name="kind" label="类型">
                            <Select
                                options={[
                                    { label: "文本", value: "text" },
                                    { label: "图片", value: "image" },
                                    { label: "视频", value: "video" },
                                    { label: "音频", value: "audio" },
                                ]}
                                onChange={(value) => {
                                    setFormKind(value);
                                    setMediaDraft(null);
                                }}
                            />
                        </Form.Item>
                        <Form.Item name="title" label="标题" rules={[{ required: true, message: "请输入标题" }]}>
                            <Input size="large" placeholder="给素材起一个容易检索的名字" />
                        </Form.Item>
                        <Form.Item label="封面 URL">
                            <div className={cn(styles.dropZone, isCoverDragActive && styles.dropZoneActive)} onDragEnter={handleCoverDragOver} onDragOver={handleCoverDragOver} onDragLeave={handleCoverDragLeave} onDrop={handleCoverDrop}>
                                <Space.Compact className="w-full">
                                    <Form.Item name="coverUrl" noStyle>
                                        <Input placeholder="可粘贴图片 URL，也可以上传本地封面" />
                                    </Form.Item>
                                    <AntButton icon={<Upload className="size-3.5" />} onClick={() => coverInputRef.current?.click()}>
                                        上传
                                    </AntButton>
                                </Space.Compact>
                            </div>
                        </Form.Item>
                        <Form.Item name="tags" label="标签">
                            <Select mode="tags" tokenSeparators={[",", "，"]} placeholder="输入标签后回车" />
                        </Form.Item>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Form.Item name="source" label="来源">
                                <Input placeholder="手动添加 / 画布 / 提示词库" />
                            </Form.Item>
                            <Form.Item name="note" label="备注">
                                <Input placeholder="可选" />
                            </Form.Item>
                        </div>
                        {formKind === "text" ? (
                            <Form.Item name="content" label="文本内容" rules={[{ required: true, message: "请输入文本内容" }]}>
                                <Input.TextArea rows={8} placeholder="保存提示词、说明文案、参考描述等文本素材" />
                            </Form.Item>
                        ) : (
                            <Form.Item label={`${formKind === "image" ? "图片" : formKind === "video" ? "视频" : "音频"}内容`} required>
                                <div className={cn(styles.dropZone, isImageDragActive && styles.dropZoneActive)} onDragEnter={handleImageDragOver} onDragOver={handleImageDragOver} onDragLeave={handleImageDragLeave} onDrop={handleImageDrop}>
                                    <AntButton icon={<Upload className="size-4" />} onClick={() => imageInputRef.current?.click()}>
                                        选择{formKind === "image" ? "图片" : formKind === "video" ? "视频" : "音频"}文件
                                    </AntButton>
                                    {mediaDraft ? (
                                        <Typography.Text type="secondary" className={styles.mediaDropCopy}>
                                            {"width" in mediaDraft ? `${mediaDraft.width}x${mediaDraft.height} · ` : ""}
                                            {formatBytes(mediaDraft.bytes)}
                                        </Typography.Text>
                                    ) : (
                                        <Typography.Text type="secondary" className={styles.mediaDropCopy}>
                                            未选择文件
                                        </Typography.Text>
                                    )}
                                </div>
                            </Form.Item>
                        )}
                    </Form>
                    <aside className={styles.formAside} aria-label="素材预览">
                        <p className={styles.formAsideTitle}>预览</p>
                        <div className={styles.formPreview}>
                            {coverUrl || (mediaDraft && "dataUrl" in mediaDraft ? mediaDraft.dataUrl : "") ? (
                                <div className={styles.formPreviewMedia}>
                                    <img src={imagePreviewUrl(coverUrl || (mediaDraft && "dataUrl" in mediaDraft ? mediaDraft.dataUrl : ""), 960)} alt="" />
                                </div>
                            ) : formKind === "video" && mediaDraft && "url" in mediaDraft ? (
                                <div className={cn(styles.formPreviewMedia, styles.formPreviewMediaVideo)}>
                                    <Film className="size-10" aria-hidden="true" />
                                </div>
                            ) : formKind === "audio" && mediaDraft && "url" in mediaDraft ? (
                                <div className={cn(styles.formPreviewMedia, styles.formPreviewMediaAudio)}>
                                    <FileAudio className="size-10" aria-hidden="true" />
                                </div>
                            ) : (
                                <div className={styles.formPreviewMedia}>{content || "暂无封面"}</div>
                            )}
                            <div className={styles.formPreviewCopy}>
                                <p className={styles.formPreviewTitle}>{title || "未命名素材"}</p>
                                <div className={styles.tagList}>
                                    {tags.length ? (
                                        tags.map((tag) => (
                                            <span key={tag} className={styles.tag}>
                                                {tag}
                                            </span>
                                        ))
                                    ) : (
                                        <span className={styles.tag}>未打标签</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </aside>
                </div>
                <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(event) => {
                        void readCoverFile(event.target.files?.[0]);
                        event.target.value = "";
                    }}
                />
                <input
                    ref={imageInputRef}
                    type="file"
                    accept={formKind === "image" ? "image/*" : formKind === "video" ? "video/*" : "audio/*"}
                    className="hidden"
                    onChange={(event) => {
                        void readMediaFile(event.target.files?.[0]);
                        event.target.value = "";
                    }}
                />
            </OceanDialog>

            <AssetPreviewModal asset={previewAsset} onClose={() => setPreviewAsset(null)} onCopy={copyAssetText} onDownload={downloadImage} />

            <input ref={assetInputRef} type="file" accept="application/zip,.zip" className="hidden" onChange={(event) => void importAssetZip(event.target.files?.[0])} />

            <OceanDialog
                title="删除素材"
                open={Boolean(deletingAsset)}
                onCancel={() => setDeletingAsset(null)}
                onOk={() => void confirmDelete()}
                confirmLoading={deleting}
                okText="删除"
                okButtonProps={{ danger: true }}
                cancelText="取消"
                className={styles.dialog}
                rootClassName={styles.dialogRoot}
            >
                确定删除「{deletingAsset?.title}」吗？删除后会从我的素材中移除。
            </OceanDialog>
        </main>
    );
}
