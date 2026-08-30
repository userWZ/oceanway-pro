"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import copy from "copy-to-clipboard";
import { Check, Copy, Database, FileCode2, KeyRound, RefreshCw, type LucideIcon } from "lucide-react";

import { buildDeploymentSnippets, generateDeploymentSecret, modeOptions, type DeployMode } from "./database-config";
import styles from "./install-page.module.css";

export function DatabaseConfigBuilder() {
    const [mode, setMode] = useState<DeployMode>("local");
    const [host, setHost] = useState("localhost");
    const [port, setPort] = useState("5432");
    const [database, setDatabase] = useState("vozeb_pro");
    const [username, setUsername] = useState("vozeb_pro");
    const [password, setPassword] = useState("");
    const [ssl, setSsl] = useState(false);
    const [encryptionKey, setEncryptionKey] = useState("");
    const [apiKeyEncryptionKey, setApiKeyEncryptionKey] = useState("");
    const [apiKeyHmacPepper, setApiKeyHmacPepper] = useState("");
    const [installToken, setInstallToken] = useState("");
    const [maintenanceToken, setMaintenanceToken] = useState("");
    const [workerToken, setWorkerToken] = useState("");
    const [copiedKey, setCopiedKey] = useState("");
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const configurationReady = Boolean(password && encryptionKey && apiKeyEncryptionKey && apiKeyHmacPepper && installToken && maintenanceToken && workerToken);
    const snippets = useMemo(
        () =>
            buildDeploymentSnippets({
                mode,
                host: host.trim() || "localhost",
                port: port.trim() || "5432",
                database: database.trim() || "vozeb_pro",
                username: username.trim() || "vozeb_pro",
                password,
                ssl,
                encryptionKey,
                apiKeyEncryptionKey,
                apiKeyHmacPepper,
                installToken,
                maintenanceToken,
                workerToken,
            }),
        [apiKeyEncryptionKey, apiKeyHmacPepper, database, encryptionKey, host, installToken, maintenanceToken, mode, password, port, ssl, username, workerToken],
    );
    const snippet: SnippetOption = {
        key: "env",
        label: "环境变量",
        title: mode === "local" ? "web/.env.local" : "项目根目录 .env",
        description: "数据库、加密密钥与内部服务令牌",
        icon: FileCode2,
        text: snippets.envText,
    };
    const selectedMode = modeOptions.find((item) => item.value === mode) || modeOptions[0];

    useEffect(() => {
        setEncryptionKey(generateDeploymentSecret());
        setApiKeyEncryptionKey(generateDeploymentSecret());
        setApiKeyHmacPepper(generateDeploymentSecret());
        setInstallToken(generateDeploymentSecret());
        setMaintenanceToken(generateDeploymentSecret());
        setWorkerToken(generateDeploymentSecret());
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    const changeMode = (nextMode: DeployMode) => {
        const option = modeOptions.find((item) => item.value === nextMode);
        setMode(nextMode);
        if (option) {
            setHost(option.host);
            setSsl(option.ssl);
        }
    };

    const handleCopy = (key: string, text: string) => {
        if (!configurationReady) return;
        copy(text);
        setCopiedKey(key);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setCopiedKey(""), 1600);
    };

    return (
        <section className={styles.databaseSurface} data-ocean-pattern="database-config-builder">
            <div className={styles.databaseHeader}>
                <div className="flex items-center gap-3">
                    <span className={styles.databaseHeaderIcon}>
                        <Database className="size-5" />
                    </span>
                    <div>
                        <div className={styles.databaseTitle}>工作区数据配置</div>
                        <div className={styles.databaseSubtitle}>生成内部运行环境变量</div>
                    </div>
                </div>
                <div className={styles.databaseBadge}>DATABASE_URL</div>
            </div>

            <div className={styles.databaseBody}>
                <div className={styles.databaseModeTabs} role="tablist" aria-label="数据连接方式">
                    {modeOptions.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            role="tab"
                            onClick={() => changeMode(option.value)}
                            className={`${styles.databaseModeTab} ${mode === option.value ? styles.databaseModeTabActive : ""}`}
                            aria-selected={mode === option.value}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
                <p className={styles.databaseModeDescription}>当前连接方式：{selectedMode.label}</p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <Field label="Host" value={host} onChange={setHost} placeholder="localhost" />
                    <Field label="Port" value={port} onChange={setPort} placeholder="5432" inputMode="numeric" />
                    <Field label="Database" value={database} onChange={setDatabase} placeholder="vozeb_pro" />
                    <Field label="User" value={username} onChange={setUsername} placeholder="vozeb_pro" />
                    <label className={`${styles.databaseField} sm:col-span-2`}>
                        <span className={styles.databaseFieldLabel}>Password</span>
                        <input className={styles.databaseInput} type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="数据库用户密码" />
                    </label>
                    <label className={`${styles.databaseField} sm:col-span-2`}>
                        <span className={styles.databaseFieldLabel}>API Key Encryption Key</span>
                        <span className="flex gap-2">
                            <input className={styles.databaseSecretInput} value={apiKeyEncryptionKey} readOnly aria-label="API Key 加密密钥" />
                            <button type="button" onClick={() => setApiKeyEncryptionKey(generateDeploymentSecret())} className={styles.databaseSecretButton} title="重新生成 API Key 加密密钥" aria-label="重新生成 API Key 加密密钥">
                                <RefreshCw className="size-4" />
                            </button>
                        </span>
                    </label>
                    <label className={`${styles.databaseField} sm:col-span-2`}>
                        <span className={styles.databaseFieldLabel}>API Key HMAC Pepper</span>
                        <span className="flex gap-2">
                            <input className={styles.databaseSecretInput} value={apiKeyHmacPepper} readOnly aria-label="API Key HMAC Pepper" />
                            <button type="button" onClick={() => setApiKeyHmacPepper(generateDeploymentSecret())} className={styles.databaseSecretButton} title="重新生成 API Key HMAC Pepper" aria-label="重新生成 API Key HMAC Pepper">
                                <RefreshCw className="size-4" />
                            </button>
                        </span>
                    </label>
                    <label className={`${styles.databaseField} sm:col-span-2`}>
                        <span className={styles.databaseFieldLabel}>Encryption Key</span>
                        <span className="flex gap-2">
                            <input className={styles.databaseSecretInput} value={encryptionKey} readOnly aria-label="敏感配置加密密钥" />
                            <button type="button" onClick={() => setEncryptionKey(generateDeploymentSecret())} className={styles.databaseSecretButton} title="重新生成加密密钥" aria-label="重新生成加密密钥">
                                <RefreshCw className="size-4" />
                            </button>
                        </span>
                    </label>
                    <label className={`${styles.databaseField} sm:col-span-2`}>
                        <span className={styles.databaseFieldLabel}>Install Token</span>
                        <span className="flex gap-2">
                            <input className={styles.databaseSecretInput} value={installToken} readOnly aria-label="一次性安装令牌" />
                            <button type="button" onClick={() => setInstallToken(generateDeploymentSecret())} className={styles.databaseSecretButton} title="重新生成安装令牌" aria-label="重新生成安装令牌">
                                <RefreshCw className="size-4" />
                            </button>
                        </span>
                    </label>
                    <label className={`${styles.databaseField} sm:col-span-2`}>
                        <span className={styles.databaseFieldLabel}>Maintenance Token</span>
                        <span className="flex gap-2">
                            <input className={styles.databaseSecretInput} value={maintenanceToken} readOnly aria-label="计划维护任务令牌" />
                            <button type="button" onClick={() => setMaintenanceToken(generateDeploymentSecret())} className={styles.databaseSecretButton} title="重新生成维护令牌" aria-label="重新生成维护令牌">
                                <RefreshCw className="size-4" />
                            </button>
                        </span>
                    </label>
                    <label className={`${styles.databaseField} sm:col-span-2`}>
                        <span className={styles.databaseFieldLabel}>Worker Token</span>
                        <span className="flex gap-2">
                            <input className={styles.databaseSecretInput} value={workerToken} readOnly aria-label="独立 Worker 令牌" />
                            <button type="button" onClick={() => setWorkerToken(generateDeploymentSecret())} className={styles.databaseSecretButton} title="重新生成 Worker 令牌" aria-label="重新生成 Worker 令牌">
                                <RefreshCw className="size-4" />
                            </button>
                        </span>
                    </label>
                    <label className={`${styles.databaseSslToggle} sm:col-span-2`}>
                        <span>
                            <span className={styles.databaseSslTitle}>启用 SSL</span>
                            <span className={styles.databaseSslHint}>数据存储要求加密连接时开启</span>
                        </span>
                        <input className={styles.databaseCheckbox} type="checkbox" checked={ssl} onChange={(event) => setSsl(event.target.checked)} />
                    </label>
                </div>

                <div className={styles.databaseNotes}>
                    <FieldNote title="Host / Port" text="填写当前实例可以访问的数据存储地址。" />
                    <FieldNote title="Database / User" text="建议使用独立库和独立账号，避免和同一 PostgreSQL 内其他项目混用。" />
                    <FieldNote title="Password" text="安装页只生成配置文本，不会把数据库密码保存到浏览器或服务端。" />
                    <FieldNote title="Encryption Key" text="随机生成 32 字节密钥；部署后必须保持不变，否则已保存密钥无法解密。" />
                    <FieldNote title="API Key Security" text="API Key 密文和认证 HMAC 使用两枚独立 Secret；两者都必须长期稳定并与其它运行令牌分离。" />
                    <FieldNote title="Install Token" text="只用于初始化数据库和创建首个管理员；安装完成后可从服务器环境变量中移除。" />
                    <FieldNote title="Maintenance Token" text="只用于内部定时维护任务。" />
                    <FieldNote title="Worker Token" text="App 与生成 Worker 共享的内部令牌，必须与维护令牌不同。" />
                </div>

                <div className={styles.databaseSnippets}>
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <h3 className={styles.databaseSectionTitle}>复制运行配置</h3>
                            <p className={styles.databaseSectionHint}>复制当前实例所需的环境变量，写入后重启应用。</p>
                        </div>
                    </div>

                    {!configurationReady ? (
                        <div className={styles.databaseAlert}>
                            <KeyRound className={styles.databaseAlertIcon} />
                            <div>
                                <div className={styles.databaseAlertTitle}>还差数据库密码</div>
                                <p className={styles.databaseAlertText}>请先填写上方 Password。加密密钥已自动生成，填写完成后复制按钮会立即启用。</p>
                            </div>
                        </div>
                    ) : null}

                    <SnippetPanel snippet={snippet} copied={copiedKey === snippet.key} disabled={!configurationReady} onCopy={() => handleCopy(snippet.key, snippet.text)} />
                </div>
            </div>
        </section>
    );
}

type SnippetKey = "env";

type SnippetOption = {
    key: SnippetKey;
    label: string;
    title: string;
    description: string;
    icon: LucideIcon;
    text: string;
};

function SnippetPanel({ snippet, copied, disabled, onCopy }: { snippet: SnippetOption; copied: boolean; disabled: boolean; onCopy: () => void }) {
    const Icon = snippet.icon;
    const copyButtonColor = disabled ? "var(--ocean-air-text-quiet)" : "var(--ocean-air-deep)";
    return (
        <div className={styles.snippetPanel} role="tabpanel">
            <div className={styles.snippetPanelHeader}>
                <div className="flex min-w-0 items-center gap-2.5">
                    <Icon className={styles.snippetPanelIcon} />
                    <span className="min-w-0">
                        <span className={styles.snippetPanelTitle}>{snippet.title}</span>
                        <span className={styles.snippetPanelDescription}>{snippet.description}</span>
                    </span>
                </div>
                <button type="button" onClick={onCopy} disabled={disabled} aria-label={`复制${snippet.label}配置`} className={styles.snippetCopyButton} style={{ color: copyButtonColor }}>
                    {copied ? <Check className="size-3.5" style={{ color: copyButtonColor }} /> : <Copy className="size-3.5" style={{ color: copyButtonColor }} />}
                    <span style={{ color: copyButtonColor }}>{copied ? "已复制" : "复制"}</span>
                </button>
            </div>
            <pre className={styles.snippetPre}>{snippet.text}</pre>
        </div>
    );
}

function FieldNote({ title, text }: { title: string; text: string }) {
    return (
        <div className={styles.databaseNote}>
            <span className={styles.databaseNoteTitle}>{title}：</span>
            {text}
        </div>
    );
}

function Field({ label, value, onChange, placeholder, inputMode }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; inputMode?: "numeric" }) {
    return (
        <label className={styles.databaseField}>
            <span className={styles.databaseFieldLabel}>{label}</span>
            <input className={styles.databaseInput} value={value} inputMode={inputMode} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
        </label>
    );
}
