import { createHash, randomUUID } from "node:crypto";

import { NextResponse } from "next/server";

import { POST as proxyPost } from "@/app/api/ai/system/[channelId]/[...path]/route";
import type { LogicalModelCapability } from "@/lib/auth/store";
import { getAuthSettings } from "@/lib/auth/store";
import { DEVELOPER_API_KEY_ID_HEADER } from "@/lib/server/developer-api-context";
import { guardDeveloperApiRequest } from "@/lib/server/developer-api-guard";
import { authenticateDeveloperApiKey } from "@/lib/server/developer-api-key-service";
import { listDeveloperModels } from "@/lib/server/developer-model-service";
import { resolveLogicalModel } from "@/lib/server/logical-model-router";
import { maintenanceWorkerHeaders } from "@/lib/server/maintenance-auth";
import { systemAiBillingHeaders, systemAiIdempotencyKey } from "@/lib/server/system-ai-billing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 2400;

type RouteContext = { params: Promise<{ path: string[] }> };
type PreparedBody = { body: BodyInit; contentType?: string; logicalModel: string };

const JSON_BODY_LIMIT = 4 * 1024 * 1024;
const MULTIPART_BODY_LIMIT = 25 * 1024 * 1024;

export async function GET(request: Request, context: RouteContext) {
    return handlePublicApiRequest(request, context, "GET");
}

export async function HEAD(request: Request, context: RouteContext) {
    return handlePublicApiRequest(request, context, "HEAD");
}

export async function POST(request: Request, context: RouteContext) {
    return handlePublicApiRequest(request, context, "POST");
}

export async function DELETE(request: Request, context: RouteContext) {
    return handlePublicApiRequest(request, context, "DELETE");
}

async function handlePublicApiRequest(request: Request, context: RouteContext, method: "GET" | "HEAD" | "POST" | "DELETE") {
    const secret = developerApiSecret(request.headers);
    if (!secret) return apiError(401, "missing_api_key", "请使用 Authorization: Bearer <API_KEY> 提交 API Key", { "www-authenticate": "Bearer" });
    const authentication = await authenticateDeveloperApiKey(secret);
    if (!authentication) return apiError(401, "invalid_api_key", "API Key 无效、已停用或已过期", { "www-authenticate": "Bearer" });

    const guard = await guardDeveloperApiRequest(authentication, request);
    if (!guard.allowed) return apiError(guard.status, guard.status === 403 ? "ip_not_allowed" : "rate_limit_exceeded", guard.message, guard.retryAfter ? { "retry-after": String(guard.retryAfter) } : undefined);

    try {
        const { path } = await context.params;
        if (!safePath(path)) return guard.permit.wrap(apiError(400, "invalid_path", "API 路径无效"));
        if (method === "GET" && path[0]?.toLowerCase() === "models") return guard.permit.wrap(await publicModels(path));
        if (method !== "POST") return guard.permit.wrap(apiError(405, "method_not_allowed", "当前公开 API 仅支持模型查询和生成请求"));

        const prepared = await prepareRequestBody(request);
        if (prepared instanceof Response) return guard.permit.wrap(prepared);
        const settings = await getAuthSettings();
        const capability = requestCapability(path, settings.logicalModels.find((model) => model.enabled && sameModel(model.id, prepared.logicalModel))?.capability);
        if (!capability) return guard.permit.wrap(apiError(404, "unsupported_endpoint", "该公开 API 路径尚未开放"));
        const resolved = resolveLogicalModel(settings, capability, prepared.logicalModel);
        if (!resolved) return guard.permit.wrap(apiError(404, "model_not_found", "模型不存在、未发布或当前不可用"));
        const body = await replaceRequestModel(prepared, resolved.upstreamModel);
        const clientRequestId = publicRequestId(request.headers);
        const businessRequestId = systemAiIdempotencyKey("developer-api", authentication.keyId, clientRequestId || randomUUID());
        let workerHeaders: Record<string, string>;
        try {
            workerHeaders = maintenanceWorkerHeaders(authentication.userId);
        } catch {
            return guard.permit.wrap(apiError(503, "gateway_unavailable", "公开 API 网关尚未完成运行配置"));
        }
        const headers = new Headers({
            ...workerHeaders,
            ...systemAiBillingHeaders(resolved.logicalModelId, businessRequestId, resolved.upstreamModel),
            [DEVELOPER_API_KEY_ID_HEADER]: authentication.keyId,
        });
        if (prepared.contentType) headers.set("content-type", prepared.contentType);
        const accept = request.headers.get("accept");
        if (accept) headers.set("accept", accept);
        const idempotencyKey = request.headers.get("idempotency-key")?.trim().slice(0, 200);
        if (idempotencyKey) headers.set("idempotency-key", idempotencyKey);
        const externalRequestId = request.headers.get("x-client-request-id")?.trim().slice(0, 200);
        if (externalRequestId) headers.set("x-client-request-id", externalRequestId);

        const internalPath = ["v1", ...path];
        const target = new URL(`/api/ai/system/${encodeURIComponent(resolved.channelId)}/${internalPath.map(encodeURIComponent).join("/")}`, request.url);
        target.search = new URL(request.url).search;
        const internalRequest = new Request(target, { method: "POST", headers, body });
        const internalResponse = await proxyPost(internalRequest, { params: Promise.resolve({ channelId: resolved.channelId, path: internalPath }) });
        const response = await publicProxyResponse(internalResponse, resolved.logicalModelId, resolved.upstreamModel);
        // Public API responses may contain user prompts, generated media metadata,
        // or model output. Never allow a shared browser/proxy cache to retain them.
        response.headers.set("cache-control", "no-store");
        response.headers.set("x-oceanway-request-id", clientRequestId || businessRequestId);
        response.headers.set("x-ratelimit-remaining", String(guard.remaining));
        response.headers.delete("x-vozeb-pro-upstream-url");
        return guard.permit.wrap(response);
    } catch (error) {
        guard.permit.release();
        console.error("Developer API gateway request failed", error instanceof Error ? error.message : error);
        return apiError(500, "gateway_error", "公开 API 网关处理请求失败");
    }
}

