"use client";

import { BookOpen, Check, CircleAlert, Clapperboard, Code2, Database, FolderOpen, Image as ImageIcon, Layers3, LoaderCircle, MousePointer2, PackageCheck, PanelsTopLeft, Settings2, ShieldCheck, Sparkles, Table2, UsersRound } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

import { Panel, PanelHeader, Metric } from "@/components/admin/admin-panel";
import { CompactEmptyState } from "@/components/compact-empty-state";
import {
    OceanAdminDetailDrawer,
    OceanAdminKit,
    OceanAdminTable,
    OceanAgentConversation,
    OceanAuthKit,
    OceanAssetBrowser,
    OceanAssetPicker,
    OceanCanvasKit,
    OceanCapabilityToolbar,
    OceanDramaEditor,
    OceanFoundationLab,
    OceanGlassCard,
    OceanInstallWizardKit,
    OceanMediaGenerationPanel,
    OceanPromptBrowser,
    OceanReveal,
    OceanWorkCard,
    OceanWorkGallery,
} from "@/components/ocean";
import { Badge, Button, EmptyState, Field, Input, LoadingState, MediaFrame, Progress, Skeleton, StatusBadge, StatusDot, Tabs, Textarea } from "@/components/ui";
import { componentManifest, componentManifestStats, type ComponentManifestEntry, type ComponentReadiness } from "@/components/ui/component-manifest";

import styles from "./component-catalog.module.css";

type CatalogFilter = "all" | ComponentReadiness;

const FILTERS: readonly { value: CatalogFilter; label: string }[] = [
    { value: "all", label: "全部" },
    { value: "built", label: "已实现（候选）" },
    { value: "candidate", label: "待适配" },
    { value: "domain", label: "业务域" },
    { value: "controller", label: "控制器" },
    { value: "planned", label: "规划中" },
    { value: "legacy", label: "遗留" },
];

const READINESS_LABEL: Record<ComponentReadiness, string> = {
    built: "已实现（候选）",
    candidate: "待适配",
    domain: "业务域",
    controller: "控制器",
    legacy: "遗留对照",
    planned: "规划中",
};

const READINESS_TONE: Record<ComponentReadiness, "neutral" | "info" | "success" | "warning" | "danger"> = {
    built: "success",
    candidate: "info",
    domain: "neutral",
    controller: "warning",
    legacy: "danger",
    planned: "warning",
};

