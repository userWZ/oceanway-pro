"use client";

import { parseRetailModelPage, type RetailCapability, type RetailModelPage } from "@/integrations/retail/contracts";

import { requestRetailJson } from "./http";

export type RetailModelQuery = { capability?: RetailCapability; limit?: number; offset?: number };

export function listRetailModels(query: RetailModelQuery = {}, signal?: AbortSignal) {
    const params = new URLSearchParams();
    if (query.capability) params.set("capability", query.capability);
    if (query.limit !== undefined) params.set("limit", String(query.limit));
    if (query.offset !== undefined) params.set("offset", String(query.offset));
    const suffix = params.toString();
    return requestRetailJson(`/api/retail/portal/models${suffix ? `?${suffix}` : ""}`, { signal }, parseModelPage);
}

function parseModelPage(payload: unknown): RetailModelPage {
    return parseRetailModelPage(payload);
}
