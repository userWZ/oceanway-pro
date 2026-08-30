import { NextResponse } from "next/server";

import type { DeveloperUsageListQuery } from "@/integrations/oceanway/developer-contracts";
import { getCurrentUser } from "@/lib/auth/session";
import { listDeveloperUsage } from "@/lib/server/developer-usage-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
    const user = await getCurrentUser();
    if (!user) return response(401, null, "请先登录", 401);
    const query = parseQuery(request);
    if (!query.ok) return response(422, null, query.message, 422);
    try {
        return response(0, await listDeveloperUsage(user.id, query.value), "OK");
    } catch (error) {
        console.error("developer usage request failed", error instanceof Error ? error.message : "unknown error");
        return response(500, null, "用量服务暂时不可用", 500);
    }
}

function parseQuery(request: Request): { ok: true; value: DeveloperUsageListQuery } | { ok: false; message: string } {
    const params = new URL(request.url).searchParams;
    const allowed = new Set(["from", "to", "model", "key_id", "q", "source", "status", "sort", "limit", "offset"]);
    for (const key of new Set(params.keys())) {
        if (!allowed.has(key) || params.getAll(key).length !== 1) return { ok: false, message: "查询参数无效" };
    }
    const limit = integerParam(params.get("limit"), 20, 1, 100);
    const offset = integerParam(params.get("offset"), 0, 0, 10_000);
    if (limit === null || offset === null) return { ok: false, message: "分页参数无效" };
    const source = params.get("source")?.trim();
    if (source && source !== "web" && source !== "api") return { ok: false, message: "来源参数无效" };
    const status = params.get("status")?.trim();
    if (status && !["created", "reserved", "dispatched", "settled", "released", "reconciliation_required"].includes(status)) return { ok: false, message: "状态参数无效" };
    const sort = params.get("sort")?.trim();
    if (sort && !["occurred_at_desc", "occurred_at_asc", "cost_desc", "cost_asc"].includes(sort)) return { ok: false, message: "排序参数无效" };
    const from = dateParam(params.get("from"));
    const to = dateParam(params.get("to"));
    if (from === null || to === null || (from && to && Date.parse(from) > Date.parse(to))) return { ok: false, message: "时间范围无效" };
    return {
        ok: true,
        value: {
            limit,
            offset,
            ...(from ? { from } : {}),
            ...(to ? { to } : {}),
            ...textParam(params, "model", 160),
            ...textParam(params, "key_id", 180),
            ...textParam(params, "q", 160),
            ...(source ? { source: source as DeveloperUsageListQuery["source"] } : {}),
            ...(status ? { status: status as DeveloperUsageListQuery["status"] } : {}),
            ...(sort ? { sort: sort as DeveloperUsageListQuery["sort"] } : {}),
        },
    };
}

function integerParam(value: string | null, fallback: number, minimum: number, maximum: number) {
    if (value === null || value.trim() === "") return fallback;
    if (!/^\d+$/.test(value)) return null;
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) && parsed >= minimum && parsed <= maximum ? parsed : null;
}

function dateParam(value: string | null) {
    if (value === null || value.trim() === "") return undefined;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
}

function textParam(params: URLSearchParams, key: "model" | "key_id" | "q", maximum: number) {
    const value = params.get(key)?.trim();
    return value ? { [key]: value.slice(0, maximum) } : {};
}

function response(code: number, data: unknown, msg: string, status = 200) {
    return NextResponse.json({ code, data, msg }, { status, headers: { "cache-control": "private, no-store" } });
}
