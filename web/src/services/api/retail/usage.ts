"use client";

import { parseRetailUsageDetail, parseRetailUsageReport, type RetailUsageListQuery, type RetailUsageReport, type RetailUsageDetail } from "@/integrations/retail/contracts";

import { requestRetailJson } from "./http";

export function listRetailUsage(query: RetailUsageListQuery = {}, signal?: AbortSignal) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== "") params.set(key, String(value));
    }
    const suffix = params.toString();
    return requestRetailJson(`/api/retail/portal/usage${suffix ? `?${suffix}` : ""}`, { signal }, parseReport);
}

export function getRetailUsageDetail(requestId: string, signal?: AbortSignal) {
    return requestRetailJson(`/api/retail/portal/usage/${encodeURIComponent(requestId)}`, { signal }, parseDetail);
}

function parseReport(payload: unknown): RetailUsageReport {
    return parseRetailUsageReport(payload);
}

function parseDetail(payload: unknown): RetailUsageDetail {
    return parseRetailUsageDetail(payload);
}
