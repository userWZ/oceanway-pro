import { getCurrentUser } from "@/lib/auth/session";
import { createRetailServerAdapterBundle } from "@/lib/server/retail-adapter-factory";
import { getRetailPortalCookieHeader, readRetailQuery, retailEarlyFailureResponse, retailIdentityBridgeRequiredResponse, retailRequestId, retailResultResponse, runRetailRoute } from "@/lib/server/retail-route-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(request: Request, { params }: { params: Promise<{ keyId: string }> }) {
    return runRetailRoute(request, async () => {
        if (!(await getCurrentUser())) return retailEarlyFailureResponse(request, "session_required", "请先登录", 401);
        const query = readRetailQuery(request, []);
        if (query instanceof Response) return query;
        const { keyId } = await params;
        const portalSessionCookie = await getRetailPortalCookieHeader();
        if (!portalSessionCookie) return retailIdentityBridgeRequiredResponse(request);
        const adapter = createRetailServerAdapterBundle({ requestId: retailRequestId(request), portalSessionCookie, signal: request.signal });
        const response = retailResultResponse(await adapter.portal.revealKey(keyId), { sensitive: true });
        response.headers.set("pragma", "no-cache");
        return response;
    });
}
