"use client";

import { ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

import { Panel, PanelHeader, Metric } from "@/components/admin/admin-panel";
import { Button, StatusDot } from "@/components/ui";
import { cn } from "@/lib/utils";

export type OceanAdminMetric = { label: string; value: string | number; detail: string; icon: ReactNode; tone: "slate" | "blue" | "emerald" | "amber" | "cyan" };

export function OceanAdminKit({
    metrics,
    title = "后台面板",
    description = "业务 section 只传入 view model",
    onOpenAuditLog,
    className,
}: {
    metrics: readonly OceanAdminMetric[];
    title?: string;
    description?: string;
    onOpenAuditLog?: () => void;
    className?: string;
}) {
    return (
        <div className={cn("min-w-0", className)} data-ocean-pattern="admin-kit">
            <Panel>
                <PanelHeader title={title} description={description} actions={<StatusDot tone="success" label="权限已验证" />} />
                <div className="grid gap-px bg-[var(--ocean-glass-divider)] sm:grid-cols-2">
                    {metrics.map((metric) => (
                        <Metric key={metric.label} {...metric} />
                    ))}
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-[var(--ocean-glass-divider)] px-4 py-3">
                    <span className="flex items-center gap-2 text-xs text-[var(--ocean-air-text-muted)]">
                        <ShieldCheck className="size-4 text-[var(--ocean-air-primary)]" aria-hidden="true" /> 操作需要保留审计原因
                    </span>
                    {onOpenAuditLog ? (
                        <Button size="sm" variant="ghost" onClick={onOpenAuditLog}>
                            查看日志
                        </Button>
                    ) : null}
                </div>
            </Panel>
        </div>
    );
}
