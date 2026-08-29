"use client";

import { parseDeveloperModelPage, type DeveloperModelCapability } from "@/integrations/oceanway/developer-contracts";
import { requestDeveloperJson } from "./http";

export function listDeveloperModels(query: { capability?: DeveloperModelCapability; limit?: number; offset?: number } = {}, signal?: AbortSignal) {
    const params = new URLSearchParams();
    if (query.capability) params.set("capability", query.capability);
    if (query.limit !== undefined) params.set("limit", String(query.limit));
    if (query.offset !== undefined) params.set("offset", String(query.offset));
    const suffix = params.toString();
    return requestDeveloperJson(`/api/developer/models${suffix ? `?${suffix}` : ""}`, { signal }, parseDeveloperModelPage);
}
