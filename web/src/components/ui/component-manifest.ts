/**
 * The component lab is deliberately driven by data.  Keeping the inventory
 * next to the UI entry points makes it impossible to silently lose a VOZEB
 * component while the pages are being migrated one slice at a time.
 */

export type ComponentReadiness = "built" | "candidate" | "domain" | "controller" | "legacy" | "planned";
export type ComponentLayer = "foundation" | "motion" | "pattern" | "domain" | "controller";
export type ComponentSource = "oceanway" | "react-bits" | "vozeb-pro";

export type ComponentManifestEntry = {
    id: string;
    name: string;
    source: ComponentSource;
    sourcePath?: string;
    domain: string;
    layer: ComponentLayer;
    readiness: ComponentReadiness;
    reuse: "direct" | "extract" | "domain" | "reference" | "new";
    note: string;
};

const foundationComponents = [
    { id: "ui-button", name: "Button", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "统一动作层级、焦点、禁用与 loading 状态" },
    { id: "ui-icon-button", name: "IconButton", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "复用 Button 视觉，强制可访问名称" },
    { id: "ui-input", name: "Input", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "文本输入与前后缀槽位" },
    { id: "ui-textarea", name: "Textarea", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "多行输入、错误和 focus-visible" },
    { id: "ui-field", name: "Field", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "标签、提示和错误语义" },
    { id: "ui-badge", name: "Badge", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "中性色为默认，语义色仅表达状态" },
    { id: "ui-status", name: "StatusDot / StatusBadge", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "状态同时提供文字，不只依赖颜色" },
    { id: "ocean-notice", name: "OceanNotice", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "内联成功、警告、错误和权限提示；由调用方控制关闭与动作" },
    { id: "ocean-tooltip", name: "OceanTooltip", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "CSS-first hover/focus 提示，不改变触发器的键盘语义" },
    { id: "ocean-switch", name: "OceanSwitch", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "设置项开关，使用 switch 语义与受控/非受控 API" },
    { id: "ocean-checkbox", name: "OceanCheckbox", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "原生 checkbox 语义、indeterminate 状态与辅助说明" },
    { id: "ui-tabs", name: "Tabs", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "键盘可操作的 tablist / tabpanel" },
    { id: "ui-progress", name: "Progress", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "可访问的进度条，不伪造任务状态" },
    { id: "ui-skeleton", name: "Skeleton", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "与最终布局同形的轻量占位" },
    { id: "ui-loading-state", name: "LoadingState", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "统一加载语义与 reduced-motion 兼容" },
    { id: "ui-empty-state", name: "EmptyState", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "空态图标、文案和动作槽位" },
    { id: "ui-media-frame", name: "MediaFrame", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "显式 image/video/audio/document 媒体比例与状态壳" },
    { id: "ui-avatar", name: "Avatar", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "图片失败时回退到 initials" },
    { id: "ui-section", name: "Section / SectionHeader", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "new", note: "页面分区的稳定间距和标题层级" },
    { id: "ui-surface", name: "Surface / GlassSurface", source: "oceanway", domain: "UI", layer: "foundation", readiness: "built", reuse: "direct", note: "委托现有 OceanGlassCard，不新增第二套玻璃内核" },
    { id: "ui-select", name: "Select", source: "vozeb-pro", sourcePath: "ui/select.tsx", domain: "UI", layer: "foundation", readiness: "built", reuse: "direct", note: "沿用 VOZEB 的 Radix 键盘与滚动语义" },
    { id: "ui-dia-text-reveal", name: "DiaTextReveal", source: "vozeb-pro", sourcePath: "ui/dia-text-reveal.tsx", domain: "UI", layer: "motion", readiness: "built", reuse: "direct", note: "复用原有 Motion gradient reveal" },
    { id: "ui-animated-theme-toggler", name: "AnimatedThemeToggler", source: "vozeb-pro", sourcePath: "ui/animated-theme-toggler.tsx", domain: "UI", layer: "motion", readiness: "built", reuse: "direct", note: "保留原实现，主题策略由页面注入" },
    { id: "ocean-glass-surface", name: "OceanGlassSurface", source: "react-bits", domain: "Ocean", layer: "foundation", readiness: "built", reuse: "extract", note: "固定 React Bits GlassSurface 快照的 Ocean Air 适配；SVG 畸变和浏览器降级由本地壳控制" },
    { id: "ocean-glass-card", name: "OceanGlassCard", source: "oceanway", domain: "Ocean", layer: "foundation", readiness: "built", reuse: "new", note: "静态卡片不创建 WebGL 上下文；可按 Ocean material 覆盖 CSS blur/saturation" },
    { id: "ocean-agent-composer", name: "OceanAgentComposer", source: "oceanway", domain: "Agent", layer: "pattern", readiness: "built", reuse: "new", note: "首页轻量指令台；业务回调由调用方决定" },
    { id: "ocean-ambient-background", name: "OceanAmbientBackground", source: "oceanway", domain: "Ocean", layer: "motion", readiness: "built", reuse: "reference", note: "SoftAurora 思路的 OceanWay 单渲染器背景；首页唯一动态背景源" },
    { id: "react-bits-molten-metal", name: "MoltenMetal", source: "react-bits", domain: "Ocean", layer: "motion", readiness: "built", reuse: "extract", note: "固定 React Bits OGL 快照的生命周期/偏好/可见性适配，仅用于组件实验室" },
    { id: "ocean-spotlight", name: "OceanSpotlight", source: "react-bits", domain: "Motion", layer: "motion", readiness: "built", reuse: "extract", note: "SpotlightCard 视觉适配；CSS 变量聚光，不创建额外渲染器" },
    { id: "ocean-tilt", name: "OceanTilt", source: "react-bits", domain: "Motion", layer: "motion", readiness: "built", reuse: "extract", note: "低幅度媒体倾斜适配，窄屏自动静态化" },
    { id: "ocean-magnetic", name: "OceanMagnetic", source: "react-bits", domain: "Motion", layer: "motion", readiness: "built", reuse: "extract", note: "动作吸附适配，仅用于小型操作控件" },
    { id: "ocean-reveal", name: "OceanReveal", source: "react-bits", domain: "Motion", layer: "motion", readiness: "built", reuse: "extract", note: "AnimatedContent / IntersectionObserver 适配，偏好降级为静态" },
    { id: "ocean-shiny-text", name: "OceanShinyText", source: "react-bits", domain: "Motion", layer: "motion", readiness: "built", reuse: "extract", note: "短标签装饰性流光适配，正文不使用" },
    { id: "ocean-blur-text", name: "OceanBlurText", source: "react-bits", domain: "Motion", layer: "motion", readiness: "built", reuse: "extract", note: "BlurText 的短标题适配，支持 grapheme 与 reduced-motion" },
    { id: "ocean-click-spark", name: "OceanClickSpark", source: "react-bits", domain: "Motion", layer: "motion", readiness: "built", reuse: "extract", note: "按需 DOM 火花反馈适配，无常驻 RAF 或 Canvas" },
    { id: "ocean-glare-hover", name: "OceanGlareHover", source: "react-bits", domain: "Motion", layer: "motion", readiness: "built", reuse: "reference", note: "GlareHover 视觉适配；仅用于媒体缩略图的单层 sheen" },
    { id: "ocean-animated-list", name: "OceanAnimatedList", source: "react-bits", domain: "Motion", layer: "motion", readiness: "built", reuse: "reference", note: "AnimatedList 视觉适配；局部短列表、无全局键盘监听" },
    { id: "ocean-count-up", name: "OceanCountUp", source: "react-bits", domain: "Motion", layer: "motion", readiness: "built", reuse: "reference", note: "CountUp 视觉适配；只用于非账务摘要指标，静态文本始终可读" },
    { id: "ocean-gradient-text", name: "OceanGradientText", source: "react-bits", domain: "Motion", layer: "motion", readiness: "built", reuse: "reference", note: "GradientText 视觉适配；仅用于短 eyebrow / metadata" },
    { id: "ocean-gradual-blur", name: "OceanGradualBlur", source: "react-bits", domain: "Motion", layer: "motion", readiness: "built", reuse: "reference", note: "GradualBlur CSS 适配；仅作为滚动边缘 veil，不拥有容器材质" },
    { id: "ocean-logo-loop", name: "OceanLogoLoop", source: "react-bits", domain: "Motion", layer: "motion", readiness: "built", reuse: "reference", note: "LogoLoop CSS 适配；隐藏页签时暂停，适用于品牌/模型条" },
    { id: "ocean-pixel-swap", name: "OceanPixelSwap", source: "react-bits", domain: "Motion", layer: "motion", readiness: "built", reuse: "reference", note: "PixelSwap 视觉适配；仅用于非交互媒体缩略图" },
    { id: "ocean-rotating-text", name: "OceanRotatingText", source: "react-bits", domain: "Motion", layer: "motion", readiness: "built", reuse: "reference", note: "RotatingText CSS/interval 适配；保留首条静态可读副文案" },
    { id: "ocean-scroll-expand", name: "OceanScrollExpand", source: "react-bits", domain: "Motion", layer: "motion", readiness: "built", reuse: "reference", note: "ScrollExpand 原生 scroll-timeline 适配；不支持时静态展示" },
    { id: "ocean-dialog", name: "OceanDialog", source: "oceanway", domain: "Overlay", layer: "foundation", readiness: "built", reuse: "extract", note: "Ant Dialog 生命周期 + Ocean material，不接管焦点语义" },
    { id: "ocean-drawer", name: "OceanDrawer", source: "oceanway", domain: "Overlay", layer: "foundation", readiness: "built", reuse: "extract", note: "Ant Drawer 生命周期 + 单层玻璃表面" },
    { id: "ocean-popover", name: "OceanPopover", source: "oceanway", domain: "Overlay", layer: "foundation", readiness: "built", reuse: "extract", note: "Ant Popover 上下文浮层 + Ocean token" },
    { id: "ocean-filter-bar", name: "OceanFilterBar", source: "oceanway", domain: "Data", layer: "foundation", readiness: "built", reuse: "new", note: "中性 pill 筛选、键盘方向键与 roving focus" },
    { id: "ocean-data-table", name: "OceanDataTable", source: "oceanway", domain: "Data", layer: "foundation", readiness: "built", reuse: "extract", note: "Ant Table 能力保留，Ocean 只负责外壳和状态语义" },
    { id: "ocean-foundation-lab", name: "OceanFoundationLab", source: "oceanway", domain: "Ocean", layer: "pattern", readiness: "built", reuse: "new", note: "Gate 1 合成交互展示，不触发业务请求" },
    { id: "ocean-utility-control", name: "OceanUtilityControl", source: "oceanway", domain: "Ocean", layer: "foundation", readiness: "built", reuse: "new", note: "中性图标/分段操作，支持 pressed、focus 与 reduced fallback" },
    { id: "ocean-content-card", name: "OceanContentCard", source: "oceanway", domain: "Ocean", layer: "pattern", readiness: "built", reuse: "new", note: "最近画布、项目和媒体的内容优先卡片" },
    { id: "ocean-context-rail", name: "OceanContextRail", source: "oceanway", domain: "Ocean", layer: "pattern", readiness: "built", reuse: "new", note: "有界项目/素材/通知辅助栏，不抢占主任务宽度" },
    { id: "ocean-status-cluster", name: "OceanStatusCluster", source: "oceanway", domain: "Ocean", layer: "foundation", readiness: "built", reuse: "new", note: "文字承载健康、加载、成功和错误摘要" },
    { id: "ocean-loading-shell", name: "OceanLoadingShell", source: "oceanway", domain: "Ocean", layer: "foundation", readiness: "built", reuse: "new", note: "与最终几何一致的加载占位，不闪现旧块" },
    { id: "ocean-canvas-stage", name: "OceanCanvasStage", source: "oceanway", domain: "Canvas", layer: "pattern", readiness: "built", reuse: "extract", note: "仅视觉 viewport/toolbar 壳，几何与持久化留 Canvas 域" },
] as const satisfies readonly ComponentManifestEntry[];

