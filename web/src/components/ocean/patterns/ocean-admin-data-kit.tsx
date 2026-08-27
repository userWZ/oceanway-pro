"use client";

import { ChevronRight, RefreshCw, ShieldCheck } from "lucide-react";
import { type ReactNode } from "react";

import { Button, EmptyState, LoadingState, StatusBadge } from "@/components/ui";
import { cn } from "@/lib/utils";

import { OceanDrawer } from "../overlays/ocean-overlays";

export type OceanAdminTableColumn = {
    key: string;
    label: string;
    align?: "left" | "center" | "right";
    width?: string;
};

export type OceanAdminTableRow = {
    id: string;
    cells: Readonly<Record<string, ReactNode>>;
    status?: "ready" | "pending" | "warning" | "error";
};

export type OceanAdminTableState = "idle" | "ready" | "loading" | "refreshing" | "empty" | "error" | "forbidden";

export type OceanAdminTableProps = {
    columns: readonly OceanAdminTableColumn[];
    rows: readonly OceanAdminTableRow[];
    state?: OceanAdminTableState;
    error?: ReactNode;
    forbidden?: ReactNode;
    selectedRowId?: string;
    selectedRowIds?: readonly string[];
    selectable?: boolean;
    onRowSelect?: (row: OceanAdminTableRow) => void;
    onSelectionChange?: (rows: readonly OceanAdminTableRow[]) => void;
    onRetry?: () => void;
    caption?: string;
    page?: number;
    pageSize?: number;
    total?: number;
    onPageChange?: (page: number) => void;
    className?: string;
};

