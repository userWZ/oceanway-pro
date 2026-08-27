/**
 * Public Retail Portal contracts used by the server-only VOZEB adapter.
 *
 * These types intentionally mirror the public Portal contract rather than
 * VOZEB's internal points, provider, or channel models.  In particular,
 * decimal quantities remain strings all the way through this boundary.
 */

export type RetailDecimal = string;

export const RETAIL_CAPABILITIES = ["chat", "responses", "messages", "embeddings", "image_generation", "image_edit", "video_generation", "video_poll", "search"] as const;
export type RetailCapability = (typeof RETAIL_CAPABILITIES)[number];

export type RetailKeyStatus = "active" | "disabled" | "expired";
/** Alias retained for callers using the Portal OpenAPI name. */
export type RetailApiKeyStatus = RetailKeyStatus;

export interface RetailApiKey {
    id: string;
    name: string;
    prefix: string;
    last_four: string;
    secret_available: boolean;
    status: RetailKeyStatus;
    expires_at: string | null;
    ip_allowlist: string[];
    ip_denylist: string[];
    security_limit_credit_usd?: RetailDecimal;
    quota_used?: RetailDecimal;
    quota_reserved?: RetailDecimal;
    rate_limit_5h?: RetailDecimal;
    usage_5h?: RetailDecimal;
    reserved_5h?: RetailDecimal;
    window_5h_start?: string | null;
    rate_limit_1d?: RetailDecimal;
    usage_1d?: RetailDecimal;
    reserved_1d?: RetailDecimal;
    window_1d_start?: string | null;
    rate_limit_7d?: RetailDecimal;
    usage_7d?: RetailDecimal;
    reserved_7d?: RetailDecimal;
    window_7d_start?: string | null;
    requests_per_minute: number | null;
    max_concurrency: number | null;
    last_used_at: string | null;
    created_at: string;
}

export interface RetailCreatedApiKey extends RetailApiKey {
    secret: string;
}

export interface RetailKeySecret {
    key_id: string;
    secret: string;
}

export interface RetailPage {
    limit: number;
    offset: number;
    total?: number;
}

export interface RetailModelQuery {
    capability?: RetailCapability;
    limit?: number;
    offset?: number;
}

export interface RetailPublicModel {
    id: string;
    public_name: string;
    display_name: string;
    provider_family: string;
    capabilities: RetailCapability[];
    status: "available";
    parameter_schema: Record<string, unknown>;
    price_version_id: string;
    pricing_summary: string;
    input_price?: RetailDecimal;
    output_price?: RetailDecimal;
    unit?: string;
    context_window?: number;
}

export interface RetailModelPage {
    data: RetailPublicModel[];
    page: RetailPage;
}

export const RETAIL_ENTITLEMENT_UNITS = ["CREDIT_USD", "TOKEN", "IMAGE_GENERATION", "VIDEO_GENERATION", "VIDEO_SECONDS", "SEARCH_CALL"] as const;
export type RetailEntitlementUnit = (typeof RETAIL_ENTITLEMENT_UNITS)[number];

export interface RetailMoney {
    currency: RetailMoneyCurrency;
    amount: RetailDecimal;
}

export type RetailMoneyCurrency = "USD_CREDIT" | "USD" | "CNY";

export const RETAIL_FUNDING_SOURCE_CLASSES = ["subscription_image", "add_on_image", "campaign_image", "subscription_points", "add_on_points", "gift_points", "promo_points", "account_points", "top_up_points", "other"] as const;
export type RetailFundingSourceClass = (typeof RETAIL_FUNDING_SOURCE_CLASSES)[number];

export interface RetailUsageMeterItem {
    meter: string;
    unit: RetailEntitlementUnit;
    quantity: RetailDecimal;
    unit_price: RetailDecimal;
    amount: RetailDecimal;
}

export interface RetailUsageFundingSource {
    source_class: RetailFundingSourceClass;
    unit: RetailEntitlementUnit;
    amount: RetailDecimal;
}

export type RetailUsageStatus = "created" | "reserved" | "dispatched" | "settled" | "released" | "reconciliation_required";
export type RetailUsageSource = "web" | "api";
export type RetailUsageSort = "occurred_at_desc" | "occurred_at_asc" | "cost_desc" | "cost_asc";

