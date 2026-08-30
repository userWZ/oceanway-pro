import { NextResponse } from "next/server";

import { readJsonBodyResult } from "@/lib/auth/request";
import { getCurrentUser } from "@/lib/auth/session";
import { createDeveloperApiKeyForUser, DeveloperApiKeyServiceError, listDeveloperApiKeysForUser } from "@/lib/server/developer-api-key-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
    const user = await getCurrentUser();
    if (!user) return response(401, null, "请先登录", 401);
    try {
        return response(0, await listDeveloperApiKeysForUser(user.id), "OK");
    } catch (error) {
        return errorResponse(error);
    }
}

export async function POST(request: Request) {
    const user = await getCurrentUser();
    if (!user) return response(401, null, "请先登录", 401);
    const body = await readJsonBodyResult<{ name?: unknown; expires_at?: unknown }>(request, 32 * 1024);
    if (!body.ok) return response(422, null, body.message, body.status);
    try {
        return response(0, await createDeveloperApiKeyForUser(user.id, body.data), "OK", 201);
    } catch (error) {
        return errorResponse(error);
    }
}

function errorResponse(error: unknown) {
    if (error instanceof DeveloperApiKeyServiceError) return response(error.status, null, error.message, error.status);
    console.error("developer API Key request failed", error instanceof Error ? error.message : "unknown error");
    return response(500, null, "API Key 服务暂时不可用", 500);
}

function response(code: number, data: unknown, msg: string, status = 200) {
    return NextResponse.json({ code, data, msg }, { status, headers: { "cache-control": "private, no-store" } });
}
