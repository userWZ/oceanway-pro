"use client";

import { AlertTriangle, Check, Clock3, Copy, Eye, EyeOff, KeyRound, Plus, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { OceanDialog, OceanGlassCard, OceanReveal, OceanStatusCluster } from "@/components/ocean";
import { Button, EmptyState, Field, Input, StatusBadge } from "@/components/ui";
import { useCopyText } from "@/hooks/use-copy-text";
import { createDeveloperApiKey, deleteDeveloperApiKey, listDeveloperApiKeys, revealDeveloperApiKey, type CreateDeveloperApiKeyInput, DeveloperApiError } from "@/services/api/developer";
import type { DeveloperApiKey, DeveloperCreatedApiKey } from "@/integrations/oceanway/developer-contracts";

const statusCopy: Record<DeveloperApiKey["status"], { label: string; tone: "success" | "warning" | "neutral" }> = {
    active: { label: "使用中", tone: "success" },
    disabled: { label: "已停用", tone: "warning" },
    expired: { label: "已过期", tone: "neutral" },
};

export default function KeysPage() {
    const [keys, setKeys] = useState<DeveloperApiKey[]>([]);
    const [loading, setLoading] = useState(true);
    const [listError, setListError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [name, setName] = useState("");
    const [nameError, setNameError] = useState<string | null>(null);
    const [expiresAt, setExpiresAt] = useState("");
    const [saving, setSaving] = useState(false);
    const [secret, setSecret] = useState<DeveloperCreatedApiKey | null>(null);
    const [revealingId, setRevealingId] = useState<string | null>(null);
    const [revealed, setRevealed] = useState<{ id: string; value: string } | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [deleteCandidate, setDeleteCandidate] = useState<DeveloperApiKey | null>(null);
    const copyText = useCopyText();

    const loadKeys = useCallback(async (signal?: AbortSignal) => {
        setLoading(true);
        setListError(null);
        setRevealed(null);
        try {
            setKeys(await listDeveloperApiKeys(signal));
        } catch (cause) {
            if (signal?.aborted) return;
            setListError(readDeveloperError(cause, "API Key 暂时无法加载"));
        } finally {
            if (!signal?.aborted) setLoading(false);
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        void loadKeys(controller.signal);
        return () => controller.abort();
    }, [loadKeys]);

    useEffect(() => {
        if (!revealed) return;
        const timer = window.setTimeout(() => setRevealed((current) => (current?.id === revealed.id ? null : current)), 60_000);
        return () => window.clearTimeout(timer);
    }, [revealed]);

    const openCreate = () => {
        setName("");
        setNameError(null);
        setExpiresAt("");
        setSecret(null);
        setFormError(null);
        setActionError(null);
        setDialogOpen(true);
    };

    const submitCreate = async () => {
        const trimmed = name.trim();
        if (!trimmed) return setNameError("请填写 Key 名称");
        if (trimmed.length > 80) return setNameError("Key 名称不能超过 80 个字符");
        setNameError(null);
        setSaving(true);
        setFormError(null);
        const input: CreateDeveloperApiKeyInput = { name: trimmed, expires_at: expiresAt ? new Date(`${expiresAt}T23:59:59.000Z`).toISOString() : null };
        try {
            const created = await createDeveloperApiKey(input);
            // Keep the complete secret in the dedicated, ephemeral success
            // dialog only. The ordinary list state must remain metadata-only,
            // even after the dialog is closed.
            const { secret: createdSecret, ...metadata } = created;
            setKeys((current) => [metadata, ...current]);
            setSecret({ ...metadata, secret: createdSecret });
            setDialogOpen(false);
        } catch (cause) {
            setFormError(readDeveloperError(cause, "Key 创建失败"));
        } finally {
            setSaving(false);
        }
    };

    const reveal = async (item: DeveloperApiKey) => {
        if (!item.secret_available) return setActionError("此 Key 暂无可恢复的 Secret");
        setRevealingId(item.id);
        setActionError(null);
        try {
            const result = await revealDeveloperApiKey(item.id);
            setRevealed({ id: item.id, value: result.secret });
        } catch (cause) {
            setActionError(readDeveloperError(cause, "Secret 暂时无法取回"));
        } finally {
            setRevealingId(null);
        }
    };

    const toggleReveal = (item: DeveloperApiKey) => {
        if (revealed?.id === item.id) {
            setRevealed(null);
            return;
        }
        void reveal(item);
    };

    const remove = async () => {
        const item = deleteCandidate;
        if (!item) return;
        setDeletingId(item.id);
        setActionError(null);
        try {
            await deleteDeveloperApiKey(item.id);
            setKeys((current) => current.filter((entry) => entry.id !== item.id));
            if (revealed?.id === item.id) setRevealed(null);
            setDeleteCandidate(null);
        } catch (cause) {
            setActionError(readDeveloperError(cause, "Key 删除失败"));
        } finally {
            setDeletingId(null);
        }
    };

    const activeCount = useMemo(() => keys.filter((item) => item.status === "active").length, [keys]);

    return (
        <main className="h-full min-h-0 overflow-y-auto px-3 py-4 text-[var(--ocean-air-text)] sm:px-6 sm:py-6 lg:px-8 lg:py-8" data-ocean-page="keys">
            <div className="mx-auto w-full max-w-[1320px] pb-4">
                <OceanReveal>
                    <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs font-medium text-[var(--ocean-air-text-muted)]">
                                <KeyRound className="size-4" aria-hidden="true" />
                                开发者接入
                            </div>
                            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">API 与密钥</h1>
                            <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--ocean-air-text-muted)]">为外部工具创建通用 API Key。Key 不绑定模型、渠道或供应商，所有 Secret 都只在你的明确操作后短暂出现。</p>
                        </div>
                        <Button className="self-start lg:self-auto" variant="primary" leadingIcon={<Plus />} onClick={openCreate}>
                            创建 Key
                        </Button>
                    </header>
                </OceanReveal>

                <OceanStatusCluster
                    className="mt-5"
                    label="Key 状态摘要"
                    items={[
                        { id: "total", label: "已创建", detail: `${keys.length} 个`, tone: "neutral", loading },
                        { id: "active", label: "使用中", detail: `${activeCount} 个`, tone: activeCount ? "success" : "neutral", loading },
                        { id: "security", label: "Secret 安全", detail: "仅按需取回", tone: "success", icon: <Check className="size-3.5" /> },
                    ]}
                />

                {actionError ? (
                    <div
                        className="mt-4 flex items-start justify-between gap-3 rounded-[16px] border border-[color-mix(in_srgb,var(--ocean-air-danger)_28%,transparent)] bg-[color-mix(in_srgb,var(--ocean-air-danger)_8%,transparent)] px-3 py-2.5 text-xs text-[var(--ocean-air-danger-text)]"
                        role="alert"
                    >
                        <span>{actionError}</span>
                        <button type="button" className="font-medium underline underline-offset-2" onClick={() => setActionError(null)}>
                            关闭
                        </button>
                    </div>
                ) : null}

                <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(260px,340px)]">
                    <OceanReveal>
                        <OceanGlassCard as="section" variant="panel" className="p-4 sm:p-5" aria-labelledby="keys-list-title">
                            <div className="flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <h2 id="keys-list-title" className="text-base font-semibold">
                                        我的 Key
                                    </h2>
                                    <p className="mt-1 text-xs text-[var(--ocean-air-text-muted)]">{activeCount} 个使用中 · 列表不会返回完整 Secret</p>
                                </div>
                                <Button variant="ghost" size="icon" leadingIcon={<RefreshCw />} aria-label="刷新 Key" title="刷新 Key" onClick={() => void loadKeys()} />
                            </div>
                            {listError ? (
                                <div
                                    className="mt-4 flex items-start justify-between gap-3 rounded-[14px] border border-[color-mix(in_srgb,var(--ocean-air-danger)_28%,transparent)] bg-[color-mix(in_srgb,var(--ocean-air-danger)_8%,transparent)] px-3 py-2.5 text-xs text-[var(--ocean-air-danger-text)]"
                                    role="alert"
                                >
                                    <span>{listError}</span>
                                    <button type="button" className="font-medium underline underline-offset-2" onClick={() => void loadKeys()}>
                                        重试
                                    </button>
                                </div>
                            ) : null}
                            {loading ? (
                                <div className="mt-4 grid gap-3" aria-busy="true">
                                    {[1, 2, 3].map((item) => (
                                        <div key={item} className="h-[92px] animate-pulse rounded-[18px] bg-[var(--ocean-glass-subtle)]" />
                                    ))}
                                </div>
                            ) : keys.length ? (
                                <div className="mt-4 grid gap-1">
                                    {keys.map((item, index) => (
                                        <OceanReveal key={item.id} delay={Math.min(index * 45, 180)}>
                                            <KeyRow
                                                item={item}
                                                revealing={revealingId === item.id}
                                                deleting={deletingId === item.id}
                                                revealed={revealed?.id === item.id ? revealed.value : undefined}
                                                onReveal={() => toggleReveal(item)}
                                                onCopy={(value) => copyText(value, "Key 已复制")}
                                                onDelete={() => {
                                                    setActionError(null);
                                                    setDeleteCandidate(item);
                                                }}
                                            />
                                        </OceanReveal>
                                    ))}
                                </div>
                            ) : (
                                <div className="mt-4">
                                    <EmptyState
                                        title="还没有 API Key"
                                        description="创建一个 Key，用于在外部工具中调用 OceanWay 的公开能力。"
                                        action={
                                            <Button variant="secondary" size="sm" leadingIcon={<Plus />} onClick={openCreate}>
                                                创建第一个 Key
                                            </Button>
                                        }
                                    />
                                </div>
                            )}
                        </OceanGlassCard>
                    </OceanReveal>

                    <aside className="grid content-start gap-4">
                        <OceanGlassCard as="section" variant="card" className="p-4 sm:p-5">
                            <div className="flex items-start gap-3">
                                <span className="grid size-9 shrink-0 place-items-center rounded-[13px] bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-text-muted)]">
                                    <ShieldCheck className="size-4" />
                                </span>
                                <div>
                                    <h2 className="text-sm font-semibold">安全提示</h2>
                                    <p className="mt-1 text-xs leading-5 text-[var(--ocean-air-text-muted)]">完整 Secret 不会进入列表、URL 或浏览器持久化存储。复制完成后请妥善保管。</p>
                                </div>
                            </div>
                            <ul className="mt-4 grid gap-2 text-xs leading-5 text-[var(--ocean-air-text-muted)]">
                                <li>• 删除后立即失效，历史用量仍保留。</li>
                                <li>• 只为需要的工具创建独立 Key。</li>
                                <li>• 过期 Key 可查看历史，但不能继续调用。</li>
                            </ul>
                        </OceanGlassCard>
                        <OceanGlassCard as="section" variant="card" className="p-4 sm:p-5">
                            <div className="flex items-center gap-2 text-xs text-[var(--ocean-air-text-muted)]">
                                <Clock3 className="size-4" />
                                需要查看消耗？
                            </div>
                            <p className="mt-2 text-sm font-medium">在用量中心追踪每次请求</p>
                            <Link href="/usage" className="mt-3 inline-flex text-xs font-medium text-[var(--ocean-air-text)] underline decoration-[var(--ocean-glass-control-edge-strong)] underline-offset-4">
                                查看用量 →
                            </Link>
                        </OceanGlassCard>
                    </aside>
                </div>
            </div>

            <OceanDialog
                open={dialogOpen}
                onCancel={() => setDialogOpen(false)}
                title="创建 API Key"
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={() => setDialogOpen(false)}>
                            取消
                        </Button>
                        <Button variant="primary" loading={saving} onClick={() => void submitCreate()}>
                            创建 Key
                        </Button>
                    </div>
                }
                destroyOnHidden
            >
                <div className="grid gap-4 py-2">
                    <Field label="名称" hint="例如：本地脚本、团队工具。最多 80 个字符。" error={nameError || undefined} htmlFor="key-name" errorId="key-name-error">
                        <Input
                            id="key-name"
                            autoFocus
                            value={name}
                            maxLength={80}
                            placeholder="给这个 Key 起个名字"
                            onChange={(event) => {
                                setName(event.target.value);
                                if (nameError) setNameError(null);
                            }}
                            aria-invalid={nameError ? "true" : undefined}
                            aria-describedby={nameError ? "key-name-error" : undefined}
                        />
                    </Field>
                    <Field label="过期时间" hint="留空表示不过期。">
                        <Input type="date" value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} />
                    </Field>
                    {formError ? (
                        <p
                            className="rounded-[14px] border border-[color-mix(in_srgb,var(--ocean-air-danger)_28%,transparent)] bg-[color-mix(in_srgb,var(--ocean-air-danger)_8%,transparent)] px-3 py-2.5 text-xs leading-5 text-[var(--ocean-air-danger-text)]"
                            role="alert"
                        >
                            {formError}
                        </p>
                    ) : null}
                    <p className="rounded-[14px] bg-[var(--ocean-glass-subtle)] px-3 py-2.5 text-xs leading-5 text-[var(--ocean-air-text-muted)]">创建后会显示一次 Secret，也可以之后通过单个 Key 的“取回 Secret”操作再次查看。</p>
                </div>
            </OceanDialog>

            <OceanDialog
                open={Boolean(secret)}
                onCancel={() => setSecret(null)}
                title="Key 已创建"
                footer={
                    <div className="flex justify-end gap-2">
                        <Button
                            variant="secondary"
                            onClick={() => {
                                if (secret) copyText(secret.secret, "Secret 已复制");
                            }}
                        >
                            复制 Secret
                        </Button>
                        <Button variant="primary" onClick={() => setSecret(null)}>
                            完成
                        </Button>
                    </div>
                }
                destroyOnHidden
            >
                {secret ? (
                    <div className="grid gap-3 py-2">
                        <p className="text-sm leading-6 text-[var(--ocean-air-text-muted)]">请立即复制并保存。关闭后不会自动保存在浏览器中。</p>
                        <code className="block overflow-x-auto rounded-[14px] border border-[var(--ocean-glass-control-edge)] bg-[var(--ocean-glass-subtle)] p-3 text-xs leading-5 text-[var(--ocean-air-text)]">{secret.secret}</code>
                    </div>
                ) : null}
            </OceanDialog>

            <OceanDialog
                open={Boolean(deleteCandidate)}
                onCancel={() => {
                    if (!deletingId) setDeleteCandidate(null);
                }}
                title="删除 API Key"
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" disabled={Boolean(deletingId)} onClick={() => setDeleteCandidate(null)}>
                            取消
                        </Button>
                        <Button variant="danger" loading={Boolean(deletingId)} onClick={() => void remove()}>
                            删除并立即失效
                        </Button>
                    </div>
                }
                destroyOnHidden
            >
                {deleteCandidate ? (
                    <div className="grid gap-3 py-2">
                        <div className="flex items-start gap-3">
                            <span className="grid size-9 shrink-0 place-items-center rounded-[13px] bg-[color-mix(in_srgb,var(--ocean-air-danger)_10%,transparent)] text-[var(--ocean-air-danger-text)]">
                                <AlertTriangle className="size-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                                <p className="text-sm leading-6 text-[var(--ocean-air-text)]">
                                    确定删除“<span className="font-medium">{deleteCandidate.name}</span>”吗？
                                </p>
                                <p className="mt-1 text-xs leading-5 text-[var(--ocean-air-text-muted)]">删除后该 Key 会立即失效且不可恢复；历史用量和审计记录仍会保留。</p>
                            </div>
                        </div>
                        {actionError ? (
                            <p
                                className="rounded-[14px] border border-[color-mix(in_srgb,var(--ocean-air-danger)_28%,transparent)] bg-[color-mix(in_srgb,var(--ocean-air-danger)_8%,transparent)] px-3 py-2.5 text-xs leading-5 text-[var(--ocean-air-danger-text)]"
                                role="alert"
                            >
                                {actionError}
                            </p>
                        ) : null}
                    </div>
                ) : null}
            </OceanDialog>
        </main>
    );
}

