import type {
    DeveloperModelCapability,
    DeveloperUsageDetail,
    DeveloperUsageFundingSource,
    DeveloperUsageItem,
    DeveloperUsageListQuery,
    DeveloperUsageMoney,
    DeveloperUsageReport,
    DeveloperUsageStatus,
    DeveloperUsageUnit,
} from "@/integrations/oceanway/developer-contracts";
import { readAuthDb } from "@/lib/auth/store-repository";
import { pointAmountDecimalText } from "@/lib/auth/store-normalizers";
import type { StoredPointRecord } from "@/lib/auth/store-types";
import { ensurePostgresSchema, getDatabaseProvider, postgresQuery } from "@/lib/server/database";

type UsageRow = {
    request_id: unknown;
    external_request_id: unknown;
    model: unknown;
    capability: unknown;
    source: unknown;
    status: unknown;
    key_id: unknown;
    key_name: unknown;
    quantity: unknown;
    unit: unknown;
    billing_currency: unknown;
    billing_amount: unknown;
    occurred_at: unknown;
    input_tokens: unknown;
    output_tokens: unknown;
    cache_creation_tokens: unknown;
    cache_read_tokens: unknown;
};

export async function listDeveloperUsage(userId: string, input: DeveloperUsageListQuery = {}): Promise<DeveloperUsageReport> {
    const query = normalizeQuery(input);
    if (getDatabaseProvider() === "postgres") return listPostgresUsage(userId, query);
    return listFileUsage(userId, query);
}

export async function getDeveloperUsageDetail(userId: string, requestId: string): Promise<DeveloperUsageDetail | null> {
    const normalizedRequestId = requestId.trim();
    if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{7,159}$/.test(normalizedRequestId)) return null;
    if (getDatabaseProvider() === "postgres") {
        await ensurePostgresSchema();
        const source = await postgresUsageSource();
        const result = await postgresQuery<UsageRow>(`${source.sql} SELECT * FROM usage_rows WHERE user_id = $1 AND request_id = $2 LIMIT 1`, [userId, normalizedRequestId]);
        return result.rows[0] ? detailFromItem(itemFromRow(result.rows[0])) : null;
    }
    const records = fileUsageRows(await readAuthDb(), userId);
    const row = records.find((item) => text(item.request_id) === normalizedRequestId);
    return row ? detailFromItem(itemFromRow(row)) : null;
}

async function listPostgresUsage(userId: string, query: NormalizedQuery) {
    await ensurePostgresSchema();
    const source = await postgresUsageSource();
    const filter = buildPostgresFilter(userId, query);
    const order =
        query.sort === "occurred_at_asc"
            ? "occurred_at ASC, request_id ASC"
            : query.sort === "cost_asc"
              ? "billing_currency ASC, billing_amount ASC NULLS LAST, occurred_at DESC"
              : query.sort === "cost_desc"
                ? "billing_currency ASC, billing_amount DESC NULLS LAST, occurred_at DESC"
                : "occurred_at DESC, request_id DESC";
    const listValues = [...filter.values, query.limit, query.offset];
    const list = await postgresQuery<UsageRow>(`${source.sql} SELECT * FROM usage_rows ${filter.sql} ORDER BY ${order} LIMIT $${listValues.length - 1} OFFSET $${listValues.length}`, listValues);
    const summary = await postgresQuery<{ total: unknown; from_at: unknown; to_at: unknown }>(`${source.sql} SELECT COUNT(*)::int AS total, MIN(occurred_at) AS from_at, MAX(occurred_at) AS to_at FROM usage_rows ${filter.sql}`, filter.values);
    const totals = await postgresQuery<{ currency: unknown; amount: unknown }>(
        `${source.sql} SELECT billing_currency AS currency, COALESCE(SUM(billing_amount), 0)::text AS amount FROM usage_rows ${filter.sql} AND status <> 'released' AND billing_currency IS NOT NULL AND billing_amount IS NOT NULL GROUP BY billing_currency ORDER BY billing_currency`,
        filter.values,
    );
    const now = new Date().toISOString();
    const metadata = summary.rows[0];
    return {
        from: iso(metadata?.from_at, now),
        to: iso(metadata?.to_at, now),
        totals: totals.rows.map(moneyFromRow).filter((item): item is DeveloperUsageMoney => Boolean(item)),
        items: list.rows.map(itemFromRow),
        page: { limit: query.limit, offset: query.offset, total: integer(metadata?.total) },
    };
}

