"use client";

import { parseDeveloperUsageDetail, parseDeveloperUsageReport, type DeveloperUsageListQuery } from "@/integrations/oceanway/developer-contracts";

import { requestDeveloperJson } from "./http";

export function listDeveloperUsage(query: DeveloperUsageListQuery = {}, signal?: AbortSignal) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== "") params.set(key, String(value));
    }
    const suffix = params.toString();
    return requestDeveloperJson(`/api/developer/usage${suffix ? `?${suffix}` : ""}`, { signal }, parseDeveloperUsageReport);
}

export function getDeveloperUsageDetail(requestId: string, signal?: AbortSignal) {
    return requestDeveloperJson(`/api/developer/usage/${encodeURIComponent(requestId)}`, { signal }, parseDeveloperUsageDetail);
}