function KeyRow({ item, revealing, deleting, revealed, onReveal, onCopy, onDelete }: { item: DeveloperApiKey; revealing: boolean; deleting: boolean; revealed?: string; onReveal: () => void; onCopy: (value: string) => void; onDelete: () => void }) {
    const status = statusCopy[item.status] ?? { label: "状态未知", tone: "neutral" as const };
    return (
        <article className="rounded-[16px] bg-[color-mix(in_srgb,var(--ocean-air-surface)_30%,transparent)] p-3.5 transition-colors hover:bg-[color-mix(in_srgb,var(--ocean-air-surface)_48%,transparent)] sm:p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-[12px] bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-text-muted)]">
                        <KeyRound className="size-4" />
                    </span>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate text-sm font-medium">{item.name}</h3>
                            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                        </div>
                        <p className="mt-1 font-mono text-xs text-[var(--ocean-air-text-muted)]">
                            {item.prefix}••••{item.last_four}
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-1">
                    <Button variant="ghost" size="sm" loading={revealing} disabled={!item.secret_available || item.status === "expired"} leadingIcon={revealed ? <EyeOff /> : <Eye />} onClick={onReveal}>
                        {revealed ? "隐藏 Secret" : "取回 Secret"}
                    </Button>
                    <Button variant="ghost" size="icon" leadingIcon={<Copy />} aria-label={`复制 ${item.name} 的 Secret`} title="复制 Secret" disabled={!revealed} onClick={() => revealed && onCopy(revealed)} />
                    <Button variant="ghost" size="icon" leadingIcon={<Trash2 />} aria-label={`删除 ${item.name}`} title="删除 Key" loading={deleting} onClick={onDelete} />
                </div>
            </div>
            {revealed ? (
                <div className="mt-3 flex items-center gap-2 rounded-[12px] border border-[var(--ocean-glass-control-edge)] bg-[var(--ocean-glass-subtle)] p-2.5">
                    <code className="min-w-0 flex-1 truncate text-xs text-[var(--ocean-air-text)]">{revealed}</code>
                    <Button variant="secondary" size="sm" onClick={() => onCopy(revealed)}>
                        复制
                    </Button>
                </div>
            ) : null}
            <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-[var(--ocean-air-text-quiet)]">
                <div>
                    <dt className="inline">创建于 </dt>
                    <dd className="inline">{formatDate(item.created_at)}</dd>
                </div>
                {item.expires_at ? (
                    <div>
                        <dt className="inline">到期于 </dt>
                        <dd className="inline">{formatDate(item.expires_at)}</dd>
                    </div>
                ) : (
                    <div>长期有效</div>
                )}
                {item.requests_per_minute ? <div>{item.requests_per_minute.toLocaleString()} req/min</div> : null}
            </dl>
        </article>
    );
}

function formatDate(value: string) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "short", day: "numeric" }).format(date);
}

function readDeveloperError(error: unknown, fallback: string) {
    return error instanceof DeveloperApiError ? error.message : fallback;
}
