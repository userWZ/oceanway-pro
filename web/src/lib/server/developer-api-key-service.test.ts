import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { authenticateDeveloperApiKey, createDeveloperApiKeyForUser, DeveloperApiKeyServiceError, listDeveloperApiKeysForUser, revealDeveloperApiKeyForUser, revokeDeveloperApiKeyForUser } from "./developer-api-key-service";
import { encryptDeveloperApiKey, hashDeveloperApiKey } from "./developer-api-key-crypto";

let dataDir = "";

describe("developer API Key service", () => {
    beforeEach(async () => {
        dataDir = await mkdtemp(join(tmpdir(), "oceanway-api-keys-"));
        vi.stubEnv("VOZEB_PRO_DATABASE_PROVIDER", "file");
        vi.stubEnv("VOZEB_PRO_DATA_DIR", dataDir);
        vi.stubEnv("OCEANWAY_API_KEY_ENCRYPTION_KEY", "42".repeat(32));
        vi.stubEnv("OCEANWAY_API_KEY_HMAC_PEPPER", "oceanway-pepper-".repeat(4));
    });

    afterEach(async () => {
        vi.unstubAllEnvs();
        await rm(dataDir, { recursive: true, force: true });
    });

    it("creates metadata-only lists, allows explicit reveal and authenticates the owner", async () => {
        const created = await createDeveloperApiKeyForUser("user-one", { name: "本地脚本", expires_at: null });
        const listed = await listDeveloperApiKeysForUser("user-one");
        const stored = await readFile(join(dataDir, "developer-api-keys.json"), "utf8");

        expect(created.secret).toMatch(/^ow_live_/);
        expect(listed).toEqual([{ ...created, secret: undefined }].map(({ secret: _secret, ...item }) => item));
        expect(JSON.stringify(listed)).not.toContain(created.secret);
        expect(stored).not.toContain(created.secret);
        await expect(revealDeveloperApiKeyForUser("user-one", created.id)).resolves.toEqual({ key_id: created.id, secret: created.secret });
        await expect(authenticateDeveloperApiKey(created.secret)).resolves.toEqual({ keyId: created.id, userId: "user-one", ipAllowlist: [], ipDenylist: [], requestsPerMinute: undefined, maxConcurrency: undefined });
    });

    it("isolates owners and makes a revoked Key disappear and stop authenticating", async () => {
        const created = await createDeveloperApiKeyForUser("user-one", { name: "自动化", expires_at: null });

        await expect(revealDeveloperApiKeyForUser("user-two", created.id)).rejects.toMatchObject({ status: 404, code: "key_not_found" });
        await expect(revokeDeveloperApiKeyForUser("user-two", created.id)).rejects.toMatchObject({ status: 404, code: "key_not_found" });
        await revokeDeveloperApiKeyForUser("user-one", created.id);

        await expect(listDeveloperApiKeysForUser("user-one")).resolves.toEqual([]);
        await expect(authenticateDeveloperApiKey(created.secret)).resolves.toBeNull();
        await expect(revealDeveloperApiKeyForUser("user-one", created.id)).rejects.toMatchObject({ status: 404, code: "key_not_found" });
    });

    it("fails closed when Key-specific security configuration is missing", async () => {
        vi.stubEnv("OCEANWAY_API_KEY_HMAC_PEPPER", "");
        await expect(createDeveloperApiKeyForUser("user-one", { name: "测试", expires_at: null })).rejects.toEqual(expect.objectContaining<Partial<DeveloperApiKeyServiceError>>({ status: 503, code: "key_security_unavailable" }));
        await expect(listDeveloperApiKeysForUser("user-one")).resolves.toEqual([]);
    });

    it("accepts a migrated legacy Key by its original value without requiring an ow_ prefix", async () => {
        const secret = "sk-legacy-original-value";
        const now = new Date().toISOString();
        await writeFile(
            join(dataDir, "developer-api-keys.json"),
            JSON.stringify({
                version: 1,
                keys: [
                    {
                        id: "sub2api-key-1",
                        userId: "sub2api-user-1",
                        name: "迁移 Key",
                        prefix: secret.slice(0, 12),
                        lastFour: secret.slice(-4),
                        secretHmac: hashDeveloperApiKey(secret),
                        secretCiphertext: encryptDeveloperApiKey(secret),
                        status: "active",
                        ipAllowlist: [],
                        ipDenylist: [],
                        source: "migration",
                        sourceId: "1",
                        createdAt: now,
                        updatedAt: now,
                    },
                ],
            }),
            "utf8",
        );

        await expect(authenticateDeveloperApiKey(secret)).resolves.toEqual({ keyId: "sub2api-key-1", userId: "sub2api-user-1", ipAllowlist: [], ipDenylist: [], requestsPerMinute: undefined, maxConcurrency: undefined });
        await expect(revealDeveloperApiKeyForUser("sub2api-user-1", "sub2api-key-1")).resolves.toEqual({ key_id: "sub2api-key-1", secret });
    });
});
