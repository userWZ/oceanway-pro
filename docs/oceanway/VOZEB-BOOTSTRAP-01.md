# VOZEB-BOOTSTRAP-01 — OceanWay 独立 AGPL 基座

```text
Task ID: VOZEB-BOOTSTRAP-01
目标用户结果: 获得一个可独立运行的 OceanWay Studio 项目，直接沿用 VOZEB 主页 Agent、Canvas 和后台壳，并清楚展示迁移状态
Feature ID / Atomic Requirement IDs: HOME-P0-001；SPACE-P0-001..005；EXEC-P0-001；ADM-P0-001..004。当前只形成独立 AGPL 候选，不提升原 Retail 五域状态
Base SHA: VOZEB-PRO 4de8360f46b3b8e9a76649ec68b6ae3d028345ac (v0.0.6)
必须阅读: LICENSE、THIRD_PARTY_LICENSES.md、原 Retail 五域治理、VOZEB R0 复用矩阵
允许修改: 新仓库 /Users/wangzihao/Projects/oceanway-vozeb
禁止修改: /Users/wangzihao/Projects/retail-platform 现有 dirty 路径、生产系统、真实数据库和密钥
范围: 独立仓库、OceanWay 默认品牌、主页 Agent、Canvas 沿用、后台迁移中心、Retail API 适配边界、AGPL 源码入口
非目标: 生产数据导入、真实模型调用、账本/支付迁移、用户 Key 迁移、部署、远程推送
已冻结契约与数据模型: Retail 是唯一产品/账本事实源；唯一 AIGC 上游为 api.ocean-way.top 对应内部 new-api；浏览器不得接收内部 Token
安全与数据限制: 只使用源码和合成数据；不读取生产库；不传播任何 Secret
验收命令: pnpm -C web typecheck；pnpm -C web lint；相关 Vitest；pnpm -C web build；桌面/移动端浏览器回归
人工决策点: 修改版对应源码公开地址；后续身份/Key/账本/订单各自 Task Packet 与正式授权
交付物: 可运行仓库、迁移清单、后台迁移中心、Retail 网关边界、开源说明与验证证据
```

## 当前切片边界

- 主页 Agent 和 Canvas 使用固定 VOZEB 源码，不做视觉重绘。
- 后台沿用 VOZEB 管理控制台，并新增只读的 “Retail 迁移中心”。
- OceanWay 业务内容先迁移为品牌、导航、可见文案与领域清单；真实数据和正式业务状态机不迁移。
- VOZEB 的 Provider/Channel、浮点 Points、订单、支付和 Schema 不是 Retail 产品事实。
- 本仓库继续采用 AGPL-3.0。网络部署必须在 `NEXT_PUBLIC_SOURCE_CODE_URL` 提供运行版本的完整对应源码。