export interface RetailUsageItem {
    request_id: string;
    model: string;
    capability: RetailCapability;
    status: RetailUsageStatus;
    key_id?: string | null;
    key_name: string;
    quantity: RetailDecimal;
    unit: RetailEntitlementUnit;
    retail_cost: RetailMoney;
    meter_items: RetailUsageMeterItem[];
    funding_sources: RetailUsageFundingSource[];
    occurred_at: string;
}

export interface RetailUsageAggregate {
    period_start: string;
    model: string;
    capability: RetailCapability;
    request_count: number;
    retail_cost: RetailMoney;
}

export interface RetailUsageReport {
    from: string;
    to: string;
    total_retail_cost: RetailMoney;
    aggregates: RetailUsageAggregate[];
    items: RetailUsageItem[];
    page: RetailPage;
}

export interface RetailUsageQuantity {
    quantity: RetailDecimal;
    unit: RetailEntitlementUnit;
}

export interface RetailUsageLifecycle {
    created_at: string;
    reserved_at: string | null;
    dispatched_at: string | null;
    completed_at: string | null;
}

export interface RetailUsageFunding {
    reserved: RetailUsageFundingSource[];
    settled: RetailUsageFundingSource[];
    released: RetailUsageFundingSource[];
}

export interface RetailUsageReconciliation {
    state: "none" | "pending" | "resolved";
}

export interface RetailUsageDetail {
    request_id: string;
    model: string;
    capability: RetailCapability;
    source: RetailUsageSource;
    status: RetailUsageStatus;
    key_name: string;
    occurred_at: string;
    lifecycle: RetailUsageLifecycle;
    requested_usage: RetailUsageQuantity | null;
    actual_usage: RetailUsageQuantity | null;
    meter_items: RetailUsageMeterItem[];
    funding: RetailUsageFunding;
    final_consumption: RetailMoney | null;
    reconciliation: RetailUsageReconciliation | null;
}

export interface RetailUsageListQuery {
    from?: string;
    to?: string;
    model?: string;
    key_id?: string;
    q?: string;
    source?: RetailUsageSource;
    status?: RetailUsageStatus;
    sort?: RetailUsageSort;
    limit?: number;
    offset?: number;
}

/** A stable, user-safe classification for failures crossing the BFF. */
export type RetailFailureKind = "not_configured" | "session_required" | "invalid_request" | "unauthorized" | "forbidden" | "not_found" | "service_unavailable" | "transport" | "upstream" | "invalid_response" | "response_too_large" | "unknown";

export interface RetailFailure {
    kind: RetailFailureKind;
    code: string;
    message: string;
    status?: number;
    requestId?: string;
    retryable?: boolean;
}

export interface RetailSuccess<T> {
    ok: true;
    data: T;
    requestId: string;
}

export interface RetailErrorResult {
    ok: false;
    failure: RetailFailure;
    requestId: string;
}

export type RetailResult<T> = RetailSuccess<T> | RetailErrorResult;

export class RetailContractError extends Error {
    readonly code: string;

    constructor(message: string, code = "invalid_response") {
        super(message);
        this.name = "RetailContractError";
        this.code = code;
    }
}

export type RetailParser<T> = (payload: unknown) => T;

export function isRetailRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

// The Portal contract uses the generic OpenAPI `uuid` format.  Do not limit
// this boundary to UUID v1-v5: PostgreSQL/UUIDv7 values are valid identifiers
// as well, and the all-zero UUID is still syntactically well formed.
const RETAIL_UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RETAIL_RFC3339_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

export function isRetailUuid(value: unknown): value is string {
    return typeof value === "string" && RETAIL_UUID_PATTERN.test(value);
}

export function isRetailDateTime(value: unknown): value is string {
    return typeof value === "string" && RETAIL_RFC3339_PATTERN.test(value) && !Number.isNaN(Date.parse(value));
}

export function unwrapRetailData(value: unknown): unknown {
    return isRetailRecord(value) && "data" in value ? value.data : value;
}