const reactBitsCandidateComponents = [
    {
        id: "react-bits-gradual-blur",
        name: "GradualBlur",
        source: "react-bits",
        sourcePath: "src/ts-default/Animations/GradualBlur/GradualBlur.tsx",
        domain: "Motion",
        layer: "motion",
        readiness: "candidate",
        reuse: "extract",
        note: "仅候选滚动边缘；需单边 token veil 与 reduced-transparency",
    },
    {
        id: "react-bits-pixel-swap",
        name: "PixelSwap",
        source: "react-bits",
        sourcePath: "src/ts-default/Animations/PixelSwap/PixelSwap.tsx",
        domain: "Motion",
        layer: "motion",
        readiness: "candidate",
        reuse: "extract",
        note: "仅非交互媒体预览；限制像素 DOM 数量",
    },
    {
        id: "react-bits-logo-loop",
        name: "LogoLoop",
        source: "react-bits",
        sourcePath: "src/ts-default/Animations/LogoLoop/LogoLoop.tsx",
        domain: "Motion",
        layer: "motion",
        readiness: "candidate",
        reuse: "extract",
        note: "品牌/模型横向条；需 hidden/reduced pause",
    },
    {
        id: "react-bits-scroll-expand",
        name: "ScrollExpand",
        source: "react-bits",
        sourcePath: "src/ts-default/Animations/ScrollExpand/ScrollExpand.tsx",
        domain: "Motion",
        layer: "motion",
        readiness: "candidate",
        reuse: "extract",
        note: "详情页媒体 hero 候选；不用于首页卡片",
    },
    {
        id: "react-bits-count-up",
        name: "CountUp",
        source: "react-bits",
        sourcePath: "src/ts-default/TextAnimations/CountUp/CountUp.tsx",
        domain: "Motion",
        layer: "motion",
        readiness: "candidate",
        reuse: "extract",
        note: "仅非账务 KPI；钱包、价格和积分禁止动画",
    },
    {
        id: "react-bits-rotating-text",
        name: "RotatingText",
        source: "react-bits",
        sourcePath: "src/ts-default/TextAnimations/RotatingText/RotatingText.tsx",
        domain: "Motion",
        layer: "motion",
        readiness: "candidate",
        reuse: "extract",
        note: "仅副文案，必须保留静态可读文本",
    },
    {
        id: "react-bits-animated-list",
        name: "AnimatedList (upstream)",
        source: "react-bits",
        sourcePath: "src/ts-default/Components/AnimatedList/AnimatedList.tsx",
        domain: "Motion",
        layer: "motion",
        readiness: "candidate",
        reuse: "reference",
        note: "上游全局键盘实现不直接采用；使用 OceanAnimatedList 局部适配",
    },
    {
        id: "react-bits-sliced-waves",
        name: "SlicedWaves",
        source: "react-bits",
        sourcePath: "src/ts-default/Backgrounds/SlicedWaves/SlicedWaves.tsx",
        domain: "Background",
        layer: "motion",
        readiness: "candidate",
        reuse: "reference",
        note: "单页背景候选；与 OceanAmbientBackground 互斥，先留实验室评估",
    },
    {
        id: "react-bits-gradient-text",
        name: "GradientText",
        source: "react-bits",
        sourcePath: "src/ts-default/TextAnimations/GradientText/GradientText.tsx",
        domain: "Motion",
        layer: "motion",
        readiness: "candidate",
        reuse: "reference",
        note: "仅装饰性 eyebrow 候选；正文保持中性文字色",
    },
] as const satisfies readonly ComponentManifestEntry[];

