# M24 Create 页面 Ocean Foundation 迁移

- **Base SHA:** `fd892b62e93fc57478fa969e8a714c6bb55d5e7b`
- **状态:** `LOCAL_IMPLEMENTATION_CANDIDATE / CANDIDATE_EVIDENCE / NOT_FORMAL_TEST`
- **白名单:** `web/src/app/(user)/create/page.tsx`、`create-page.module.css`、本任务文档

本切片仅更新 `/create` 的视觉壳层：使用 OceanGlassCard 与 OceanReveal 承载现有 Agent
指令台和空态内容，沿用 Ocean Air token、响应式与降级规则。不改变
`useCreateAgent`、上传、模型/Skill/参数、视频帧、SSE、重试、滚动、Drawer、Popover 或
会话 URL 行为；不新增 React runtime、背景或 WebGL。安装与运行时安全语义保持不变。

验收应覆盖 Agent 空态/对话态、附件与视频帧、历史和资产面板、窄屏（390/430）、浅深色、
reduced-motion/transparency、forced-colors、键盘操作和无横向溢出。正式 Testing/Design/
Deployment 状态未在此切片提升。
