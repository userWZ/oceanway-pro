"use client";

import { parseRetailApiKey, parseRetailCreatedApiKey, parseRetailKeySecret, type RetailApiKey, type RetailCreatedApiKey, type RetailKeySecret } from "@/integrations/retail/contracts";

import { requestRetailJson, unwrapData } from "./http";

export type CreateRetailKeyInput = {
    name: string;
    expires_at?: string | null;
    ip_allowlist?: string[];
    ip_denylist?: string[];
    requests_per_minute?: number;
    max_concurrency?: number;
    security_limit_credit_usd?: string;
};

export function listRetailKeys(signal?: AbortSignal) {
    return requestRetailJson("/api/retail/portal/keys", { signal }, parseKeyList);
}

export function createRetailKey(input: CreateRetailKeyInput, signal?: AbortSignal) {
    return requestRetailJson("/api/retail/portal/keys", { method: "POST", body: JSON.stringify(input), signal }, parseCreatedKey);
}

export function revealRetailKey(keyId: string, signal?: AbortSignal) {
    return requestRetailJson(`/api/retail/portal/keys/${encodeURIComponent(keyId)}/secret`, { method: "POST", signal }, parseKeySecret);
}

export async function deleteRetailKey(keyId: string, signal?: AbortSignal) {
    await requestRetailJson(`/api/retail/portal/keys/${encodeURIComponent(keyId)}`, { method: "DELETE", signal }, () => true);
}

function parseKeyList(payload: unknown): RetailApiKey[] {
    const value = unwrapData(payload);
    if (!Array.isArray(value)) throw new Error("invalid keys");
    return value.map(parseRetailApiKey);
}

function parseCreatedKey(payload: unknown): RetailCreatedApiKey {
    return parseRetailCreatedApiKey(payload);
}

function parseKeySecret(payload: unknown): RetailKeySecret {
    return parseRetailKeySecret(payload);
}