const plannedComponents = [
    { id: "pattern-workspace-shell", name: "OceanWorkspaceShell", source: "oceanway", domain: "Workspace", layer: "pattern", readiness: "built", reuse: "extract", note: "共享视口、背景、层级和 header/sidebar/mobile slots" },
    { id: "pattern-workspace-sidebar", name: "OceanSidebar / MobileDrawer", source: "oceanway", domain: "Workspace", layer: "pattern", readiness: "built", reuse: "extract", note: "视觉导航契约与 Drawer 外壳已从 App adapter 提取" },
    { id: "pattern-agent-conversation", name: "AgentConversation", source: "oceanway", domain: "Agent", layer: "pattern", readiness: "built", reuse: "extract", note: "无业务状态的消息、附件和失败重试展示壳" },
    { id: "pattern-agent-capability-toolbar", name: "AgentCapabilityToolbar", source: "oceanway", domain: "Agent", layer: "pattern", readiness: "built", reuse: "extract", note: "能力切换只回调 value，不读取模型目录" },
    { id: "pattern-media-generation-panel", name: "MediaGenerationPanel", source: "oceanway", domain: "Generation", layer: "pattern", readiness: "built", reuse: "extract", note: "capability schema 驱动的生成参数壳" },
    {
        id: "pattern-asset-browser",
        name: "AssetBrowser / AssetPicker",
        source: "oceanway",
        domain: "Assets",
        layer: "pattern",
        readiness: "built",
        reuse: "extract",
        note: "视觉候选已覆盖选择、筛选、预览、刷新、错误和无权限；上传与归属校验留页面 adapter",
    },
    { id: "pattern-prompt-browser", name: "PromptBrowser", source: "oceanway", domain: "Prompts", layer: "pattern", readiness: "built", reuse: "extract", note: "视觉候选已覆盖搜索、分类、预览、插入、刷新、错误和无权限；提示词事实留页面 adapter" },
    { id: "pattern-work-gallery", name: "WorkGallery / WorkCard", source: "oceanway", domain: "Works", layer: "pattern", readiness: "built", reuse: "extract", note: "视觉候选已覆盖列表动效、媒体预览、喜欢、分页和状态矩阵；查询与社区行为留页面 adapter" },
    {
        id: "pattern-admin-kit",
        name: "AdminPanel / AdminTable / DetailDrawer",
        source: "oceanway",
        domain: "Admin",
        layer: "pattern",
        readiness: "built",
        reuse: "extract",
        note: "视觉候选已覆盖语义表格、多选、移动卡片、分页和详情状态；权限与写操作留后台 adapter",
    },
    {
        id: "pattern-canvas-kit",
        name: "CanvasStage / NodeShell / ControlDock",
        source: "oceanway",
        domain: "Canvas",
        layer: "domain",
        readiness: "built",
        reuse: "extract",
        note: "视觉候选已覆盖 Stage/Node/Dock/只读连线和状态矩阵；Canvas 几何、连接写入和状态机留域内",
    },
    { id: "pattern-drama-kit", name: "DramaEditor / StoryboardCard", source: "oceanway", domain: "Drama", layer: "domain", readiness: "built", reuse: "extract", note: "视觉候选已覆盖场景 Rail/Storyboard/脚本摘要和审阅状态；短剧任务与持久化留域内" },
    {
        id: "pattern-auth-kit",
        name: "AuthShell / InstallWizard",
        source: "oceanway",
        domain: "Auth",
        layer: "pattern",
        readiness: "built",
        reuse: "extract",
        note: "视觉候选覆盖认证字段、注册门禁、邮箱验证码/MFA、邀请码/策略提示、错误/锁定/无权限和三步安装状态；令牌只在组件客户端内存中编辑，Session、数据库检查与写入留页面 adapter",
    },
] as const satisfies readonly ComponentManifestEntry[];

