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

export const DEVELOPER_USAGE_UNITS = ["POINT", "LEGACY_CREDIT", "TOKEN", "IMAGE_GENERATION", "VIDEO_GENERATION", "VIDEO_SECONDS", "AUDIO_GENERATION", "SEARCH_CALL"] as const;
export type DeveloperUsageUnit = (typeof DEVELOPER_USAGE_UNITS)[number];
export type DeveloperUsageStatus = "created" | "reserved" | "dispatched" | "settled" | "released" | "reconciliation_required";
export type DeveloperUsageSource = "web" | "api";
export type DeveloperUsageSort = "occurred_at_desc" | "occurred_at_asc" | "cost_desc" | "cost_asc";

export type DeveloperUsageMoney = { currency: "POINT" | "LEGACY_CREDIT"; amount: string };
export type DeveloperUsageMeterItem = { meter: string; unit: DeveloperUsageUnit; quantity: string; unit_price: string; amount: string };
export type DeveloperUsageFundingSource = { source_class: "account_points" | "legacy_balance"; unit: DeveloperUsageUnit; amount: string };

export type DeveloperUsageItem = {
    request_id: string;
    model: string;
    capability: DeveloperModelCapability;
    source: DeveloperUsageSource;
    status: DeveloperUsageStatus;
    key_id: string | null;
    key_name: string;
    quantity: string;
    unit: DeveloperUsageUnit;
    billed_amount: DeveloperUsageMoney | null;
    meter_items: DeveloperUsageMeterItem[];
    funding_sources: DeveloperUsageFundingSource[];
    occurred_at: string;
};

export type DeveloperUsageReport = {
    from: string;
    to: string;
    totals: DeveloperUsageMoney[];
    items: DeveloperUsageItem[];
    page: { limit: number; offset: number; total: number };
};

export type DeveloperUsageQuantity = { quantity: string; unit: DeveloperUsageUnit };
export type DeveloperUsageDetail = DeveloperUsageItem & {
    lifecycle: { created_at: string; reserved_at: string | null; dispatched_at: string | null; completed_at: string | null };
    requested_usage: DeveloperUsageQuantity | null;
    actual_usage: DeveloperUsageQuantity | null;
    funding: { reserved: DeveloperUsageFundingSource[]; settled: DeveloperUsageFundingSource[]; released: DeveloperUsageFundingSource[] };
    final_consumption: DeveloperUsageMoney | null;
    reconciliation: { state: "none" | "pending" | "resolved" } | null;
};

export type DeveloperUsageListQuery = {
    from?: string;
    to?: string;
    model?: string;
    key_id?: string;
    q?: string;
    source?: DeveloperUsageSource;
    status?: DeveloperUsageStatus;
    sort?: DeveloperUsageSort;
    limit?: number;
    offset?: number;
};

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

export function parseDeveloperUsageReport(payload: unknown): DeveloperUsageReport {
    const body = record(record(payload).data);
    const page = record(body.page);
    if (!Array.isArray(body.items) || !Array.isArray(body.totals)) throw new Error("invalid usage report");
    return {
        from: dateTime(body.from),
        to: dateTime(body.to),
        totals: body.totals.map(parseDeveloperUsageMoney),
        items: body.items.map(parseDeveloperUsageItem),
        page: { limit: nonNegativeInteger(page.limit, false), offset: nonNegativeInteger(page.offset, true), total: nonNegativeInteger(page.total, true) },
    };
}

export function parseDeveloperUsageDetail(payload: unknown): DeveloperUsageDetail {
    const body = record(record(payload).data);
    const item = parseDeveloperUsageItem(body);
    const lifecycle = record(body.lifecycle);
    const funding = record(body.funding);
    return {
        ...item,
        lifecycle: {
            created_at: dateTime(lifecycle.created_at),
            reserved_at: nullableDateTime(lifecycle.reserved_at),
            dispatched_at: nullableDateTime(lifecycle.dispatched_at),
            completed_at: nullableDateTime(lifecycle.completed_at),
        },
        requested_usage: nullableUsageQuantity(body.requested_usage),
        actual_usage: nullableUsageQuantity(body.actual_usage),
        funding: {
            reserved: usageFundingList(funding.reserved),
            settled: usageFundingList(funding.settled),
            released: usageFundingList(funding.released),
        },
        final_consumption: body.final_consumption === null ? null : parseDeveloperUsageMoney(body.final_consumption),
        reconciliation: parseReconciliation(body.reconciliation),
    };
}

