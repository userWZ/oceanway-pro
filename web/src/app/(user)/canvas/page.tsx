"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { App, Pagination } from "antd";
import { Download, FileUp, FolderKanban, Plus } from "lucide-react";

import { OceanGlassCard, OceanLoadingShell, OceanReveal, OceanStatusCluster } from "@/components/ocean";
import { Button as UiButton } from "@/components/ui";
import { readZip } from "@/lib/zip";
import { APP_EXPORT_ID } from "@/lib/storage-keys";
import { uploadMediaFile } from "@/services/file-storage";
import { uploadImage } from "@/services/image-storage";
import { CanvasDeleteProjectsDialog } from "./components/canvas-delete-projects-dialog";
import { CanvasProjectCard } from "./components/canvas-project-card";
import type { CanvasExportFile } from "./export-types";
import { useCanvasStore } from "./stores/use-canvas-store";
import { useCanvasUiStore } from "./stores/use-canvas-ui-store";
import { resolveSiteTitle } from "@/lib/site-brand";
import { usePublicSessionStore } from "@/stores/use-public-session-store";
import { useUserStore } from "@/stores/use-user-store";
import { exportCanvasProjects } from "./utils/canvas-export";

import styles from "./canvas-list.module.css";

export default function CanvasPage() {
    const { message } = App.useApp();
    const router = useRouter();
    const searchParams = useSearchParams();
    const inputRef = useRef<HTMLInputElement>(null);
    const autoOpenRef = useRef(false);
    const [creating, setCreating] = useState(false);
    const [exporting, setExporting] = useState(false);
    const siteTitle = usePublicSessionStore((state) => resolveSiteTitle(state.payload?.settings?.site?.title));
    const userId = useUserStore((state) => state.user?.id || "");
    const hydrated = useCanvasStore((state) => state.hydrated);
    const hydratedUserId = useCanvasStore((state) => state.hydratedUserId);
    const syncError = useCanvasStore((state) => state.syncError);
    const hydrate = useCanvasStore((state) => state.hydrate);
    const projects = useCanvasStore((state) => state.summaries);
    const total = useCanvasStore((state) => state.summaryTotal);
    const page = useCanvasStore((state) => state.summaryPage);
    const pageSize = useCanvasStore((state) => state.summaryPageSize);
    const loadProject = useCanvasStore((state) => state.loadProject);
    const createProject = useCanvasStore((state) => state.createProject);
    const importProject = useCanvasStore((state) => state.importProject);
    const selectedIds = useCanvasUiStore((state) => state.selectedProjectIds);
    const setDeleteIds = useCanvasUiStore((state) => state.setDeleteProjectIds);
    const ready = Boolean(userId && hydrated && hydratedUserId === userId);

    const mode = searchParams.get("mode");
    const agentMode = mode === "new" || mode === "recent" || mode === "choose";
    const agentQuery = agentMode ? `?${searchParams.toString()}` : "";
    const enterProject = (id: string) => {
        router.push(`/canvas/${id}${agentQuery}`);
    };
    const createAndEnter = async () => {
        if (creating) return;
        setCreating(true);
        try {
            enterProject(await createProject(`${siteTitle} 画布 ${total + 1}`));
        } catch (error) {
            message.error(error instanceof Error ? error.message : "画布创建失败");
        } finally {
            setCreating(false);
        }
    };
    const importCanvas = async (file?: File) => {
        if (!file) return;
        try {
            const zip = await readZip(file);
            const projectFile = zip.get("projects.json");
            if (!projectFile) throw new Error("missing projects.json");
            const data = JSON.parse(await projectFile.text()) as CanvasExportFile;
            if (data.app !== APP_EXPORT_ID) throw new Error("不是当前应用的画布包");
            await Promise.all(
                data.projects.map(async (item) => {
                    const uploaded = new Map<string, { storageKey: string; url: string }>();
                    await Promise.all(
                        item.files.map(async (file) => {
                            const blob = zip.get(file.path);
                            if (!blob) return;
                            const typedBlob = blob.type ? blob : blob.slice(0, blob.size, file.mimeType);
                            const media = file.mimeType.startsWith("image/") ? await uploadImage(typedBlob) : await uploadMediaFile(typedBlob, file.mimeType.startsWith("audio/") ? "audio" : "video");
                            uploaded.set(file.storageKey, media);
                        }),
                    );
                    await importProject(remapImportedProjectMedia(item.project, uploaded));
                }),
            );
            message.success(`已导入 ${data.projects.length} 个画布`);
        } catch {
            message.error("导入失败，请选择有效的画布压缩包");
        } finally {
            if (inputRef.current) inputRef.current.value = "";
        }
    };
    const exportSelectedProjects = async () => {
        if (!selectedIds.length || exporting) return;
        setExporting(true);
        try {
            const selected = await Promise.all(selectedIds.map((id) => loadProject(id)));
            await exportCanvasProjects(selected);
        } catch (error) {
            message.error(error instanceof Error ? error.message : "画布导出失败");
        } finally {
            setExporting(false);
        }
    };

    useEffect(() => {
        void hydrate();
    }, [hydrate, userId]);

    useEffect(() => {
        if (!ready || autoOpenRef.current || (mode !== "new" && mode !== "recent")) return;
        autoOpenRef.current = true;
        void (async () => {
            try {
                const defaultName = `${siteTitle} 画布 ${total + 1}`;
                const id = mode === "new" ? await createProject(defaultName) : projects[0]?.id || (await createProject(defaultName));
                enterProject(id);
            } catch (error) {
                autoOpenRef.current = false;
                message.error(error instanceof Error ? error.message : "画布打开失败");
            }
        })();
    }, [createProject, message, mode, projects, ready, siteTitle, total]);

    if (ready && (mode === "new" || mode === "recent")) {
        return (
            <main className={styles.opening} data-ocean-page="canvas-list-opening">
                <OceanLoadingShell label="正在打开画布..." />
            </main>
        );
    }

    return (
        <main className={styles.page} data-ocean-page="canvas-list">
            <div className={styles.container}>
                <OceanReveal>
                    <header className={styles.header}>
                        <div className="min-w-0">
                            <div className={styles.eyebrow}>
                                <span className={styles.eyebrowIcon}>
                                    <FolderKanban className="size-4" aria-hidden="true" />
                                </span>
                                创作空间
                            </div>
                            <h1 className={styles.title}>我的画布</h1>
                            <p className={styles.description}>集中管理你的创作节点与连接。列表只展示当前账号拥有的画布摘要，打开后继续在无限画布中工作。</p>
                        </div>
                        <OceanStatusCluster
                            label="画布库状态"
                            items={[
                                { id: "sync", label: "同步状态", detail: ready ? "已同步" : syncError ? "需要重试" : "同步中", tone: ready ? "success" : syncError ? "danger" : "info", loading: !ready && !syncError },
                                { id: "count", label: "当前页", detail: ready ? `${projects.length} 个画布` : "等待加载", tone: "neutral" },
                                ...(selectedIds.length ? [{ id: "selected", label: "已选择", detail: `${selectedIds.length} 个`, tone: "neutral" as const }] : []),
                            ]}
                        />
                    </header>
                </OceanReveal>

                <OceanReveal delay={60}>
                    <OceanGlassCard as="section" variant="panel" className={styles.toolbar} aria-label="画布库操作">
                        <div className={styles.toolbarCopy}>
                            <p className={styles.toolbarLabel}>画布管理</p>
                            <p className={styles.toolbarHint}>导入和导出保留原始节点、连线及媒体引用。</p>
                        </div>
                        <div className={styles.toolbarActions}>
                            {selectedIds.length ? (
                                <>
                                    <UiButton variant="secondary" size="sm" disabled={!ready} loading={exporting} leadingIcon={<Download aria-hidden="true" />} onClick={() => void exportSelectedProjects()}>
                                        导出选中
                                    </UiButton>
                                    <UiButton variant="danger" size="sm" disabled={!ready} onClick={() => setDeleteIds(selectedIds)}>
                                        删除选中
                                    </UiButton>
                                </>
                            ) : null}
                            {projects.length ? (
                                <UiButton variant="ghost" size="sm" disabled={!ready} onClick={() => setDeleteIds(projects.map((project) => project.id))}>
                                    删除当前页
                                </UiButton>
                            ) : null}
                            <UiButton variant="secondary" size="sm" disabled={!ready} leadingIcon={<FileUp aria-hidden="true" />} onClick={() => inputRef.current?.click()}>
                                导入画布
                            </UiButton>
                            <UiButton variant="primary" size="sm" disabled={!ready} loading={creating} leadingIcon={<Plus aria-hidden="true" />} onClick={() => void createAndEnter()}>
                                新建画布
                            </UiButton>
                        </div>
                    </OceanGlassCard>
                </OceanReveal>

                {!ready ? (
                    <OceanGlassCard as="section" variant="panel" className={styles.stateCard} aria-live="polite" aria-busy={!syncError}>
                        {syncError ? <p className="text-center text-sm text-[var(--ocean-air-danger-text)]">{syncError}</p> : <OceanLoadingShell label="正在加载画布..." />}
                        {syncError ? (
                            <div className="mt-4 flex justify-center">
                                <UiButton variant="secondary" size="sm" onClick={() => void hydrate(true)}>
                                    重新加载
                                </UiButton>
                            </div>
                        ) : null}
                    </OceanGlassCard>
                ) : projects.length ? (
                    <>
                        <section className={styles.section} aria-labelledby="canvas-list-title">
                            <div className={styles.sectionHeading}>
                                <div>
                                    <p className={styles.sectionLabel}>已保存空间</p>
                                    <h2 id="canvas-list-title" className={styles.sectionTitle}>
                                        继续你的创作
                                    </h2>
                                </div>
                                <span className={styles.sectionMeta}>{total} 个画布</span>
                            </div>
                            <div className={styles.grid}>
                                {projects.map((project, index) => (
                                    <OceanReveal key={project.id} className={styles.cardReveal} delay={Math.min(index * 35, 210)}>
                                        <CanvasProjectCard project={project} />
                                    </OceanReveal>
                                ))}
                            </div>
                        </section>
                        {total > pageSize ? (
                            <div className={styles.pagination}>
                                <Pagination current={page} pageSize={pageSize} total={total} showSizeChanger={false} onChange={(nextPage) => void hydrate(true, nextPage)} />
                            </div>
                        ) : null}
                    </>
                ) : (
                    <OceanGlassCard as="section" variant="panel" className={styles.emptyCard}>
                        <span className={styles.emptyIcon}>
                            <FolderKanban className="size-5" aria-hidden="true" />
                        </span>
                        <h2 className={styles.emptyTitle}>还没有画布</h2>
                        <p className={styles.emptyDescription}>新建一个画布后，就可以独立保存节点、连线和画布外观。</p>
                        <UiButton variant="primary" size="sm" className="mt-5" loading={creating} leadingIcon={<Plus aria-hidden="true" />} onClick={() => void createAndEnter()}>
                            新建画布
                        </UiButton>
                    </OceanGlassCard>
                )}
            </div>

            <input ref={inputRef} type="file" accept="application/zip,.zip" className="hidden" onChange={(event) => void importCanvas(event.target.files?.[0])} />
            <CanvasDeleteProjectsDialog />
        </main>
    );
}

function remapImportedProjectMedia(project: CanvasExportFile["projects"][number]["project"], uploaded: Map<string, { storageKey: string; url: string }>) {
    const visit = (value: unknown): unknown => {
        if (Array.isArray(value)) return value.map(visit);
        if (!value || typeof value !== "object") return value;
        const source = value as Record<string, unknown>;
        const next = Object.fromEntries(Object.entries(source).map(([key, item]) => [key, visit(item)]));
        const media = typeof source.storageKey === "string" ? uploaded.get(source.storageKey) : undefined;
        if (!media) return next;
        next.storageKey = media.storageKey;
        next.serverUrl = media.url;
        delete next.remoteUrl;
        if ("content" in source) next.content = media.url;
        if ("dataUrl" in source) next.dataUrl = media.url;
        if ("url" in source) next.url = media.url;
        return next;
    };
    return visit(project) as typeof project;
}