async function postgresUsageSource() {
    const legacy = await postgresQuery<{ relation_name: unknown }>("SELECT to_regclass('public.vozeb_pro_legacy_sub2api_usage_logs') AS relation_name");
    const includeLegacy = Boolean(legacy.rows[0]?.relation_name);
    const native = `
        SELECT
            point.user_id,
            point.id AS request_id,
            NULL::text AS external_request_id,
            COALESCE(NULLIF(point.model, ''), 'OceanWay') AS model,
            CASE
                WHEN lower(point.description) LIKE '%视频%' THEN 'video_generation'
                WHEN lower(point.description) LIKE '%图片%' OR lower(point.description) LIKE '%生图%' THEN 'image_generation'
                WHEN lower(point.description) LIKE '%音频%' THEN 'audio_generation'
                ELSE 'responses'
            END AS capability,
            COALESCE(NULLIF(point.request_source, ''), 'web')::text AS source,
            CASE WHEN refund.id IS NULL THEN 'settled' ELSE 'released' END AS status,
            point.developer_api_key_id AS key_id,
            COALESCE(api_key.name, CASE WHEN point.request_source = 'api' THEN 'API Key' ELSE '网页创作' END)::text AS key_name,
            abs(point.amount)::text AS quantity,
            'POINT'::text AS unit,
            'POINT'::text AS billing_currency,
            abs(point.amount)::numeric AS billing_amount,
            point.created_at AS occurred_at,
            0::bigint AS input_tokens,
            0::bigint AS output_tokens,
            0::bigint AS cache_creation_tokens,
            0::bigint AS cache_read_tokens
        FROM point_records point
        LEFT JOIN point_records refund ON refund.type = 'refund' AND refund.source_record_id = point.id
        LEFT JOIN developer_api_keys api_key ON api_key.id = point.developer_api_key_id AND api_key.user_id = point.user_id
        WHERE point.type = 'consume'`;
    const legacyUsage = `
        SELECT
            legacy.target_user_id AS user_id,
            'legacy-sub2api-usage-' || legacy.source_id::text AS request_id,
            legacy.request_id AS external_request_id,
            COALESCE(NULLIF(legacy.model, ''), '历史模型') AS model,
            'responses'::text AS capability,
            CASE WHEN legacy.source_api_key_id IS NULL THEN 'web' ELSE 'api' END AS source,
            'settled'::text AS status,
            migrated_key.id AS key_id,
            COALESCE(migrated_key.name, CASE WHEN legacy.source_api_key_id IS NULL THEN '旧站网页创作' ELSE '旧站 API Key' END) AS key_name,
            CASE WHEN legacy.input_tokens + legacy.output_tokens + legacy.cache_creation_tokens + legacy.cache_read_tokens > 0
                THEN (legacy.input_tokens + legacy.output_tokens + legacy.cache_creation_tokens + legacy.cache_read_tokens)::text
                ELSE legacy.actual_cost::text
            END AS quantity,
            CASE WHEN legacy.input_tokens + legacy.output_tokens + legacy.cache_creation_tokens + legacy.cache_read_tokens > 0 THEN 'TOKEN' ELSE 'LEGACY_CREDIT' END AS unit,
            'LEGACY_CREDIT'::text AS billing_currency,
            legacy.actual_cost AS billing_amount,
            legacy.source_created_at AS occurred_at,
            legacy.input_tokens,
            legacy.output_tokens,
            legacy.cache_creation_tokens,
            legacy.cache_read_tokens
        FROM vozeb_pro_legacy_sub2api_usage_logs legacy
        LEFT JOIN developer_api_keys migrated_key ON migrated_key.source = 'migration' AND migrated_key.source_id = legacy.source_api_key_id::text`;
    return { sql: `WITH usage_rows AS (${native}${includeLegacy ? ` UNION ALL ${legacyUsage}` : ""})` };
}

