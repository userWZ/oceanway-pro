"use client";

import { Input, Tag, Tooltip } from "antd";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Panel, PanelHeader } from "@/components/admin/admin-panel";
import { groupAdminGenerationChannels, type AdminGenerationChannel } from "@/lib/admin-generation-operations";
import { planningProtocolLabel } from "./generation-operation-task-details";
import { generationOperationThemeClasses } from "./generation-operations-theme";

export function GenerationChannelStatus({ channels, loading }: { channels: AdminGenerationChannel[]; loading: boolean }) {
    const [search, setSearch] = useState("");
    const groups = useMemo(() => groupAdminGenerationChannels(channels, search), [channels, search]);
    const emptyLabel = search.trim() ? "没有匹配渠道、逻辑模型或上游模型" : "暂无渠道绑定";

    return (
        <div data-ocean-generation-surface="channels">
            <Panel>
                <PanelHeader title="渠道运行状态" description="按能力和渠道归组，优先显示冷却、停用与运行异常；数据来自真实业务请求。" />
                <section className="generation-operation-filter border-b p-3 sm:p-4" data-ocean-generation-filter="channels">
                    <Input
                        allowClear
                        value={search}
                        prefix={<Search className="generation-operation-quiet-text size-4" />}
                        placeholder="搜索渠道名 / ID、逻辑模型或上游模型"
                        aria-label="搜索渠道运行状态"
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </section>
                <section className="generation-operation-channel-list space-y-5 p-3 sm:p-4" data-ocean-generation-list="channels">
                    {groups.map((group) => (
                        <section key={group.capability} aria-labelledby={`channel-group-${group.capability}`}>
                            <div className="mb-2.5 flex items-center gap-2">
                                <h3 id={`channel-group-${group.capability}`} className="generation-operation-title-text text-sm font-semibold">
                                    {capabilityLabel(group.capability)}能力
                                </h3>
                                <span className="generation-operation-quiet-text text-xs">{group.channels.length} 个渠道</span>
                            </div>
                            <div className="grid gap-3 lg:grid-cols-2">
                                {group.channels.map((channel) => {
                                    const error = channel.bindings.find((binding) => binding.runtimeHealth.lastError)?.runtimeHealth.lastError;
                                    return (
                                        <article key={`${group.capability}:${channel.id}`} className="generation-operation-channel-card min-w-0 rounded-[20px] border p-3.5" data-ocean-generation-channel-card>
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span className="generation-operation-title-text truncate text-sm font-semibold">{channel.name}</span>
                                                    {channel.cooling ? <Tag className={generationOperationThemeClasses.reviewTag}>冷却中</Tag> : null}
                                                    {channel.disabledBindings ? (
                                                        <Tag className={generationOperationThemeClasses.neutralTag}>{channel.disabledBindings === channel.bindings.length ? "已停用" : `${channel.disabledBindings} 项停用`}</Tag>
                                                    ) : null}
                                                    {!channel.cooling && channel.consecutiveFailures ? <Tag className={generationOperationThemeClasses.reviewTag}>最近异常</Tag> : null}
                                                </div>
                                                <Tooltip title={channel.id}>
                                                    <div className="generation-operation-quiet-text mt-1 truncate font-mono text-[11px]">{channel.id}</div>
                                                </Tooltip>
                                            </div>
                                            {error ? <div className="generation-operation-channel-error mt-3 line-clamp-2 text-xs leading-5">{error}</div> : null}
                                            <div className="generation-operation-binding-list mt-3 divide-y border-t">
                                                {channel.bindings.map((binding) => (
                                                    <div key={`${binding.logicalModelId}:${binding.upstreamModel}`} className="generation-operation-binding py-3 last:pb-0">
                                                        <div className="flex min-w-0 items-center justify-between gap-2">
                                                            <Tooltip title={`${binding.logicalModelId} → ${binding.upstreamModel}`}>
                                                                <div className="generation-operation-muted-text min-w-0 truncate text-xs font-medium">
                                                                    {binding.logicalModelName} → {binding.upstreamModel}
                                                                </div>
                                                            </Tooltip>
                                                            {!binding.enabled ? <Tag className={generationOperationThemeClasses.neutralTag}>绑定停用</Tag> : null}
                                                        </div>
                                                        <div className="generation-operation-muted-text mt-1 text-[11px]">
                                                            {binding.planningRuntime
                                                                ? `规划 ${planningProtocolLabel(binding.planningRuntime.protocol)} · 平均 ${formatDuration(binding.planningRuntime.averageLatencyMs || 0)} · ${binding.planningRuntime.successCount} 成功 / ${binding.planningRuntime.failureCount} 失败`
                                                                : "暂无规划调用样本"}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        </section>
                    ))}
                    {!loading && !groups.length ? <div className="generation-operation-muted-text py-8 text-center text-sm">{emptyLabel}</div> : null}
                    {loading && !channels.length ? <div className="generation-operation-muted-text py-8 text-center text-sm">正在加载渠道状态…</div> : null}
                </section>
            </Panel>
        </div>
    );
}

function capabilityLabel(capability: AdminGenerationChannel["capability"]) {
    return ({ text: "文本", image: "图片", video: "视频", audio: "音频" } as const)[capability];
}

function formatDuration(ms: number) {
    if (!ms) return "0 秒";
    return ms < 60_000 ? `${Math.max(1, Math.round(ms / 1000))} 秒` : `${Math.floor(ms / 60_000)} 分 ${Math.round((ms % 60_000) / 1000)} 秒`;
}
