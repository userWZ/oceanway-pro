import { describe, expect, it } from "vitest";

import { canonicalize, decryptLegacyKey, encryptLegacyKey, keyFingerprint, mapRow, redactObject, sourceRowHash, targetUserId } from "./sub2api-migration.mjs";

describe("sub2api migration mapping", () => {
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

    it("maps users without exposing unsupported password hashes or converting balances", () => {
        const mapped = mapRow("users", { id: "42", username: "demo", email: "demo@example.com", role: "user", status: "active", balance: "12.34567890", frozen_balance: "0.00000001", total_recharged: "20.00000000", password_hash: "source-secret" });
        expect(mapped.targetId).toBe(targetUserId("42"));
        expect(mapped.balance).toBe("12.34567890");
        expect(mapped.passwordHash).toBeNull();
        expect(mapped.passwordMigrationStatus).toBe("reset-required");
        expect(mapped.metadata.password_hash).toBeUndefined();
    });

    it("accepts the legacy bcrypt format without placing it in redacted metadata", () => {
        const passwordHash = "$2a$10$N9qo8uLOickgx2ZMRZoMye8fOsiTWZqYtkxvXkKm8BMzjT7t/vIdq";
        const mapped = mapRow("users", { id: "43", username: "demo-2", password_hash: passwordHash });
        expect(mapped.passwordHash).toBe(passwordHash);
        expect(mapped.passwordMigrationStatus).toBe("compatible-bcrypt");
        expect(mapped.metadata.password_hash).toBeUndefined();
    });
});
