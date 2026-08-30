import { randomBytes, randomUUID } from "node:crypto";

import type { DeveloperApiKey, DeveloperCreatedApiKey } from "@/integrations/oceanway/developer-contracts";
import { readJsonDataFile, withJsonDataFileLock, writeJsonDataFile } from "@/lib/server/data-adapter";
import { createPostgresRepositories, ensurePostgresSchema, getDatabaseProvider } from "@/lib/server/database";
import type { DeveloperApiKeyRecord } from "@/lib/server/database/repository-types";
import { decryptDeveloperApiKey, encryptDeveloperApiKey, getDeveloperApiKeyCryptoStatus, hashDeveloperApiKey } from "@/lib/server/developer-api-key-crypto";

const DATA_FILE = "developer-api-keys.json";
const EMPTY_DATABASE: DeveloperApiKeyDatabase = { version: 1, keys: [] };

type DeveloperApiKeyDatabase = { version: 1; keys: DeveloperApiKeyRecord[] };

export class DeveloperApiKeyServiceError extends Error {
    constructor(
        message: string,
        readonly status = 400,
        readonly code = "invalid_request",
    ) {
        super(message);
        this.name = "DeveloperApiKeyServiceError";
    }
}

export async function listDeveloperApiKeysForUser(userIdValue: string): Promise<DeveloperApiKey[]> {
    const userId = requiredText(userIdValue, "用户");
    const records = getDatabaseProvider() === "postgres" ? await listPostgres(userId) : (await readFileDatabase()).keys.filter((item) => item.userId === userId && !item.revokedAt);
    const now = Date.now();
    return records.map((item) => toPublicKey(item, now));
}

export async function createDeveloperApiKeyForUser(userIdValue: string, input: { name?: unknown; expires_at?: unknown }): Promise<DeveloperCreatedApiKey> {
    const userId = requiredText(userIdValue, "用户");
    const name = keyName(input.name);
    const expiresAt = optionalExpiry(input.expires_at);
    requireCryptoReady();
    const secret = `ow_live_${randomBytes(24).toString("base64url")}`;
    const now = new Date().toISOString();
    const record: DeveloperApiKeyRecord = {
        id: randomUUID(),
        userId,
        name,
        prefix: secret.slice(0, 12),
        lastFour: secret.slice(-4),
        secretHmac: hashDeveloperApiKey(secret),
        secretCiphertext: encryptDeveloperApiKey(secret),
        status: "active",
        expiresAt,
        ipAllowlist: [],
        ipDenylist: [],
        source: "native",
        createdAt: now,
        updatedAt: now,
    };
    const stored = getDatabaseProvider() === "postgres" ? await createPostgres(record) : await createFile(record);
    return { ...toPublicKey(stored, Date.now()), secret };
}

export async function revealDeveloperApiKeyForUser(userIdValue: string, keyIdValue: string) {
    const userId = requiredText(userIdValue, "用户");
    const keyId = requiredText(keyIdValue, "Key");
    const record = await findForUser(userId, keyId);
    if (!record) throw new DeveloperApiKeyServiceError("API Key 不存在", 404, "key_not_found");
    if (record.status !== "active" || record.revokedAt) throw new DeveloperApiKeyServiceError("API Key 已失效", 410, "key_inactive");
    if (record.expiresAt && Date.parse(record.expiresAt) <= Date.now()) throw new DeveloperApiKeyServiceError("API Key 已过期", 410, "key_expired");
    requireCryptoReady();
    return { key_id: record.id, secret: decryptDeveloperApiKey(record.secretCiphertext) };
}

export async function revokeDeveloperApiKeyForUser(userIdValue: string, keyIdValue: string) {
    const userId = requiredText(userIdValue, "用户");
    const keyId = requiredText(keyIdValue, "Key");
    const revokedAt = new Date().toISOString();
    const revoked = getDatabaseProvider() === "postgres" ? await revokePostgres(userId, keyId, revokedAt) : await revokeFile(userId, keyId, revokedAt);
    if (!revoked) throw new DeveloperApiKeyServiceError("API Key 不存在", 404, "key_not_found");
}

export async function authenticateDeveloperApiKey(secretValue: string) {
    const secret = requiredText(secretValue, "API Key");
    if (secret.length < 8 || secret.length > 512) return null;
    let digest: string;
    try {
        digest = hashDeveloperApiKey(secret);
    } catch {
        return null;
    }
    const record = getDatabaseProvider() === "postgres" ? await findPostgresByHmac(digest) : (await readFileDatabase()).keys.find((item) => item.secretHmac === digest && !item.revokedAt) || null;
    if (!record || record.status !== "active" || record.revokedAt || (record.expiresAt && Date.parse(record.expiresAt) <= Date.now())) return null;
    const at = new Date().toISOString();
    if (getDatabaseProvider() === "postgres") await touchPostgres(record.id, at);
    else await touchFile(record.id, at);
    return {
        keyId: record.id,
        userId: record.userId,
        ipAllowlist: [...record.ipAllowlist],
        ipDenylist: [...record.ipDenylist],
        requestsPerMinute: record.requestsPerMinute,
        maxConcurrency: record.maxConcurrency,
    };
}

