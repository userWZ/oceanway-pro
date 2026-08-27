import type { RetailUsageListQuery } from "@/integrations/retail/contracts";
import { getCurrentUser } from "@/lib/auth/session";
import { createRetailServerAdapterBundle } from "@/lib/server/retail-adapter-factory";
import { getRetailPortalCookieHeader, readRetailQuery, retailEarlyFailureResponse, retailIdentityBridgeRequiredResponse, retailRequestId, retailResultResponse, runRetailRoute } from "@/lib/server/retail-route-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
    return runRetailRoute(request, async () => {
        if (!(await getCurrentUser())) return retailEarlyFailureResponse(request, "session_required", "请先登录", 401);
        const params = readRetailQuery(request, ["from", "to", "model", "key_id", "q", "source", "status", "sort", "limit", "offset"]);
        if (params instanceof Response) return params;
        const limit = optionalNumberQuery(params, "limit", 1, 100, request);
        const offset = optionalNumberQuery(params, "offset", 0, 10_000, request);
        if (limit instanceof Response) return limit;
        if (offset instanceof Response) return offset;
        const query: RetailUsageListQuery = {
            ...stringParam(params, "from"),
            ...stringParam(params, "to"),
            ...stringParam(params, "model"),
            ...stringParam(params, "key_id"),
            ...stringParam(params, "q"),
            ...(params.get("source")?.trim() ? { source: params.get("source")?.trim() as RetailUsageListQuery["source"] } : {}),
            ...(params.get("status")?.trim() ? { status: params.get("status")?.trim() as RetailUsageListQuery["status"] } : {}),
            ...(params.get("sort")?.trim() ? { sort: params.get("sort")?.trim() as RetailUsageListQuery["sort"] } : {}),
            ...(limit === undefined ? {} : { limit }),
            ...(offset === undefined ? {} : { offset }),
        };
        const portalSessionCookie = await getRetailPortalCookieHeader();
        if (!portalSessionCookie) return retailIdentityBridgeRequiredResponse(request);
        const adapter = createRetailServerAdapterBundle({ requestId: retailRequestId(request), portalSessionCookie, signal: request.signal });
        return retailResultResponse(await adapter.portal.listUsage(query));
    });
}

function stringParam(params: URLSearchParams, name: "from" | "to" | "model" | "key_id" | "q") {
    const value = params.get(name)?.trim();
    return value ? { [name]: value } : {};
}

function optionalNumberQuery(params: URLSearchParams, name: "limit" | "offset", minimum: number, maximum: number, request: Request): number | Response | undefined {
    const value = params.get(name);
    if (value === null || value.trim() === "") return undefined;
    const parsed = Number(value);
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(parsed) || parsed < minimum || parsed > maximum) return retailEarlyFailureResponse(request, "invalid_query", "查询参数无效。", 422);
    return parsed;
}