function buildPostgresFilter(userId: string, query: NormalizedQuery) {
    const clauses = ["user_id = $1"];
    const values: unknown[] = [userId];
    const add = (clause: string, value: unknown) => {
        values.push(value);
        clauses.push(clause.replaceAll("?", `$${values.length}`));
    };
    if (query.from) add("occurred_at >= ?::timestamptz", query.from);
    if (query.to) add("occurred_at <= ?::timestamptz", query.to);
    if (query.model) add("model = ?", query.model);
    if (query.key_id) add("key_id = ?", query.key_id);
    if (query.source) add("source = ?", query.source);
    if (query.status) add("status = ?", query.status);
    if (query.q) add("(request_id ILIKE '%' || ? || '%' OR COALESCE(external_request_id, '') ILIKE '%' || ? || '%' OR model ILIKE '%' || ? || '%' OR key_name ILIKE '%' || ? || '%')", query.q);
    return { sql: `WHERE ${clauses.join(" AND ")}`, values };
}

async function listFileUsage(userId: string, query: NormalizedQuery): Promise<DeveloperUsageReport> {
    const rows = fileUsageRows(await readAuthDb(), userId).filter((row) => matchesFileRow(row, query));
    rows.sort((left, right) => compareRows(left, right, query.sort));
    const items = rows.slice(query.offset, query.offset + query.limit).map(itemFromRow);
    const totals = sumTotals(rows);
    const dates = rows.map((row) => Date.parse(text(row.occurred_at))).filter(Number.isFinite);
    const now = new Date().toISOString();
    return {
        from: dates.length ? new Date(Math.min(...dates)).toISOString() : now,
        to: dates.length ? new Date(Math.max(...dates)).toISOString() : now,
        totals,
        items,
        page: { limit: query.limit, offset: query.offset, total: rows.length },
    };
}

function fileUsageRows(database: { pointRecords: StoredPointRecord[] }, userId: string): UsageRow[] {
    const refunds = new Set(database.pointRecords.filter((record) => record.userId === userId && record.type === "refund" && record.sourceRecordId).map((record) => record.sourceRecordId));
    return database.pointRecords
        .filter((record) => record.userId === userId && record.type === "consume")
        .map((record) => ({
            request_id: record.id,
            external_request_id: null,
            model: record.model || "OceanWay",
            capability: inferCapability(record),
            source: record.requestSource === "api" ? "api" : "web",
            status: refunds.has(record.id) ? "released" : "settled",
            key_id: record.developerApiKeyId || null,
            key_name: record.requestSource === "api" ? "API Key" : "网页创作",
            quantity: decimalText(Math.abs(record.amount)),
            unit: "POINT",
            billing_currency: "POINT",
            billing_amount: decimalText(Math.abs(record.amount)),
            occurred_at: record.createdAt,
            input_tokens: 0,
            output_tokens: 0,
            cache_creation_tokens: 0,
            cache_read_tokens: 0,
        }));
}

