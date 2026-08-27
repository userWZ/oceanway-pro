import type { RetailCapability } from "@/integrations/retail/contracts";
import { getCurrentUser } from "@/lib/auth/session";
import { createRetailServerAdapterBundle } from "@/lib/server/retail-adapter-factory";
import { getRetailPortalCookieHeader, readRetailQuery, retailEarlyFailureResponse, retailIdentityBridgeRequiredResponse, retailRequestId, retailResultResponse, runRetailRoute } from "@/lib/server/retail-route-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
    return runRetailRoute(request, async () => {
        if (!(await getCurrentUser())) return retailEarlyFailureResponse(request, "session_required", "请先登录", 401);
        const params = readRetailQuery(request, ["capability", "limit", "offset"]);
        if (params instanceof Response) return params;
        const limit = optionalNumber(params, "limit", 1, 200, request);
        const offset = optionalNumber(params, "offset", 0, 10_000, request);
        if (limit instanceof Response) return limit;
        if (offset instanceof Response) return offset;
        const portalSessionCookie = await getRetailPortalCookieHeader();
        if (!portalSessionCookie) return retailIdentityBridgeRequiredResponse(request);
        const adapter = createRetailServerAdapterBundle({ requestId: retailRequestId(request), portalSessionCookie, signal: request.signal });
        return retailResultResponse(await adapter.portal.listModels({ capability: (params.get("capability")?.trim() || undefined) as RetailCapability | undefined, limit, offset }));
    });
}

function optionalNumber(params: URLSearchParams, name: string, minimum: number, maximum: number, request: Request): number | undefined | Response {
    const value = params.get(name);
    if (value === null || value.trim() === "") return undefined;
    const parsed = Number(value);
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(parsed) || parsed < minimum || parsed > maximum) return retailEarlyFailureResponse(request, "invalid_query", "查询参数无效。", 422);
    return parsed;
}