/** Parse the shared pagination object when callers need it directly. */
export function parseRetailPage(value: unknown): RetailPage {
    const record = requireRecord(value, "page");
    const limit = requireBoundedInteger(record.limit, "page.limit", 1, 200);
    const offset = requireBoundedInteger(record.offset, "page.offset", 0, 10_000);
    const page: RetailPage = { limit, offset };
    if (record.total !== undefined) page.total = requireSafeNonNegativeInteger(record.total, "page.total");
    return page;
}

export function parseRetailApiKey(value: unknown): RetailApiKey {
    const record = requireRecord(value, "API Key");
    const status = requireOneOf(record.status, ["active", "disabled", "expired"] as const, "status");
    const key: RetailApiKey = {
        id: requireUuid(record.id, "id"),
        name: requireString(record.name, "name"),
        prefix: requireString(record.prefix, "prefix"),
        last_four: requireString(record.last_four, "last_four"),
        secret_available: requireBoolean(record.secret_available, "secret_available"),
        status,
        expires_at: optionalNullableDateTime(record.expires_at, "expires_at"),
        ip_allowlist: optionalStringArray(record.ip_allowlist, "ip_allowlist"),
        ip_denylist: optionalStringArray(record.ip_denylist, "ip_denylist"),
        requests_per_minute: optionalNullableBoundedInteger(record.requests_per_minute, "requests_per_minute", 1, 100_000),
        max_concurrency: optionalNullableBoundedInteger(record.max_concurrency, "max_concurrency", 1, 100_000),
        last_used_at: optionalNullableDateTime(record.last_used_at, "last_used_at"),
        created_at: requireDateTime(record.created_at, "created_at"),
    };
    if (key.last_four.length !== 4) throw new RetailContractError("API Key last_four is invalid", "invalid_key");
    for (const field of ["security_limit_credit_usd", "quota_used", "quota_reserved", "rate_limit_5h", "usage_5h", "reserved_5h", "rate_limit_1d", "usage_1d", "reserved_1d", "rate_limit_7d", "usage_7d", "reserved_7d"] as const) {
        const value = optionalDecimal(record[field], field);
        if (value !== undefined) assignKeyDecimal(key, field, value);
    }
    for (const field of ["window_5h_start", "window_1d_start", "window_7d_start"] as const) {
        key[field] = optionalNullableDateTime(record[field], field);
    }
    return key;
}

export function parseRetailCreatedApiKey(value: unknown): RetailCreatedApiKey {
    const record = requireRecord(unwrapRetailData(value), "created API Key");
    return { ...parseRetailApiKey(record), secret: requireString(record.secret, "secret") };
}

export function parseRetailKeySecret(value: unknown): RetailKeySecret {
    const record = requireRecord(unwrapRetailData(value), "API Key secret");
    return { key_id: requireUuid(record.key_id, "key_id"), secret: requireString(record.secret, "secret") };
}

export function parseRetailModelPage(value: unknown): RetailModelPage {
    const outer = requireRecord(value, "model page");
    // The Portal response is `{ data: Model[], page }`, while the VOZEB BFF
    // wraps that response once more as `{ data: { data: Model[], page } }`.
    // Only unwrap the latter shape; blindly unwrapping any `data` field would
    // turn the canonical collection into an array.
    const record = isRetailRecord(outer.data) && Array.isArray(outer.data.data) ? requireRecord(outer.data, "model page") : outer;
    const data = requireArray(record.data, "data").map(parseRetailPublicModel);
    return { data, page: parseRetailPage(record.page) };
}

export function parseRetailPublicModel(value: unknown): RetailPublicModel {
    const record = requireRecord(value, "public model");
    const capabilities = requireArray(record.capabilities, "capabilities").map((item) => requireCapability(item, "capability"));
    if (!capabilities.length) throw new RetailContractError("public model capabilities are empty", "invalid_model");
    const status = requireString(record.status, "status");
    if (status !== "available") throw new RetailContractError("public model is not available", "invalid_model");
    const parameterSchema = requireRecord(record.parameter_schema, "parameter_schema");
    const model: RetailPublicModel = {
        id: requireString(record.id, "id"),
        public_name: requireString(record.public_name, "public_name"),
        display_name: requireString(record.display_name, "display_name"),
        provider_family: requireString(record.provider_family, "provider_family"),
        capabilities,
        status: "available",
        parameter_schema: { ...parameterSchema },
        price_version_id: requireUuid(record.price_version_id, "price_version_id"),
        pricing_summary: requireString(record.pricing_summary, "pricing_summary"),
    };
    for (const field of ["input_price", "output_price"] as const) {
        const amount = optionalDecimal(record[field], field);
        if (amount !== undefined) model[field] = amount;
    }
    if (record.unit !== undefined) model.unit = requireString(record.unit, "unit");
    if (record.context_window !== undefined) model.context_window = requirePositiveInteger(record.context_window, "context_window");
    return model;
}

