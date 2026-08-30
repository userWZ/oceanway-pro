import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { DeveloperApiKeyServiceError, revealDeveloperApiKeyForUser } from "@/lib/server/developer-api-key-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_request: Request, { params }: { params: Promise<{ keyId: string }> }) {
    const user = await getCurrentUser();
    if (!user) return json(401, null, "请先登录", 401);
    try {
        return json(0, await revealDeveloperApiKeyForUser(user.id, (await params).keyId), "OK");
    } catch (error) {
        if (error instanceof DeveloperApiKeyServiceError) return json(error.status, null, error.message, error.status);
        console.error("developer API Key reveal failed", error instanceof Error ? error.message : "unknown error");
        return json(500, null, "API Key 服务暂时不可用", 500);
    }
}

function json(code: number, data: unknown, msg: string, status = 200) {
    return NextResponse.json({ code, data, msg }, { status, headers: { "cache-control": "private, no-store", pragma: "no-cache" } });
}
