import type { QueryExecutor } from "./postgres";
import type { DeveloperApiKeyRecord } from "./repository-types";
import { isoValue, optionalIso, optionalNumber, optionalString, stringValue } from "./repository-utils";

export class DeveloperApiKeyRepository {
    constructor(private readonly db: QueryExecutor) {}

    async listForUser(userId: string) {
        const result = await this.db.query("SELECT * FROM developer_api_keys WHERE user_id = $1 AND revoked_at IS NULL ORDER BY created_at DESC, id DESC", [userId]);
        return result.rows.map(mapDeveloperApiKey);
    }

    async getForUser(id: string, userId: string) {
        const result = await this.db.query("SELECT * FROM developer_api_keys WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL", [id, userId]);
        return result.rows[0] ? mapDeveloperApiKey(result.rows[0]) : null;
    }

    async findByHmac(secretHmac: string) {
        const result = await this.db.query("SELECT * FROM developer_api_keys WHERE secret_hmac = $1 AND revoked_at IS NULL", [secretHmac]);
        return result.rows[0] ? mapDeveloperApiKey(result.rows[0]) : null;
    }

    async create(record: DeveloperApiKeyRecord) {
        const result = await this.db.query(
            `INSERT INTO developer_api_keys
                (id, user_id, name, prefix, last_four, secret_hmac, secret_ciphertext, status, expires_at, ip_allowlist, ip_denylist, requests_per_minute, max_concurrency, last_used_at, source, source_id, revoked_at, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb, $12, $13, $14, $15, $16, $17, $18, $19)
             RETURNING *`,
            [
                record.id,
                record.userId,
                record.name,
                record.prefix,
                record.lastFour,
                record.secretHmac,
                record.secretCiphertext,
                record.status,
                record.expiresAt || null,
                JSON.stringify(record.ipAllowlist),
                JSON.stringify(record.ipDenylist),
                record.requestsPerMinute ?? null,
                record.maxConcurrency ?? null,
                record.lastUsedAt || null,
                record.source,
                record.sourceId || null,
                record.revokedAt || null,
                record.createdAt,
                record.updatedAt,
            ],
        );
        return mapDeveloperApiKey(result.rows[0]);
    }

    async revoke(id: string, userId: string, revokedAt: string) {
        const result = await this.db.query("UPDATE developer_api_keys SET status = 'disabled', revoked_at = $3, updated_at = $3 WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL RETURNING *", [id, userId, revokedAt]);
        return result.rows[0] ? mapDeveloperApiKey(result.rows[0]) : null;
    }

    async touchLastUsed(id: string, at: string) {
        await this.db.query("UPDATE developer_api_keys SET last_used_at = $2, updated_at = $2 WHERE id = $1 AND revoked_at IS NULL", [id, at]);
    }
}

function mapDeveloperApiKey(row: Record<string, unknown>): DeveloperApiKeyRecord {
    return {
        id: stringValue(row.id),
        userId: stringValue(row.user_id),
        name: stringValue(row.name),
        prefix: stringValue(row.prefix),
        lastFour: stringValue(row.last_four),
        secretHmac: stringValue(row.secret_hmac),
        secretCiphertext: stringValue(row.secret_ciphertext),
        status: row.status === "disabled" ? "disabled" : "active",
        expiresAt: optionalIso(row.expires_at),
        ipAllowlist: stringList(row.ip_allowlist),
        ipDenylist: stringList(row.ip_denylist),
        requestsPerMinute: optionalNumber(row.requests_per_minute),
        maxConcurrency: optionalNumber(row.max_concurrency),
        lastUsedAt: optionalIso(row.last_used_at),
        source: row.source === "migration" ? "migration" : "native",
        sourceId: optionalString(row.source_id),
        revokedAt: optionalIso(row.revoked_at),
        createdAt: isoValue(row.created_at),
        updatedAt: isoValue(row.updated_at),
    };
}

function stringList(value: unknown) {
    if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string");
    if (typeof value === "string") {
        try {
            const parsed = JSON.parse(value) as unknown;
            return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
        } catch {
            return [];
        }
    }
    return [];
}