export function ComponentCatalog() {
    const [filter, setFilter] = useState<CatalogFilter>("all");
    const [query, setQuery] = useState("");
    const [buttonLoading, setButtonLoading] = useState(false);
    const loadingTimerRef = useRef<number | null>(null);
    const [capability, setCapability] = useState<"agent" | "image" | "video" | "audio">("image");
    const [selectedAssetId, setSelectedAssetId] = useState("asset-wave");
    const [pickerSelectedIds, setPickerSelectedIds] = useState<string[]>(["asset-wave"]);
    const [adminSelectedRowId, setAdminSelectedRowId] = useState("job-128");
    const [adminDetailOpen, setAdminDetailOpen] = useState(false);
    const [canvasZoom, setCanvasZoom] = useState(1);
    const [canvasSelectedNodeId, setCanvasSelectedNodeId] = useState("canvas-image");
    const [dramaSelectedSceneId, setDramaSelectedSceneId] = useState("scene-01");
    const [dramaSelectedShotId, setDramaSelectedShotId] = useState("shot-01");
    const [authMode, setAuthMode] = useState<"login" | "register" | "forgot-password" | "reset-password">("login");
    const [authValues, setAuthValues] = useState<{ identifier?: string; username?: string; email?: string; password?: string; confirmPassword?: string }>({ identifier: "designer@oceanway.test" });
    const [authPolicyAccepted, setAuthPolicyAccepted] = useState(false);
    const [installStep, setInstallStep] = useState<"intro" | "database" | "admin">("database");
    const [generationFields, setGenerationFields] = useState<
        {
            id: string;
            label: string;
            value: string;
            options: readonly { value: string; label: string }[];
        }[]
    >([
        {
            id: "ratio",
            label: "画面比例",
            value: "16:9",
            options: [
                { value: "1:1", label: "1:1" },
                { value: "16:9", label: "16:9" },
                { value: "9:16", label: "9:16" },
            ],
        },
        {
            id: "quality",
            label: "画质",
            value: "高画质",
            options: [
                { value: "标准", label: "标准" },
                { value: "高画质", label: "高画质" },
            ],
        },
    ]);

    const filteredEntries = useMemo(() => {
        const normalizedQuery = query.trim().toLowerCase();
        return componentManifest.filter((entry) => {
            if (filter !== "all" && entry.readiness !== filter) return false;
            if (!normalizedQuery) return true;
            return [entry.name, entry.domain, entry.sourcePath, entry.note].filter(Boolean).join(" ").toLowerCase().includes(normalizedQuery);
        });
    }, [filter, query]);

    const groupedEntries = useMemo(() => {
        const groups = new Map<string, ComponentManifestEntry[]>();
        for (const entry of filteredEntries) {
            const key = canonicalDomain(entry.domain);
            const current = groups.get(key) ?? [];
            current.push(entry);
            groups.set(key, current);
        }
        return Array.from(groups.entries()).map(([domain, entries]) => [domainLabel(domain), entries] as const);
    }, [filteredEntries]);

    useEffect(
        () => () => {
            if (loadingTimerRef.current !== null) window.clearTimeout(loadingTimerRef.current);
        },
        [],
    );

    const triggerLoading = () => {
        if (loadingTimerRef.current !== null) window.clearTimeout(loadingTimerRef.current);
        setButtonLoading(true);
        loadingTimerRef.current = window.setTimeout(() => {
            loadingTimerRef.current = null;
            setButtonLoading(false);
        }, 700);
    };

    return (
        <div className={styles.root} data-component-catalog="true">
            <OceanReveal className={styles.introReveal} distance={10}>
                <div className={styles.catalogIntro}>
                    <div>
                        <span className={styles.eyebrow}>
                            <PackageCheck aria-hidden="true" /> COMPONENT FOUNDATION
                        </span>
                        <h2>全项目组件地图</h2>
                        <p>原始 VOZEB 组件逐项登记。已实现组件展示真实状态，尚未适配的组件保留在清单中；整套 Foundation 仍等待视觉评审确认。</p>
                        <span className={styles.freezeStatus}>DESIGN_CANDIDATE · REVIEW_REQUIRED · NOT_FROZEN</span>
                    </div>
                    <div className={styles.catalogSummary} aria-label="组件统计">
                        <span>
                            <strong>{componentManifestStats.total}</strong>
                            <small>总登记</small>
                        </span>
                        <span>
                            <strong>{componentManifestStats.built}</strong>
                            <small>已实现（候选）</small>
                        </span>
                        <span>
                            <strong>{componentManifestStats.total - componentManifestStats.built}</strong>
                            <small>待适配 / 业务域</small>
                        </span>
                    </div>
                </div>
            </OceanReveal>

            <section className={styles.previewSection} aria-labelledby="foundation-preview-title">
                <div className={styles.sectionHeading}>
                    <div>
                        <span className={styles.eyebrow}>
                            <Layers3 aria-hidden="true" /> L1 FOUNDATION
                        </span>
                        <h2 id="foundation-preview-title">基础组件状态</h2>
                    </div>
                    <span className={styles.sectionMeta}>合成数据 · 无副作用</span>
                </div>

                <div className={styles.previewGrid}>
                    <OceanGlassCard as="section" variant="card" className={styles.previewCard}>
                        <div className={styles.cardTitle}>
                            <Sparkles aria-hidden="true" />
                            <strong>动作与输入</strong>
                            <small>Button · Input · Textarea · Field</small>
                        </div>
                        <div className={styles.buttonRow}>
                            <Button variant="primary" size="sm" onClick={triggerLoading} loading={buttonLoading}>
                                开始创作
                            </Button>
                            <Button variant="secondary" size="sm">
                                次级动作
                            </Button>
                            <Button variant="ghost" size="sm">
                                更多
                            </Button>
                        </div>
                        <Field label="项目名称" hint="Field 统一承载标签与辅助说明" htmlFor="component-project-name">
                            <Input id="component-project-name" defaultValue="OceanWay 组件基座" />
                        </Field>
                        <Field label="错误状态" error="请输入可识别的名称" htmlFor="component-error-field">
                            <Input id="component-error-field" invalid defaultValue="" placeholder="必填字段" />
                        </Field>
                        <Textarea aria-label="多行输入预览" placeholder="Textarea · 支持多模态描述" />
                    </OceanGlassCard>

                    <OceanGlassCard as="section" variant="card" className={styles.previewCard}>
                        <div className={styles.cardTitle}>
                            <MousePointer2 aria-hidden="true" />
                            <strong>反馈与状态</strong>
                            <small>Badge · Status · Progress · Loading</small>
                        </div>
                        <div className={styles.badgeRow}>
                            <Badge>中性标签</Badge>
                            <StatusBadge tone="success">服务正常</StatusBadge>
                            <StatusBadge tone="warning">等待资源</StatusBadge>
                            <StatusBadge tone="danger">需要处理</StatusBadge>
                        </div>
                        <div className={styles.statusStack}>
                            <StatusDot tone="success" label="生成服务在线" />
                            <StatusDot tone="info" label="正在同步素材" />
                            <Progress value={64} label="项目进度 64%" />
                        </div>
                        <div className={styles.loadingRow}>
                            <LoadingState label="LoadingState" compact />
                            <Skeleton className="h-8 w-24" />
                            <Skeleton className="h-8 flex-1" />
                        </div>
                    </OceanGlassCard>

                    <OceanGlassCard as="section" variant="card" className={styles.previewCard}>
                        <div className={styles.cardTitle}>
                            <PanelsTopLeft aria-hidden="true" />
                            <strong>导航与内容壳</strong>
                            <small>Tabs · EmptyState · MediaFrame</small>
                        </div>
                        <Tabs
                            label="组件状态示例"
                            defaultValue="empty"
                            items={[
                                { value: "empty", label: "空态", content: <EmptyState title="暂无项目" description="创建第一个项目后会显示在这里。" /> },
                                {
                                    value: "media",
                                    label: "媒体",
                                    content: (
                                        <MediaFrame state="ready" aspectRatio={16 / 8}>
                                            <div className={styles.mediaMock}>
                                                <WavesGlyph />
                                            </div>
                                        </MediaFrame>
                                    ),
                                },
                                { value: "error", label: "错误", content: <MediaFrame state="error" aspectRatio={16 / 8} /> },
                            ]}
                        />
                    </OceanGlassCard>

                    <OceanGlassCard as="section" variant="card" className={styles.previewCard}>
                        <div className={styles.cardTitle}>
                            <Table2 aria-hidden="true" />
                            <strong>沿用 VOZEB 复杂控件</strong>
                            <small>Admin Panel · Metric · Ant Design</small>
                        </div>
                        <Panel>
                            <PanelHeader
                                title="运行概览"
                                description="Panel 与复杂表格继续沿用原项目实现"
                                actions={
                                    <Button size="sm" variant="plain">
                                        查看详情
                                    </Button>
                                }
                            />
                            <div className={styles.metricGrid}>
                                <Metric label="任务数" value="128" detail="过去 24 小时" icon={<Database />} tone="cyan" />
                                <Metric label="活跃用户" value="42" detail="当前在线" icon={<UsersRound />} tone="emerald" />
                            </div>
                        </Panel>
                    </OceanGlassCard>
                </div>
            </section>

            <section className={styles.patternSection} aria-labelledby="pattern-preview-title">
                <div className={styles.sectionHeading}>
                    <div>
                        <span className={styles.eyebrow}>
                            <Sparkles aria-hidden="true" /> L2 PRODUCT KITS
                        </span>
                        <h2 id="pattern-preview-title">跨页面复合组件</h2>
                    </div>
                    <span className={styles.sectionMeta}>只接 view model · 不触发 API</span>
                </div>
                <div className={styles.patternGrid}>
                    <OceanGlassCard as="section" variant="panel" className={styles.patternCardWide}>
                        <div className={styles.cardTitle}>
                            <Sparkles aria-hidden="true" />
                            <strong>Agent Conversation</strong>
                            <small>create / canvas / drama 共用消息展示</small>
                        </div>
                        <OceanCapabilityToolbar value={capability} onChange={setCapability} />
                        <OceanAgentConversation
                            messages={[
                                { id: "user", role: "user", content: "把这组海浪素材整理成一张品牌概念图", time: "刚刚", attachments: [{ id: "ref", type: "image", label: "海浪参考" }] },
                                { id: "assistant", role: "assistant", content: "已准备好图片创作上下文。参数、模型和计费由页面适配器接管。", time: "刚刚", status: "ready" },
                                { id: "failed", role: "assistant", content: "示例失败轮次：可以从原 Run 位置重试。", status: "failed" },
                            ]}
                            onRetry={() => undefined}
                        />
                    </OceanGlassCard>
                    <OceanGlassCard as="section" variant="panel" className={styles.patternCard}>
                        <div className={styles.cardTitle}>
                            <SettingsGlyph />
                            <strong>Media Generation Panel</strong>
                            <small>Image / Video / Audio capability schema</small>
                        </div>
                        <OceanMediaGenerationPanel
                            capability={capability === "agent" ? "image" : capability}
                            fields={generationFields}
                            onChange={(id, value) => setGenerationFields((current) => current.map((field) => (field.id === id ? { ...field, value } : field)))}
                            onSubmit={() => undefined}
                        />
                    </OceanGlassCard>
                    <OceanGlassCard as="section" variant="panel" className={styles.patternCard}>
                        <div className={styles.cardTitle}>
                            <FolderGlyph />
                            <strong>Asset Browser</strong>
                            <small>素材页 / Canvas / Drama 共用</small>
                        </div>
                        <OceanAssetBrowser
                            assets={[
                                { id: "asset-wave", title: "海浪参考", type: "image", meta: "PNG · 2.8 MB" },
                                { id: "asset-motion", title: "镜头草稿", type: "video", meta: "MP4 · 处理中" },
                                { id: "asset-audio", title: "品牌旁白", type: "audio", meta: "MP3 · 3.6 MB" },
                                { id: "asset-doc", title: "品牌方案", type: "document", meta: "PDF · 1.4 MB" },
                            ]}
                            selectedId={selectedAssetId}
                            onSelect={(asset) => setSelectedAssetId(asset.id)}
                            onAdd={() => undefined}
                        />
                    </OceanGlassCard>
                    <OceanGlassCard as="section" variant="panel" className={styles.patternCard}>
                        <div className={styles.cardTitle}>
                            <BookGlyph />
                            <strong>Prompt Browser</strong>
                            <small>搜索、标签和插入回调</small>
                        </div>
                        <OceanPromptBrowser
                            prompts={[
                                { id: "prompt-1", title: "清透海岸品牌视觉", content: "晨光、低饱和蓝灰、自然留白与轻微胶片颗粒。", category: "品牌", tags: ["海岸", "清透"] },
                                { id: "prompt-2", title: "产品概念短片", content: "镜头缓慢推进，保留产品轮廓和环境反射。", category: "视频", tags: ["产品"] },
                            ]}
                            facets={[
                                { value: "all", label: "全部", count: 2 },
                                { value: "品牌", label: "品牌", count: 1 },
                                { value: "视频", label: "视频", count: 1 },
                            ]}
                            selectedId="prompt-1"
                            onPreview={() => undefined}
                            onSelect={() => undefined}
                        />
                    </OceanGlassCard>
                    <OceanGlassCard as="section" variant="card" className={styles.patternCardSmall}>
                        <div className={styles.cardTitle}>
                            <ImageGlyph />
                            <strong>Work Card</strong>
                            <small>作品展示与社区动作</small>
                        </div>
                        <OceanWorkCard title="Ocean Air 品牌视觉探索" author="OceanWay 团队" meta="刚刚更新" badge="草稿" likes={24} onOpen={() => undefined} onLike={() => undefined} />
                    </OceanGlassCard>
                    <OceanGlassCard as="section" variant="card" className={styles.patternCardSmall}>
                        <div className={styles.cardTitle}>
                            <Table2 aria-hidden="true" />
                            <strong>Admin Kit</strong>
                            <small>沿用原 Panel / Metric / AntD</small>
                        </div>
                        <OceanAdminKit
                            metrics={[
                                { label: "运行任务", value: 128, detail: "过去 24 小时", icon: <Database />, tone: "cyan" },
                                { label: "活跃用户", value: 42, detail: "当前在线", icon: <UsersRound />, tone: "emerald" },
                            ]}
                        />
                    </OceanGlassCard>
                    <OceanGlassCard as="section" variant="panel" className={styles.patternCard}>
                        <div className={styles.cardTitle}>
                            <FolderGlyph />
                            <strong>Asset Picker</strong>
                            <small>单选 / 多选 · 只回传 view model</small>
                        </div>
                        <OceanAssetPicker
                            assets={[
                                { id: "asset-wave", title: "海浪参考", type: "image", meta: "PNG · 2.8 MB" },
                                { id: "asset-mood", title: "色彩情绪板", type: "image", meta: "JPG · 1.1 MB" },
                                { id: "asset-voice", title: "品牌旁白", type: "audio", meta: "MP3 · 3.6 MB" },
                                { id: "asset-script", title: "分镜脚本", type: "document", meta: "PDF · 860 KB" },
                            ]}
                            selectedIds={pickerSelectedIds}
                            onSelectionChange={(assets) => setPickerSelectedIds(assets.map((asset) => asset.id))}
                            facets={[
                                { value: "all", label: "全部", count: 3 },
                                { value: "image", label: "图片", count: 2 },
                                { value: "audio", label: "音频", count: 1 },
                            ]}
                            onPreview={() => undefined}
                            onAdd={() => undefined}
                            onConfirm={() => undefined}
                        />
                    </OceanGlassCard>
                    <OceanGlassCard as="section" variant="panel" className={styles.patternCardWide}>
                        <div className={styles.cardTitle}>
                            <ImageGlyph />
                            <strong>Work Gallery</strong>
                            <small>集合状态、局部列表动效与作品卡片</small>
                        </div>
                        <OceanWorkGallery
                            works={[
                                { id: "work-01", title: "Ocean Air 品牌视觉探索", author: "OceanWay 团队", meta: "刚刚更新", badge: "草稿", likes: 24 },
                                { id: "work-02", title: "产品概念图 · 清透材质", author: "OceanWay 团队", meta: "今天 11:08", badge: "已发布", likes: 18 },
                                { id: "work-03", title: "短片分镜预览", author: "OceanWay 团队", meta: "昨天 17:45", badge: "处理中", likes: 9, mediaKind: "video" },
                            ]}
                            onOpen={() => undefined}
                            onPreview={() => undefined}
                            onLike={() => undefined}
                            likedIds={["work-02"]}
                        />
                    </OceanGlassCard>
                    <OceanGlassCard as="section" variant="panel" className={styles.patternCardWide}>
                        <div className={styles.cardTitle}>
                            <Table2 aria-hidden="true" />
                            <strong>Admin Table / Detail Drawer</strong>
                            <small>表格、选中态、只读详情与审计提示</small>
                        </div>
                        <OceanAdminTable
                            columns={[
                                { key: "task", label: "任务" },
                                { key: "owner", label: "负责人" },
                                { key: "status", label: "状态", align: "right" },
                            ]}
                            rows={[
                                { id: "job-128", cells: { task: "品牌视觉探索", owner: "OceanWay 团队", status: <StatusBadge tone="success">已完成</StatusBadge> } },
                                { id: "job-129", cells: { task: "产品概念图", owner: "OceanWay 团队", status: <StatusBadge tone="warning">处理中</StatusBadge> } },
                                { id: "job-130", cells: { task: "旁白转写", owner: "OceanWay 团队", status: <StatusBadge tone="danger">需处理</StatusBadge> } },
                            ]}
                            selectedRowId={adminSelectedRowId}
                            selectedRowIds={[adminSelectedRowId]}
                            selectable
                            onSelectionChange={(rows) => setAdminSelectedRowId(rows[0]?.id ?? "")}
                            onRowSelect={(row) => {
                                setAdminSelectedRowId(row.id);
                                setAdminDetailOpen(true);
                            }}
                        />
                        <OceanAdminDetailDrawer
                            open={adminDetailOpen}
                            onClose={() => setAdminDetailOpen(false)}
                            title="品牌视觉探索"
                            subtitle="只读详情预览；权限、审计与实际操作由后台页面适配器接管。"
                            fields={[
                                { label: "任务状态", value: <StatusBadge tone="success">已完成</StatusBadge> },
                                { label: "负责人", value: "OceanWay 团队" },
                                { label: "最近更新", value: "刚刚" },
                            ]}
                        />
                    </OceanGlassCard>
                    <OceanGlassCard as="section" variant="panel" className={styles.patternCardWide}>
                        <div className={styles.cardTitle}>
                            <PanelsTopLeft aria-hidden="true" />
                            <strong>Canvas Kit</strong>
                            <small>Stage · NodeShell · ControlDock · 不接持久化</small>
                        </div>
                        <OceanCanvasKit
                            zoom={canvasZoom}
                            onZoomChange={setCanvasZoom}
                            onFit={() => setCanvasZoom(1)}
                            onSelectNode={(node) => setCanvasSelectedNodeId(node.id)}
                            selectedNodeId={canvasSelectedNodeId}
                            connections={[
                                { id: "canvas-link", from: "canvas-text", to: "canvas-image", label: "引用" },
                                { id: "canvas-group", from: "canvas-image", to: "canvas-frame", label: "组合" },
                            ]}
                            nodes={[
                                { id: "canvas-text", title: "品牌宣言", kind: "text", subtitle: "TEXT · 128 字", position: { x: 22, y: 34 }, status: canvasSelectedNodeId === "canvas-text" ? "selected" : "idle" },
                                { id: "canvas-image", title: "海浪参考", kind: "image", subtitle: "IMAGE · 2.8 MB", position: { x: 53, y: 52 }, status: canvasSelectedNodeId === "canvas-image" ? "selected" : "idle" },
                                { id: "canvas-frame", title: "产品概念组", kind: "frame", subtitle: "FRAME · 3 个节点", position: { x: 78, y: 32 }, status: "processing" },
                            ]}
                        />
                    </OceanGlassCard>
                    <OceanGlassCard as="section" variant="panel" className={styles.patternCardWide}>
                        <div className={styles.cardTitle}>
                            <Clapperboard aria-hidden="true" />
                            <strong>Drama Kit</strong>
                            <small>场景 Rail · Storyboard · Script summary · 不接任务状态</small>
                        </div>
                        <OceanDramaEditor
                            selectedSceneId={dramaSelectedSceneId}
                            selectedShotId={dramaSelectedShotId}
                            onSceneSelect={(scene) => setDramaSelectedSceneId(scene.id)}
                            onShotSelect={(shot) => setDramaSelectedShotId(shot.id)}
                            onAddScene={() => undefined}
                            scenes={[
                                {
                                    id: "scene-01",
                                    title: "清晨海岸",
                                    summary: "第一幕建立海岸空间与产品的关系。",
                                    shots: [
                                        { id: "shot-01", title: "远景 · 海浪进入画面", duration: "00:06", dialogue: "无对白", state: "visual_ready" },
                                        { id: "shot-02", title: "近景 · 材质反射", duration: "00:04", dialogue: "旁白待确认", state: "processing" },
                                    ],
                                },
                                {
                                    id: "scene-02",
                                    title: "产品出现",
                                    summary: "第二幕聚焦产品轮廓和触感。",
                                    shots: [
                                        { id: "shot-03", title: "推镜 · 产品轮廓", duration: "00:05", dialogue: "让想法持续生长", state: "draft" },
                                        { id: "shot-04", title: "收束 · 品牌标识", duration: "00:03", dialogue: "需要检查状态", state: "error" },
                                    ],
                                },
                            ]}
                            scriptSummary="脚本摘要：让想法持续生长"
                            scriptState="ready"
                            onOpenScript={() => undefined}
                        />
                    </OceanGlassCard>
                    <OceanGlassCard as="section" variant="panel" className={styles.patternCard}>
                        <div className={styles.cardTitle}>
                            <UsersRound aria-hidden="true" />
                            <strong>Auth Kit</strong>
                            <small>AuthShell · 字段、策略提示与安全状态</small>
                        </div>
                        <OceanAuthKit
                            mode={authMode}
                            values={authValues}
                            policyAccepted={authPolicyAccepted}
                            onValueChange={(field, value) => setAuthValues((current) => ({ ...current, [field]: value }))}
                            onPolicyChange={setAuthPolicyAccepted}
                            onModeChange={(mode) => setAuthMode(mode)}
                            onSubmit={() => undefined}
                            onRetry={() => undefined}
                            auxiliaryAction={
                                authMode === "login" ? (
                                    <Button variant="ghost" size="sm" onClick={() => setAuthMode("register")}>
                                        创建账号
                                    </Button>
                                ) : undefined
                            }
                        />
                    </OceanGlassCard>
                    <OceanGlassCard as="section" variant="panel" className={styles.patternCardWide}>
                        <div className={styles.cardTitle}>
                            <ShieldGlyph />
                            <strong>Install Wizard Kit</strong>
                            <small>三步初始化 · 检查、令牌与管理员由页面适配器接管</small>
                        </div>
                        <OceanInstallWizardKit
                            activeStep={installStep}
                            onStepChange={setInstallStep}
                            showInstallToken
                            onInstallTokenChange={() => undefined}
                            metrics={[
                                { label: "数据库", value: "已连接", tone: "success" },
                                { label: "加密配置", value: "待检查", tone: "warning" },
                                { label: "管理员", value: "未创建" },
                            ]}
                            stepContent={
                                <div className="grid gap-2 text-xs text-[var(--ocean-air-text-muted)]">
                                    <strong className="text-[var(--ocean-air-text)]">{installStep === "intro" ? "确认部署方式" : installStep === "database" ? "配置并初始化数据库" : "创建首个管理员"}</strong>
                                    <span>当前为合成状态预览；真实连接、初始化和创建动作不会由组件触发。</span>
                                </div>
                            }
                            sideContent={<Badge>view-model-only</Badge>}
                            onPrevious={() => setInstallStep(installStep === "admin" ? "database" : "intro")}
                            onNext={() => setInstallStep(installStep === "intro" ? "database" : "admin")}
                            onRefresh={() => undefined}
                            onConfirm={() => undefined}
                        />
                    </OceanGlassCard>
                    <OceanGlassCard as="section" variant="panel" className={styles.patternCardWide}>
                        <div className={styles.cardTitle}>
                            <CircleAlert aria-hidden="true" />
                            <strong>状态矩阵</strong>
                            <small>同一视觉契约覆盖加载、刷新、空、错误和无权限</small>
                        </div>
                        <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-3">
                            <OceanAssetPicker assets={[]} state="loading" title="素材 · Loading" />
                            <OceanWorkGallery works={[]} state="error" onRetry={() => undefined} title="作品 · Error" />
                            <OceanPromptBrowser prompts={[]} state="forbidden" title="提示词 · Forbidden" />
                            <OceanAdminTable columns={[{ key: "name", label: "名称" }]} rows={[]} state="empty" caption="后台 · Empty" />
                            <OceanCanvasKit nodes={[]} state="empty" />
                            <OceanDramaEditor scenes={[]} state="not_found" />
                            <OceanAuthKit mode="login" state="error" error="凭据无效 · Error" />
                            <OceanAuthKit mode="login" state="submitting" />
                            <OceanAuthKit mode="register" state="locked" locked="注册入口暂时锁定 · Locked" />
                            <OceanAuthKit mode="forgot-password" state="success" success="找回链接已发送 · Success" />
                            <OceanInstallWizardKit state="checking" activeStep="database" />
                            <OceanInstallWizardKit state="error" activeStep="database" />
                            <OceanInstallWizardKit state="blocked" activeStep="admin" />
                            <OceanInstallWizardKit state="complete" activeStep="admin" />
                        </div>
                    </OceanGlassCard>
                </div>
            </section>

            <section className={styles.foundationLabSection} aria-labelledby="foundation-contracts-title">
                <div className={styles.sectionHeading}>
                    <div>
                        <span className={styles.eyebrow}>
                            <Layers3 aria-hidden="true" /> FOUNDATION CONTRACTS
                        </span>
                        <h2 id="foundation-contracts-title">Shell、Overlay 与数据控件</h2>
                    </div>
                    <span className={styles.sectionMeta}>Gate 1 候选 · 合成数据</span>
                </div>
                <OceanFoundationLab />
            </section>

            <section className={styles.catalogSection} aria-labelledby="source-catalog-title">
                <div className={styles.sectionHeading}>
                    <div>
                        <span className={styles.eyebrow}>
                            <Code2 aria-hidden="true" /> SOURCE INVENTORY
                        </span>
                        <h2 id="source-catalog-title">VOZEB 原始组件逐项清单</h2>
                    </div>
                    <span className={styles.sectionMeta}>
                        {filteredEntries.length} / {componentManifest.length} 项
                    </span>
                </div>

                <div className={styles.catalogToolbar}>
                    <label className={styles.searchField}>
                        <span className="sr-only">搜索组件</span>
                        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索组件名、目录或复用说明" />
                    </label>
                    <div className={styles.filterRow} role="group" aria-label="组件状态筛选">
                        {FILTERS.map((item) => (
                            <button key={item.value} type="button" className={filter === item.value ? styles.filterActive : styles.filterButton} aria-pressed={filter === item.value} onClick={() => setFilter(item.value)}>
                                {item.label}
                                {item.value !== "all" ? <span>{componentManifestStats[item.value]}</span> : null}
                            </button>
                        ))}
                    </div>
                </div>

                {groupedEntries.length ? (
                    <div className={styles.catalogGroups}>
                        {groupedEntries.map(([domain, entries]) => (
                            <CatalogGroup key={domain} domain={domain} entries={entries} />
                        ))}
                    </div>
                ) : (
                    <CompactEmptyState title="没有匹配的组件" description="调整搜索词或状态筛选后重试。" />
                )}
            </section>
        </div>
    );
}