async function publicModels(path: string[]) {
    const page = await listDeveloperModels({ limit: 200, offset: 0 });
    const models = page.data.map((model) => ({
        id: model.id,
        object: "model",
        created: 0,
        owned_by: "oceanway",
        display_name: model.display_name,
        capabilities: model.capabilities,
        points_per_request: model.points_per_request,
    }));
    if (path.length === 1) return NextResponse.json({ object: "list", data: models }, { headers: { "cache-control": "private, no-store" } });
    if (path.length === 2) {
        const model = models.find((item) => sameModel(item.id, decodeURIComponent(path[1] || "")));
        return model ? NextResponse.json(model, { headers: { "cache-control": "private, no-store" } }) : apiError(404, "model_not_found", "模型不存在、未发布或当前不可用");
    }
    return apiError(404, "unsupported_endpoint", "模型路径不存在");
}

async function prepareRequestBody(request: Request): Promise<PreparedBody | Response> {
    const contentType = request.headers.get("content-type")?.toLowerCase() || "";
    if (contentType.includes("multipart/form-data")) {
        const bytes = await request.arrayBuffer();
        if (bytes.byteLength > MULTIPART_BODY_LIMIT) return apiError(413, "request_too_large", "上传请求超过 25 MiB 限制");
        const form = await new Request(request.url, { method: "POST", headers: { "content-type": request.headers.get("content-type") || "" }, body: bytes }).formData();
        const logicalModel = textFormValue(form.get("model"));
        if (!logicalModel) return apiError(422, "model_required", "请求缺少 model");
        return { body: form, logicalModel };
    }
    if (contentType && !contentType.includes("application/json")) return apiError(415, "unsupported_media_type", "公开 API 仅接受 JSON 或 multipart/form-data");
    const text = await request.text();
    if (Buffer.byteLength(text) > JSON_BODY_LIMIT) return apiError(413, "request_too_large", "JSON 请求超过 4 MiB 限制");
    let payload: Record<string, unknown>;
    try {
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
        payload = parsed as Record<string, unknown>;
    } catch {
        return apiError(400, "invalid_json", "请求正文不是有效 JSON 对象");
    }
    const logicalModel = typeof payload.model === "string" ? payload.model.trim() : "";
    if (!logicalModel) return apiError(422, "model_required", "请求缺少 model");
    return { body: JSON.stringify(payload), contentType: "application/json", logicalModel };
}

