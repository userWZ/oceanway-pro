import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { DeveloperApiKeyServiceError, revokeDeveloperApiKeyForUser } from "@/lib/server/developer-api-key-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(_request: Request, { params }: { params: Promise<{ keyId: string }> }) {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ code: 401, data: null, msg: "请先登录" }, { status: 401, headers: noStoreHeaders() });
    try {
        await revokeDeveloperApiKeyForUser(user.id, (await params).keyId);
        return new Response(null, { status: 204, headers: noStoreHeaders() });
    } catch (error) {
        if (error instanceof DeveloperApiKeyServiceError) return NextResponse.json({ code: error.status, data: null, msg: error.message }, { status: error.status, headers: noStoreHeaders() });
        console.error("developer API Key revoke failed", error instanceof Error ? error.message : "unknown error");
        return NextResponse.json({ code: 500, data: null, msg: "API Key 服务暂时不可用" }, { status: 500, headers: noStoreHeaders() });
    }
}

function noStoreHeaders() {
    return { "cache-control": "private, no-store" };
}