function parseDeveloperUsageItem(value: unknown): DeveloperUsageItem {
    const item = record(value);
    if (!isCapability(item.capability) || !isUsageSource(item.source) || !isUsageStatus(item.status) || !isUsageUnit(item.unit)) throw new Error("invalid usage item");
    return {
        request_id: nonEmptyText(item.request_id),
        model: nonEmptyText(item.model),
        capability: item.capability,
        source: item.source,
        status: item.status,
        key_id: item.key_id === null ? null : nonEmptyText(item.key_id),
        key_name: nonEmptyText(item.key_name),
        quantity: decimal(item.quantity),
        unit: item.unit,
        billed_amount: item.billed_amount === null ? null : parseDeveloperUsageMoney(item.billed_amount),
        meter_items: usageMeterList(item.meter_items),
        funding_sources: usageFundingList(item.funding_sources),
        occurred_at: dateTime(item.occurred_at),
    };
}

function parseDeveloperUsageMoney(value: unknown): DeveloperUsageMoney {
    const item = record(value);
    if (item.currency !== "POINT" && item.currency !== "LEGACY_CREDIT") throw new Error("invalid usage currency");
    return { currency: item.currency, amount: decimal(item.amount) };
}

function usageMeterList(value: unknown): DeveloperUsageMeterItem[] {
    if (!Array.isArray(value)) throw new Error("invalid usage meter list");
    return value.map((entry) => {
        const item = record(entry);
        if (!isUsageUnit(item.unit)) throw new Error("invalid usage meter");
        return { meter: nonEmptyText(item.meter), unit: item.unit, quantity: decimal(item.quantity), unit_price: decimal(item.unit_price), amount: decimal(item.amount) };
    });
}

function usageFundingList(value: unknown): DeveloperUsageFundingSource[] {
    if (!Array.isArray(value)) throw new Error("invalid usage funding list");
    return value.map((entry) => {
        const item = record(entry);
        if ((item.source_class !== "account_points" && item.source_class !== "legacy_balance") || !isUsageUnit(item.unit)) throw new Error("invalid usage funding");
        return { source_class: item.source_class, unit: item.unit, amount: decimal(item.amount) };
    });
}

function nullableUsageQuantity(value: unknown): DeveloperUsageQuantity | null {
    if (value === null) return null;
    const item = record(value);
    if (!isUsageUnit(item.unit)) throw new Error("invalid usage quantity");
    return { quantity: decimal(item.quantity), unit: item.unit };
}

function parseReconciliation(value: unknown): DeveloperUsageDetail["reconciliation"] {
    if (value === null) return null;
    const item = record(value);
    if (item.state !== "none" && item.state !== "pending" && item.state !== "resolved") throw new Error("invalid reconciliation state");
    return { state: item.state };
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

function nonNegativeInteger(value: unknown, allowZero: boolean) {
    const result = integer(value);
    if (result < (allowZero ? 0 : 1)) throw new Error("invalid integer");
    return result;
}

function decimal(value: unknown) {
    const result = text(value);
    if (!/^-?\d+(?:\.\d+)?$/.test(result)) throw new Error("invalid decimal");
    return result;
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

function isUsageUnit(value: unknown): value is DeveloperUsageUnit {
    return typeof value === "string" && (DEVELOPER_USAGE_UNITS as readonly string[]).includes(value);
}

function isUsageStatus(value: unknown): value is DeveloperUsageStatus {
    return value === "created" || value === "reserved" || value === "dispatched" || value === "settled" || value === "released" || value === "reconciliation_required";
}

function isUsageSource(value: unknown): value is DeveloperUsageSource {
    return value === "web" || value === "api";
}