const compatibilityComponents = [
    {
        id: "ocean-admin-operations-boundary",
        name: "AdminOperationsBoundary (internal)",
        source: "oceanway",
        sourcePath: "admin/admin-retail-migration-section.tsx",
        domain: "Admin",
        layer: "domain",
        readiness: "domain",
        reuse: "domain",
        note: "内部运维边界；仅用于开发维护，不作为用户功能入口",
    },
    {
        id: "ocean-particle-background-compat",
        name: "OceanParticleBackground (compat)",
        source: "oceanway",
        sourcePath: "layout/ocean-particle-background.tsx",
        domain: "Layout",
        layer: "motion",
        readiness: "legacy",
        reuse: "reference",
        note: "旧名称兼容导出；新页面统一使用 OceanAmbientBackground，不再新增粒子背景实例",
    },
] as const satisfies readonly ComponentManifestEntry[];

const vozebSourceComponents = [
    { path: "admin/admin-account-deletion-section.tsx", domain: "admin" },
    { path: "admin/admin-billing-sections.tsx", domain: "admin" },
    { path: "admin/admin-cdk-section.tsx", domain: "admin" },
    { path: "admin/admin-channel-protocol-setup.tsx", domain: "admin" },
    { path: "admin/admin-commerce-conversion-panel.tsx", domain: "admin" },
    { path: "admin/admin-configuration-sections.tsx", domain: "admin" },
    { path: "admin/admin-content-sections.tsx", domain: "admin" },
    { path: "admin/admin-dashboard-elements.tsx", domain: "admin" },
    { path: "admin/admin-dashboard.tsx", domain: "admin" },
    { path: "admin/admin-data-backup.tsx", domain: "admin" },
    { path: "admin/admin-data-lifecycle-settings.tsx", domain: "admin" },
    { path: "admin/admin-external-storage.tsx", domain: "admin" },
    { path: "admin/admin-generation-log.tsx", domain: "admin" },
    { path: "admin/admin-generation-operations-section.tsx", domain: "admin" },
    { path: "admin/admin-generation-settings.tsx", domain: "admin" },
    { path: "admin/admin-help-section.tsx", domain: "admin" },
    { path: "admin/admin-local-media-storage.tsx", domain: "admin" },
    { path: "admin/admin-logical-model-manager.tsx", domain: "admin" },
    { path: "admin/admin-logs-section.tsx", domain: "admin" },
    { path: "admin/admin-marketing-sections.tsx", domain: "admin" },
    { path: "admin/admin-media-type-tabs.tsx", domain: "admin" },
    { path: "admin/admin-overview.tsx", domain: "admin" },
    { path: "admin/admin-panel.tsx", domain: "admin" },
    { path: "admin/admin-points-section.tsx", domain: "admin" },
    { path: "admin/admin-quota-rules.tsx", domain: "admin" },
    { path: "admin/admin-return-button.tsx", domain: "admin" },
    { path: "admin/admin-section-nav.tsx", domain: "admin" },
    { path: "admin/admin-settings-controls.tsx", domain: "admin" },
    { path: "admin/admin-site-preview.tsx", domain: "admin" },
    { path: "admin/admin-system-channel-editor.tsx", domain: "admin" },
    { path: "admin/admin-system-sections.tsx", domain: "admin" },
    { path: "admin/admin-update-center.tsx", domain: "admin" },
    { path: "admin/admin-upstream-sections.tsx", domain: "admin" },
    { path: "admin/admin-user-editor-modal.tsx", domain: "admin" },
    { path: "admin/admin-user-identity.tsx", domain: "admin" },
    { path: "admin/admin-users-section.tsx", domain: "admin" },
    { path: "admin/admin-wallet-section.tsx", domain: "admin" },
    { path: "admin/agent-skill-create-modal.tsx", domain: "admin" },
    { path: "admin/channels/admin-channel-detail-drawer.tsx", domain: "admin" },
    { path: "admin/channels/admin-channel-onboarding-drawer.tsx", domain: "admin" },
    { path: "admin/channels/admin-channel-status-badge.tsx", domain: "admin" },
    { path: "admin/channels/admin-channel-workspace.tsx", domain: "admin" },
    { path: "admin/use-admin-dashboard-controller.tsx", domain: "admin" },
    { path: "admin/use-admin-dashboard-data-actions.tsx", domain: "admin" },
    { path: "admin/use-admin-dashboard-effects.tsx", domain: "admin" },
    { path: "admin/use-admin-dashboard-settings-actions.tsx", domain: "admin" },
    { path: "admin/use-admin-dashboard-state.tsx", domain: "admin" },
    { path: "admin/use-admin-dashboard-table-model.tsx", domain: "admin" },
    { path: "agent/agent-markdown.tsx", domain: "agent" },
    { path: "agent/agent-media-preview.tsx", domain: "agent" },
    { path: "agent/agent-message-actions.tsx", domain: "agent" },
    { path: "agent/compact-agent-generation-settings.tsx", domain: "agent" },
    { path: "agent/creative-agent-controls.tsx", domain: "agent" },
    { path: "audio-settings-panel.tsx", domain: "generation" },
    { path: "auth/auth-form.tsx", domain: "auth" },
    { path: "auth/auth-user-hydrator.tsx", domain: "auth" },
    { path: "billing/billing-plan-grid.tsx", domain: "billing" },
    { path: "billing/billing-plans-modal.tsx", domain: "billing" },
    { path: "compact-empty-state.tsx", domain: "ui" },
    { path: "creative-generation-preference-fields.tsx", domain: "generation" },
    { path: "creative-generation-preferences.tsx", domain: "generation" },
    { path: "image-settings-panel.tsx", domain: "generation" },
    { path: "layout/announcement-notification-center.tsx", domain: "layout" },
    { path: "layout/app-providers.tsx", domain: "layout" },
    { path: "layout/app-sidebar.tsx", domain: "layout" },
    { path: "layout/app-workspace-shell.tsx", domain: "layout" },
    { path: "layout/client-root-init.tsx", domain: "layout" },
    { path: "layout/github-link.tsx", domain: "layout" },
    { path: "layout/mobile-nav-drawer.tsx", domain: "layout" },
    { path: "layout/site-announcement-popup.tsx", domain: "layout" },
    { path: "layout/site-logo.tsx", domain: "layout" },
    { path: "layout/user-status-actions.tsx", domain: "layout" },
    { path: "layout/version-release-modal.tsx", domain: "layout" },
    { path: "media/lazy-media-image.tsx", domain: "media" },
    { path: "model-picker.tsx", domain: "generation" },
    { path: "my-prompts/my-prompts-page.tsx", domain: "prompts" },
    { path: "profile/profile-avatar-uploader.tsx", domain: "profile" },
    { path: "prompts/prompt-card.tsx", domain: "prompts" },
    { path: "prompts/prompt-detail-dialog.tsx", domain: "prompts" },
    { path: "prompts/prompt-select-dialog.tsx", domain: "prompts" },
    { path: "ui/animated-theme-toggler.tsx", domain: "ui" },
    { path: "ui/dia-text-reveal.tsx", domain: "ui" },
    { path: "ui/select.tsx", domain: "ui" },
    { path: "video-settings-panel.tsx", domain: "generation" },
    { path: "works/public-creator-modal.tsx", domain: "works" },
    { path: "works/public-creator-profile.tsx", domain: "works" },
    { path: "works/public-work-card-title.tsx", domain: "works" },
    { path: "works/public-work-community-actions.tsx", domain: "works" },
    { path: "works/public-work-gallery-card.tsx", domain: "works" },
    { path: "works/public-work-like-button.tsx", domain: "works" },
    { path: "works/public-work-media-browser.tsx", domain: "works" },
    { path: "works/public-work-preview-modal.tsx", domain: "works" },
    { path: "works/public-work-report-button.tsx", domain: "works" },
    { path: "works/responsive-masonry-grid.tsx", domain: "works" },
] as const;