function itemFromRow(row: UsageRow): DeveloperUsageItem {
    const unit = usageUnit(row.unit);
    const status = usageStatus(row.status);
    const amount = moneyFromRow({ currency: row.billing_currency, amount: row.billing_amount });
    const meterItems = meterItemsFromRow(row, unit);
    const funding = amount ? [{ source_class: amount.currency === "POINT" ? ("account_points" as const) : ("legacy_balance" as const), unit: amount.currency === "POINT" ? ("POINT" as const) : ("LEGACY_CREDIT" as const), amount: amount.amount }] : [];
    return {
        request_id: text(row.request_id),
        model: text(row.model) || "OceanWay",
        capability: capability(row.capability),
        source: row.source === "api" ? "api" : "web",
        status,
        key_id: nullableText(row.key_id),
        key_name: text(row.key_name) || "网页创作",
        quantity: decimal(row.quantity),
        unit,
        billed_amount: status === "released" ? null : amount,
        meter_items: meterItems,
        funding_sources: funding,
        occurred_at: iso(row.occurred_at),
    };
}

function detailFromItem(item: DeveloperUsageItem): DeveloperUsageDetail {
    const settled = item.status === "settled" ? item.funding_sources : [];
    const released = item.status === "released" ? item.funding_sources : [];
    return {
        ...item,
        lifecycle: { created_at: item.occurred_at, reserved_at: item.occurred_at, dispatched_at: item.occurred_at, completed_at: item.occurred_at },
        requested_usage: { quantity: item.quantity, unit: item.unit },
        actual_usage: { quantity: item.quantity, unit: item.unit },
        funding: { reserved: [], settled, released },
        final_consumption: item.status === "released" ? null : item.billed_amount,
        reconciliation: { state: item.status === "reconciliation_required" ? "pending" : "none" },
    };
}

function meterItemsFromRow(row: UsageRow, fallbackUnit: DeveloperUsageUnit) {
    const tokenMeters = [
        ["输入 Token", row.input_tokens],
        ["输出 Token", row.output_tokens],
        ["缓存写入 Token", row.cache_creation_tokens],
        ["缓存读取 Token", row.cache_read_tokens],
    ] as const;
    const items = tokenMeters
        .map(([meter, quantity]) => ({ meter, quantity: integerText(quantity) }))
        .filter((item) => item.quantity !== "0")
        .map((item) => ({ meter: item.meter, unit: "TOKEN" as const, quantity: item.quantity, unit_price: "0", amount: "0" }));
    if (items.length) return items;
    return [{ meter: fallbackUnit === "POINT" ? "积分消费" : "旧站原始计量", unit: fallbackUnit, quantity: decimal(row.quantity), unit_price: "1", amount: decimal(row.quantity) }];
}

function normalizeQuery(input: DeveloperUsageListQuery): NormalizedQuery {
    const from = optionalDate(input.from);
    const to = optionalDate(input.to);
    return {
        from,
        to,
        model: optionalText(input.model, 160),
        key_id: optionalText(input.key_id, 180),
        q: optionalText(input.q, 160),
        source: input.source === "web" || input.source === "api" ? input.source : undefined,
        status: isUsageStatus(input.status) ? input.status : undefined,
        sort: input.sort === "occurred_at_asc" || input.sort === "cost_asc" || input.sort === "cost_desc" ? input.sort : "occurred_at_desc",
        limit: boundedInteger(input.limit, 20, 1, 100),
        offset: boundedInteger(input.offset, 0, 0, 10_000),
    };
}

type NormalizedQuery = Required<Pick<DeveloperUsageListQuery, "sort" | "limit" | "offset">> & Omit<DeveloperUsageListQuery, "sort" | "limit" | "offset">;

function matchesFileRow(row: UsageRow, query: NormalizedQuery) {
    const occurred = Date.parse(text(row.occurred_at));
    if (query.from && occurred < Date.parse(query.from)) return false;
    if (query.to && occurred > Date.parse(query.to)) return false;
    if (query.model && text(row.model) !== query.model) return false;
    if (query.key_id && text(row.key_id) !== query.key_id) return false;
    if (query.source && text(row.source) !== query.source) return false;
    if (query.status && text(row.status) !== query.status) return false;
    if (query.q) {
        const haystack = [row.request_id, row.external_request_id, row.model, row.key_name].map(text).join("\n").toLowerCase();
        if (!haystack.includes(query.q.toLowerCase())) return false;
    }
    return true;
}

