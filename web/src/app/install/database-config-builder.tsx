"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import copy from "copy-to-clipboard";
import { Check, Copy, Database, FileCode2, KeyRound, RefreshCw, Server, TerminalSquare, type LucideIcon } from "lucide-react";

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
    const [installToken, setInstallToken] = useState("");
    const [maintenanceToken, setMaintenanceToken] = useState("");
    const [workerToken, setWorkerToken] = useState("");
    const [copiedKey, setCopiedKey] = useState("");
    const [activeSnippet, setActiveSnippet] = useState<SnippetKey>("env");
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const configurationReady = Boolean(password && encryptionKey && installToken && maintenanceToken && workerToken);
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
                installToken,
                maintenanceToken,
                workerToken,
            }),
        [database, encryptionKey, host, installToken, maintenanceToken, mode, password, port, ssl, username, workerToken],
    );
    const snippetOptions: SnippetOption[] = [
        { key: "env", label: "环境变量", title: mode === "local" ? "web/.env.local" : "项目根目录 .env", description: "数据库、加密密钥与分离的维护/Worker 令牌", icon: FileCode2, text: snippets.envText },
        { key: "compose", label: "Compose", title: mode === "baota" ? "宝塔 Compose 模板" : "Docker Compose 模板", description: "同时启动 App 与生成 Worker", icon: Server, text: snippets.composeText },
        { key: "sql", label: "建库命令", title: "PostgreSQL 建库命令", description: "在数据库服务器终端中创建独立账号和数据库", icon: TerminalSquare, text: snippets.sqlText },
    ];
    const selectedSnippet = snippetOptions.find((item) => item.key === activeSnippet) || snippetOptions[0];
    const selectedMode = modeOptions.find((item) => item.value === mode) || modeOptions[0];
    const deploymentSteps = buildDeploymentSteps(mode);

    useEffect(() => {
        setEncryptionKey(generateDeploymentSecret());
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
                        <div className={styles.databaseTitle}>数据库填写</div>
                        <div className={styles.databaseSubtitle}>生成 PostgreSQL 环境变量</div>
                    </div>
                </div>
                <div className={styles.databaseBadge}>DATABASE_URL</div>
            </div>

            <div className={styles.databaseBody}>
                <div className={styles.databaseModeTabs} role="tablist" aria-label="数据库部署方式">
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
                <p className={styles.databaseModeDescription}>{selectedMode.description}</p>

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
                            <span className={styles.databaseSslHint}>云数据库按服务商要求开启</span>
                        </span>
                        <input className={styles.databaseCheckbox} type="checkbox" checked={ssl} onChange={(event) => setSsl(event.target.checked)} />
                    </label>
                </div>

                <div className={styles.databaseNotes}>
                    <FieldNote title="Host / Port" text="宝塔宿主机数据库使用 127.0.0.1；Docker 内置数据库使用 postgres。" />
                    <FieldNote title="Database / User" text="建议使用独立库和独立账号，避免和同一 PostgreSQL 内其他项目混用。" />
                    <FieldNote title="Password" text="安装页只生成配置文本，不会把数据库密码保存到浏览器或服务端。" />
                    <FieldNote title="Encryption Key" text="随机生成 32 字节密钥；部署后必须保持不变，否则已保存密钥无法解密。" />
                    <FieldNote title="Install Token" text="只用于初始化数据库和创建首个管理员；安装完成后可从服务器环境变量中移除。" />
                    <FieldNote title="Maintenance Token" text="只用于订单过期、邀请结算等外部计划维护任务。" />
                    <FieldNote title="Worker Token" text="App 与生成 Worker 共享的内部令牌，必须与维护令牌不同。" />
                </div>

                <div className={styles.databaseSnippets}>
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <h3 className={styles.databaseSectionTitle}>复制部署配置</h3>
                            <p className={styles.databaseSectionHint}>一次查看一段完整配置，避免窄列和横向滚动。</p>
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

                    <div className={`${styles.snippetTabs} ${configurationReady ? styles.snippetTabsReady : ""}`} role="tablist" aria-label="部署配置类型">
                        {snippetOptions.map((item) => {
                            const Icon = item.icon;
                            const active = item.key === selectedSnippet.key;
                            return (
                                <button key={item.key} type="button" role="tab" aria-selected={active} onClick={() => setActiveSnippet(item.key)} className={`${styles.snippetTab} ${active ? styles.snippetTabActive : ""}`}>
                                    <Icon className="size-4 shrink-0" />
                                    <span className="truncate">{item.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    <SnippetPanel snippet={selectedSnippet} copied={copiedKey === selectedSnippet.key} disabled={!configurationReady} onCopy={() => handleCopy(selectedSnippet.key, selectedSnippet.text)} />
                </div>

                <div className={styles.databaseDeployment}>
                    <h3 className={styles.databaseSectionTitle}>{selectedMode.label}部署操作顺序</h3>
                    <ol className={styles.databaseDeploymentList}>
                        {deploymentSteps.map((step, index) => (
                            <li key={step.title} className="flex min-w-0 gap-3">
                                <span className={styles.databaseStepIndex}>{index + 1}</span>
                                <div className="min-w-0">
                                    <div className={styles.databaseStepTitle}>{step.title}</div>
                                    <p className={styles.databaseStepText}>{step.text}</p>
                                    {step.command ? <code className={styles.databaseCommand}>{step.command}</code> : null}
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </section>
    );
}

type SnippetKey = "env" | "compose" | "sql";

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

function buildDeploymentSteps(mode: DeployMode) {
    if (mode === "baota") {
        return [
            { title: "创建数据库", text: "打开上方“建库命令”，复制后在宝塔“终端”执行。已有数据库和账号时可跳过。" },
            { title: "保存环境变量", text: "复制“环境变量”，在 /www/wwwroot/vozeb-pro 下创建或更新 .env 文件。" },
            { title: "重建应用与 Worker", text: "在宝塔终端进入项目目录执行下面的命令；App 保留外部维护令牌，两个服务共享独立 Worker 令牌。", command: "docker compose -f docker-compose.baota.yml up -d --force-recreate" },
            { title: "返回安装页", text: "等待 10-30 秒，点击右侧“刷新检查”；看到连接可用后，再点击“初始化表结构”。" },
        ];
    }
    if (mode === "docker") {
        return [
            { title: "保存环境变量", text: "复制“环境变量”并保存到项目根目录 .env；内置 PostgreSQL 会由 Compose 自动创建。" },
            { title: "确认 Compose", text: "使用项目自带 docker-compose.yml，或复制上方包含 App 与生成 Worker 的完整模板。" },
            { title: "启动全部服务", text: "在项目根目录执行命令，Compose 会启动数据库、App 和生成 Worker。", command: "docker compose up -d --force-recreate" },
            { title: "完成初始化", text: "刷新安装页，确认数据库连接可用后点击“初始化表结构”，然后创建管理员。" },
        ];
    }
    if (mode === "cloud") {
        return [
            { title: "准备云数据库", text: "先在云数据库控制台创建数据库和账号，并按服务商要求放行应用服务器 IP。" },
            { title: "保存环境变量", text: "复制“环境变量”到项目根目录 .env；服务商要求 SSL 时保持“启用 SSL”开启。" },
            { title: "重启应用与 Worker", text: "重新创建两个服务，使数据库配置、加密密钥和彼此隔离的维护/Worker 令牌生效。", command: "docker compose -f docker-compose.external-db.yml up -d --force-recreate" },
            { title: "完成初始化", text: "刷新安装页，连接成功后点击“初始化表结构”，然后创建管理员。" },
        ];
    }
    return [
        { title: "创建数据库", text: "复制“建库命令”并在本机 PostgreSQL 终端执行；已有数据库和账号时可跳过。" },
        { title: "保存环境变量", text: "复制“环境变量”，保存为项目 web 目录下的 .env.local 文件。" },
        { title: "重新启动开发服务", text: "停止旧进程后，在 web 目录重新启动，环境变量才会生效。", command: "npm run dev" },
        { title: "完成初始化", text: "刷新安装页，连接成功后点击“初始化表结构”，然后创建管理员。" },
    ];
}

function Field({ label, value, onChange, placeholder, inputMode }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; inputMode?: "numeric" }) {
    return (
        <label className={styles.databaseField}>
            <span className={styles.databaseFieldLabel}>{label}</span>
            <input className={styles.databaseInput} value={value} inputMode={inputMode} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
        </label>
    );
}
