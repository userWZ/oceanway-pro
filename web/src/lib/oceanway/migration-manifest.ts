export const OCEANWAY_MIGRATION_STATUS = ["adopted", "adapted", "planned", "blocked"] as const;

export type OceanWayMigrationStatus = (typeof OCEANWAY_MIGRATION_STATUS)[number];

export type OceanWayMigrationItem = {
    id: string;
    label: string;
    source: string;
    target: string;
    status: OceanWayMigrationStatus;
    note: string;
};

export const OCEANWAY_MIGRATION_ITEMS: readonly OceanWayMigrationItem[] = [
    {
        id: "brand-home-agent",
        label: "品牌与主页 Agent",
        source: "OceanWay 用户端品牌与首页创作入口",
        target: "OceanWay 首页 Agent 指令台",
        status: "adapted",
        note: "已统一 OceanWay 品牌、主页文案、Agent 入口与无限画布入口。",
    },
    {
        id: "canvas-surface",
        label: "原生创作画布",
        source: "OceanWay Creative Space 需求与内容语义",
        target: "OceanWay 创作画布",
        status: "adopted",
        note: "画布功能、服务端持久化与 OceanWay 组件体系已经进入同一应用。",
    },
    {
        id: "admin-console",
        label: "后台管理",
        source: "OceanWay 用户、模型、订单、用量与运营概念",
        target: "OceanWay 管理控制台",
        status: "adapted",
        note: "登录、权限和后台功能由当前项目承载；迁移过程不作为普通用户入口。",
    },
    {
        id: "developer-runtime",
        label: "开发者运行时",
        source: "OceanWay 当前用户、模型、Key 与用量事实",
        target: "同源 /api/developer 接口",
        status: "adapted",
        note: "模型、Key 与用量页面已切换为当前项目同源接口，不再依赖外部 Portal Session。",
    },
    {
        id: "identity-keys",
        label: "身份与通用 Key",
        source: "OceanWay 当前登录、Session 与长期通用 Key",
        target: "OceanWay 账户域",
        status: "adapted",
        note: "当前项目已承载登录与用户 Key；旧用户密码和 Key 只通过一次性幂等迁移进入。",
    },
    {
        id: "wallet-orders",
        label: "钱包、权益与订单",
        source: "旧站余额、套餐、订单与现有追加式积分流水",
        target: "OceanWay 商业与账本域",
        status: "adapted",
        note: "本地候选已完成幂等 opening、显式套餐映射与只读历史订单投影；真实余额精度、冻结额和履约责任仍受迁移闸门保护。",
    },
    {
        id: "real-data",
        label: "真实用户与历史数据",
        source: "旧 ocean-way.top/sub2api 零售数据",
        target: "一次性迁移工具",
        status: "blocked",
        note: "当前项目不读取生产库、不处理明文 Key、不导入真实用户数据。",
    },
] as const;

export const OCEANWAY_MIGRATION_STATUS_LABEL: Record<OceanWayMigrationStatus, string> = {
    adopted: "直接沿用",
    adapted: "已适配",
    planned: "待接入",
    blocked: "受闸门保护",
};

export function summarizeOceanWayMigration(items: readonly OceanWayMigrationItem[] = OCEANWAY_MIGRATION_ITEMS) {
    return OCEANWAY_MIGRATION_STATUS.reduce<Record<OceanWayMigrationStatus, number>>((summary, status) => ({ ...summary, [status]: items.filter((item) => item.status === status).length }), { adopted: 0, adapted: 0, planned: 0, blocked: 0 });
}
