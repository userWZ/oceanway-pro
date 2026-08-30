"use client";

import { Bell, BookOpen, Box, Check, ChevronRight, CircleCheck, Filter, Info, LayoutPanelTop, Maximize2, PanelRight, Plus, RotateCcw, SlidersHorizontal, Sparkles, Table2 } from "lucide-react";
import { useId, useState } from "react";

import { OceanAnimatedList } from "../motion/ocean-animated-list";
import { OceanBlurText } from "../motion/ocean-blur-text";
import { OceanClickSpark } from "../motion/ocean-click-spark";
import { OceanCountUp } from "../motion/ocean-count-up";
import { OceanGradientText } from "../motion/ocean-gradient-text";
import { OceanGradualBlur } from "../motion/ocean-gradual-blur";
import { OceanGlareHover } from "../motion/ocean-glare-hover";
import { OceanLogoLoop } from "../motion/ocean-logo-loop";
import { OceanPixelSwap } from "../motion/ocean-pixel-swap";
import { OceanRotatingText } from "../motion/ocean-rotating-text";
import { OceanScrollExpand } from "../motion/ocean-scroll-expand";
import { OceanDataTable } from "../data/ocean-data-table";
import { OceanFilterBar } from "../data/ocean-filter-bar";
import { OceanDialog, OceanDrawer, OceanPopover } from "../overlays/ocean-overlays";
import { OceanMobileDrawer } from "../layout/ocean-mobile-drawer";
import { OceanCanvasStage } from "../foundation/ocean-canvas-stage";
import { OceanContentCard } from "../foundation/ocean-content-card";
import { OceanContextRail } from "../foundation/ocean-context-rail";
import { OceanCheckbox, OceanNotice, OceanSwitch, OceanTooltip } from "../foundation/ocean-feedback";
import { OceanPagination, OceanRangeField, OceanSegmentedControl } from "../foundation/ocean-controls";
import { OceanPositiveNumberField, OceanSuggestedPositiveIntegerField, OceanSwitchPreference, OceanVideoQualityField } from "../foundation/ocean-preference-fields";
import { OceanMediaBrowser } from "./ocean-media-browser";
import { OceanPromptCard } from "./ocean-prompt-card";
import { OceanPromptDetail } from "./ocean-prompt-detail";
import { OceanLoadingShell } from "../foundation/ocean-loading-shell";
import { OceanStatusCluster } from "../foundation/ocean-status-cluster";
import { OceanUtilityControl } from "../foundation/ocean-utility-control";
import { OceanGlassCard } from "../surfaces/ocean-glass-card";
import { OceanReveal } from "../motion/ocean-reveal";
import { Button, DiaTextReveal } from "@/components/ui";

import styles from "./ocean-foundation-lab.module.css";

type DemoRow = { id: string; name: string; state: string; updated: string };

const DEMO_ROWS: readonly DemoRow[] = [
    { id: "one", name: "品牌升级计划", state: "进行中", updated: "刚刚" },
    { id: "two", name: "海浪素材整理", state: "已完成", updated: "今天 10:24" },
    { id: "three", name: "产品短片脚本", state: "草稿", updated: "昨天" },
];

const REACT_BITS_CANDIDATES = [
    { id: "gradual-blur", name: "GradualBlur", use: "滚动边缘", runtime: "CSS / no renderer", status: "Ocean 适配" },
    { id: "pixel-swap", name: "PixelSwap", use: "媒体预览", runtime: "CSS / no renderer", status: "Ocean 适配" },
    { id: "logo-loop", name: "LogoLoop", use: "品牌条", runtime: "CSS / pause aware", status: "Ocean 适配" },
    { id: "scroll-expand", name: "ScrollExpand", use: "详情 Hero", runtime: "CSS scroll-timeline", status: "Ocean 适配" },
    { id: "count-up", name: "CountUp", use: "非账务 KPI", runtime: "RAF / static fallback", status: "Ocean 适配" },
    { id: "rotating-text", name: "RotatingText", use: "副文案", runtime: "interval / static fallback", status: "Ocean 适配" },
    { id: "sliced-waves", name: "SlicedWaves", use: "互斥背景", runtime: "OGL / WebGL2", status: "研究候选" },
    { id: "gradient-text", name: "GradientText", use: "Eyebrow", runtime: "CSS / token only", status: "Ocean 适配" },
] as const;