const directReusePaths = [
    "admin/admin-panel.tsx",
    "admin/admin-media-type-tabs.tsx",
    "admin/admin-return-button.tsx",
    "admin/admin-settings-controls.tsx",
    "admin/admin-user-identity.tsx",
    "admin/channels/admin-channel-status-badge.tsx",
    "agent/agent-markdown.tsx",
    "agent/agent-media-preview.tsx",
    "agent/agent-message-actions.tsx",
    "billing/billing-plan-grid.tsx",
    "compact-empty-state.tsx",
    "layout/github-link.tsx",
    "layout/site-logo.tsx",
    "media/lazy-media-image.tsx",
    "ui/animated-theme-toggler.tsx",
    "ui/dia-text-reveal.tsx",
    "ui/select.tsx",
    "works/public-work-card-title.tsx",
    "works/public-work-like-button.tsx",
    "works/public-work-report-button.tsx",
    "works/responsive-masonry-grid.tsx",
] as const;

const legacyPaths = ["video-settings-panel.tsx"] as const;

const controllerPaths = [
    "admin/use-admin-dashboard-controller.tsx",
    "admin/use-admin-dashboard-data-actions.tsx",
    "admin/use-admin-dashboard-effects.tsx",
    "admin/use-admin-dashboard-settings-actions.tsx",
    "admin/use-admin-dashboard-state.tsx",
    "admin/use-admin-dashboard-table-model.tsx",
    "auth/auth-user-hydrator.tsx",
    "layout/app-providers.tsx",
    "layout/client-root-init.tsx",
] as const;