export function parseRetailUsageReport(value: unknown): RetailUsageReport {
    const record = requireRecord(unwrapRetailData(value), "usage report");
    return {
        from: requireDateTime(record.from, "from"),
        to: requireDateTime(record.to, "to"),
        total_retail_cost: parseRetailMoney(record.total_retail_cost, "total_retail_cost"),
        aggregates: requireArray(record.aggregates, "aggregates").map(parseRetailUsageAggregate),
        items: requireArray(record.items, "items").map(parseRetailUsageItem),
        page: parseRetailPage(record.page),
    };
}

export function parseRetailUsageDetail(value: unknown): RetailUsageDetail {
    const record = requireRecord(unwrapRetailData(value), "usage detail");
    return {
        request_id: requireRequestId(record.request_id, "request_id"),
        model: requireString(record.model, "model"),
        capability: requireCapability(record.capability, "capability"),
        source: requireOneOf(record.source, ["web", "api"] as const, "source"),
        status: requireUsageStatus(record.status),
        key_name: requireString(record.key_name, "key_name"),
        occurred_at: requireDateTime(record.occurred_at, "occurred_at"),
        lifecycle: parseRetailUsageLifecycle(record.lifecycle),
        requested_usage: requiredNullableUsageQuantity(record, "requested_usage"),
        actual_usage: requiredNullableUsageQuantity(record, "actual_usage"),
        meter_items: requireArray(record.meter_items, "meter_items").map(parseRetailUsageMeterItem),
        funding: parseRetailUsageFunding(record.funding),
        final_consumption: requiredNullableMoney(record, "final_consumption"),
        reconciliation: requiredNullableReconciliation(record, "reconciliation"),
    };
}

export function parseRetailUsageItem(value: unknown): RetailUsageItem {
    const record = requireRecord(value, "usage item");
    return {
        request_id: requireRequestId(record.request_id, "request_id"),
        model: requireString(record.model, "model"),
        capability: requireCapability(record.capability, "capability"),
        status: requireUsageStatus(record.status),
        key_id: record.key_id === null || record.key_id === undefined ? null : requireUuid(record.key_id, "key_id"),
        key_name: requireString(record.key_name, "key_name"),
        quantity: requireDecimal(record.quantity, "quantity"),
        unit: requireUnit(record.unit, "unit"),
        retail_cost: parseRetailMoney(record.retail_cost, "retail_cost"),
        meter_items: requireArray(record.meter_items, "meter_items").map(parseRetailUsageMeterItem),
        funding_sources: requireArray(record.funding_sources, "funding_sources").map(parseRetailFundingSource),
        occurred_at: requireDateTime(record.occurred_at, "occurred_at"),
    };
}

function parseRetailUsageAggregate(value: unknown): RetailUsageAggregate {
    const record = requireRecord(value, "usage aggregate");
    return {
        period_start: requireDateTime(record.period_start, "period_start"),
        model: requireString(record.model, "model"),
        capability: requireCapability(record.capability, "capability"),
        request_count: requireNonNegativeInteger(record.request_count, "request_count"),
        retail_cost: parseRetailMoney(record.retail_cost, "retail_cost"),
    };
}

function parseRetailUsageMeterItem(value: unknown): RetailUsageMeterItem {
    const record = requireRecord(value, "meter item");
    return {
        meter: requireString(record.meter, "meter"),
        unit: requireUnit(record.unit, "unit"),
        quantity: requireDecimal(record.quantity, "quantity"),
        unit_price: requireDecimal(record.unit_price, "unit_price"),
        amount: requireDecimal(record.amount, "amount"),
    };
}

