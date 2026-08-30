import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { getDeveloperUsageDetail } from "@/lib/server/developer-usage-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ requestId: string }> }) {
    const user = await getCurrentUser();
    if (!user) return response(401, null, "请先登录", 401);
    const { requestId } = await params;
    try {
        const detail = await getDeveloperUsageDetail(user.id, requestId);
        return detail ? response(0, detail, "OK") : response(404, null, "找不到这条用量记录", 404);
    } catch (error) {
        console.error("developer usage detail request failed", error instanceof Error ? error.message : "unknown error");
        return response(500, null, "用量服务暂时不可用", 500);
    }
}

function response(code: number, data: unknown, msg: string, status = 200) {
    return NextResponse.json({ code, data, msg }, { status, headers: { "cache-control": "private, no-store" } });
}
