import type { RetailKeyCreateInput } from "@/integrations/retail/key-client";
import { readJsonBodyResult } from "@/lib/auth/request";
import { getCurrentUser } from "@/lib/auth/session";
import { createRetailServerAdapterBundle } from "@/lib/server/retail-adapter-factory";
import { getRetailPortalCookieHeader, readRetailQuery, retailEarlyFailureResponse, retailIdentityBridgeRequiredResponse, retailRequestId, retailResultResponse, runRetailRoute } from "@/lib/server/retail-route-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
    return runRetailRoute(request, async () => {
        const adapter = await adapterFor(request);
        if (adapter instanceof Response) return adapter;
        return retailResultResponse(await adapter.portal.listKeys());
    });
}

export function POST(request: Request) {
    return runRetailRoute(request, async () => {
        const adapter = await adapterFor(request);
        if (adapter instanceof Response) return adapter;
        const body = await readJsonBodyResult<RetailKeyCreateInput>(request, 32 * 1024);
        if (!body.ok) return retailEarlyFailureResponse(request, "invalid_request", body.message, body.status);
        return retailResultResponse(await adapter.portal.createKey(body.data, { idempotencyKey: request.headers.get("idempotency-key") || undefined }), { status: 201, sensitive: true });
    });
}

async function adapterFor(request: Request) {
    if (!(await getCurrentUser())) return retailEarlyFailureResponse(request, "session_required", "请先登录", 401);
    const query = readRetailQuery(request, []);
    if (query instanceof Response) return query;
    const portalSessionCookie = await getRetailPortalCookieHeader();
    if (!portalSessionCookie) return retailIdentityBridgeRequiredResponse(request);
    return createRetailServerAdapterBundle({ requestId: retailRequestId(request), portalSessionCookie, signal: request.signal });
}