function parseRetailFundingSource(value: unknown): RetailUsageFundingSource {
    const record = requireRecord(value, "funding source");
    return { source_class: requireOneOf(record.source_class, RETAIL_FUNDING_SOURCE_CLASSES, "source_class"), unit: requireUnit(record.unit, "unit"), amount: requireDecimal(record.amount, "amount") };
}

function parseRetailUsageLifecycle(value: unknown): RetailUsageLifecycle {
    const record = requireRecord(value, "usage lifecycle");
    return {
        created_at: requireDateTime(record.created_at, "created_at"),
        reserved_at: requiredNullableDateTime(record, "reserved_at"),
        dispatched_at: requiredNullableDateTime(record, "dispatched_at"),
        completed_at: requiredNullableDateTime(record, "completed_at"),
    };
}

function parseRetailUsageFunding(value: unknown): RetailUsageFunding {
    const record = requireRecord(value, "usage funding");
    return {
        reserved: requireArray(record.reserved, "reserved").map(parseRetailFundingSource),
        settled: requireArray(record.settled, "settled").map(parseRetailFundingSource),
        released: requireArray(record.released, "released").map(parseRetailFundingSource),
    };
}

function parseRetailReconciliation(value: unknown): RetailUsageReconciliation {
    const record = requireRecord(value, "reconciliation");
    return { state: requireOneOf(record.state, ["none", "pending", "resolved"] as const, "state") };
}

function optionalUsageQuantity(value: unknown): RetailUsageQuantity | null {
    if (value === null || value === undefined) return null;
    const record = requireRecord(value, "usage quantity");
    return { quantity: requireDecimal(record.quantity, "quantity"), unit: requireUnit(record.unit, "unit") };
}

function requiredNullableUsageQuantity(record: Record<string, unknown>, field: string): RetailUsageQuantity | null {
    requireOwn(record, field);
    return optionalUsageQuantity(record[field]);
}

function requiredNullableMoney(record: Record<string, unknown>, field: string): RetailMoney | null {
    requireOwn(record, field);
    return record[field] === null ? null : parseRetailMoney(record[field], field);
}

function requiredNullableReconciliation(record: Record<string, unknown>, field: string): RetailUsageReconciliation | null {
    requireOwn(record, field);
    return record[field] === null ? null : parseRetailReconciliation(record[field]);
}

function parseRetailMoney(value: unknown, field: string): RetailMoney {
    const record = requireRecord(value, field);
    return { currency: requireOneOf(record.currency, ["USD_CREDIT", "USD", "CNY"] as const, `${field}.currency`), amount: requireDecimal(record.amount, `${field}.amount`) };
}

function requireRecord(value: unknown, field: string): Record<string, unknown> {
    if (!isRetailRecord(value)) throw new RetailContractError(`${field} must be an object`);
    return value;
}

function requireArray(value: unknown, field: string): unknown[] {
    if (!Array.isArray(value)) throw new RetailContractError(`${field} must be an array`);
    return value;
}

function requireString(value: unknown, field: string): string {
    if (typeof value !== "string" || !value.trim()) throw new RetailContractError(`${field} must be a non-empty string`);
    return value;
}

function requireUuid(value: unknown, field: string): string {
    if (!isRetailUuid(value)) throw new RetailContractError(`${field} must be a UUID`, field === "key_id" ? "invalid_key_id" : "invalid_uuid");
    return value;
}

function requireDateTime(value: unknown, field: string): string {
    if (!isRetailDateTime(value)) throw new RetailContractError(`${field} must be an RFC3339 timestamp`, "invalid_datetime");
    return value;
}

function optionalNullableDateTime(value: unknown, field: string): string | null {
    if (value === undefined || value === null) return null;
    return requireDateTime(value, field);
}

function requiredNullableDateTime(record: Record<string, unknown>, field: string): string | null {
    requireOwn(record, field);
    return record[field] === null ? null : requireDateTime(record[field], field);
}

function requireOwn(record: Record<string, unknown>, field: string) {
    if (!Object.prototype.hasOwnProperty.call(record, field)) throw new RetailContractError(`${field} is required`, "invalid_response");
}