function CatalogGroup({ domain, entries }: { domain: string; entries: readonly ComponentManifestEntry[] }) {
    const headingId = useId();
    return (
        <div className={styles.catalogGroup} role="group" aria-labelledby={headingId}>
            <div className={styles.groupHeading}>
                <h3 id={headingId}>{domain}</h3>
                <span>{entries.length} 项</span>
            </div>
            <div className={styles.entryGrid}>
                {entries.map((entry) => (
                    <CatalogEntry key={entry.id} entry={entry} />
                ))}
            </div>
        </div>
    );
}

function canonicalDomain(domain: string) {
    return domain.trim().toLocaleLowerCase("en-US");
}

function domainLabel(domain: string) {
    const labels: Record<string, string> = {
        admin: "Admin",
        agent: "Agent",
        assets: "Assets",
        auth: "Auth",
        billing: "Billing",
        canvas: "Canvas",
        create: "Create",
        drama: "Drama",
        generation: "Generation",
        layout: "Layout",
        motion: "Motion",
        ocean: "Ocean",
        prompts: "Prompts",
        ui: "UI",
        works: "Works",
    };
    return labels[domain] ?? domain;
}

function CatalogEntry({ entry }: { entry: ComponentManifestEntry }) {
    const isBuilt = entry.readiness === "built";
    const previewKind = getCatalogPreviewKind(entry);
    return (
        <article className={styles.entry} data-component-readiness={entry.readiness} data-component-layer={entry.layer} data-ocean-motion="static-hover">
            <div className={styles.entryTopline}>
                <span className={styles.entryIcon}>{isBuilt ? <Check aria-hidden="true" /> : entry.readiness === "legacy" ? <CircleAlert aria-hidden="true" /> : <LoaderCircle aria-hidden="true" />}</span>
                <strong title={entry.name}>{entry.name}</strong>
                <Badge tone={READINESS_TONE[entry.readiness]}>{READINESS_LABEL[entry.readiness]}</Badge>
            </div>
            <CatalogPreview kind={previewKind} />
            <p>{entry.note}</p>
            <code>{entry.sourcePath ?? `${entry.source} · ${entry.layer}`}</code>
        </article>
    );
}