const extractPaths = [
    "admin/admin-dashboard-elements.tsx",
    "admin/admin-section-nav.tsx",
    "admin/admin-overview.tsx",
    "admin/channels/admin-channel-detail-drawer.tsx",
    "admin/channels/admin-channel-onboarding-drawer.tsx",
    "agent/compact-agent-generation-settings.tsx",
    "agent/creative-agent-controls.tsx",
    "audio-settings-panel.tsx",
    "auth/auth-form.tsx",
    "billing/billing-plans-modal.tsx",
    "creative-generation-preference-fields.tsx",
    "creative-generation-preferences.tsx",
    "image-settings-panel.tsx",
    "layout/announcement-notification-center.tsx",
    "layout/app-sidebar.tsx",
    "layout/app-workspace-shell.tsx",
    "layout/mobile-nav-drawer.tsx",
    "layout/site-announcement-popup.tsx",
    "layout/user-status-actions.tsx",
    "layout/version-release-modal.tsx",
    "model-picker.tsx",
    "my-prompts/my-prompts-page.tsx",
    "profile/profile-avatar-uploader.tsx",
    "prompts/prompt-card.tsx",
    "prompts/prompt-detail-dialog.tsx",
    "prompts/prompt-select-dialog.tsx",
    "works/public-creator-modal.tsx",
    "works/public-creator-profile.tsx",
    "works/public-work-community-actions.tsx",
    "works/public-work-gallery-card.tsx",
    "works/public-work-media-browser.tsx",
    "works/public-work-preview-modal.tsx",
] as const;