const PROMPT_DEMO = {
    id: "prompt-coastal-brand",
    title: "清透海岸品牌视觉",
    content: "以清晨海岸为灵感，保留克制留白、柔和蓝灰层次与轻微胶片颗粒，输出一组可延展的品牌视觉参考。",
    cover: { src: "/oceanway-workspace/brand-visual-board.webp", alt: "清透海岸品牌视觉参考" },
    category: "品牌",
    tags: ["海岸", "留白", "品牌"],
    createdLabel: "2025-05-20",
    updatedLabel: "刚刚",
    sourceLabel: "OceanWay 组件实验室 · view model",
} as const;

const MEDIA_DEMO = [
    { id: "wave", kind: "image" as const, src: "/oceanway-workspace/particle-wave-premium.webp", thumbnailSrc: "/oceanway-workspace/particle-wave.webp", alt: "海浪粒子背景", label: "海浪背景", aspectRatio: "16 / 10" },
    { id: "board", kind: "image" as const, src: "/oceanway-workspace/product-concept-board.webp", alt: "产品概念板", label: "产品概念", aspectRatio: "4 / 3" },
    { id: "video", kind: "video" as const, poster: "/oceanway-workspace/particle-wave.webp", alt: "产品短片预览", label: "短片预览", aspectRatio: "16 / 9" },
    { id: "voice", kind: "audio" as const, alt: "品牌旁白音频", label: "品牌旁白", aspectRatio: "16 / 9" },
    { id: "brief", kind: "document" as const, alt: "品牌方案文档", label: "品牌方案", aspectRatio: "4 / 3" },
] as const;