/** Semantic table shell for admin view models; sorting/pagination remain at the route boundary. */
export function OceanAdminTable({
    columns,
    rows,
    state,
    error = "数据暂时无法加载",
    forbidden = "当前账号没有访问这些后台数据的权限。",
    selectedRowId,
    selectedRowIds,
    selectable = false,
    onRowSelect,
    onSelectionChange,
    onRetry,
    caption = "后台数据表",
    page,
    pageSize,
    total,
    onPageChange,
    className,
}: OceanAdminTableProps) {
    const resolvedState = state ?? (rows.length ? "ready" : "empty");
    const selectedSet = new Set(selectedRowIds ?? (selectedRowId ? [selectedRowId] : []));
    const canRenderRows = resolvedState === "ready" || resolvedState === "refreshing" || (resolvedState === "loading" && rows.length > 0);
    const isBusy = resolvedState === "loading" || resolvedState === "refreshing";
    const toggleRow = (row: OceanAdminTableRow) => {
        if (!selectable || !onSelectionChange || isBusy) return;
        const nextIds = selectedSet.has(row.id) ? Array.from(selectedSet).filter((id) => id !== row.id) : [...selectedSet, row.id];
        onSelectionChange?.(rows.filter((item) => nextIds.includes(item.id)));
    };
    const firstColumn = columns[0];
    const renderCell = (row: OceanAdminTableRow, column: OceanAdminTableColumn) => {
        const value = row.cells[column.key];
        if (value !== undefined && value !== null) return value;
        if (column.key === "status" && row.status) return <StatusBadge tone={ROW_STATUS_TONE[row.status]}>{ROW_STATUS_LABEL[row.status]}</StatusBadge>;
        return "—";
    };
    return (
        <div
            className={cn("min-w-0 overflow-hidden rounded-[20px] border border-[var(--ocean-glass-control-edge)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_28%,transparent)]", className)}
            data-ocean-pattern="admin-table"
            data-table-state={resolvedState}
            aria-busy={isBusy || undefined}
        >
            {resolvedState === "loading" && !rows.length ? <LoadingState label="正在加载数据" /> : null}
            {resolvedState === "idle" ? (
                <p className="px-3 py-4 text-[11px] text-[var(--ocean-air-text-quiet)]" role="status">
                    等待查询条件…
                </p>
            ) : null}
            {resolvedState === "loading" && rows.length ? <LoadingState label="正在同步数据" compact /> : null}
            {resolvedState === "refreshing" ? <LoadingState label="正在刷新数据" compact /> : null}
            {resolvedState === "error" ? (
                <EmptyState
                    title="数据暂不可用"
                    description={error}
                    action={
                        onRetry ? (
                            <Button variant="secondary" size="sm" leadingIcon={<RefreshCw />} onClick={onRetry}>
                                重试
                            </Button>
                        ) : undefined
                    }
                />
            ) : null}
            {resolvedState === "forbidden" ? <EmptyState title="无法访问数据" description={forbidden} /> : null}
            {resolvedState === "empty" ? <EmptyState title="暂无数据" description="满足条件的记录会显示在这里。" /> : null}
            {canRenderRows ? (
                <>
                    <div className="hidden max-w-full overflow-x-auto md:block">
                        <table className="w-full min-w-[520px] border-collapse text-left text-xs" aria-label={caption}>
                            <caption className="sr-only">{caption}</caption>
                            <thead className="border-b border-[var(--ocean-glass-divider)] text-[var(--ocean-air-text-quiet)]">
                                <tr>
                                    {selectable ? (
                                        <th scope="col" className="w-10 px-3 py-2.5">
                                            <span className="sr-only">选择</span>
                                        </th>
                                    ) : null}
                                    {columns.map((column) => (
                                        <th key={column.key} scope="col" className={cn("px-3 py-2.5 font-medium", column.align === "center" && "text-center", column.align === "right" && "text-right")} style={{ width: column.width }}>
                                            {column.label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--ocean-glass-divider)]">
                                {rows.map((row) => {
                                    const selected = selectedSet.has(row.id);
                                    return (
                                        <tr
                                            key={row.id}
                                            className={cn("text-[var(--ocean-air-text-muted)] transition-colors hover:bg-[var(--ocean-glass-subtle)]", selected && "bg-[color-mix(in_srgb,var(--ocean-air-primary)_7%,transparent)]")}
                                            aria-selected={selected}
                                        >
                                            {selectable ? (
                                                <td className="w-10 px-3 py-3">
                                                    <input type="checkbox" checked={selected} onChange={() => toggleRow(row)} disabled={!onSelectionChange || isBusy} aria-label={`选择 ${row.id}`} />
                                                </td>
                                            ) : null}
                                            {columns.map((column, index) => (
                                                <td key={column.key} className={cn("px-3 py-3", column.align === "center" && "text-center", column.align === "right" && "text-right")}>
                                                    {index === 0 && onRowSelect ? (
                                                        <button
                                                            type="button"
                                                            className="inline-flex max-w-full items-center gap-1 truncate text-left font-medium text-[var(--ocean-air-text)] outline-none hover:text-[var(--ocean-air-text)] focus-visible:rounded focus-visible:ring-2 focus-visible:ring-[var(--ocean-air-focus)]"
                                                            onClick={() => onRowSelect(row)}
                                                            aria-label={`查看 ${String(row.cells[column.key] ?? row.id)}`}
                                                        >
                                                            <span className="truncate">{renderCell(row, column)}</span>
                                                            <ChevronRight className="size-3.5 shrink-0 text-[var(--ocean-air-text-quiet)]" aria-hidden="true" />
                                                        </button>
                                                    ) : (
                                                        renderCell(row, column)
                                                    )}
                                                </td>
                                            ))}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    <div className="grid gap-2 p-3 md:hidden" aria-label={`${caption}（移动版）`}>
                        {rows.map((row) => {
                            const selected = selectedSet.has(row.id);
                            return (
                                <article
                                    key={row.id}
                                    className={cn("rounded-[14px] border border-[var(--ocean-glass-divider)] bg-[var(--ocean-glass-subtle)] p-3", selected && "border-[color-mix(in_srgb,var(--ocean-air-primary)_42%,transparent)]")}
                                    aria-selected={selected}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        {selectable ? (
                                            <label className="inline-flex items-center gap-2 text-[11px] text-[var(--ocean-air-text-muted)]">
                                                <input type="checkbox" checked={selected} onChange={() => toggleRow(row)} disabled={!onSelectionChange || isBusy} aria-label={`选择 ${row.id}`} /> 选择
                                            </label>
                                        ) : null}
                                        {firstColumn && onRowSelect ? (
                                            <Button variant="ghost" size="sm" trailingIcon={<ChevronRight />} onClick={() => onRowSelect(row)}>
                                                查看
                                            </Button>
                                        ) : null}
                                    </div>
                                    <dl className="mt-2 grid gap-2">
                                        {columns.map((column) => (
                                            <div key={column.key} className="grid grid-cols-[minmax(72px,auto)_minmax(0,1fr)] gap-3">
                                                <dt className="text-[11px] text-[var(--ocean-air-text-quiet)]">{column.label}</dt>
                                                <dd className="min-w-0 truncate text-xs text-[var(--ocean-air-text)]">{renderCell(row, column)}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                </article>
                            );
                        })}
                    </div>
                    {page && pageSize && typeof total === "number" && total > pageSize && onPageChange ? (
                        <div className="flex items-center justify-between border-t border-[var(--ocean-glass-divider)] px-3 py-2.5 text-[11px] text-[var(--ocean-air-text-quiet)]">
                            <span>
                                {Math.min(total, (page - 1) * pageSize + 1)}–{Math.min(total, page * pageSize)} / {total}
                            </span>
                            <div className="flex gap-1.5">
                                <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
                                    上一页
                                </Button>
                                <Button variant="ghost" size="sm" disabled={page * pageSize >= total} onClick={() => onPageChange(page + 1)}>
                                    下一页
                                </Button>
                            </div>
                        </div>
                    ) : null}
                </>
            ) : null}
        </div>
    );
}

const ROW_STATUS_LABEL: Record<NonNullable<OceanAdminTableRow["status"]>, string> = { ready: "就绪", pending: "处理中", warning: "需关注", error: "错误" };
const ROW_STATUS_TONE: Record<NonNullable<OceanAdminTableRow["status"]>, "neutral" | "success" | "warning" | "danger"> = { ready: "success", pending: "warning", warning: "warning", error: "danger" };

export type OceanAdminDetailField = { label: string; value: ReactNode };
export type OceanAdminDetailSection = { id: string; title: ReactNode; content: ReactNode };
export type OceanAdminDetailState = "ready" | "loading" | "error" | "forbidden";

export type OceanAdminDetailDrawerProps = {
    open: boolean;
    title: ReactNode;
    subtitle?: ReactNode;
    fields?: readonly OceanAdminDetailField[];
    sections?: readonly OceanAdminDetailSection[];
    state?: OceanAdminDetailState;
    error?: ReactNode;
    onClose: () => void;
    onRetry?: () => void;
    onConfirm?: () => void;
    confirmLabel?: ReactNode;
    confirmLoading?: boolean;
    confirmDisabled?: boolean;
};

/** Controlled detail surface; high-risk actions remain explicit callbacks owned by the page. */
export function OceanAdminDetailDrawer({
    open,
    title,
    subtitle,
    fields = [],
    sections = [],
    state = "ready",
    error = "详情暂时无法加载",
    onClose,
    onRetry,
    onConfirm,
    confirmLabel = "关闭",
    confirmLoading = false,
    confirmDisabled = false,
}: OceanAdminDetailDrawerProps) {
    return (
        <OceanDrawer
            open={open}
            onClose={onClose}
            title={<span className="text-[var(--ocean-air-text)]">{title}</span>}
            size={420}
            data-admin-detail-state={state}
            footer={
                <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-1.5 text-[11px] text-[var(--ocean-air-text-quiet)]">
                        <ShieldCheck className="size-3.5" aria-hidden="true" /> 所有操作保留审计记录
                    </span>
                    <Button variant="secondary" size="sm" loading={confirmLoading} disabled={confirmDisabled} onClick={onConfirm ?? onClose}>
                        {confirmLabel}
                    </Button>
                </div>
            }
        >
            <div className="grid gap-4">
                {subtitle ? <p className="text-xs leading-5 text-[var(--ocean-air-text-muted)]">{subtitle}</p> : null}
                {state === "loading" ? <LoadingState label="正在加载详情" /> : null}
                {state === "error" ? (
                    <EmptyState
                        title="详情暂不可用"
                        description={error}
                        action={
                            onRetry ? (
                                <Button variant="secondary" size="sm" leadingIcon={<RefreshCw />} onClick={onRetry}>
                                    重试
                                </Button>
                            ) : undefined
                        }
                    />
                ) : null}
                {state === "forbidden" ? <EmptyState title="无法访问详情" description={error} /> : null}
                {state === "ready" ? (
                    <>
                        <dl className="grid gap-3">
                            {fields.map((field) => (
                                <div key={field.label} className="grid gap-1 border-b border-[var(--ocean-glass-divider)] pb-3 last:border-b-0">
                                    <dt className="text-[11px] text-[var(--ocean-air-text-quiet)]">{field.label}</dt>
                                    <dd className="text-sm text-[var(--ocean-air-text)]">{field.value}</dd>
                                </div>
                            ))}
                        </dl>
                        {sections.map((section) => (
                            <section key={section.id} className="grid gap-2 border-t border-[var(--ocean-glass-divider)] pt-3">
                                <h4 className="text-xs font-semibold text-[var(--ocean-air-text)]">{section.title}</h4>
                                <div className="text-sm text-[var(--ocean-air-text-muted)]">{section.content}</div>
                            </section>
                        ))}
                        <StatusBadge tone="info">只读详情预览</StatusBadge>
                    </>
                ) : null}
            </div>
        </OceanDrawer>
    );
}