function componentName(path: string) {
    const file =
        path
            .split("/")
            .at(-1)
            ?.replace(/\.tsx$/, "") ?? path;
    return file
        .split("-")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join("")
        .replace(/^Use/, "use");
}

function classify(path: string): Pick<ComponentManifestEntry, "layer" | "readiness" | "reuse" | "note"> {
    if (legacyPaths.includes(path as (typeof legacyPaths)[number])) return { layer: "domain", readiness: "legacy", reuse: "reference", note: "原始文件无现行消费者，保留作迁移对照，不进入新组件层" };
    if (controllerPaths.includes(path as (typeof controllerPaths)[number])) return { layer: "controller", readiness: "controller", reuse: "domain", note: "状态、请求或副作用控制器；不下沉到共享 UI" };
    if (directReusePaths.includes(path as (typeof directReusePaths)[number])) return { layer: "foundation", readiness: "built", reuse: "direct", note: "原实现可直接复用，页面只需注入 props / 回调" };
    if (extractPaths.includes(path as (typeof extractPaths)[number])) return { layer: "pattern", readiness: "candidate", reuse: "extract", note: "保留视觉与交互细节，先移除 store/API/业务 DTO 再共享" };
    return { layer: "domain", readiness: "domain", reuse: "domain", note: "业务状态机或权限耦合，留在 VOZEB 域内并消费基础组件" };
}

export const vozebSourceManifest: readonly ComponentManifestEntry[] = vozebSourceComponents.map(({ path, domain }) => {
    const classification = classify(path);
    return {
        id: `vozeb-${path
            .replace(/[^a-z0-9]+/gi, "-")
            .replace(/-$/, "")
            .toLowerCase()}`,
        name: componentName(path),
        source: "vozeb-pro",
        sourcePath: path,
        domain,
        ...classification,
    };
});

