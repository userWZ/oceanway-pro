"use client";

import Link from "next/link";
import { ArrowUpRight, CheckCircle2, CircleDashed, ShieldAlert, Waypoints } from "lucide-react";

import { OCEANWAY_MIGRATION_ITEMS, OCEANWAY_MIGRATION_STATUS_LABEL, summarizeOceanWayMigration, type OceanWayMigrationStatus } from "@/lib/oceanway/migration-manifest";
import { OCEANWAY_RETAIL_GATEWAY } from "@/lib/oceanway/retail-gateway";
import { Panel, PanelHeader } from "./admin-panel";

const statusStyle: Record<OceanWayMigrationStatus, string> = {
    adopted: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300",
    adapted: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/10 dark:text-blue-300",
    planned: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300",
    blocked: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300",
};

export function AdminRetailMigrationSection() {
    const summary = summarizeOceanWayMigration();
    return (
        <div className="space-y-4">
            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Metric label="直接沿用" value={summary.adopted} icon={<CheckCircle2 />} />
                <Metric label="已适配" value={summary.adapted} icon={<Waypoints />} />
                <Metric label="待接入" value={summary.planned} icon={<CircleDashed />} />
                <Metric label="受闸门保护" value={summary.blocked} icon={<ShieldAlert />} />
            </section>

            <Panel>
                <PanelHeader title="迁移清单" description="第一切片只迁移可见品牌、主页 Agent、画布和后台壳；真实身份、Key、账本与历史数据保持隔离。" />
                <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {OCEANWAY_MIGRATION_ITEMS.map((item) => (
                        <article key={item.id} className="grid gap-3 p-4 lg:grid-cols-[190px_minmax(0,1fr)_auto] lg:items-start lg:p-5">
                            <div>
                                <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">{item.label}</h3>
                                <p className="mt-1 text-[11px] leading-5 text-zinc-400 dark:text-zinc-500">{item.id}</p>
                            </div>
                            <div className="min-w-0 text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                                <p>
                                    <span className="text-zinc-400 dark:text-zinc-500">来源：</span>
                                    {item.source}
                                </p>
                                <p>
                                    <span className="text-zinc-400 dark:text-zinc-500">目标：</span>
                                    {item.target}
                                </p>
                                <p className="mt-1.5">{item.note}</p>
                            </div>
                            <span className={`inline-flex w-fit rounded-full border px-2.5 py-1 text-[11px] font-medium ${statusStyle[item.status]}`}>{OCEANWAY_MIGRATION_STATUS_LABEL[item.status]}</span>
                        </article>
                    ))}
                </div>
            </Panel>

            <section className="grid gap-3 lg:grid-cols-2">
                <Panel>
                    <PanelHeader title="单一 Retail 网关" description="VOZEB Web 只通过 OceanWay Retail 服务访问模型与业务事实。" />
                    <div className="space-y-2 p-4 text-xs leading-6 text-zinc-600 dark:text-zinc-400 sm:p-5">
                        <p>
                            公开主机：<code className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">{OCEANWAY_RETAIL_GATEWAY.publicHost}</code>
                        </p>
                        <p>浏览器不接收内部 Token；禁止从本应用直接调用 Provider、Channel、Group 或账号池。</p>
                    </div>
                </Panel>
                <Panel>
                    <PanelHeader title="AGPL 开源边界" description="本项目直接基于 VOZEB-PRO 修改，网络部署必须向用户提供对应运行版本源码。" />
                    <div className="p-4 sm:p-5">
                        <Link
                            href="/open-source"
                            className="inline-flex items-center gap-2 rounded-md border border-zinc-300 px-3 py-2 text-xs font-medium text-zinc-800 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
                        >
                            查看开源与源码说明 <ArrowUpRight className="size-3.5" />
                        </Link>
                    </div>
                </Panel>
            </section>
        </div>
    );
}

function Metric({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
    return (
        <div className="flex min-h-24 items-center justify-between rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">{label}</p>
                <p className="mt-2 text-2xl font-semibold tabular-nums text-zinc-950 dark:text-zinc-100">{value}</p>
            </div>
            <span className="text-zinc-400 [&>svg]:size-5 dark:text-zinc-500">{icon}</span>
        </div>
    );
}
