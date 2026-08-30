"use client";

import { parseDeveloperApiKeyList, parseDeveloperApiKeySecret, parseDeveloperCreatedApiKey } from "@/integrations/oceanway/developer-contracts";
import { requestDeveloperJson, requestDeveloperVoid } from "./http";

export type CreateDeveloperApiKeyInput = { name: string; expires_at: string | null };

export function listDeveloperApiKeys(signal?: AbortSignal) {
    return requestDeveloperJson("/api/developer/keys", { signal }, parseDeveloperApiKeyList);
}

export function createDeveloperApiKey(input: CreateDeveloperApiKeyInput, signal?: AbortSignal) {
    return requestDeveloperJson("/api/developer/keys", { method: "POST", body: JSON.stringify(input), signal, headers: { "content-type": "application/json" } }, parseDeveloperCreatedApiKey);
}

export function revealDeveloperApiKey(keyId: string, signal?: AbortSignal) {
    return requestDeveloperJson(`/api/developer/keys/${encodeURIComponent(keyId)}/secret`, { method: "POST", signal }, parseDeveloperApiKeySecret);
}

export function deleteDeveloperApiKey(keyId: string, signal?: AbortSignal) {
    return requestDeveloperVoid(`/api/developer/keys/${encodeURIComponent(keyId)}`, { method: "DELETE", signal });
}
