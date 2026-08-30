import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";
import readline from "node:readline";
import { Pool } from "pg";

const TABLES = {
    users: {
        relation: "vozeb_pro_legacy_sub2api_users",
        sourceId: (row) => row.id,
    },
    api_keys: {
        relation: "vozeb_pro_legacy_sub2api_api_keys",
        sourceId: (row) => row.id,
    },
    usage_logs: {
        relation: "vozeb_pro_legacy_sub2api_usage_logs",
        sourceId: (row) => row.id,
    },
    payment_orders: {
        relation: "vozeb_pro_legacy_sub2api_payment_orders",
        sourceId: (row) => row.id,
    },
    subscriptions: {
        relation: "vozeb_pro_legacy_sub2api_subscriptions",
        sourceId: (row) => row.id,
    },
    auth_identities: {
        relation: "vozeb_pro_legacy_sub2api_auth_identities",
        sourceId: (row) => row.id,
    },
};

const DUMMY_PASSWORD_HASH = "pbkdf2_sha256$210000$vozeb-pro-auth-dummy$bd3jzUHWM6ZtuhbdwvPKArj5YbI0kcc5Q3KjexiRKYw";
const LEGACY_BCRYPT_PATTERN = /^\$2[ab]\$(?:0[4-9]|[12]\d|3[01])\$[./A-Za-z0-9]{53}$/;
const SECRET_PREFIX = "vozeb-pro-secret:v1:";
const SECRET_CONTEXT = "sub2api-migration-key-hmac:v1";
const RUNTIME_SECRET_PREFIX = "oceanway-api-key:v1:";
const SENSITIVE_KEY = /(?:password|secret|token|credential|private[_-]?key|api[_-]?key|cookie|authorization|qr|pay[_-]?url)/i;
const TECHNICAL_KEY = /^(?:credentials?|proxy|channel|account)_?data$/i;

export function parseArgs(argv) {
    const args = { mode: "dry-run", table: "", batchSize: 500, runId: "", balanceMode: "snapshot-only", expectedCount: null, expectedFingerprint: "" };
    for (let index = 0; index < argv.length; index += 1) {
        const token = argv[index];
        if (!token.startsWith("--")) throw new Error(`unexpected argument: ${token}`);
        const key = token.slice(2);
        if (["mode", "table", "batch-size", "run-id", "balance-mode", "expected-count", "expected-fingerprint"].includes(key)) {
            const value = argv[index + 1];
            if (!value || value.startsWith("--")) throw new Error(`missing value for --${key}`);
            index += 1;
            if (key === "batch-size") args.batchSize = Number(value);
            else if (key === "run-id") args.runId = value;
            else if (key === "balance-mode") args.balanceMode = value;
            else if (key === "expected-count") args.expectedCount = Number(value);
            else if (key === "expected-fingerprint") args.expectedFingerprint = value;
            else args[key] = value;
        } else if (key === "help") {
            args.help = true;
        } else {
            throw new Error(`unknown argument: --${key}`);
        }
    }
    if (!Number.isInteger(args.batchSize) || args.batchSize < 1 || args.batchSize > 5000) throw new Error("--batch-size must be an integer between 1 and 5000");
    if (!TABLES[args.table]) throw new Error(`--table must be one of ${Object.keys(TABLES).join(", ")}`);
    if (!["dry-run", "apply", "verify"].includes(args.mode)) throw new Error("--mode must be dry-run, apply, or verify");
    if (!["snapshot-only", "source-as-points"].includes(args.balanceMode)) throw new Error("--balance-mode must be snapshot-only or source-as-points");
    if (args.expectedCount !== null && (!Number.isSafeInteger(args.expectedCount) || args.expectedCount < 0)) throw new Error("--expected-count must be a non-negative safe integer");
    if (args.expectedFingerprint && !/^[a-f0-9]{64}$/i.test(args.expectedFingerprint)) throw new Error("--expected-fingerprint must be a SHA-256 hex digest");
    if (args.mode === "verify" && (args.expectedCount === null || !args.expectedFingerprint)) throw new Error("verify requires --expected-count and --expected-fingerprint from the apply result");
    return args;
}

