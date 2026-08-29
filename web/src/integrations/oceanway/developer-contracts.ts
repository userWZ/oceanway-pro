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
