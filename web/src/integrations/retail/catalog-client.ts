import { randomUUID } from "node:crypto";

import { parseRetailModelPage, type RetailCapability, type RetailModelPage, type RetailModelQuery, type RetailResult } from "./contracts";
import { retailModelsPath } from "./endpoints";
import type { RetailClientRequestOptions } from "./key-client";
import type { RetailRuntimeTransport } from "@/lib/server/retail-runtime-transport";

export interface RetailCatalogClient {
    listModels(query?: RetailModelQuery, options?: RetailClientRequestOptions): Promise<RetailResult<RetailModelPage>>;
}

export function createRetailCatalogClient(transport: RetailRuntimeTransport): RetailCatalogClient {
    return {
        listModels(query = {}, options) {
            if (!validModelQuery(query)) return Promise.resolve(invalidResult(options?.requestId));
            return transport.request({ path: retailModelsPath(query), method: "GET", signal: options?.signal, requestId: options?.requestId }, parseRetailModelPage);
        },
    };
}

function validModelQuery(query: RetailModelQuery) {
    if (!query || typeof query !== "object") return false;
    if (query.capability !== undefined && !isCapability(query.capability)) return false;
    if (query.limit !== undefined && (!Number.isSafeInteger(query.limit) || query.limit < 1 || query.limit > 200)) return false;
    if (query.offset !== undefined && (!Number.isSafeInteger(query.offset) || query.offset < 0 || query.offset > 10_000)) return false;
    return true;
}

function isCapability(value: unknown): value is RetailCapability {
    return ["chat", "responses", "messages", "embeddings", "image_generation", "image_edit", "video_generation", "video_poll", "search"].includes(String(value));
}

function invalidResult<T>(requestId?: string): RetailResult<T> {
    const id = requestId || `ow_${randomUUID()}`;
    return { ok: false, requestId: id, failure: { kind: "invalid_request", code: "invalid_model_query", message: "模型筛选参数无效。", status: 400, requestId: id, retryable: false } };
}