/** Gate 1 contract playground for the shared shell, overlays and data controls. */
export function OceanFoundationLab() {
    const titleId = useId();
    const [dialogOpen, setDialogOpen] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
    const [popoverOpen, setPopoverOpen] = useState(false);
    const [motionReplayKey, setMotionReplayKey] = useState(0);
    const [filter, setFilter] = useState("all");
    const [tableState, setTableState] = useState<"ready" | "loading" | "empty" | "error">("ready");
    const [event, setEvent] = useState("等待交互");
    const [settingsEnabled, setSettingsEnabled] = useState(true);
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [noticeVisible, setNoticeVisible] = useState(true);
    const [rangePreview, setRangePreview] = useState(0.62);
    const [modePreview, setModePreview] = useState("image");
    const [pagePreview, setPagePreview] = useState(3);
    const [qualityPreview, setQualityPreview] = useState("1080p");
    const [durationPreview, setDurationPreview] = useState(10);
    const [strengthPreview, setStrengthPreview] = useState(1.25);
    const [autoEnhance, setAutoEnhance] = useState(true);
    const [mediaPreviewId, setMediaPreviewId] = useState<string>(MEDIA_DEMO[0].id);

    const filteredRows = filter === "all" ? DEMO_ROWS : DEMO_ROWS.filter((row) => row.state === filter);

    return (
        <section className={styles.root} aria-labelledby={titleId} data-ocean-pattern="foundation-lab">
            <div className={styles.intro}>
                <div className={styles.heading}>
                    <span className={styles.eyebrow}>FOUNDATION CONTRACTS</span>
                    <h3 id={titleId}>共享交互契约</h3>
                    <p>Overlay、Filter、Table 与移动导航均使用同一套 Ocean token；按钮只演示状态，不触发业务请求。</p>
                </div>
                <span className={styles.state} role="status">
                    {event}
                </span>
            </div>

            <div className={styles.actions}>
                <OceanClickSpark>
                    <Button size="sm" variant="secondary" onClick={() => setDialogOpen(true)}>
                        <LayoutPanelTop aria-hidden="true" /> 打开 Dialog
                    </Button>
                </OceanClickSpark>
                <Button size="sm" variant="secondary" onClick={() => setDrawerOpen(true)}>
                    <ChevronRight aria-hidden="true" /> 打开 Drawer
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setMobileDrawerOpen(true)}>
                    <Box aria-hidden="true" /> 移动导航
                </Button>
                <OceanPopover trigger="click" open={popoverOpen} onOpenChange={setPopoverOpen} title="Popover" content={<span className={styles.note}>轻量上下文提示，焦点与关闭行为交给 Ant。</span>}>
                    <Button size="sm" variant="ghost">
                        <Info aria-hidden="true" /> Popover
                    </Button>
                </OceanPopover>
            </div>

            <div className={styles.grid}>
                <OceanGlassCard as="section" variant="card" className={styles.panel}>
                    <div className={styles.panelTitle}>
                        <Sparkles aria-hidden="true" />
                        <strong>React Bits motion adapters</strong>
                        <small>无额外 renderer</small>
                        <Button size="sm" variant="ghost" aria-label="重播动效" onClick={() => setMotionReplayKey((value) => value + 1)}>
                            <RotateCcw aria-hidden="true" /> 重播
                        </Button>
                    </div>
                    <div className={styles.blurPreview}>
                        <OceanBlurText key={`blur-${motionReplayKey}`} text="Quiet motion, clear hierarchy" animateBy="words" />
                    </div>
                    <p className={styles.note}>BlurText 只用于短标题；ClickSpark 只在主动作点击时按需创建 DOM 轨迹，reduced-motion 会自动关闭。</p>
                    <OceanClickSpark key={`spark-${motionReplayKey}`} sparkCount={6} onClick={() => setEvent("ClickSpark 已触发 · 无常驻 RAF")}>
                        <Button size="sm" variant="primary">
                            测试一次性动效
                        </Button>
                    </OceanClickSpark>
                </OceanGlassCard>

                <OceanGlassCard as="section" variant="card" className={styles.panel}>
                    <div className={styles.panelTitle}>
                        <Filter aria-hidden="true" />
                        <strong>Filter / Tabs 语义</strong>
                        <small>roving focus</small>
                    </div>
                    <OceanFilterBar
                        label="任务状态"
                        value={filter}
                        onValueChange={setFilter}
                        options={[
                            { value: "all", label: "全部", count: DEMO_ROWS.length },
                            { value: "进行中", label: "进行中", count: 1 },
                            { value: "已完成", label: "已完成", count: 1 },
                            { value: "草稿", label: "草稿", count: 1 },
                        ]}
                    />
                    <p className={styles.note}>活动项使用中性材质填充；蓝色只保留给图形动作、焦点和实心操作。</p>
                </OceanGlassCard>

                <OceanGlassCard as="section" variant="card" className={styles.panel}>
                    <div className={styles.panelTitle}>
                        <Info aria-hidden="true" />
                        <strong>反馈与设置原子</strong>
                        <small>Notice · Tooltip · Switch · Checkbox</small>
                    </div>
                    <div className={styles.feedbackStack}>
                        {noticeVisible ? (
                            <OceanNotice
                                tone="info"
                                title="组件状态已同步"
                                description="这是内联提示，不拥有全局 toast 或定时器。"
                                dismissible
                                onDismiss={() => setNoticeVisible(false)}
                                action={
                                    <OceanTooltip content="只演示回调边界" side="bottom">
                                        <Button size="sm" variant="ghost" onClick={() => setEvent("Notice action 已触发")}>
                                            查看说明
                                        </Button>
                                    </OceanTooltip>
                                }
                            />
                        ) : (
                            <Button size="sm" variant="ghost" onClick={() => setNoticeVisible(true)}>
                                恢复提示
                            </Button>
                        )}
                        <OceanSwitch label="启用动态反馈" description="保留轻量过渡；reduced-motion 时自动静态化。" checked={settingsEnabled} onCheckedChange={setSettingsEnabled} />
                        <OceanCheckbox label="接受组件使用规范" description="原子组件只接 props 和回调，不读取页面业务状态。" checked={termsAccepted} onCheckedChange={setTermsAccepted} />
                    </div>
                </OceanGlassCard>

                <OceanGlassCard as="section" variant="card" className={styles.panel}>
                    <div className={styles.panelTitle}>
                        <SlidersHorizontal aria-hidden="true" />
                        <strong>输入与浏览控件</strong>
                        <small>无业务副作用</small>
                    </div>
                    <div className={styles.controlPreviewGrid}>
                        <OceanRangeField id="lab-softness" label="背景柔化" description="原生 range + token track" value={rangePreview} min={0} max={1} step={0.01} formatValue={(value) => `${Math.round(value * 100)}%`} onValueChange={setRangePreview} />
                        <OceanSegmentedControl
                            label="创作模式"
                            value={modePreview}
                            onValueChange={setModePreview}
                            options={[
                                { value: "agent", label: "Agent" },
                                { value: "image", label: "图片" },
                                { value: "video", label: "视频" },
                            ]}
                        />
                        <OceanPagination currentPage={pagePreview} totalPages={12} onPageChange={setPagePreview} label="组件实验分页" />
                        <OceanVideoQualityField
                            value={qualityPreview}
                            options={[
                                { value: "720p", label: "高清 720p", shortLabel: "720p" },
                                { value: "1080p", label: "全高清 1080p", shortLabel: "1080p" },
                                { value: "1440p", label: "超清 1440p", shortLabel: "1440p" },
                            ]}
                            onValueChange={setQualityPreview}
                        />
                        <OceanSuggestedPositiveIntegerField
                            label="视频时长"
                            ariaLabel="输入视频时长"
                            value={durationPreview}
                            suffix="秒"
                            options={[
                                { value: 5, label: "5 秒" },
                                { value: 10, label: "10 秒" },
                            ]}
                            onValueChange={setDurationPreview}
                        />
                        <OceanPositiveNumberField label="采样强度" ariaLabel="输入采样强度" value={strengthPreview} suffix="x" onValueChange={setStrengthPreview} />
                        <OceanSwitchPreference label="自动增强" description="仅展示受控回调，不触发生成。" checked={autoEnhance} onCheckedChange={setAutoEnhance} />
                    </div>
                    <p className={styles.note}>这些控件只承载 props、键盘语义和回调；产品限制、模型能力与计费规则由页面 adapter 决定。</p>
                </OceanGlassCard>
            </div>

            <OceanGlassCard as="section" variant="card" className={styles.panelWide} data-ocean-candidate-preview="true">
                <div className={styles.panelTitle}>
                    <BookOpen aria-hidden="true" />
                    <strong>Prompt / Media view models</strong>
                    <small>adapter 边界 · 无业务请求</small>
                </div>
                <div className={styles.collectionPreviewGrid}>
                    <OceanPromptCard
                        item={PROMPT_DEMO}
                        layout="card"
                        motion
                        onOpen={() => setEvent("PromptCard 已打开 · 仅回调边界")}
                        onPreview={() => setEvent("PromptCard 预览已触发")}
                        onAction={() => setEvent("PromptCard 操作已触发")}
                        actionLabel="插入提示词"
                        actionAriaLabel="插入"
                        actionIcon={<Check aria-hidden="true" />}
                    />
                    <OceanPromptDetail prompt={PROMPT_DEMO} motion onAction={() => setEvent("PromptDetail 复制已触发")} onSave={() => setEvent("PromptDetail 保存已触发")} />
                    <OceanMediaBrowser
                        items={MEDIA_DEMO}
                        activeId={mediaPreviewId}
                        motion
                        onActiveChange={(item) => {
                            setMediaPreviewId(item.id);
                            setEvent(`MediaBrowser 已切换 · ${item.label}`);
                        }}
                        title="媒体浏览器示例"
                    />
                </div>
                <p className={styles.note}>卡片、详情和媒体轨道只接收已整理的 view model；图片 URL、日期格式化、权限、复制和保存由页面 adapter 负责。缩略图使用 OceanGlareHover，集合进入使用 AnimatedList，均可在 reduced-motion / transparency 下静态化。</p>
            </OceanGlassCard>

            <OceanGlassCard as="section" variant="card" className={styles.panel}>
                <div className={styles.panelTitle}>
                    <Table2 aria-hidden="true" />
                    <strong>DataTable / Loading / Error</strong>
                    <small>Ant 语义 + Ocean 外壳</small>
                </div>
                <div className={styles.actions}>
                    <Button size="sm" variant="ghost" onClick={() => setTableState((value) => (value === "loading" ? "ready" : "loading"))}>
                        {tableState === "loading" ? "停止加载" : "模拟加载"}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setTableState((value) => (value === "empty" ? "ready" : "empty"))}>
                        {tableState === "empty" ? "恢复数据" : "空态"}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setTableState((value) => (value === "error" ? "ready" : "error"))}>
                        {tableState === "error" ? "恢复状态" : "错误态"}
                    </Button>
                </div>
                <div className={styles.tableWrap}>
                    <OceanDataTable<DemoRow>
                        rowKey="id"
                        loading={tableState === "loading"}
                        dataSource={tableState === "empty" || tableState === "error" ? [] : filteredRows}
                        error={
                            tableState === "error" ? (
                                <span className={styles.errorState}>
                                    <span>加载失败</span>
                                    <OceanUtilityControl label="重试" size="sm" onClick={() => setTableState("ready")} />
                                </span>
                            ) : undefined
                        }
                        emptyState={<span className={styles.note}>没有匹配的项目</span>}
                        pagination={false}
                        columns={[
                            { title: "名称", dataIndex: "name", render: (value: string) => <span className={styles.tableName}>{value}</span> },
                            { title: "状态", dataIndex: "state" },
                            { title: "更新时间", dataIndex: "updated", render: (value: string) => <span className={styles.tableMeta}>{value}</span> },
                        ]}
                    />
                </div>
            </OceanGlassCard>

            <div className={styles.contractGrid} aria-label="布局基础契约">
                <section className={styles.contractPanel}>
                    <div className={styles.panelTitle}>
                        <PanelRight aria-hidden="true" />
                        <strong>Shell primitives</strong>
                        <small>内容优先</small>
                    </div>
                    <OceanStatusCluster
                        label="实验状态"
                        live
                        items={[
                            { id: "service", label: "生成服务", detail: "在线", tone: "success", icon: <CircleCheck /> },
                            { id: "queue", label: "素材索引", detail: "同步中", tone: "info", loading: true },
                        ]}
                    />
                    <OceanContentCard
                        title="品牌视觉探索"
                        description="12 个画布 · 今天更新"
                        meta="最近画布"
                        interactive
                        onOpen={() => setEvent("ContentCard 已打开 · 仅回调边界")}
                        media={
                            <OceanGlareHover>
                                <div className={styles.mediaPreview} aria-hidden="true">
                                    <Sparkles />
                                </div>
                            </OceanGlareHover>
                        }
                        action={<OceanUtilityControl icon={<Maximize2 />} aria-label="打开品牌视觉探索" onClick={() => setEvent("UtilityControl 已触发")} />}
                    />
                </section>

                <section className={styles.contractPanel}>
                    <div className={styles.panelTitle}>
                        <PanelRight aria-hidden="true" />
                        <strong>Loading / Context</strong>
                        <small>辅助区域</small>
                    </div>
                    <div className={styles.loadingPreview}>
                        <OceanLoadingShell label="加载几何预览" />
                    </div>
                    <OceanContextRail landmark={false} title="项目上下文" description="有界辅助信息，不抢占主任务区域" actions={<OceanUtilityControl icon={<Plus />} aria-label="添加上下文" size="sm" />}>
                        <span className={styles.note}>品牌升级计划 · 12 个画布</span>
                        <span className={styles.note}>最近引用：海浪素材</span>
                    </OceanContextRail>
                </section>

                <section className={styles.contractPanelWide}>
                    <div className={styles.panelTitle}>
                        <PanelRight aria-hidden="true" />
                        <strong>Canvas Stage</strong>
                        <small>几何与持久化由 Canvas 域负责</small>
                    </div>
                    <OceanCanvasStage
                        toolbar={
                            <>
                                <OceanUtilityControl icon={<Plus />} label="添加" />
                                <OceanUtilityControl icon={<Maximize2 />} label="适应" />
                            </>
                        }
                    >
                        <div className={styles.canvasNode}>
                            <Sparkles aria-hidden="true" />
                            <strong>原生节点入口</strong>
                            <span>Text · Note · Media</span>
                        </div>
                    </OceanCanvasStage>
                </section>

                <section className={styles.contractPanelWide} data-ocean-candidate-preview="true">
                    <div className={styles.panelTitle}>
                        <Sparkles aria-hidden="true" />
                        <strong>React Bits candidate shelf</strong>
                        <small>只在实验室评估</small>
                    </div>
                    <p className={styles.note}>候选动效先以短列表、局部媒体和互斥背景的方式评估；未进入业务页，也不会在首屏叠加新的 renderer。</p>
                    <div className={styles.motionAdapterGrid} role="group" aria-label="React Bits 轻量适配预览">
                        <div className={styles.motionAdapterCard}>
                            <div className={styles.motionAdapterLabel}>
                                <strong>GradientText · RotatingText</strong>
                                <small>短标签 / 副文案</small>
                            </div>
                            <OceanGradientText key={`candidate-gradient-${motionReplayKey}`}>OCEAN AIR FOUNDATION</OceanGradientText>
                            <p className={styles.adapterCopy}>
                                <OceanRotatingText key={`candidate-rotating-${motionReplayKey}`} items={["为灵感留白", "让素材流动", "把结果带走"]} />
                            </p>
                        </div>
                        <div className={styles.motionAdapterCard}>
                            <div className={styles.motionAdapterLabel}>
                                <strong>DiaTextReveal</strong>
                                <small>中性扫光 / 可重播</small>
                            </div>
                            <DiaTextReveal
                                key={`candidate-dia-${motionReplayKey}`}
                                text={["让灵感保持流动", "让结果保持清晰"]}
                                repeat
                                fixedWidth
                                duration={1.1}
                                repeatDelay={0.8}
                                colors={["var(--ocean-air-text-quiet)", "var(--ocean-air-text)", "var(--ocean-air-text-muted)"]}
                                textColor="var(--ocean-air-text)"
                                className={styles.diaTextPreview}
                            />
                        </div>
                        <div className={styles.motionAdapterCard}>
                            <div className={styles.motionAdapterLabel}>
                                <strong>CountUp</strong>
                                <small>非账务摘要指标</small>
                            </div>
                            <div className={styles.countUpValue}>
                                <OceanCountUp key={`candidate-count-${motionReplayKey}`} to={128} />
                                <span> 个已整理素材</span>
                            </div>
                            <p className={styles.adapterCopy}>价格、余额与用量账本不使用此插值。</p>
                        </div>
                        <div className={styles.motionAdapterCard}>
                            <div className={styles.motionAdapterLabel}>
                                <strong>PixelSwap</strong>
                                <small>媒体 hover / focus</small>
                            </div>
                            <OceanPixelSwap
                                key={`candidate-pixel-${motionReplayKey}`}
                                className={styles.pixelPreview}
                                label="海浪素材预览"
                                front={<div className={styles.pixelLayerFront}>WAVE / 01</div>}
                                back={<div className={styles.pixelLayerBack}>OPEN ASSET</div>}
                            />
                        </div>
                        <div className={styles.motionAdapterCard}>
                            <div className={styles.motionAdapterLabel}>
                                <strong>GradualBlur</strong>
                                <small>滚动边缘 veil</small>
                            </div>
                            <OceanGradualBlur key={`candidate-blur-${motionReplayKey}`} className={styles.blurScrollDemo} edge="bottom">
                                <div className={styles.blurScrollContent}>
                                    <span>项目上下文 · 01</span>
                                    <span>海浪参考 · 02</span>
                                    <span>品牌旁白 · 03</span>
                                    <span>镜头草稿 · 04</span>
                                    <span>生成结果 · 05</span>
                                </div>
                            </OceanGradualBlur>
                        </div>
                        <div className={styles.motionAdapterCard}>
                            <div className={styles.motionAdapterLabel}>
                                <strong>LogoLoop</strong>
                                <small>品牌 / 模型条</small>
                            </div>
                            <OceanLogoLoop key={`candidate-logo-${motionReplayKey}`} items={["OceanWay", "Ocean Air", "VOZEB", "Creative Space"]} />
                        </div>
                        <div className={styles.motionAdapterCard}>
                            <div className={styles.motionAdapterLabel}>
                                <strong>ScrollExpand</strong>
                                <small>原生 scroll-timeline</small>
                            </div>
                            <OceanScrollExpand key={`candidate-scroll-${motionReplayKey}`} className={styles.scrollExpandDemo}>
                                <div className={styles.scrollExpandArtwork} aria-hidden="true">
                                    <Sparkles />
                                    <span>DETAIL HERO</span>
                                </div>
                            </OceanScrollExpand>
                        </div>
                    </div>
                    <OceanAnimatedList
                        key={`candidate-list-${motionReplayKey}`}
                        aria-label="React Bits 候选动效"
                        items={REACT_BITS_CANDIDATES}
                        getKey={(item) => item.id}
                        renderItem={(item) => (
                            <div className={styles.candidateRow}>
                                <strong>{item.name}</strong>
                                <span>{item.use}</span>
                                <small>
                                    {item.status} · {item.runtime} · Ocean token / 页面 owner 再评审
                                </small>
                            </div>
                        )}
                    />
                </section>
            </div>

            <OceanDialog
                open={dialogOpen}
                centered
                title="Ocean Dialog"
                onCancel={() => setDialogOpen(false)}
                footer={
                    <Button size="sm" variant="primary" onClick={() => setDialogOpen(false)}>
                        完成
                    </Button>
                }
            >
                <OceanReveal distance={8}>
                    <p className={styles.note}>这是共享 Dialog 的候选实现。焦点捕获、Esc、遮罩和卸载生命周期由 Ant 负责，材质和动效只由 Ocean wrapper 提供。</p>
                </OceanReveal>
            </OceanDialog>
            <OceanDrawer open={drawerOpen} placement="right" size={340} title="Ocean Drawer" onClose={() => setDrawerOpen(false)}>
                <OceanReveal distance={8}>
                    <div className={styles.drawerBody}>
                        <h4>上下文侧栏</h4>
                        <p>用于项目、通知或详情辅助信息，不抢占主任务区域。</p>
                        <ul className={styles.drawerList}>
                            <li>
                                <Bell aria-hidden="true" />
                                通知摘要
                            </li>
                            <li>
                                <Box aria-hidden="true" />
                                素材引用
                            </li>
                        </ul>
                    </div>
                </OceanReveal>
            </OceanDrawer>
            <OceanMobileDrawer open={mobileDrawerOpen} placement="left" size={288} title="OceanWay 导航" onClose={() => setMobileDrawerOpen(false)}>
                <nav aria-label="移动组件示例导航" className={styles.drawerBody}>
                    <Button size="sm" variant="ghost" onClick={() => setMobileDrawerOpen(false)}>
                        首页
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setMobileDrawerOpen(false)}>
                        创作画布
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setMobileDrawerOpen(false)}>
                        素材库
                    </Button>
                </nav>
            </OceanMobileDrawer>
        </section>
    );
}