function compareRows(left: UsageRow, right: UsageRow, sort: NonNullable<DeveloperUsageListQuery["sort"]>) {
    if (sort === "cost_asc" || sort === "cost_desc") {
        const result = Number(left.billing_amount) - Number(right.billing_amount);
        return sort === "cost_asc" ? result : -result;
    }
    const result = Date.parse(text(left.occurred_at)) - Date.parse(text(right.occurred_at));
    return sort === "occurred_at_asc" ? result : -result;
}

function sumTotals(rows: UsageRow[]) {
    const totals = new Map<DeveloperUsageMoney["currency"], number>();
    for (const row of rows) {
        if (row.status === "released") continue;
        const money = moneyFromRow({ currency: row.billing_currency, amount: row.billing_amount });
        if (money) totals.set(money.currency, (totals.get(money.currency) || 0) + Number(money.amount));
    }
    return [...totals].map(([currency, amount]) => ({ currency, amount: decimalText(amount) }));
}

function moneyFromRow(row: { currency: unknown; amount: unknown }): DeveloperUsageMoney | null {
    if (row.currency !== "POINT" && row.currency !== "LEGACY_CREDIT") return null;
    return { currency: row.currency, amount: decimal(row.amount) };
}

function inferCapability(record: StoredPointRecord): DeveloperModelCapability {
    const value = `${record.model || ""} ${record.description || ""}`.toLowerCase();
    if (value.includes("视频")) return "video_generation";
    if (value.includes("图片") || value.includes("生图")) return "image_generation";
    if (value.includes("音频")) return "audio_generation";
    return "responses";
}

function capability(value: unknown): DeveloperModelCapability {
    return value === "chat" || value === "image_generation" || value === "image_edit" || value === "video_generation" || value === "video_poll" || value === "audio_generation" ? value : "responses";
}

function usageUnit(value: unknown): DeveloperUsageUnit {
    return value === "TOKEN" || value === "IMAGE_GENERATION" || value === "VIDEO_GENERATION" || value === "VIDEO_SECONDS" || value === "AUDIO_GENERATION" || value === "SEARCH_CALL" || value === "LEGACY_CREDIT" ? value : "POINT";
}

function usageStatus(value: unknown): DeveloperUsageStatus {
    return isUsageStatus(value) ? value : "settled";
}

function isUsageStatus(value: unknown): value is DeveloperUsageStatus {
    return value === "created" || value === "reserved" || value === "dispatched" || value === "settled" || value === "released" || value === "reconciliation_required";
}

function boundedInteger(value: unknown, fallback: number, minimum: number, maximum: number) {
    return Number.isSafeInteger(value) ? Math.max(minimum, Math.min(maximum, Number(value))) : fallback;
}

function optionalDate(value: unknown) {
    if (typeof value !== "string" || !value.trim()) return undefined;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? new Date(parsed).toISOString() : undefined;
}

function optionalText(value: unknown, maximum: number) {
    return typeof value === "string" && value.trim() ? value.trim().slice(0, maximum) : undefined;
}

function text(value: unknown) {
    return value === null || value === undefined ? "" : String(value);
}

function nullableText(value: unknown) {
    const valueText = text(value);
    return valueText || null;
}

function decimal(value: unknown) {
    const valueText = text(value);
    return /^-?\d+(?:\.\d+)?$/.test(valueText) ? valueText : "0";
}

function integerText(value: unknown) {
    const valueText = text(value);
    return /^\d+$/.test(valueText) ? valueText : "0";
}

function decimalText(value: number) {
    return pointAmountDecimalText(value);
}

function integer(value: unknown) {
    const number = Number(value);
    return Number.isSafeInteger(number) && number >= 0 ? number : 0;
}

function iso(value: unknown, fallback = new Date(0).toISOString()) {
    const timestamp = Date.parse(text(value));
    return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : fallback;
}
