import { isIP } from "node:net";

import type { authenticateDeveloperApiKey } from "@/lib/server/developer-api-key-service";
import { checkRateLimit, getClientIp } from "@/lib/server/security";

type Authentication = NonNullable<Awaited<ReturnType<typeof authenticateDeveloperApiKey>>>;
type GuardResult = { allowed: true; permit: DeveloperApiPermit; remaining: number } | { allowed: false; status: 403 | 429; message: string; retryAfter?: number };

type DeveloperApiPermit = {
    release: () => void;
    wrap: (response: Response) => Response;
};

const globalStore = globalThis as typeof globalThis & {
    __oceanwayDeveloperApiGuard?: Map<string, { active: number }>;
};

const counters = (globalStore.__oceanwayDeveloperApiGuard ??= new Map());

export async function guardDeveloperApiRequest(authentication: Authentication, request: Request): Promise<GuardResult> {
    const clientIp = developerClientIp(request);
    if (authentication.ipDenylist.some((rule) => ipMatchesRule(clientIp, rule))) return { allowed: false, status: 403, message: "当前 IP 不允许使用此 API Key" };
    if (authentication.ipAllowlist.length && !authentication.ipAllowlist.some((rule) => ipMatchesRule(clientIp, rule))) return { allowed: false, status: 403, message: "当前 IP 不在此 API Key 的允许范围" };

    const requestLimit = positiveInteger(authentication.requestsPerMinute, 60);
    const rate = await checkRateLimit(`developer-api:key:${authentication.keyId}`, { maxRequests: requestLimit, windowMs: 60_000 });
    if (!rate.allowed) return { allowed: false, status: 429, message: "API Key 请求频率已达到上限", retryAfter: Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000)) };
    const state = counters.get(authentication.keyId) || { active: 0 };
    const concurrencyLimit = positiveInteger(authentication.maxConcurrency, 8);
    if (state.active >= concurrencyLimit) return { allowed: false, status: 429, message: "API Key 并发请求已达到上限", retryAfter: 1 };

    state.active += 1;
    counters.set(authentication.keyId, state);
    let released = false;
    const release = () => {
        if (released) return;
        released = true;
        const latest = counters.get(authentication.keyId);
        if (!latest) return;
        latest.active = Math.max(0, latest.active - 1);
        if (!latest.active) counters.delete(authentication.keyId);
    };
    return {
        allowed: true,
        remaining: rate.remaining,
        permit: {
            release,
            wrap(response) {
                if (!response.body) {
                    release();
                    return response;
                }
                const reader = response.body.getReader();
                const body = new ReadableStream<Uint8Array>({
                    async pull(controller) {
                        try {
                            const next = await reader.read();
                            if (next.done) {
                                release();
                                controller.close();
                            } else controller.enqueue(next.value);
                        } catch (error) {
                            release();
                            controller.error(error);
                        }
                    },
                    async cancel(reason) {
                        release();
                        await reader.cancel(reason);
                    },
                });
                return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
            },
        },
    };
}

export function developerClientIp(request: Request) {
    const value = getClientIp(request);
    return value === "unknown" ? "" : normalizeIp(value);
}

export function ipMatchesRule(ipValue: string, ruleValue: string) {
    const ip = normalizeIp(ipValue);
    const rule = ruleValue.trim();
    if (!ip || !rule) return false;
    const [networkValue, prefixValue] = rule.split("/", 2);
    const network = normalizeIp(networkValue);
    if (!prefixValue) return ip === network;
    if (!/^\d+$/.test(prefixValue) || isIP(ip) !== 4 || isIP(network) !== 4) return false;
    const prefix = Number(prefixValue);
    if (prefix < 0 || prefix > 32) return false;
    const blockSize = 2 ** (32 - prefix);
    return Math.floor(ipv4Integer(ip) / blockSize) === Math.floor(ipv4Integer(network) / blockSize);
}

function normalizeIp(value: string) {
    const normalized = value
        .trim()
        .replace(/^\[|\]$/g, "")
        .replace(/^::ffff:/i, "");
    return isIP(normalized) ? normalized.toLowerCase() : "";
}

function ipv4Integer(value: string) {
    return value.split(".").reduce((total, part) => total * 256 + Number(part), 0);
}

function positiveInteger(value: number | undefined, fallback: number) {
    return Number.isInteger(value) && Number(value) > 0 ? Number(value) : fallback;
}