function requireBoolean(value: unknown, field: string): boolean {
    if (typeof value !== "boolean") throw new RetailContractError(`${field} must be a boolean`);
    return value;
}

function optionalStringArray(value: unknown, field: string): string[] {
    if (value === undefined || value === null) return [];
    if (!Array.isArray(value) || value.length > 64 || value.some((item) => typeof item !== "string" || /[\u0000-\u001f\u007f-\u009f]/.test(item))) throw new RetailContractError(`${field} must be an array of strings`);
    return [...value];
}

function optionalNullableBoundedInteger(value: unknown, field: string, min: number, max: number): number | null {
    if (value === undefined || value === null) return null;
    return requireBoundedInteger(value, field, min, max);
}

function requirePositiveInteger(value: unknown, field: string): number {
    return requireBoundedInteger(value, field, 1, Number.MAX_SAFE_INTEGER);
}

function requireNonNegativeInteger(value: unknown, field: string): number {
    return requireSafeNonNegativeInteger(value, field);
}

function requireSafeNonNegativeInteger(value: unknown, field: string): number {
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) throw new RetailContractError(`${field} must be a non-negative integer`);
    return value;
}

function requireBoundedInteger(value: unknown, field: string, min: number, max: number): number {
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max) throw new RetailContractError(`${field} must be an integer in range`);
    return value;
}

const DECIMAL_PATTERN = /^-?[0-9]+(?:\.[0-9]{1,8})?$/;

function requireDecimal(value: unknown, field: string): string {
    if (typeof value !== "string" || !DECIMAL_PATTERN.test(value)) throw new RetailContractError(`${field} must be a decimal string`);
    return value;
}

function optionalDecimal(value: unknown, field: string): string | undefined {
    if (value === undefined || value === null) return undefined;
    return requireDecimal(value, field);
}

function requireOneOf<T extends string>(value: unknown, values: readonly T[], field: string): T {
    if (typeof value !== "string" || !values.includes(value as T)) throw new RetailContractError(`${field} is invalid`);
    return value as T;
}

function requireCapability(value: unknown, field: string): RetailCapability {
    return requireOneOf(value, RETAIL_CAPABILITIES, field);
}

function requireUsageStatus(value: unknown): RetailUsageStatus {
    return requireOneOf(value, ["created", "reserved", "dispatched", "settled", "released", "reconciliation_required"] as const, "status");
}

function requireUnit(value: unknown, field: string): RetailEntitlementUnit {
    return requireOneOf(value, RETAIL_ENTITLEMENT_UNITS, field);
}

const USAGE_REQUEST_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$/;

function requireRequestId(value: unknown, field: string): string {
    const requestId = requireString(value, field);
    if (!USAGE_REQUEST_ID_PATTERN.test(requestId)) throw new RetailContractError(`${field} is invalid`, "invalid_request_id");
    return requestId;
}

function assignKeyDecimal(
    key: RetailApiKey,
    field: "security_limit_credit_usd" | "quota_used" | "quota_reserved" | "rate_limit_5h" | "usage_5h" | "reserved_5h" | "rate_limit_1d" | "usage_1d" | "reserved_1d" | "rate_limit_7d" | "usage_7d" | "reserved_7d",
    value: RetailDecimal,
) {
    switch (field) {
        case "security_limit_credit_usd":
            key.security_limit_credit_usd = value;
            break;
        case "quota_used":
            key.quota_used = value;
            break;
        case "quota_reserved":
            key.quota_reserved = value;
            break;
        case "rate_limit_5h":
            key.rate_limit_5h = value;
            break;
        case "usage_5h":
            key.usage_5h = value;
            break;
        case "reserved_5h":
            key.reserved_5h = value;
            break;
        case "rate_limit_1d":
            key.rate_limit_1d = value;
            break;
        case "usage_1d":
            key.usage_1d = value;
            break;
        case "reserved_1d":
            key.reserved_1d = value;
            break;
        case "rate_limit_7d":
            key.rate_limit_7d = value;
            break;
        case "usage_7d":
            key.usage_7d = value;
            break;
        case "reserved_7d":
            key.reserved_7d = value;
            break;
    }
}
