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
        target: "VOZEB 首页 Agent Hero",
        status: "adapted",
        note: "已切换 OceanWay Studio 默认品牌、主页文案和无限画布入口，保留 VOZEB 的布局与交互。",
    },
    {
        id: "canvas-surface",
        label: "原生创作画布",
        source: "OceanWay Creative Space 需求与内容语义",
        target: "VOZEB Canvas Editor",
        status: "adopted",
        note: "沿用固定上游 v0.0.6 的 Canvas Surface；领域持久化和账务语义尚未替换。",
    },
    {
        id: "admin-console",
        label: "后台管理",
        source: "OceanWay 用户、模型、订单、用量与运营概念",
        target: "VOZEB 管理控制台",
        status: "adapted",
        note: "沿用登录、权限和后台壳层，并新增本迁移中心作为只读实施入口。",
    },
    {
        id: "retail-api",
        label: "Retail API 适配层",
        source: "OceanWay Retail Portal/Admin API",
        target: "OceanWay VOZEB server adapter",
        status: "planned",
        note: "已建立单一网关契约和 URL 安全校验；尚未连接真实 Retail 或 new-api。",
    },
    {
        id: "identity-keys",
        label: "身份与通用 Key",
        source: "Retail 身份、Session 与长期通用 Key",
        target: "OceanWay VOZEB account domain",
        status: "planned",
        note: "需要逐字段契约和幂等迁移设计；不得把 VOZEB 上游 Channel Key 当作用户 Key。",
    },
    {
        id: "wallet-orders",
        label: "钱包、权益与订单",
        source: "Retail 精确十进制追加式账本",
        target: "OceanWay VOZEB commerce boundary",
        status: "blocked",
        note: "禁止直接迁入 VOZEB points/number 余额模型；等待账本、履约和退款切片单独授权。",
    },
    {
        id: "real-data",
        label: "真实用户与历史数据",
        source: "旧 Retail/legacy 数据",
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