const vozebAppComponents = [
    { path: "app/(user)/canvas/components/canvas-agent-chat-ui.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-agent-generation-settings.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-agent-mention-picker.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-assets-panel.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-assistant-elements.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-assistant-panel.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-audio-settings-popover.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-camera-control.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-config-composer.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-config-node-panel.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-context-menu.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-delete-projects-dialog.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-image-settings-popover.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-image-toolbar-settings-modal.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-image-toolbar-tools.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-node-angle-dialog.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-node-content.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-node-crop-dialog.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-node-hover-toolbar.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-node-mask-edit-dialog.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-node-prompt-panel.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-node-split-dialog.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-node-upscale-dialog.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-node.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-panorama-surface.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-panorama-viewer.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-project-card.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-prompt-library.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-resource-mention-textarea.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-settings-popover-shell.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-surface.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-toolbar.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-top-bar.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-video-reference-settings.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-video-settings-popover.tsx", domain: "Canvas" },
    { path: "app/(user)/canvas/components/canvas-zoom-controls.tsx", domain: "Canvas" },
    { path: "app/(user)/create/components/create-inspiration-gallery.tsx", domain: "Create" },
    { path: "app/(user)/create/components/create-workbench-overview.tsx", domain: "Create" },
    { path: "app/(user)/create/components/creative-asset-mention-picker.tsx", domain: "Create" },
    { path: "app/(user)/create/components/creative-assets-panel.tsx", domain: "Create" },
    { path: "app/(user)/create/components/creative-composer.tsx", domain: "Create" },
    { path: "app/(user)/create/components/creative-conversation-list.tsx", domain: "Create" },
    { path: "app/(user)/create/components/creative-generation-controls.tsx", domain: "Create" },
    { path: "app/(user)/create/components/creative-generation-waiting.tsx", domain: "Create" },
    { path: "app/(user)/create/components/creative-media-result.tsx", domain: "Create" },
    { path: "app/(user)/create/components/creative-messages.tsx", domain: "Create" },
    { path: "app/(user)/create/components/creative-result-switcher.tsx", domain: "Create" },
    { path: "app/(user)/create/components/creative-video-frame-controls.tsx", domain: "Create" },
    { path: "app/(user)/create/components/creative-video-result.tsx", domain: "Create" },
    { path: "app/(user)/drama/components/drama-project-card.tsx", domain: "Drama" },
    { path: "app/(user)/works/components/work-publication-editor.tsx", domain: "Works" },
    { path: "app/admin/billing/components/billing-operation-elements.tsx", domain: "Admin" },
    { path: "app/admin/billing/components/billing-operations.tsx", domain: "Admin" },
    { path: "app/admin/billing/components/billing-reconciliation-import.tsx", domain: "Admin" },
    { path: "app/admin/billing/components/coupon-template-panel.tsx", domain: "Admin" },
    { path: "app/admin/billing/components/promotion-campaign-panel.tsx", domain: "Admin" },
    { path: "app/admin/generation-operations/components/generation-channel-status.tsx", domain: "Admin" },
    { path: "app/admin/generation-operations/components/generation-operation-task-details.tsx", domain: "Admin" },
    { path: "app/admin/generation-operations/components/generation-operations-client.tsx", domain: "Admin" },
    { path: "app/admin/marketing/components/referral-rewards-panel.tsx", domain: "Admin" },
    { path: "app/admin/works/components/admin-work-cases-section.tsx", domain: "Admin" },
    { path: "app/admin/works/components/admin-works-section.tsx", domain: "Admin" },
] as const;

export const vozebAppManifest: readonly ComponentManifestEntry[] = vozebAppComponents.map(({ path, domain }) => ({
    id: `vozeb-${path
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/-$/, "")
        .toLowerCase()}`,
    name: componentName(path),
    source: "vozeb-pro",
    sourcePath: path,
    domain,
    layer: "domain",
    readiness: "domain",
    reuse: "domain",
    note: "页面域组件：保留 Canvas/Create/Drama/Admin 状态机，在迁移时消费共享原子组件",
}));

export const componentManifest: readonly ComponentManifestEntry[] = [...foundationComponents, ...reactBitsCandidateComponents, ...plannedComponents, ...compatibilityComponents, ...vozebSourceManifest, ...vozebAppManifest];

export const componentManifestStats = componentManifest.reduce(
    (stats, entry) => {
        stats.total += 1;
        stats[entry.readiness] += 1;
        return stats;
    },
    { total: 0, built: 0, candidate: 0, domain: 0, controller: 0, legacy: 0, planned: 0 } as Record<"total" | ComponentReadiness, number>,
);

export const componentManifestDomains = Array.from(new Set(componentManifest.map((entry) => entry.domain.trim().toLocaleLowerCase("en-US"))));
