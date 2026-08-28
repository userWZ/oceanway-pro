# VOZEB-BOOTSTRAP-01 — OceanWay 独立 AGPL 基座

```text
Task ID: VOZEB-BOOTSTRAP-01
目标用户结果: 获得一个可独立运行的 OceanWay Studio 内部版本，直接沿用 VOZEB 主页 Agent、Canvas 和后台壳，并补齐 Key、模型与用量能力
Feature ID / Atomic Requirement IDs: HOME-P0-001；SPACE-P0-001..005；EXEC-P0-001；ADM-P0-001..004。当前只形成独立 AGPL 候选，不提升参考项目的产品状态
Base SHA: VOZEB-PRO 4de8360f46b3b8e9a76649ec68b6ae3d028345ac (v0.0.6)
必须阅读: LICENSE、THIRD_PARTY_LICENSES.md、既有产品治理、VOZEB R0 复用矩阵
允许修改: 新仓库 /Users/wangzihao/Projects/oceanway-vozeb
禁止修改: /Users/wangzihao/Projects/retail-platform 现有 dirty 路径、生产系统、真实数据库和密钥
范围: 独立仓库、OceanWay 默认品牌、主页 Agent、Canvas 沿用、VOZEB 后台、Key/模型/用量能力、受控服务适配边界
非目标: 生产数据导入、真实模型调用、账本/支付迁移、用户 Key 迁移、部署、远程推送
已冻结契约与数据模型: OceanWay 是唯一用户端产品界面；服务端通过受控边界访问模型与业务事实；浏览器不得接收内部 Token
安全与数据限制: 只使用源码和合成数据；不读取生产库；不传播任何 Secret
验收命令: pnpm -C web typecheck；pnpm -C web lint；相关 Vitest；pnpm -C web build；桌面/移动端浏览器回归
人工决策点: 修改版对应源码公开地址；后续身份/Key/账本/订单各自 Task Packet 与正式授权
交付物: 可运行仓库、Key/模型/用量候选、受控服务边界、开源说明与验证证据
```

## 当前切片边界

- 主页 Agent 和 Canvas 使用固定 VOZEB 源码，不做视觉重绘。
- 后台沿用 VOZEB 管理控制台；内部整合记录只保留在开发文档，不进入用户导航。
- OceanWay 业务内容迁入为品牌、导航、可见文案以及 Key、模型、用量领域能力；真实数据和正式业务状态机不在本候选中导入。
- VOZEB 既有 Provider/Channel、Points、订单、支付和 Schema 能力继续沿用，内部版本不增加公开分发流程。
- 本仓库继续采用 AGPL-3.0。网络部署必须在 `NEXT_PUBLIC_SOURCE_CODE_URL` 提供运行版本的完整对应源码。
