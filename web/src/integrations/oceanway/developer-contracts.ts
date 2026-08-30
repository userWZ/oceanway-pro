export const DEVELOPER_MODEL_CAPABILITIES = ["chat", "responses", "image_generation", "image_edit", "video_generation", "video_poll", "audio_generation"] as const;

export type DeveloperModelCapability = (typeof DEVELOPER_MODEL_CAPABILITIES)[number];

export type DeveloperPublicModel = {
    id: string;
    public_name: string;
    display_name: string;
    provider_family: "OceanWay";
    capabilities: DeveloperModelCapability[];
    status: "available";
    parameter_schema: Record<string, unknown>;
    pricing_summary: string;
    points_per_request: string;
};

export type DeveloperModelPage = {
    data: DeveloperPublicModel[];
    page: { limit: number; offset: number; total: number };
};

export type DeveloperApiKeyStatus = "active" | "disabled" | "expired";

export type DeveloperApiKey = {
    id: string;
    name: string;
    prefix: string;
    last_four: string;
    secret_available: boolean;
    status: DeveloperApiKeyStatus;
    expires_at: string | null;
    ip_allowlist: string[];
    ip_denylist: string[];
    security_limit_credit_usd?: string;
    quota_used?: string;
    quota_reserved?: string;
    rate_limit_5h?: string;
    usage_5h?: string;
    reserved_5h?: string;
    window_5h_start?: string | null;
    rate_limit_1d?: string;
    usage_1d?: string;
    reserved_1d?: string;
    window_1d_start?: string | null;
    rate_limit_7d?: string;
    usage_7d?: string;
    reserved_7d?: string;
    window_7d_start?: string | null;
    requests_per_minute: number | null;
    max_concurrency: number | null;
    last_used_at: string | null;
    created_at: string;
};

export type DeveloperCreatedApiKey = DeveloperApiKey & { secret: string };

export type DeveloperApiKeySecret = { key_id: string; secret: string };

export function parseDeveloperModelPage(payload: unknown): DeveloperModelPage {
    const envelope = record(payload);
    const body = record(envelope.data);
    const page = record(body.page);
    if (!Array.isArray(body.data)) throw new Error("invalid model page");
    const models = body.data.map(parseDeveloperModel);
    const limit = integer(page.limit);
    const offset = integer(page.offset);
    const total = integer(page.total);
    if (limit < 1 || offset < 0 || total < 0) throw new Error("invalid model page metadata");
    return { data: models, page: { limit, offset, total } };
}

export function parseDeveloperApiKeyList(payload: unknown): DeveloperApiKey[] {
    const envelope = record(payload);
    if (!Array.isArray(envelope.data)) throw new Error("invalid API Key list");
    return envelope.data.map(parseDeveloperApiKey);
}

export function parseDeveloperCreatedApiKey(payload: unknown): DeveloperCreatedApiKey {
    const envelope = record(payload);
    const item = record(envelope.data);
    return { ...parseDeveloperApiKey(item), secret: nonEmptyText(item.secret) };
}

export function parseDeveloperApiKeySecret(payload: unknown): DeveloperApiKeySecret {
    const envelope = record(payload);
    const item = record(envelope.data);
    return { key_id: nonEmptyText(item.key_id), secret: nonEmptyText(item.secret) };
}

function parseDeveloperApiKey(value: unknown): DeveloperApiKey {
    const item = record(value);
    if (!isKeyStatus(item.status)) throw new Error("invalid API Key status");
    const lastFour = nonEmptyText(item.last_four);
    if (lastFour.length !== 4) throw new Error("invalid API Key suffix");
    return {
        id: nonEmptyText(item.id),
        name: nonEmptyText(item.name),
        prefix: nonEmptyText(item.prefix),
        last_four: lastFour,
        secret_available: boolean(item.secret_available),
        status: item.status,
        expires_at: nullableDateTime(item.expires_at),
        ip_allowlist: stringArray(item.ip_allowlist),
        ip_denylist: stringArray(item.ip_denylist),
        requests_per_minute: nullableInteger(item.requests_per_minute),
        max_concurrency: nullableInteger(item.max_concurrency),
        last_used_at: nullableDateTime(item.last_used_at),
        created_at: dateTime(item.created_at),
    };
}

function parseDeveloperModel(value: unknown): DeveloperPublicModel {
    const item = record(value);
    const capabilities = Array.isArray(item.capabilities) ? item.capabilities.filter(isCapability) : [];
    const id = text(item.id);
    const publicName = text(item.public_name);
    const displayName = text(item.display_name);
    if (!id || !publicName || !displayName || item.provider_family !== "OceanWay" || item.status !== "available" || !capabilities.length) {
        throw new Error("invalid public model");
    }
    return {
        id,
        public_name: publicName,
        display_name: displayName,
        provider_family: "OceanWay",
        capabilities,
        status: "available",
        parameter_schema: record(item.parameter_schema),
        pricing_summary: text(item.pricing_summary),
        points_per_request: text(item.points_per_request),
    };
}

function isCapability(value: unknown): value is DeveloperModelCapability {
    return typeof value === "string" && (DEVELOPER_MODEL_CAPABILITIES as readonly string[]).includes(value);
}

function record(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid object");
    return value as Record<string, unknown>;
}

function text(value: unknown) {
    if (typeof value !== "string") throw new Error("invalid string");
    return value;
}

function integer(value: unknown) {
    if (!Number.isSafeInteger(value)) throw new Error("invalid integer");
    return value as number;
}

function nonEmptyText(value: unknown) {
    const result = text(value).trim();
    if (!result) throw new Error("invalid string");
    return result;
}

function boolean(value: unknown) {
    if (typeof value !== "boolean") throw new Error("invalid boolean");
    return value;
}

function stringArray(value: unknown) {
    if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) throw new Error("invalid string array");
    return value as string[];
}

function nullableInteger(value: unknown) {
    if (value === null) return null;
    const result = integer(value);
    if (result < 1) throw new Error("invalid integer");
    return result;
}

function nullableDateTime(value: unknown) {
    if (value === null) return null;
    return dateTime(value);
}

function dateTime(value: unknown) {
    const result = text(value);
    if (!Number.isFinite(Date.parse(result))) throw new Error("invalid timestamp");
    return result;
}

function isKeyStatus(value: unknown): value is DeveloperApiKeyStatus {
    return value === "active" || value === "disabled" || value === "expired";
}
