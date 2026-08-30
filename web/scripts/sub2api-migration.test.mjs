import { describe, expect, it } from "vitest";
import { PassThrough } from "node:stream";

import {
    canonicalize,
    decryptLegacyKey,
    encryptLegacyKey,
    encryptRuntimeDeveloperKey,
    hashRuntimeDeveloperKey,
    keyFingerprint,
    mapRow,
    parsePlanMap,
    processInput,
    redactObject,
    sourceRowHash,
    targetUserId,
    writeMappedRows,
    writeUser,
} from "./sub2api-migration.mjs";

describe("sub2api migration mapping", () => {
    it("does not lose a short NDJSON pipe while the apply database connection is opening", async () => {
        const input = new PassThrough();
        input.end(`${JSON.stringify({ id: 42, username: "demo", balance: "0" })}\n`);
        const calls = [];
        const client = {
            query: async (sql, values) => {
                calls.push({ sql, values });
                return { rows: [], rowCount: 0 };
            },
            release: () => undefined,
        };
        const pool = {
            connect: async () => {
                await new Promise((resolve) => setTimeout(resolve, 10));
                return client;
            },
            query: async (sql, values) => {
                calls.push({ sql, values });
                return { rows: [], rowCount: 0 };
            },
        };

        const result = await processInput({ table: "users", mode: "apply", batchSize: 500, runId: "pipe-regression", balanceMode: "snapshot-only", planMap: {} }, pool, input);

        expect(result.count).toBe(1);
        expect(calls.some((call) => call.sql.includes("INSERT INTO vozeb_pro_users"))).toBe(true);
        expect(result.classifications).toMatchObject({ "password:reset-required": 1, "frozen-balance:zero": 1 });
    });

    it("makes dry-run validate rows and reports cutover classifications", async () => {
        const input = new PassThrough();
        input.end(`${JSON.stringify({ id: 42, username: "demo", balance: "-0.25", frozen_balance: "0.10", password_hash: "$2a$10$N9qo8uLOickgx2ZMRZoMye8fOsiTWZqYtkxvXkKm8BMzjT7t/vIdq" })}\n`);

        const result = await processInput({ table: "users", mode: "dry-run", batchSize: 500, runId: "dry-run", balanceMode: "snapshot-only", planMap: {} }, null, input);

        expect(result.classifications).toEqual({ "password:compatible-bcrypt": 1, "account:active": 1, "frozen-balance:nonzero": 1, "balance:negative": 1 });
    });

    it("reports every unmapped subscription in dry-run while keeping apply fail-closed", async () => {
        const dryRunInput = new PassThrough();
        dryRunInput.end(`${JSON.stringify({ id: 1, user_id: 42, group_id: 7, status: "active" })}\n${JSON.stringify({ id: 2, user_id: 42, group_id: 9, status: "active" })}\n`);

        const result = await processInput({ table: "subscriptions", mode: "dry-run", batchSize: 500, runId: "subscription-audit", balanceMode: "snapshot-only", planMap: { 7: "creator" } }, null, dryRunInput);

        expect(result.count).toBe(2);
        expect(result.classifications).toMatchObject({ "subscription:mapped": 1, "subscription:unmapped": 1 });

        const applyInput = new PassThrough();
        applyInput.end(`${JSON.stringify({ id: 2, user_id: 42, group_id: 9, status: "active" })}\n`);
        const client = { query: async () => ({ rows: [], rowCount: 0 }), release: () => undefined };
        const pool = { connect: async () => client, query: async () => ({ rows: [], rowCount: 0 }) };
        await expect(processInput({ table: "subscriptions", mode: "apply", batchSize: 500, runId: "subscription-apply", balanceMode: "snapshot-only", planMap: { 7: "creator" } }, pool, applyInput)).rejects.toThrow(/no OceanWay plan mapping/);
    });

    it("rejects malformed numeric source facts instead of silently turning them into zero", async () => {
        const input = new PassThrough();
        input.end(`${JSON.stringify({ id: 1, username: "bad-balance", balance: "not-a-number" })}\n${JSON.stringify({ id: 2, username: "valid", balance: "0.000000000000000001" })}\n`);
        const result = await processInput({ table: "users", mode: "dry-run", batchSize: 500, runId: "numeric-audit", balanceMode: "snapshot-only", planMap: {} }, null, input);

        expect(result.count).toBe(2);
        expect(result.rejected).toEqual([{ sourceId: "1", reason: "source numeric value is invalid" }]);
        expect(result.classifications).toMatchObject({ "password:reset-required": 1, "account:active": 1, "balance:nonnegative": 1 });
    });

    it("canonicalizes object key order without numeric coercion", () => {
        expect(canonicalize({ b: "4018821.82554624", a: 1 })).toBe('{"a":1,"b":"4018821.82554624"}');
        expect(sourceRowHash({ a: 1, b: "4018821.82554624" })).toHaveLength(64);
    });

    it("redacts secrets recursively", () => {
        expect(redactObject({ email: "user@example.com", password_hash: "hidden", nested: { token: "hidden" } })).toEqual({ email: "user@example.com", nested: {} });
    });

    it("encrypts keys and returns only a non-reversible fingerprint", () => {
        const encrypted = encryptLegacyKey("sk-test-secret", "test-encryption-key");
        expect(encrypted.startsWith("vozeb-pro-secret:v1:")).toBe(true);
        expect(encrypted).not.toContain("sk-test-secret");
        expect(decryptLegacyKey(encrypted, "test-encryption-key")).toBe("sk-test-secret");
        expect(keyFingerprint("sk-test-secret", Buffer.alloc(32, 7)).last4).toBe("cret");
    });

    it("builds migrated Key material that is compatible with the OceanWay runtime", async () => {
        const encryptionKey = "42".repeat(32);
        const pepper = "oceanway-migration-pepper-".repeat(2);
        process.env.OCEANWAY_API_KEY_ENCRYPTION_KEY = encryptionKey;
        process.env.OCEANWAY_API_KEY_HMAC_PEPPER = pepper;
        process.env.VOZEB_PRO_ENCRYPTION_KEY = "legacy-snapshot-key";
        const rawKey = "sk-legacy-key-value";
        const mapped = mapRow("api_keys", {
            id: 9,
            user_id: 42,
            key: rawKey,
            name: "旧 Key",
            status: "active",
            quota: "100",
            quota_used: "12.5",
            ip_whitelist: "203.0.113.0/24, 198.51.100.8",
            ip_blacklist: '["203.0.113.9"]',
            rate_limit: 45,
            concurrent_limit: 3,
        });

        const { decryptDeveloperApiKey, hashDeveloperApiKey } = await import("../src/lib/server/developer-api-key-crypto.ts");
        expect(mapped.runtimeId).toBe("sub2api-key-9");
        expect(mapped.runtimeEncryptedKey).toMatch(/^oceanway-api-key:v1:/);
        expect(decryptDeveloperApiKey(mapped.runtimeEncryptedKey)).toBe(rawKey);
        expect(mapped.runtimeHmac).toBe(hashDeveloperApiKey(rawKey));
        expect(mapped.targetUserId).toBe("sub2api-user-42");
        expect(JSON.parse(mapped.ipAllowlist)).toEqual(["203.0.113.0/24", "198.51.100.8"]);
        expect(JSON.parse(mapped.ipDenylist)).toEqual(["203.0.113.9"]);
        expect(mapped).toMatchObject({ requestsPerMinute: 45, maxConcurrency: 3 });
        expect(mapped.metadata.key).toBeUndefined();
    });

    it("rejects weak runtime Key security inputs", () => {
        expect(() => encryptRuntimeDeveloperKey("sk-test", "not-a-key")).toThrow(/32-byte/);
        expect(() => hashRuntimeDeveloperKey("sk-test", "short")).toThrow(/32 bytes/);
    });

    it("writes migrated Key material to both the immutable snapshot and the live OceanWay table", async () => {
        process.env.OCEANWAY_API_KEY_ENCRYPTION_KEY = "42".repeat(32);
        process.env.OCEANWAY_API_KEY_HMAC_PEPPER = "oceanway-migration-pepper-".repeat(2);
        process.env.VOZEB_PRO_ENCRYPTION_KEY = "legacy-snapshot-key";
        const rawKey = "sk-live-after-migration";
        const mapped = mapRow("api_keys", { id: 10, user_id: 42, key: rawKey, name: "迁移 Key", status: "active", quota: "100", quota_used: "12.5", requests_per_minute: 90, max_concurrency: 6 });
        const calls = [];
        await writeMappedRows({ query: async (sql, values) => (calls.push({ sql, values }), { rows: [], rowCount: 0 }) }, "api_keys", [
            { ...mapped, rowHash: sourceRowHash({ id: 10 }), keyHmac: mapped.fingerprint.hmac, keyPrefix: mapped.fingerprint.prefix, keyLast4: mapped.fingerprint.last4, metadata: JSON.stringify(mapped.metadata) },
        ]);

        expect(calls).toHaveLength(2);
        expect(calls[1].sql).toContain("INSERT INTO vozeb_pro_developer_api_keys");
        expect(calls[1].sql).toContain("ON CONFLICT (source, source_id)");
        expect(calls[1].sql).toContain("requests_per_minute = EXCLUDED.requests_per_minute");
        expect(JSON.stringify(calls)).not.toContain(rawKey);
        expect(calls[1].values).toContain("sub2api-key-10");
        expect(calls[1].values).toContain("sub2api-user-42");
        expect(calls[1].values).toContain(90);
        expect(calls[1].values).toContain(6);
    });

    it("maps users without exposing unsupported password hashes or converting balances", () => {
        const mapped = mapRow("users", { id: "42", username: "demo", email: "demo@example.com", role: "user", status: "active", balance: "12.34567890", frozen_balance: "0.00000001", total_recharged: "20.00000000", password_hash: "source-secret" });
        expect(mapped.targetId).toBe(targetUserId("42"));
        expect(mapped.balance).toBe("12.34567890");
        expect(mapped.passwordHash).toBeNull();
        expect(mapped.passwordMigrationStatus).toBe("reset-required");
        expect(mapped.metadata.password_hash).toBeUndefined();
    });

    it("creates one append-only opening entry instead of resetting a migrated user's balance", async () => {
        const mapped = mapRow("users", { id: 42, username: "demo", balance: "12.34", password_hash: "unsupported", created_at: "2026-01-01T00:00:00.000Z" });
        const calls = [];
        const client = { query: async (sql, values) => (calls.push({ sql, values }), { rows: [], rowCount: 0 }) };
        await writeUser(client, mapped, sourceRowHash({ id: 42 }), "source-as-points");

        const opening = calls.find((call) => call.sql.includes("point_records"));
        expect(opening.sql).toContain("ON CONFLICT (id) DO NOTHING");
        expect(opening.sql).toContain("points_balance = inserted.balance_after");
        expect(opening.values).toContain("sub2api-opening-42");
        expect(opening.values).toContain("12.34");
        expect(calls.find((call) => call.sql.includes("INSERT INTO vozeb_pro_users")).sql).not.toContain("points_balance = CASE");
    });

    it("migrates an eight-decimal legacy balance without rounding", async () => {
        const mapped = mapRow("users", { id: 42, username: "demo", balance: "12.34567890" });
        const calls = [];
        const client = { query: async (sql, values) => (calls.push({ sql, values }), { rows: [], rowCount: 0 }) };
        await writeUser(client, mapped, sourceRowHash({ id: 42 }), "source-as-points");

        expect(calls.find((call) => call.sql.includes("point_records")).values).toContain("12.34567890");
    });

    it("fails closed when a repeated apply changes the prior financial snapshot", async () => {
        const mapped = mapRow("users", { id: 42, username: "demo", balance: "13.00", frozen_balance: "0", total_recharged: "20" });
        const client = {
            query: async (sql) => {
                if (sql.includes("SELECT source_balance")) return { rows: [{ source_balance: "12.00", source_frozen_balance: "0", source_total_recharged: "20" }], rowCount: 1 };
                return { rows: [], rowCount: 0 };
            },
        };
        await expect(writeUser(client, mapped, sourceRowHash({ id: 42, balance: "13.00" }), "source-as-points")).rejects.toThrow(/changed financial snapshot/);
    });

    it("keeps Apply in one transaction when a later row is invalid", async () => {
        const input = new PassThrough();
        input.end(`${JSON.stringify({ id: 1, username: "valid", balance: "1" })}\n${JSON.stringify({ id: 2, username: "invalid", balance: "not-a-number" })}\n`);
        const calls = [];
        const client = {
            query: async (sql, values) => {
                calls.push({ sql, values });
                return { rows: [], rowCount: 0 };
            },
            release: () => undefined,
        };
        const pool = { connect: async () => client, query: async () => ({ rows: [], rowCount: 0 }) };
        await expect(processInput({ table: "users", mode: "apply", batchSize: 1, runId: "atomic-apply", balanceMode: "snapshot-only", planMap: {} }, pool, input)).rejects.toThrow(/source numeric value is invalid/);
        expect(calls.some((call) => call.sql === "COMMIT")).toBe(false);
        expect(calls.some((call) => call.sql === "ROLLBACK")).toBe(true);
    });

    it("refuses to truncate a legacy balance beyond eight decimal places", async () => {
        const mapped = mapRow("users", { id: 42, username: "demo", balance: "12.345678901" });
        const client = { query: async () => ({ rows: [], rowCount: 0 }) };
        await expect(writeUser(client, mapped, sourceRowHash({ id: 42 }), "source-as-points")).rejects.toThrow(/exceeds the supported eight decimal places/);
    });

    it("accepts the legacy bcrypt format without placing it in redacted metadata", () => {
        const passwordHash = "$2a$10$N9qo8uLOickgx2ZMRZoMye8fOsiTWZqYtkxvXkKm8BMzjT7t/vIdq";
        const mapped = mapRow("users", { id: "43", username: "demo-2", password_hash: passwordHash });
        expect(mapped.passwordHash).toBe(passwordHash);
        expect(mapped.passwordMigrationStatus).toBe("compatible-bcrypt");
        expect(mapped.metadata.password_hash).toBeUndefined();
    });

    it("requires an explicit legacy Group to OceanWay plan mapping and preserves overlapping subscriptions", async () => {
        const planMap = parsePlanMap('{"7":"creator","9":"pro"}');
        expect(() => mapRow("subscriptions", { id: 1, user_id: 42, group_id: 8 }, { planMap, requirePlanMapping: true })).toThrow(/no OceanWay plan mapping/);
        const first = mapRow("subscriptions", { id: 1, user_id: 42, group_id: 7, status: "active", starts_at: "2026-01-01T00:00:00.000Z", expires_at: "2030-01-01T00:00:00.000Z" }, { planMap, requirePlanMapping: true });
        const second = mapRow("subscriptions", { id: 2, user_id: 42, group_id: 9, status: "active", starts_at: "2026-02-01T00:00:00.000Z", expires_at: "2030-02-01T00:00:00.000Z" }, { planMap, requirePlanMapping: true });
        const calls = [];
        await writeMappedRows(
            { query: async (sql, values) => (calls.push({ sql, values }), { rows: [], rowCount: 0 }) },
            "subscriptions",
            [first, second].map((row) => ({ ...row, rowHash: sourceRowHash({ id: row.sourceId }), metadata: JSON.stringify(row.metadata) })),
        );

        expect(calls).toHaveLength(3);
        expect(calls[1].sql).toContain("INSERT INTO vozeb_pro_user_plan_assignments");
        expect(calls[1].sql).toContain("ON CONFLICT (source, source_id)");
        expect(calls[1].values).toContain("sub2api-subscription-1");
        expect(calls[1].values).toContain("sub2api-subscription-2");
        expect(calls[2].sql).toContain("DISTINCT ON (user_id)");
        expect(calls[2].sql).toContain("ORDER BY user_id, starts_at DESC");
    });

    it("rejects malformed plan maps", () => {
        expect(() => parsePlanMap("[]")).toThrow(/JSON object/);
        expect(() => parsePlanMap('{"group":"pro"}')).toThrow(/invalid plan mapping/);
    });
});