async function replaceRequestModel(prepared: PreparedBody, upstreamModel: string): Promise<BodyInit> {
    if (prepared.body instanceof FormData) {
        prepared.body.set("model", upstreamModel);
        return prepared.body;
    }
    const payload = JSON.parse(String(prepared.body)) as Record<string, unknown>;
    payload.model = upstreamModel;
    return JSON.stringify(payload);
}

function requestCapability(path: string[], modelCapability?: LogicalModelCapability): LogicalModelCapability | null {
    const route = `/${path.join("/")}`.toLowerCase();
    if (route === "/chat/completions" || route === "/messages") return "text";
    if (route === "/responses") return modelCapability || "text";
    if (route === "/images/generations" || route === "/images/edits") return "image";
    if (route === "/audio/speech") return "audio";
    if (["/videos", "/video/generations", "/videos/generations", "/videos/videos", "/contents/generations/tasks"].includes(route)) return "video";
    return null;
}

function developerApiSecret(headers: Headers) {
    const authorization = headers.get("authorization")?.trim() || "";
    if (authorization.toLowerCase().startsWith("bearer ")) return authorization.slice(7).trim();
    return headers.get("x-api-key")?.trim() || headers.get("api-key")?.trim() || "";
}

function publicRequestId(headers: Headers) {
    const value = headers.get("idempotency-key")?.trim() || headers.get("x-client-request-id")?.trim() || "";
    return value ? createHash("sha256").update(value.slice(0, 500)).digest("hex") : "";
}

function safePath(path: string[]) {
    return Boolean(path.length) && path.every((segment) => segment && segment !== "." && segment !== ".." && !/[\\/\0]/.test(segment));
}

function sameModel(left: string, right: string) {
    return (
        left
            .trim()
            .replace(/^models\//i, "")
            .toLowerCase() ===
        right
            .trim()
            .replace(/^models\//i, "")
            .toLowerCase()
    );
}

function textFormValue(value: FormDataEntryValue | null) {
    return typeof value === "string" ? value.trim() : "";
}

function apiError(status: number, code: string, message: string, headers?: HeadersInit) {
    return NextResponse.json({ error: { message, type: "oceanway_api_error", code } }, { status, headers: { "cache-control": "no-store", ...Object.fromEntries(new Headers(headers).entries()) } });
}

async function publicProxyResponse(response: Response, logicalModel: string, upstreamModel: string) {
    const contentType = response.headers.get("content-type")?.toLowerCase() || "";
    if (contentType.includes("text/event-stream") && response.body) return rewriteEventStreamModels(response, logicalModel, upstreamModel);
    if (!contentType.includes("application/json")) return response;
    const payload = await response.json().catch(() => null);
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return response;
    const body = payload as Record<string, unknown>;
    if (typeof body.model === "string" && sameModel(body.model, upstreamModel)) body.model = logicalModel;
    if (typeof body.error === "string") body.error = { message: body.error, type: "oceanway_api_error", code: response.status === 409 ? "idempotency_replayed" : "upstream_error" };
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    return NextResponse.json(body, { status: response.status, headers });
}

function rewriteEventStreamModels(response: Response, logicalModel: string, upstreamModel: string) {
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    let buffer = "";
    const rewriteLines = (source: string, flush = false) => {
        buffer += source;
        const lines = buffer.split("\n");
        buffer = flush ? "" : lines.pop() || "";
        if (flush && buffer) lines.push(buffer);
        return lines
            .map((line) => {
                if (!line.startsWith("data:")) return line;
                const data = line.slice(5).trimStart();
                if (!data || data === "[DONE]") return line;
                try {
                    const payload = JSON.parse(data) as Record<string, unknown>;
                    if (typeof payload.model === "string" && sameModel(payload.model, upstreamModel)) payload.model = logicalModel;
                    return `data: ${JSON.stringify(payload)}`;
                } catch {
                    return line;
                }
            })
            .join("\n");
    };
    const body = new ReadableStream<Uint8Array>({
        async pull(controller) {
            try {
                const next = await reader.read();
                if (next.done) {
                    const tail = rewriteLines(decoder.decode(), true);
                    if (tail) controller.enqueue(encoder.encode(tail));
                    controller.close();
                    return;
                }
                const chunk = rewriteLines(decoder.decode(next.value, { stream: true }));
                if (chunk) controller.enqueue(encoder.encode(`${chunk}\n`));
            } catch (error) {
                controller.error(error);
            }
        },
        async cancel(reason) {
            await reader.cancel(reason);
        },
    });
    return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
}