export function parsePlanMap(value = process.env.OCEANWAY_SUB2API_PLAN_MAP_JSON) {
    if (!text(value)?.trim()) return {};
    let parsed;
    try {
        parsed = JSON.parse(String(value));
    } catch {
        throw new Error("OCEANWAY_SUB2API_PLAN_MAP_JSON must be a JSON object mapping legacy group IDs to OceanWay plan IDs");
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("OCEANWAY_SUB2API_PLAN_MAP_JSON must be a JSON object");
    return Object.fromEntries(
        Object.entries(parsed).map(([groupId, planId]) => {
            if (!/^\d+$/.test(groupId) || typeof planId !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/.test(planId)) throw new Error(`invalid plan mapping for legacy group ${groupId}`);
            return [groupId, planId];
        }),
    );
}

export function stableValue(value) {
    if (Array.isArray(value)) return value.map(stableValue);
    if (value && typeof value === "object")
        return Object.fromEntries(
            Object.keys(value)
                .sort()
                .map((key) => [key, stableValue(value[key])]),
        );
    return value;
}

export function canonicalize(value) {
    return JSON.stringify(stableValue(value));
}

export function sourceRowHash(row) {
    return createHash("sha256").update(canonicalize(row)).digest("hex");
}

export function targetUserId(sourceUserId) {
    return `sub2api-user-${String(sourceUserId)}`;
}

export function redactObject(value) {
    if (Array.isArray(value)) return value.map(redactObject);
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(
        Object.entries(value)
            .filter(([key]) => !SENSITIVE_KEY.test(key) && !TECHNICAL_KEY.test(key))
            .map(([key, child]) => [key, redactObject(child)]),
    );
}

function text(value) {
    return value === undefined || value === null ? null : String(value);
}

function integer(value) {
    const result = Number(value);
    return Number.isSafeInteger(result) ? result : null;
}

function numeric(value) {
    const result = text(value)?.trim();
    if (!result) return "0";
    if (!/^-?\d+(?:\.\d+)?$/.test(result)) throw new Error("source numeric value is invalid");
    return result;
}

function optionalPositiveInteger(value) {
    const result = Number(value);
    return Number.isSafeInteger(result) && result > 0 ? result : null;
}

function stringList(value) {
    if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
    const source = text(value)?.trim();
    if (!source) return [];
    try {
        const parsed = JSON.parse(source);
        if (Array.isArray(parsed)) return parsed.map((item) => String(item).trim()).filter(Boolean);
    } catch {
        // Legacy deployments also stored comma/newline separated IP rules.
    }
    return source
        .split(/[\s,;]+/)
        .map((item) => item.trim())
        .filter(Boolean);
}

function timestamp(value) {
    return text(value);
}

function sourceStatus(row) {
    const deleted = row.deleted_at || row.deletedAt;
    const status = String(row.status ?? "active").toLowerCase();
    return deleted || ["0", "false", "disabled", "inactive", "deleted", "revoked", "banned", "blocked"].includes(status) ? "disabled" : "active";
}

function safeUsername(row, sourceId) {
    const candidate = text(row.username)?.trim() || text(row.email)?.split("@")[0]?.trim() || `user-${sourceId}`;
    return candidate.slice(0, 180) || `user-${sourceId}`;
}

function safeEmail(row) {
    const candidate = text(row.email)?.trim();
    return candidate && candidate.length <= 255 ? candidate : null;
}

function hmacKey() {
    const encryptionKey = text(process.env.VOZEB_PRO_ENCRYPTION_KEY);
    if (!encryptionKey) throw new Error("VOZEB_PRO_ENCRYPTION_KEY is required for API key migration");
    return createHash("sha256").update(encryptionKey).update(SECRET_CONTEXT).digest();
}

export function encryptLegacyKey(value, encryptionKey = process.env.VOZEB_PRO_ENCRYPTION_KEY) {
    if (!value || !encryptionKey) throw new Error("an API key and VOZEB_PRO_ENCRYPTION_KEY are required");
    const key = createHash("sha256").update(String(encryptionKey)).digest();
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    const ciphertext = Buffer.concat([cipher.update(String(value), "utf8"), cipher.final()]);
    return `${SECRET_PREFIX}${Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString("base64url")}`;
}

export function decryptLegacyKey(value, encryptionKey = process.env.VOZEB_PRO_ENCRYPTION_KEY) {
    if (!value?.startsWith(SECRET_PREFIX) || !encryptionKey) throw new Error("an encrypted key and VOZEB_PRO_ENCRYPTION_KEY are required");
    const encoded = Buffer.from(value.slice(SECRET_PREFIX.length), "base64url");
    const iv = encoded.subarray(0, 12);
    const authTag = encoded.subarray(12, 28);
    const ciphertext = encoded.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", createHash("sha256").update(String(encryptionKey)).digest(), iv);
    decipher.setAuthTag(authTag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}

export function keyFingerprint(value, key = hmacKey()) {
    const raw = String(value);
    return {
        hmac: createHmac("sha256", key).update(raw).digest("hex"),
        prefix: raw.slice(0, Math.min(8, raw.length)),
        last4: raw.slice(-4),
    };
}

function runtimeEncryptionKey(value = process.env.OCEANWAY_API_KEY_ENCRYPTION_KEY) {
    const raw = text(value)?.trim() || "";
    if (/^[a-f0-9]{64}$/i.test(raw)) return Buffer.from(raw, "hex");
    if (/^[A-Za-z0-9+/]{43}=$/.test(raw)) {
        const decoded = Buffer.from(raw, "base64");
        if (decoded.length === 32) return decoded;
    }
    throw new Error("OCEANWAY_API_KEY_ENCRYPTION_KEY must be a 32-byte hex or base64 key for live API key migration");
}

export function encryptRuntimeDeveloperKey(value, encryptionKey = process.env.OCEANWAY_API_KEY_ENCRYPTION_KEY) {
    const key = Buffer.isBuffer(encryptionKey) ? encryptionKey : runtimeEncryptionKey(encryptionKey);
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    const encrypted = Buffer.concat([cipher.update(String(value), "utf8"), cipher.final()]);
    return `${RUNTIME_SECRET_PREFIX}${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function hashRuntimeDeveloperKey(value, pepper = process.env.OCEANWAY_API_KEY_HMAC_PEPPER) {
    const normalizedPepper = text(pepper)?.trim() || "";
    if (Buffer.byteLength(normalizedPepper, "utf8") < 32) throw new Error("OCEANWAY_API_KEY_HMAC_PEPPER must contain at least 32 bytes for live API key migration");
    return createHmac("sha256", normalizedPepper).update(String(value), "utf8").digest("hex");
}

function metadataFor(table, row) {
    const safe = redactObject(row);
    if (table === "users") {
        delete safe.password_hash;
        delete safe.password;
    }
    return safe;
}

function mapUserRow(row) {
    const sourceId = integer(row.id);
    if (sourceId === null) throw new Error("users row has an invalid id");
    return {
        sourceId,
        targetId: targetUserId(sourceId),
        username: safeUsername(row, sourceId),
        email: safeEmail(row),
        displayName: (text(row.display_name) || text(row.username) || `用户 ${sourceId}`).slice(0, 240),
        status: sourceStatus(row),
        sourceRole: text(row.role) || "user",
        passwordHash: LEGACY_BCRYPT_PATTERN.test(text(row.password_hash) || "") ? text(row.password_hash) : null,
        passwordMigrationStatus: LEGACY_BCRYPT_PATTERN.test(text(row.password_hash) || "") ? "compatible-bcrypt" : "reset-required",
        balance: numeric(row.balance),
        frozenBalance: numeric(row.frozen_balance),
        totalRecharged: numeric(row.total_recharged),
        createdAt: timestamp(row.created_at) || new Date().toISOString(),
        updatedAt: timestamp(row.updated_at) || timestamp(row.created_at) || new Date().toISOString(),
        metadata: metadataFor("users", row),
    };
}

function mapApiKeyRow(row) {
    const sourceId = integer(row.id);
    const sourceUserId = integer(row.user_id);
    if (sourceId === null || sourceUserId === null) throw new Error("api_keys row has an invalid id or user_id");
    const rawKey = text(row.key);
    if (!rawKey) throw new Error(`api_keys row ${sourceId} has no key; classify it before apply`);
    return {
        sourceId,
        sourceUserId,
        targetUserId: targetUserId(sourceUserId),
        encryptedKey: encryptLegacyKey(rawKey),
        runtimeEncryptedKey: encryptRuntimeDeveloperKey(rawKey),
        runtimeHmac: hashRuntimeDeveloperKey(rawKey),
        runtimeId: `sub2api-key-${sourceId}`,
        fingerprint: keyFingerprint(rawKey),
        name: (text(row.name) || `迁移 Key ${sourceId}`).slice(0, 80),
        status: text(row.status) || "active",
        runtimeStatus: sourceStatus(row),
        expiresAt: timestamp(row.expires_at),
        quota: numeric(row.quota),
        quotaUsed: numeric(row.quota_used),
        ipAllowlist: JSON.stringify(stringList(row.ip_allowlist ?? row.ip_whitelist ?? row.allowed_ips)),
        ipDenylist: JSON.stringify(stringList(row.ip_denylist ?? row.ip_blacklist ?? row.denied_ips)),
        requestsPerMinute: optionalPositiveInteger(row.requests_per_minute ?? row.rate_limit ?? row.rpm_limit),
        maxConcurrency: optionalPositiveInteger(row.max_concurrency ?? row.concurrency_limit ?? row.concurrent_limit),
        createdAt: timestamp(row.created_at) || new Date().toISOString(),
        updatedAt: timestamp(row.updated_at) || timestamp(row.created_at) || new Date().toISOString(),
        metadata: metadataFor("api_keys", { ...row, key: undefined }),
    };
}

function mapUsageRow(row) {
    const sourceId = integer(row.id);
    const sourceUserId = integer(row.user_id);
    if (sourceId === null || sourceUserId === null) throw new Error("usage_logs row has an invalid id or user_id");
    return {
        sourceId,
        sourceUserId,
        targetUserId: targetUserId(sourceUserId),
        sourceApiKeyId: integer(row.api_key_id),
        requestId: text(row.request_id),
        model: text(row.model),
        inputTokens: integer(row.input_tokens) ?? 0,
        outputTokens: integer(row.output_tokens) ?? 0,
        cacheCreationTokens: integer(row.cache_creation_tokens) ?? 0,
        cacheReadTokens: integer(row.cache_read_tokens) ?? 0,
        totalCost: numeric(row.total_cost),
        actualCost: numeric(row.actual_cost),
        billingType: integer(row.billing_type),
        createdAt: timestamp(row.created_at) || new Date(0).toISOString(),
        metadata: metadataFor("usage_logs", row),
    };
}

function mapPaymentRow(row) {
    const sourceId = integer(row.id);
    const sourceUserId = integer(row.user_id);
    if (sourceId === null || sourceUserId === null) throw new Error("payment_orders row has an invalid id or user_id");
    return {
        sourceId,
        sourceUserId,
        targetUserId: targetUserId(sourceUserId),
        orderNo: text(row.out_trade_no) || text(row.order_no),
        status: text(row.status),
        orderType: text(row.order_type),
        amount: numeric(row.amount),
        payAmount: numeric(row.pay_amount),
        refundAmount: numeric(row.refund_amount),
        createdAt: timestamp(row.created_at),
        paidAt: timestamp(row.paid_at),
        completedAt: timestamp(row.completed_at),
        metadata: metadataFor("payment_orders", row),
    };
}

function mapSubscriptionRow(row, options = {}) {
    const sourceId = integer(row.id);
    const sourceUserId = integer(row.user_id);
    if (sourceId === null || sourceUserId === null) throw new Error("user_subscriptions row has an invalid id or user_id");
    const legacyGroupId = integer(row.group_id);
    const planId = legacyGroupId === null ? null : options.planMap?.[String(legacyGroupId)] || null;
    if (options.requirePlanMapping && !planId) throw new Error(`subscription row ${sourceId} legacy group ${legacyGroupId ?? "missing"} has no OceanWay plan mapping`);
    const startsAt = timestamp(row.starts_at) || timestamp(row.created_at) || new Date(0).toISOString();
    const expiresAt = timestamp(row.expires_at);
    const sourceState = String(row.status ?? "active").toLowerCase();
    const assignmentStatus = ["canceled", "cancelled", "disabled", "revoked", "deleted"].includes(sourceState) ? "canceled" : expiresAt && Date.parse(expiresAt) <= Date.now() ? "expired" : "active";
    return {
        sourceId,
        sourceUserId,
        targetUserId: targetUserId(sourceUserId),
        legacyGroupId,
        planId,
        assignmentId: `sub2api-subscription-${sourceId}`,
        assignmentSourceId: `sub2api-subscription-${sourceId}`,
        assignmentStatus,
        startsAt,
        expiresAt,
        status: text(row.status),
        dailyUsageUsd: numeric(row.daily_usage_usd),
        weeklyUsageUsd: numeric(row.weekly_usage_usd),
        monthlyUsageUsd: numeric(row.monthly_usage_usd),
        metadata: metadataFor("subscriptions", row),
        assignmentMetadata: JSON.stringify({ legacyGroupId, sourceStatus: text(row.status), dailyUsageUsd: numeric(row.daily_usage_usd), weeklyUsageUsd: numeric(row.weekly_usage_usd), monthlyUsageUsd: numeric(row.monthly_usage_usd) }),
    };
}

function mapAuthIdentityRow(row) {
    const sourceId = integer(row.id);
    const sourceUserId = integer(row.user_id);
    if (sourceId === null || sourceUserId === null) throw new Error("auth_identities row has an invalid id or user_id");
    return {
        sourceId,
        sourceUserId,
        targetUserId: targetUserId(sourceUserId),
        providerType: text(row.provider_type),
        providerKey: text(row.provider_key),
        subject: text(row.subject),
        verifiedAt: timestamp(row.verified_at),
        issuer: text(row.issuer),
        metadata: metadataFor("auth_identities", row),
    };
}

export function mapRow(table, row, options = {}) {
    if (table === "users") return mapUserRow(row);
    if (table === "api_keys") return mapApiKeyRow(row);
    if (table === "usage_logs") return mapUsageRow(row);
    if (table === "payment_orders") return mapPaymentRow(row);
    if (table === "subscriptions") return mapSubscriptionRow(row, options);
    if (table === "auth_identities") return mapAuthIdentityRow(row);
    throw new Error(`unsupported table: ${table}`);
}

function updateFingerprint(hash, sourceId, rowHash) {
    hash.update(`${sourceId}\t${rowHash}\n`);
}

async function ensureSchema(pool) {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS vozeb_pro_legacy_sub2api_migration_runs (
            run_id text NOT NULL,
            table_name text NOT NULL,
            mode text NOT NULL,
            balance_mode text NOT NULL,
            source_row_count bigint NOT NULL DEFAULT 0,
            source_payload_sha256 text NOT NULL DEFAULT '',
            target_fingerprint_sha256 text NOT NULL DEFAULT '',
            status text NOT NULL,
            started_at timestamptz NOT NULL DEFAULT now(),
            finished_at timestamptz,
            PRIMARY KEY (run_id, table_name)
        );
        CREATE TABLE IF NOT EXISTS vozeb_pro_legacy_sub2api_users (
            source_id bigint PRIMARY KEY,
            target_user_id text NOT NULL UNIQUE,
            source_payload_sha256 text NOT NULL,
            source_username text NOT NULL,
            source_email text,
            source_role text NOT NULL,
            source_status text NOT NULL,
            source_balance numeric NOT NULL,
            source_frozen_balance numeric NOT NULL,
            source_total_recharged numeric NOT NULL,
            source_created_at timestamptz,
            source_updated_at timestamptz,
            password_migration_status text NOT NULL DEFAULT 'reset-required',
            wallet_migration_status text NOT NULL DEFAULT 'snapshot-only',
            metadata jsonb NOT NULL DEFAULT '{}'::jsonb
        );
        CREATE TABLE IF NOT EXISTS vozeb_pro_legacy_sub2api_api_keys (
            source_id bigint PRIMARY KEY,
            source_user_id bigint NOT NULL,
            target_user_id text NOT NULL,
            source_payload_sha256 text NOT NULL,
            key_ciphertext text NOT NULL,
            key_hmac text NOT NULL,
            key_prefix text NOT NULL,
            key_last4 text NOT NULL,
            name text NOT NULL,
            source_status text,
            source_expires_at timestamptz,
            source_quota numeric NOT NULL,
            source_quota_used numeric NOT NULL,
            metadata jsonb NOT NULL DEFAULT '{}'::jsonb
        );
        CREATE INDEX IF NOT EXISTS vozeb_pro_legacy_sub2api_api_keys_user_idx ON vozeb_pro_legacy_sub2api_api_keys (source_user_id);
        CREATE TABLE IF NOT EXISTS vozeb_pro_legacy_sub2api_usage_logs (
            source_id bigint PRIMARY KEY,
            source_user_id bigint NOT NULL,
            target_user_id text NOT NULL,
            source_api_key_id bigint,
            source_payload_sha256 text NOT NULL,
            request_id text,
            model text,
            input_tokens bigint NOT NULL DEFAULT 0,
            output_tokens bigint NOT NULL DEFAULT 0,
            cache_creation_tokens bigint NOT NULL DEFAULT 0,
            cache_read_tokens bigint NOT NULL DEFAULT 0,
            total_cost numeric NOT NULL,
            actual_cost numeric NOT NULL,
            billing_type smallint,
            source_created_at timestamptz NOT NULL,
            metadata jsonb NOT NULL DEFAULT '{}'::jsonb
        );
        CREATE INDEX IF NOT EXISTS vozeb_pro_legacy_sub2api_usage_logs_user_date_idx ON vozeb_pro_legacy_sub2api_usage_logs (source_user_id, source_created_at);
        CREATE TABLE IF NOT EXISTS vozeb_pro_legacy_sub2api_payment_orders (
            source_id bigint PRIMARY KEY,
            source_user_id bigint NOT NULL,
            target_user_id text NOT NULL,
            source_payload_sha256 text NOT NULL,
            source_order_no text,
            source_status text,
            source_order_type text,
            source_amount numeric NOT NULL,
            source_pay_amount numeric NOT NULL,
            source_refund_amount numeric NOT NULL,
            source_created_at timestamptz,
            source_paid_at timestamptz,
            source_completed_at timestamptz,
            metadata jsonb NOT NULL DEFAULT '{}'::jsonb
        );
        CREATE INDEX IF NOT EXISTS vozeb_pro_legacy_sub2api_payment_orders_user_idx ON vozeb_pro_legacy_sub2api_payment_orders (source_user_id, source_created_at);
        CREATE TABLE IF NOT EXISTS vozeb_pro_legacy_sub2api_subscriptions (
            source_id bigint PRIMARY KEY,
            source_user_id bigint NOT NULL,
            target_user_id text NOT NULL,
            source_payload_sha256 text NOT NULL,
            legacy_group_id bigint,
            starts_at timestamptz,
            expires_at timestamptz,
            source_status text,
            daily_usage_usd numeric NOT NULL,
            weekly_usage_usd numeric NOT NULL,
            monthly_usage_usd numeric NOT NULL,
            metadata jsonb NOT NULL DEFAULT '{}'::jsonb
        );
        CREATE INDEX IF NOT EXISTS vozeb_pro_legacy_sub2api_subscriptions_user_idx ON vozeb_pro_legacy_sub2api_subscriptions (source_user_id, starts_at);
        CREATE TABLE IF NOT EXISTS vozeb_pro_legacy_sub2api_auth_identities (
            source_id bigint PRIMARY KEY,
            source_user_id bigint NOT NULL,
            target_user_id text NOT NULL,
            source_payload_sha256 text NOT NULL,
            provider_type text,
            provider_key text,
            subject text,
            verified_at timestamptz,
            issuer text,
            metadata jsonb NOT NULL DEFAULT '{}'::jsonb
        );
        ALTER TABLE vozeb_pro_legacy_sub2api_users ALTER COLUMN source_balance TYPE numeric USING source_balance::numeric;
        ALTER TABLE vozeb_pro_legacy_sub2api_users ALTER COLUMN source_frozen_balance TYPE numeric USING source_frozen_balance::numeric;
        ALTER TABLE vozeb_pro_legacy_sub2api_users ALTER COLUMN source_total_recharged TYPE numeric USING source_total_recharged::numeric;
        ALTER TABLE vozeb_pro_legacy_sub2api_api_keys ALTER COLUMN source_quota TYPE numeric USING source_quota::numeric;
        ALTER TABLE vozeb_pro_legacy_sub2api_api_keys ALTER COLUMN source_quota_used TYPE numeric USING source_quota_used::numeric;
        ALTER TABLE vozeb_pro_legacy_sub2api_usage_logs ALTER COLUMN total_cost TYPE numeric USING total_cost::numeric;
        ALTER TABLE vozeb_pro_legacy_sub2api_usage_logs ALTER COLUMN actual_cost TYPE numeric USING actual_cost::numeric;
        ALTER TABLE vozeb_pro_legacy_sub2api_payment_orders ALTER COLUMN source_amount TYPE numeric USING source_amount::numeric;
        ALTER TABLE vozeb_pro_legacy_sub2api_payment_orders ALTER COLUMN source_pay_amount TYPE numeric USING source_pay_amount::numeric;
        ALTER TABLE vozeb_pro_legacy_sub2api_payment_orders ALTER COLUMN source_refund_amount TYPE numeric USING source_refund_amount::numeric;
        ALTER TABLE vozeb_pro_legacy_sub2api_subscriptions ALTER COLUMN daily_usage_usd TYPE numeric USING daily_usage_usd::numeric;
        ALTER TABLE vozeb_pro_legacy_sub2api_subscriptions ALTER COLUMN weekly_usage_usd TYPE numeric USING weekly_usage_usd::numeric;
        ALTER TABLE vozeb_pro_legacy_sub2api_subscriptions ALTER COLUMN monthly_usage_usd TYPE numeric USING monthly_usage_usd::numeric;
    `);
}

async function uniqueIdentity(client, row) {
    let username = row.username;
    const usernameConflict = await client.query("SELECT id FROM vozeb_pro_users WHERE lower(username) = lower($1) AND id <> $2 LIMIT 1", [username, row.targetId]);
    if (usernameConflict.rowCount) username = `${row.username.slice(0, 150)}-migrated-${row.sourceId}`;
    let email = row.email;
    if (email) {
        const emailConflict = await client.query("SELECT id FROM vozeb_pro_users WHERE lower(email) = lower($1) AND id <> $2 LIMIT 1", [email, row.targetId]);
        if (emailConflict.rowCount) email = null;
    }
    return { username, email };
}

export async function writeUser(client, row, rowHash, balanceMode) {
    const priorSnapshot = await client.query(
        `SELECT source_balance::text, source_frozen_balance::text, source_total_recharged::text
         FROM vozeb_pro_legacy_sub2api_users
         WHERE source_id = $1`,
        [row.sourceId],
    );
    const prior = priorSnapshot.rows?.[0];
    if (prior && (!sameDecimal(prior.source_balance, row.balance) || !sameDecimal(prior.source_frozen_balance, row.frozenBalance) || !sameDecimal(prior.source_total_recharged, row.totalRecharged))) {
        throw new Error(`users row ${row.sourceId} changed financial snapshot; export a new frozen batch before re-apply`);
    }
    const identity = await uniqueIdentity(client, row);
    await client.query(
        `INSERT INTO vozeb_pro_users (id, username, email, display_name, role, status, plan_id, points_balance, password_hash, created_at, updated_at)
         VALUES ($1, $2, $3, $4, 'user', $5, 'free', 0, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE SET username = EXCLUDED.username, email = EXCLUDED.email, display_name = EXCLUDED.display_name, status = EXCLUDED.status, password_hash = CASE WHEN vozeb_pro_users.password_hash = $9 THEN EXCLUDED.password_hash ELSE vozeb_pro_users.password_hash END, updated_at = EXCLUDED.updated_at`,
        [row.targetId, identity.username, identity.email, row.displayName, row.status, row.passwordHash || DUMMY_PASSWORD_HASH, row.createdAt, row.updatedAt, DUMMY_PASSWORD_HASH],
    );
    if (balanceMode === "source-as-points") {
        if (!/^-?\d+(?:\.\d{1,8})?$/.test(row.balance)) throw new Error(`users row ${row.sourceId} balance exceeds the supported eight decimal places`);
        await client.query(
            `WITH current_wallet AS (
                 SELECT points_balance FROM vozeb_pro_users WHERE id = $1 FOR UPDATE
             ), inserted AS (
                 INSERT INTO vozeb_pro_point_records
                    (id, user_id, type, amount, balance_after, permanent_amount, daily_amount, permanent_balance_after, daily_balance_after, description, idempotency_key, created_at)
                 SELECT $2, $1, 'credit', $3::numeric, current_wallet.points_balance + $3::numeric, $3::numeric, 0, current_wallet.points_balance + $3::numeric, 0,
                        '旧站余额迁移 opening', $4, $5::timestamptz
                 FROM current_wallet
                 ON CONFLICT (id) DO NOTHING
                 RETURNING balance_after
             )
             UPDATE vozeb_pro_users
             SET points_balance = inserted.balance_after, updated_at = GREATEST(vozeb_pro_users.updated_at, $5::timestamptz)
             FROM inserted
             WHERE vozeb_pro_users.id = $1`,
            [row.targetId, `sub2api-opening-${row.sourceId}`, row.balance, `migration:sub2api:user:${row.sourceId}:opening`, row.updatedAt],
        );
    }
    await client.query(
        `INSERT INTO vozeb_pro_legacy_sub2api_users (source_id, target_user_id, source_payload_sha256, source_username, source_email, source_role, source_status, source_balance, source_frozen_balance, source_total_recharged, source_created_at, source_updated_at, password_migration_status, wallet_migration_status, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::numeric, $9::numeric, $10::numeric, $11, $12, $13, $14, $15::jsonb)
         ON CONFLICT (source_id) DO UPDATE SET target_user_id = EXCLUDED.target_user_id, source_payload_sha256 = EXCLUDED.source_payload_sha256, source_username = EXCLUDED.source_username, source_email = EXCLUDED.source_email, source_role = EXCLUDED.source_role, source_status = EXCLUDED.source_status, source_balance = EXCLUDED.source_balance, source_frozen_balance = EXCLUDED.source_frozen_balance, source_total_recharged = EXCLUDED.source_total_recharged, source_created_at = EXCLUDED.source_created_at, source_updated_at = EXCLUDED.source_updated_at, password_migration_status = EXCLUDED.password_migration_status, wallet_migration_status = EXCLUDED.wallet_migration_status, metadata = EXCLUDED.metadata`,
        [row.sourceId, row.targetId, rowHash, row.username, row.email, row.sourceRole, row.status, row.balance, row.frozenBalance, row.totalRecharged, row.createdAt, row.updatedAt, row.passwordMigrationStatus, balanceMode, JSON.stringify(row.metadata)],
    );
}

function sameDecimal(left, right) {
    const normalize = (value) => {
        const source = String(value ?? "0").trim();
        const match = source.match(/^(-?)(\d+)(?:\.(\d+))?$/);
        if (!match) return source;
        const sign = match[1] === "-" && /[1-9]/.test(`${match[2]}${match[3] || ""}`) ? "-" : "";
        const integer = match[2].replace(/^0+(?=\d)/, "");
        const fraction = (match[3] || "").replace(/0+$/, "");
        return `${sign}${integer}${fraction ? `.${fraction}` : ""}`;
    };
    return normalize(left) === normalize(right);
}

function buildValues(rows, fields) {
    const values = [];
    const placeholders = rows.map(
        (row) =>
            `(${fields
                .map((field) => {
                    if (field.literal) return field.literal;
                    values.push(row[field.name]);
                    return `$${values.length}${field.cast ? `::${field.cast}` : ""}`;
                })
                .join(", ")})`,
    );
    return { values, placeholders: placeholders.join(", ") };
}

export async function writeMappedRows(client, table, rows) {
    if (!rows.length) return;
    if (table === "api_keys") {
        const built = buildValues(rows, [
            { name: "sourceId" },
            { name: "sourceUserId" },
            { name: "targetUserId" },
            { name: "rowHash" },
            { name: "encryptedKey" },
            { name: "keyHmac" },
            { name: "keyPrefix" },
            { name: "keyLast4" },
            { name: "name" },
            { name: "status" },
            { name: "expiresAt" },
            { name: "quota", cast: "numeric" },
            { name: "quotaUsed", cast: "numeric" },
            { name: "metadata", cast: "jsonb" },
        ]);
        await client.query(
            `INSERT INTO vozeb_pro_legacy_sub2api_api_keys (source_id, source_user_id, target_user_id, source_payload_sha256, key_ciphertext, key_hmac, key_prefix, key_last4, name, source_status, source_expires_at, source_quota, source_quota_used, metadata)
             VALUES ${built.placeholders}
             ON CONFLICT (source_id) DO UPDATE SET source_payload_sha256 = EXCLUDED.source_payload_sha256, key_ciphertext = EXCLUDED.key_ciphertext, key_hmac = EXCLUDED.key_hmac, key_prefix = EXCLUDED.key_prefix, key_last4 = EXCLUDED.key_last4, name = EXCLUDED.name, source_status = EXCLUDED.source_status, source_expires_at = EXCLUDED.source_expires_at, source_quota = EXCLUDED.source_quota, source_quota_used = EXCLUDED.source_quota_used, metadata = EXCLUDED.metadata`,
            built.values,
        );
        const live = buildValues(rows, [
            { name: "runtimeId" },
            { name: "targetUserId" },
            { name: "name" },
            { name: "keyPrefix" },
            { name: "keyLast4" },
            { name: "runtimeHmac" },
            { name: "runtimeEncryptedKey" },
            { name: "runtimeStatus" },
            { name: "expiresAt" },
            { name: "ipAllowlist", cast: "jsonb" },
            { name: "ipDenylist", cast: "jsonb" },
            { name: "requestsPerMinute" },
            { name: "maxConcurrency" },
            { literal: "'migration'" },
            { name: "sourceId" },
            { name: "createdAt" },
            { name: "updatedAt" },
        ]);
        await client.query(
            `INSERT INTO vozeb_pro_developer_api_keys
                (id, user_id, name, prefix, last_four, secret_hmac, secret_ciphertext, status, expires_at, ip_allowlist, ip_denylist, requests_per_minute, max_concurrency, source, source_id, created_at, updated_at)
             VALUES ${live.placeholders}
             ON CONFLICT (source, source_id) WHERE source_id IS NOT NULL AND source_id <> '' DO UPDATE SET
                user_id = EXCLUDED.user_id,
                name = EXCLUDED.name,
                prefix = EXCLUDED.prefix,
                last_four = EXCLUDED.last_four,
                secret_hmac = EXCLUDED.secret_hmac,
                secret_ciphertext = EXCLUDED.secret_ciphertext,
                status = EXCLUDED.status,
                expires_at = EXCLUDED.expires_at,
                ip_allowlist = EXCLUDED.ip_allowlist,
                ip_denylist = EXCLUDED.ip_denylist,
                requests_per_minute = EXCLUDED.requests_per_minute,
                max_concurrency = EXCLUDED.max_concurrency,
                updated_at = EXCLUDED.updated_at`,
            live.values,
        );
        return;
    }
    if (table === "usage_logs") {
        const built = buildValues(rows, [
            { name: "sourceId" },
            { name: "sourceUserId" },
            { name: "targetUserId" },
            { name: "sourceApiKeyId" },
            { name: "rowHash" },
            { name: "requestId" },
            { name: "model" },
            { name: "inputTokens" },
            { name: "outputTokens" },
            { name: "cacheCreationTokens" },
            { name: "cacheReadTokens" },
            { name: "totalCost", cast: "numeric" },
            { name: "actualCost", cast: "numeric" },
            { name: "billingType" },
            { name: "createdAt" },
            { name: "metadata", cast: "jsonb" },
        ]);
        await client.query(
            `INSERT INTO vozeb_pro_legacy_sub2api_usage_logs (source_id, source_user_id, target_user_id, source_api_key_id, source_payload_sha256, request_id, model, input_tokens, output_tokens, cache_creation_tokens, cache_read_tokens, total_cost, actual_cost, billing_type, source_created_at, metadata)
             VALUES ${built.placeholders}
             ON CONFLICT (source_id) DO UPDATE SET source_user_id = EXCLUDED.source_user_id, target_user_id = EXCLUDED.target_user_id, source_api_key_id = EXCLUDED.source_api_key_id, source_payload_sha256 = EXCLUDED.source_payload_sha256, request_id = EXCLUDED.request_id, model = EXCLUDED.model, input_tokens = EXCLUDED.input_tokens, output_tokens = EXCLUDED.output_tokens, cache_creation_tokens = EXCLUDED.cache_creation_tokens, cache_read_tokens = EXCLUDED.cache_read_tokens, total_cost = EXCLUDED.total_cost, actual_cost = EXCLUDED.actual_cost, billing_type = EXCLUDED.billing_type, source_created_at = EXCLUDED.source_created_at, metadata = EXCLUDED.metadata`,
            built.values,
        );
        return;
    }
    if (table === "payment_orders") {
        const built = buildValues(rows, [
            { name: "sourceId" },
            { name: "sourceUserId" },
            { name: "targetUserId" },
            { name: "rowHash" },
            { name: "orderNo" },
            { name: "status" },
            { name: "orderType" },
            { name: "amount", cast: "numeric" },
            { name: "payAmount", cast: "numeric" },
            { name: "refundAmount", cast: "numeric" },
            { name: "createdAt" },
            { name: "paidAt" },
            { name: "completedAt" },
            { name: "metadata", cast: "jsonb" },
        ]);
        await client.query(
            `INSERT INTO vozeb_pro_legacy_sub2api_payment_orders (source_id, source_user_id, target_user_id, source_payload_sha256, source_order_no, source_status, source_order_type, source_amount, source_pay_amount, source_refund_amount, source_created_at, source_paid_at, source_completed_at, metadata)
             VALUES ${built.placeholders}
             ON CONFLICT (source_id) DO UPDATE SET source_payload_sha256 = EXCLUDED.source_payload_sha256, source_order_no = EXCLUDED.source_order_no, source_status = EXCLUDED.source_status, source_order_type = EXCLUDED.source_order_type, source_amount = EXCLUDED.source_amount, source_pay_amount = EXCLUDED.source_pay_amount, source_refund_amount = EXCLUDED.source_refund_amount, source_created_at = EXCLUDED.source_created_at, source_paid_at = EXCLUDED.source_paid_at, source_completed_at = EXCLUDED.source_completed_at, metadata = EXCLUDED.metadata`,
            built.values,
        );
        return;
    }
    if (table === "subscriptions") {
        const unmapped = rows.find((row) => !row.planId);
        if (unmapped) throw new Error(`subscription row ${unmapped.sourceId} has no OceanWay plan mapping`);
        const built = buildValues(rows, [
            { name: "sourceId" },
            { name: "sourceUserId" },
            { name: "targetUserId" },
            { name: "rowHash" },
            { name: "legacyGroupId" },
            { name: "startsAt" },
            { name: "expiresAt" },
            { name: "status" },
            { name: "dailyUsageUsd", cast: "numeric" },
            { name: "weeklyUsageUsd", cast: "numeric" },
            { name: "monthlyUsageUsd", cast: "numeric" },
            { name: "metadata", cast: "jsonb" },
        ]);
        await client.query(
            `INSERT INTO vozeb_pro_legacy_sub2api_subscriptions (source_id, source_user_id, target_user_id, source_payload_sha256, legacy_group_id, starts_at, expires_at, source_status, daily_usage_usd, weekly_usage_usd, monthly_usage_usd, metadata)
             VALUES ${built.placeholders}
             ON CONFLICT (source_id) DO UPDATE SET source_payload_sha256 = EXCLUDED.source_payload_sha256, legacy_group_id = EXCLUDED.legacy_group_id, starts_at = EXCLUDED.starts_at, expires_at = EXCLUDED.expires_at, source_status = EXCLUDED.source_status, daily_usage_usd = EXCLUDED.daily_usage_usd, weekly_usage_usd = EXCLUDED.weekly_usage_usd, monthly_usage_usd = EXCLUDED.monthly_usage_usd, metadata = EXCLUDED.metadata`,
            built.values,
        );
        const assignments = buildValues(rows, [
            { name: "assignmentId" },
            { name: "targetUserId" },
            { name: "planId" },
            { name: "assignmentStatus" },
            { literal: "'system'" },
            { name: "assignmentSourceId" },
            { name: "startsAt" },
            { name: "expiresAt" },
            { name: "assignmentMetadata", cast: "jsonb" },
            { name: "startsAt" },
            { name: "startsAt" },
        ]);
        await client.query(
            `INSERT INTO vozeb_pro_user_plan_assignments
                (id, user_id, plan_id, status, source, source_id, starts_at, ends_at, metadata, created_at, updated_at)
             VALUES ${assignments.placeholders}
             ON CONFLICT (source, source_id) WHERE source_id IS NOT NULL AND source_id <> '' DO UPDATE SET
                user_id = EXCLUDED.user_id,
                plan_id = EXCLUDED.plan_id,
                status = EXCLUDED.status,
                starts_at = EXCLUDED.starts_at,
                ends_at = EXCLUDED.ends_at,
                metadata = EXCLUDED.metadata,
                updated_at = EXCLUDED.updated_at`,
            assignments.values,
        );
        await client.query(
            `UPDATE vozeb_pro_users AS target
             SET plan_id = selected.plan_id, updated_at = GREATEST(target.updated_at, selected.starts_at)
             FROM (
                 SELECT DISTINCT ON (user_id) user_id, plan_id, starts_at
                 FROM vozeb_pro_user_plan_assignments
                 WHERE source = 'system' AND status = 'active' AND (ends_at IS NULL OR ends_at > now())
                 ORDER BY user_id, starts_at DESC, id DESC
             ) AS selected
             WHERE target.id = selected.user_id`,
        );
        return;
    }
    if (table === "auth_identities") {
        const built = buildValues(rows, [
            { name: "sourceId" },
            { name: "sourceUserId" },
            { name: "targetUserId" },
            { name: "rowHash" },
            { name: "providerType" },
            { name: "providerKey" },
            { name: "subject" },
            { name: "verifiedAt" },
            { name: "issuer" },
            { name: "metadata", cast: "jsonb" },
        ]);
        await client.query(
            `INSERT INTO vozeb_pro_legacy_sub2api_auth_identities (source_id, source_user_id, target_user_id, source_payload_sha256, provider_type, provider_key, subject, verified_at, issuer, metadata)
             VALUES ${built.placeholders}
             ON CONFLICT (source_id) DO UPDATE SET source_payload_sha256 = EXCLUDED.source_payload_sha256, provider_type = EXCLUDED.provider_type, provider_key = EXCLUDED.provider_key, subject = EXCLUDED.subject, verified_at = EXCLUDED.verified_at, issuer = EXCLUDED.issuer, metadata = EXCLUDED.metadata`,
            built.values,
        );
        return;
    }
    throw new Error(`no writer for ${table}`);
}

async function targetFingerprint(pool, table) {
    const relation = TABLES[table].relation;
    const result = await pool.query(`SELECT source_id::text AS source_id, source_payload_sha256 FROM ${relation} ORDER BY ${relation}.source_id`);
    const hash = createHash("sha256");
    for (const row of result.rows) updateFingerprint(hash, row.source_id, row.source_payload_sha256);
    return { count: result.rowCount || 0, fingerprint: hash.digest("hex") };
}

export async function processInput(config, pool, input = process.stdin) {
    const sourceHash = createHash("sha256");
    const fingerprintHash = createHash("sha256");
    let count = 0;
    let client;
    let reader;
    const mappedBatch = [];
    const classifications = {};
    const rejected = [];
    if (pool) client = await pool.connect();
    if (client) await client.query("BEGIN");
    // Keep the whole Apply atomic. Batches limit statement size, but committing
    // between batches would leave a partial migration if a later source row
    // fails validation or the stream is truncated.
    // Do not attach readline before the asynchronous database connection is
    // ready. A short piped NDJSON stream can otherwise emit its complete data
    // and EOF while connect() is pending, leaving apply mode waiting forever.
    reader = readline.createInterface({ input, crlfDelay: Infinity });
    try {
        for await (const line of reader) {
            if (!line.trim()) continue;
            let raw;
            try {
                raw = JSON.parse(line);
            } catch {
                throw new Error(`invalid NDJSON at row ${count + 1}`);
            }
            if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error(`row ${count + 1} must be a JSON object`);
            const sourceId = TABLES[config.table].sourceId(raw);
            if (sourceId === undefined || sourceId === null) throw new Error(`row ${count + 1} has no source id`);
            const rowHash = sourceRowHash(raw);
            sourceHash.update(`${canonicalize(raw)}\n`);
            updateFingerprint(fingerprintHash, sourceId, rowHash);
            count += 1;
            let mapped;
            try {
                mapped = mapRow(config.table, raw, {
                    planMap: config.planMap,
                    // Dry-run must enumerate every unmapped legacy subscription so
                    // the operator can finish the plan map before Apply. Apply
                    // remains fail-closed and refuses the first unmapped row.
                    requirePlanMapping: config.table === "subscriptions" && config.mode === "apply",
                });
            } catch (error) {
                if (config.mode !== "dry-run") throw error;
                rejected.push({ sourceId: String(sourceId), reason: safeMigrationError(error) });
                continue;
            }
            for (const fact of migrationClassifications(config.table, mapped)) classifications[fact] = (classifications[fact] || 0) + 1;
            if (config.mode === "apply") {
                if (config.table === "users") await writeUser(client, mapped, rowHash, config.balanceMode);
                else mappedBatch.push({ ...mapped, rowHash, keyHmac: mapped.fingerprint?.hmac, keyPrefix: mapped.fingerprint?.prefix, keyLast4: mapped.fingerprint?.last4, metadata: JSON.stringify(mapped.metadata) });
                if (count % config.batchSize === 0) {
                    if (config.table !== "users") await writeMappedRows(client, config.table, mappedBatch.splice(0));
                }
            }
        }
        if (config.mode === "apply" && config.table !== "users") await writeMappedRows(client, config.table, mappedBatch.splice(0));
        const sourcePayloadSha256 = sourceHash.digest("hex");
        const sourceFingerprintSha256 = fingerprintHash.digest("hex");
        if (client) {
            await client.query("COMMIT");
            if (config.mode === "apply") {
                await pool.query(
                    `INSERT INTO vozeb_pro_legacy_sub2api_migration_runs (run_id, table_name, mode, balance_mode, source_row_count, source_payload_sha256, target_fingerprint_sha256, status, finished_at)
                     VALUES ($1, $2, 'apply', $3, $4, $5, $6, 'applied', now())
                     ON CONFLICT (run_id, table_name) DO UPDATE SET source_row_count = EXCLUDED.source_row_count, source_payload_sha256 = EXCLUDED.source_payload_sha256, target_fingerprint_sha256 = EXCLUDED.target_fingerprint_sha256, status = EXCLUDED.status, finished_at = EXCLUDED.finished_at`,
                    [config.runId, config.table, config.balanceMode, count, sourcePayloadSha256, sourceFingerprintSha256],
                );
            }
        }
        return { count, sourcePayloadSha256, sourceFingerprintSha256, classifications, rejected };
    } catch (error) {
        if (client) await client.query("ROLLBACK");
        throw error;
    } finally {
        client?.release();
        reader?.close();
    }
}

function safeMigrationError(error) {
    const message = error instanceof Error ? error.message : String(error);
    return message.replace(/(?:password|secret|token|credential|api[_-]?key)\s*[:=]\s*\S+/gi, "[redacted]").slice(0, 240);
}

function migrationClassifications(table, row) {
    if (table === "users") {
        return [`password:${row.passwordMigrationStatus}`, `account:${row.status}`, Number(row.frozenBalance) === 0 ? "frozen-balance:zero" : "frozen-balance:nonzero", Number(row.balance) < 0 ? "balance:negative" : "balance:nonnegative"];
    }
    if (table === "api_keys") return [`key:${row.runtimeStatus}`, row.expiresAt && Date.parse(row.expiresAt) <= Date.now() ? "key:expired" : "key:not-expired"];
    if (table === "usage_logs") return [row.sourceApiKeyId === null ? "usage:web" : "usage:api"];
    if (table === "subscriptions") return [`subscription:${String(row.status || "unknown").toLowerCase()}`, row.planId ? "subscription:mapped" : "subscription:unmapped"];
    if (table === "payment_orders") return [terminalLegacyOrderStatus(row.status) ? "order:terminal" : "order:nonterminal"];
    return [`${table}:mapped`];
}

function terminalLegacyOrderStatus(value) {
    return ["paid", "success", "succeeded", "completed", "complete", "refunded", "refund", "canceled", "cancelled", "closed", "expired", "failed"].includes(
        String(value || "")
            .trim()
            .toLowerCase(),
    );
}

async function verifyInput(config, pool) {
    const target = await targetFingerprint(pool, config.table);
    if (config.expectedCount !== target.count || config.expectedFingerprint.toLowerCase() !== target.fingerprint) {
        throw new Error(`verify failed for ${config.table}: expected count/fingerprint ${config.expectedCount}/${config.expectedFingerprint}, target ${target.count}/${target.fingerprint}`);
    }
    return { count: config.expectedCount, sourceFingerprintSha256: config.expectedFingerprint, targetCount: target.count, targetFingerprintSha256: target.fingerprint };
}

function printHelp() {
    process.stdout.write(
        `Usage: node web/scripts/sub2api-migration.mjs --table <table> [--mode dry-run|apply|verify] [--run-id id] [--batch-size n] [--balance-mode snapshot-only|source-as-points] [--expected-count n --expected-fingerprint sha256]\n\nInput is NDJSON on stdin for dry-run/apply. Verify uses the count/fingerprint returned by apply, so it does not need to replay a live source stream. Apply stores API keys encrypted and keeps no plaintext copy.\n`,
    );
}

export async function run(argv = process.argv.slice(2)) {
    if (argv.includes("--help")) {
        printHelp();
        return;
    }
    const config = parseArgs(argv);
    config.planMap = config.table === "subscriptions" && config.mode !== "verify" ? parsePlanMap() : {};
    config.runId ||= `sub2api-migration-${new Date().toISOString().replace(/[-:.TZ]/g, "")}`;
    const pool = config.mode === "dry-run" ? null : new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
    try {
        if (pool) await ensureSchema(pool);
        const source = config.mode === "verify" ? null : await processInput(config, pool);
        const result = config.mode === "verify" ? await verifyInput(config, pool) : source;
        process.stdout.write(`${JSON.stringify({ table: config.table, mode: config.mode, runId: config.runId, balanceMode: config.balanceMode, ...result })}\n`);
        return result;
    } finally {
        await pool?.end();
    }
}

if (import.meta.url === `file://${process.argv[1]}`) {
    run().catch((error) => {
        process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 1;
    });
}
