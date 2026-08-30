import { NextResponse } from "next/server";

import { DEVELOPER_MODEL_CAPABILITIES, type DeveloperModelCapability } from "@/integrations/oceanway/developer-contracts";
import { getCurrentUser } from "@/lib/auth/session";
import { listDeveloperModels } from "@/lib/server/developer-model-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
    if (!(await getCurrentUser())) return NextResponse.json({ code: 401, data: null, msg: "请先登录" }, { status: 401 });
    const parsed = parseQuery(request);
    if (!parsed.ok) return NextResponse.json({ code: 422, data: null, msg: parsed.message }, { status: 422 });
    const data = await listDeveloperModels(parsed.value);
    return NextResponse.json({ code: 0, data, msg: "OK" }, { headers: { "cache-control": "private, no-store" } });
}

function parseQuery(request: Request): { ok: true; value: { capability?: DeveloperModelCapability; limit: number; offset: number } } | { ok: false; message: string } {
    const params = new URL(request.url).searchParams;
    const allowed = new Set(["capability", "limit", "offset"]);
    for (const key of new Set(params.keys())) {
        if (!allowed.has(key) || params.getAll(key).length !== 1) return { ok: false, message: "查询参数无效" };
    }
    const capability = params.get("capability")?.trim() || undefined;
    if (capability && !(DEVELOPER_MODEL_CAPABILITIES as readonly string[]).includes(capability)) return { ok: false, message: "模型能力无效" };
    const limit = positiveInteger(params.get("limit"), 24, 200);
    const offset = positiveInteger(params.get("offset"), 0, 10_000, true);
    if (limit === null || offset === null) return { ok: false, message: "分页参数无效" };
    return { ok: true, value: { capability: capability as DeveloperModelCapability | undefined, limit, offset } };
}

function positiveInteger(value: string | null, fallback: number, maximum: number, allowZero = false) {
    if (value === null || value.trim() === "") return fallback;
    if (!/^\d+$/.test(value)) return null;
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed > maximum || parsed < (allowZero ? 0 : 1)) return null;
    return parsed;
}
