import { getAuthSettings, getPublicUserSummary, type AuthSettings, type PublicUserSummary } from "@/lib/auth/store";
import { listBillingProducts } from "@/lib/server/billing-service";
import { getDatabaseProvider, getPostgresConnectionString, type BillingProductRecord } from "@/lib/server/database";
import { channelConnectionReady } from "@/lib/channel-protocol-registry";
import { getDeveloperApiKeyCryptoStatus } from "@/lib/server/developer-api-key-crypto";

export type AdminSetupStepStatus = "done" | "attention" | "pending";
export type AdminSetupAccent = "blue" | "emerald" | "amber" | "rose" | "violet" | "slate";

type AdminSetupStep = {
    id: string;
    title: string;
    eyebrow: string;
    status: AdminSetupStepStatus;
    statusLabel: string;
    description: string;
    href: string;
    actionLabel: string;
    accent: AdminSetupAccent;
    facts: string[];
};

export type AdminSetupSummary = {
    siteTitle: string;
    completed: number;
    total: number;
    percent: number;
    users: number;
    admins: number;
    totalChannels: number;
    enabledChannels: number;
    modelCount: number;
    enabledProducts: number;
    enabledPlanProducts: number;
    databaseProvider: "file" | "postgres";
    steps: AdminSetupStep[];
};

export async function getAdminSetupSummary(input?: { settings?: AuthSettings; userSummary?: PublicUserSummary }) {
    const [settings, userSummary, products] = await Promise.all([input?.settings ? Promise.resolve(input.settings) : getAuthSettings(), input?.userSummary ? Promise.resolve(input.userSummary) : getPublicUserSummary(), getBillingProductsSafe()]);
    return buildAdminSetupSummary({ settings, userSummary, products });
}

function buildAdminSetupSummary(input: { settings: AuthSettings; userSummary: PublicUserSummary; products?: BillingProductRecord[] }): AdminSetupSummary {
    const { settings, userSummary } = input;
    const products = input.products || [];
    const admins = userSummary.activeAdmins;
    const enabledChannels = settings.systemChannels.filter((channel) => channel.enabled && channelConnectionReady(channel)).length;
    const enabledProducts = products.filter((product) => product.enabled).length;
    const enabledPlanProducts = countEnabledPlanProducts(products);
    const databaseProvider = getDatabaseProvider();
    const hasPostgres = databaseProvider === "postgres" && Boolean(getPostgresConnectionString());
    const channelModels = new Set(settings.systemChannels.flatMap((channel) => channel.models).filter(Boolean));
    const channelReady = enabledChannels > 0 && channelModels.size > 0;
    const defaultModelsReady = Boolean(settings.defaultModels.textModel || settings.defaultModels.imageModel || settings.defaultModels.videoModel);
    const encryptionReady = hasProductionSecret(process.env.VOZEB_PRO_ENCRYPTION_KEY);
    const keySecurity = getDeveloperApiKeyCryptoStatus();
    const securityReady = encryptionReady && keySecurity.encryptionReady && keySecurity.pepperReady;

    const steps: AdminSetupStep[] = [
        {
            id: "models",
            title: "模型与能力",
            eyebrow: "AI 能力入口",
            status: channelReady && defaultModelsReady ? "done" : enabledChannels > 0 ? "attention" : "pending",
            statusLabel: channelReady && defaultModelsReady ? "已可用" : enabledChannels > 0 ? "待完善" : "待配置",
            description: enabledChannels > 0 ? "已存在启用渠道，请继续同步模型并配置默认逻辑模型。" : "配置至少一个 OpenAI、Gemini 或兼容接口渠道，并保存可用模型。",
            href: "/admin?section=channels",
            actionLabel: "配置模型",
            accent: "emerald",
            facts: [`已启用 ${enabledChannels} 个渠道`, `模型 ${channelModels.size} 个`, defaultModelsReady ? "默认模型已选择" : "默认模型未选择"],
        },
        {
            id: "security",
            title: "账号与密钥安全",
            eyebrow: "内部访问控制",
            status: securityReady ? "done" : "pending",
            statusLabel: securityReady ? "已加固" : "待加固",
            description: securityReady ? "会话、管理员权限、服务端加密与用户 API Key 安全材料已具备内部使用条件。" : "配置生产级服务端加密密钥，以及独立的 OceanWay API Key 加密密钥与 HMAC Pepper。",
            href: "/admin?section=settings",
            actionLabel: "配置安全",
            accent: "rose",
            facts: [
                encryptionReady ? "服务端加密密钥已设置" : "服务端加密密钥待替换",
                keySecurity.encryptionReady && keySecurity.pepperReady ? "API Key 安全材料已设置" : "API Key 安全材料待配置",
                `管理员 ${admins} 位`,
                settings.emailRegistrationEnabled ? "邮箱注册已开启" : "邮箱注册未开启",
            ],
        },
        {
            id: "storage",
            title: "数据与媒体存储",
            eyebrow: "工作区数据",
            status: hasPostgres ? "done" : "attention",
            statusLabel: hasPostgres ? "已配置" : "文件模式",
            description: hasPostgres ? "工作区数据使用 PostgreSQL，媒体按临时与长期目录保存。" : "当前使用文件模式保存工作区数据与媒体，适合内部运行；需要时再切换 PostgreSQL。",
            href: "/admin?section=settings",
            actionLabel: "管理媒体",
            accent: "slate",
            facts: [hasPostgres ? "PostgreSQL 已启用" : "业务数据使用文件模式", "媒体保存在服务器本地", "临时文件自动清理", "长期文件由管理员删除"],
        },
    ];
    const completed = steps.filter((step) => step.status === "done").length;
    return {
        siteTitle: settings.site.title,
        completed,
        total: steps.length,
        percent: Math.round((completed / steps.length) * 100),
        users: userSummary.total,
        admins,
        totalChannels: settings.systemChannels.length,
        enabledChannels,
        modelCount: channelModels.size,
        enabledProducts,
        enabledPlanProducts,
        databaseProvider,
        steps,
    };
}

export function countEnabledPlanProducts(products: BillingProductRecord[]) {
    return products.filter((product) => product.enabled && product.productKind === "plan").length;
}

async function getBillingProductsSafe() {
    try {
        return await listBillingProducts(true);
    } catch {
        return [];
    }
}

function hasProductionSecret(value: string | undefined) {
    const text = value?.trim() || "";
    return Boolean(text && !/replace-with|change-me|your-|example|local-dev/i.test(text));
}