type CatalogPreviewKind = "foundation" | "motion" | "pattern" | "domain" | "controller" | "planned" | "legacy";

function getCatalogPreviewKind(entry: ComponentManifestEntry): CatalogPreviewKind {
    if (entry.readiness === "legacy") return "legacy";
    if (entry.readiness === "planned") return "planned";
    if (entry.readiness === "controller") return "controller";
    if (entry.layer === "motion") return "motion";
    if (entry.layer === "pattern") return "pattern";
    if (entry.layer === "foundation") return "foundation";
    return "domain";
}

function CatalogPreview({ kind }: { kind: CatalogPreviewKind }) {
    return (
        <div className={styles.entryPreview} data-component-preview={kind} aria-hidden="true">
            <span className={styles.previewAccent} />
            <span className={styles.previewLines}>
                <i className={styles.previewLineWide} />
                <i className={styles.previewLine} />
                <i className={styles.previewLineShort} />
            </span>
            <span className={styles.previewSignals}>
                <i />
                <i />
                <i />
            </span>
        </div>
    );
}

function WavesGlyph() {
    return (
        <span className={styles.wavesGlyph} aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
        </span>
    );
}

function SettingsGlyph() {
    return <Settings2 aria-hidden="true" />;
}

function FolderGlyph() {
    return <FolderOpen aria-hidden="true" />;
}

function BookGlyph() {
    return <BookOpen aria-hidden="true" />;
}

function ImageGlyph() {
    return <ImageIcon aria-hidden="true" />;
}

function ShieldGlyph() {
    return <ShieldCheck aria-hidden="true" />;
}
