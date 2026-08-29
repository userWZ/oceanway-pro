import { describe, expect, it } from "vitest";

import { hashPassword, isLegacyBcryptHash, verifyPassword, verifyPasswordWithDummy } from "./password";

const LEGACY_BCRYPT_HASH = "$2a$10$N9qo8uLOickgx2ZMRZoMye8fOsiTWZqYtkxvXkKm8BMzjT7t/vIdq";

describe("password hashing", () => {
    it("round-trips the current PBKDF2 format asynchronously", async () => {
        const storedHash = await hashPassword("correct horse battery staple");

        await expect(verifyPassword("correct horse battery staple", storedHash)).resolves.toBe(true);
        await expect(verifyPassword("wrong password", storedHash)).resolves.toBe(false);
    });

    it("rejects malformed or excessive work-factor hashes", async () => {
        await expect(verifyPassword("secret", "not-a-password-hash")).resolves.toBe(false);
        await expect(verifyPassword("secret", "pbkdf2_sha256$1000001$salt$hash")).resolves.toBe(false);
    });

    it("executes the dummy verification path without authenticating an unknown user", async () => {
        await expect(verifyPasswordWithDummy("secret")).resolves.toBe(false);
    });

    it("verifies legacy sub2api bcrypt hashes during migration", async () => {
        expect(isLegacyBcryptHash(LEGACY_BCRYPT_HASH)).toBe(true);
        await expect(verifyPassword("password", LEGACY_BCRYPT_HASH)).resolves.toBe(true);
        await expect(verifyPassword("wrong password", LEGACY_BCRYPT_HASH)).resolves.toBe(false);
    });

    it("rejects malformed legacy hashes before compatibility verification", () => {
        expect(isLegacyBcryptHash("$2a$10$not-a-valid-bcrypt-hash")).toBe(false);
        expect(isLegacyBcryptHash(undefined)).toBe(false);
    });
});