function toPublicKey(record: DeveloperApiKeyRecord, now: number): DeveloperApiKey {
    const expired = Boolean(record.expiresAt && Date.parse(record.expiresAt) <= now);
    const status = record.status === "disabled" ? "disabled" : expired ? "expired" : "active";
    return {
        id: record.id,
        name: record.name,
        prefix: record.prefix,
        last_four: record.lastFour,
        secret_available: status === "active" && Boolean(record.secretCiphertext),
        status,
        expires_at: record.expiresAt || null,
        ip_allowlist: [...record.ipAllowlist],
        ip_denylist: [...record.ipDenylist],
        requests_per_minute: record.requestsPerMinute ?? null,
        max_concurrency: record.maxConcurrency ?? null,
        last_used_at: record.lastUsedAt || null,
        created_at: record.createdAt,
    };
}

async function listPostgres(userId: string) {
    await ensurePostgresSchema();
    return createPostgresRepositories().developerApiKeys.listForUser(userId);
}

async function createPostgres(record: DeveloperApiKeyRecord) {
    await ensurePostgresSchema();
    return createPostgresRepositories().developerApiKeys.create(record);
}

async function findPostgresByHmac(digest: string) {
    await ensurePostgresSchema();
    return createPostgresRepositories().developerApiKeys.findByHmac(digest);
}

async function revokePostgres(userId: string, keyId: string, at: string) {
    await ensurePostgresSchema();
    return createPostgresRepositories().developerApiKeys.revoke(keyId, userId, at);
}

async function touchPostgres(keyId: string, at: string) {
    await ensurePostgresSchema();
    await createPostgresRepositories().developerApiKeys.touchLastUsed(keyId, at);
}

async function findForUser(userId: string, keyId: string) {
    if (getDatabaseProvider() === "postgres") {
        await ensurePostgresSchema();
        return createPostgresRepositories().developerApiKeys.getForUser(keyId, userId);
    }
    return (await readFileDatabase()).keys.find((item) => item.id === keyId && item.userId === userId && !item.revokedAt) || null;
}

async function readFileDatabase() {
    const data = await readJsonDataFile<DeveloperApiKeyDatabase>(DATA_FILE, EMPTY_DATABASE);
    return {
        version: 1 as const,
        keys: Array.isArray(data.keys) ? data.keys.map((item) => ({ ...item, ipAllowlist: Array.isArray(item.ipAllowlist) ? [...item.ipAllowlist] : [], ipDenylist: Array.isArray(item.ipDenylist) ? [...item.ipDenylist] : [] })) : [],
    };
}

function createFile(record: DeveloperApiKeyRecord) {
    return withJsonDataFileLock(DATA_FILE, async () => {
        const database = await readFileDatabase();
        database.keys.push(record);
        await writeJsonDataFile(DATA_FILE, database);
        return record;
    });
}

function revokeFile(userId: string, keyId: string, at: string) {
    return withJsonDataFileLock(DATA_FILE, async () => {
        const database = await readFileDatabase();
        const record = database.keys.find((item) => item.id === keyId && item.userId === userId && !item.revokedAt);
        if (!record) return null;
        record.status = "disabled";
        record.revokedAt = at;
        record.updatedAt = at;
        await writeJsonDataFile(DATA_FILE, database);
        return record;
    });
}

function touchFile(keyId: string, at: string) {
    return withJsonDataFileLock(DATA_FILE, async () => {
        const database = await readFileDatabase();
        const record = database.keys.find((item) => item.id === keyId && !item.revokedAt);
        if (!record) return;
        record.lastUsedAt = at;
        record.updatedAt = at;
        await writeJsonDataFile(DATA_FILE, database);
    });
}

function keyName(value: unknown) {
    const name = typeof value === "string" ? value.trim() : "";
    const length = [...name].length;
    if (!length) throw new DeveloperApiKeyServiceError("请填写 Key 名称", 422, "invalid_name");
    if (length > 80) throw new DeveloperApiKeyServiceError("Key 名称不能超过 80 个字符", 422, "invalid_name");
    if (/[\u0000-\u001f\u007f-\u009f]/u.test(name)) throw new DeveloperApiKeyServiceError("Key 名称包含无效字符", 422, "invalid_name");
    return name;
}

function optionalExpiry(value: unknown) {
    if (value === undefined || value === null || value === "") return undefined;
    if (typeof value !== "string") throw new DeveloperApiKeyServiceError("过期时间无效", 422, "invalid_expiry");
    const timestamp = Date.parse(value);
    if (!Number.isFinite(timestamp) || timestamp <= Date.now()) throw new DeveloperApiKeyServiceError("过期时间必须晚于当前时间", 422, "invalid_expiry");
    return new Date(timestamp).toISOString();
}

function requiredText(value: unknown, label: string) {
    if (typeof value !== "string" || !value.trim()) throw new DeveloperApiKeyServiceError(`${label}无效`, 422, "invalid_request");
    return value.trim();
}

function requireCryptoReady() {
    const status = getDeveloperApiKeyCryptoStatus();
    if (!status.encryptionReady || !status.pepperReady) throw new DeveloperApiKeyServiceError("API Key 安全配置尚未完成，请联系管理员", 503, "key_security_unavailable");
}
