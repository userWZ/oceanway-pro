"use client";

import { Button, Empty, Space, Tabs, Tag } from "antd";
import { RefreshCw } from "lucide-react";

import { SystemChannelEditor } from "@/components/admin/admin-system-channel-editor";
import { OceanDrawer, OceanGlassCard } from "@/components/ocean";
import type { SystemModelChannel } from "@/lib/auth/store";
import { channelProtocolDefinition, channelRequiresApiKey, channelSupportsModelCatalog } from "@/lib/channel-protocol-registry";
import { capabilityLabel, channelModelCapability } from "@/lib/model-routing-config";

import { ChannelStatusBadge } from "./admin-channel-status-badge";
import { channelBindingCount, channelCapabilityLabels, channelProtocolLabel, channelWorkspaceStatus, type ChannelWorkspaceSettings } from "./admin-channel-workspace-model";
import styles from "./admin-channel-surfaces.module.css";

type Props = {
    open: boolean;
    channel?: SystemModelChannel;
    settings: ChannelWorkspaceSettings;
    fetching: boolean;
    onClose: () => void;
    onChange: (patch: Partial<SystemModelChannel>) => void;
    onDelete: () => Promise<boolean>;
    onFetchModels: () => void;
};

export function AdminChannelDetailDrawer({ open, channel, settings, fetching, onClose, onChange, onDelete, onFetchModels }: Props) {
    if (!channel) return null;
    const status = channelWorkspaceStatus(channel);
    return (
        <OceanDrawer className={styles.drawer} rootClassName={styles.drawerRoot} title={channel.name || "渠道详情"} size={720} styles={{ wrapper: { maxWidth: "100vw" } }} open={open} destroyOnHidden onClose={onClose}>
            <Tabs
                className={styles.tabs}
                items={[
                    {
                        key: "overview",
                        label: "概览",
                        children: <ChannelOverview channel={channel} settings={settings} status={status} onFetchModels={onFetchModels} fetching={fetching} />,
                    },
                    {
                        key: "config",
                        label: "渠道配置",
                        children: (
                            <SystemChannelEditor
                                channel={channel}
                                fetching={fetching}
                                onChange={onChange}
                                onDelete={async () => {
                                    if (await onDelete()) onClose();
                                }}
                                onFetchModels={onFetchModels}
                            />
                        ),
                    },
                    { key: "models", label: `上游模型 ${channel.models.length}`, children: <ChannelModels channel={channel} /> },
                ]}
            />
        </OceanDrawer>
    );
}

function ChannelOverview({ channel, settings, status, onFetchModels, fetching }: { channel: SystemModelChannel; settings: ChannelWorkspaceSettings; status: ReturnType<typeof channelWorkspaceStatus>; onFetchModels: () => void; fetching: boolean }) {
    const capabilities = channelCapabilityLabels(channel);
    const canSync = channelSupportsModelCatalog(channel);
    return (
        <div className={styles.drawerBody} data-ocean-channel-surface="detail-overview">
            <div className={styles.detailHeader}>
                <div className="flex flex-wrap items-center gap-2">
                    <ChannelStatusBadge status={status} />
                    <Tag>{channelProtocolLabel(channel)}</Tag>
                    {capabilities.map((capability) => (
                        <Tag key={capability}>{capability}</Tag>
                    ))}
                </div>
                {canSync ? (
                    <Space wrap>
                        <Button icon={<RefreshCw className="size-4" />} loading={fetching} onClick={onFetchModels}>
                            同步模型
                        </Button>
                    </Space>
                ) : (
                    <Tag className="m-0">{channelProtocolDefinition(channel.advancedConfig?.protocol || "auto").builtInModels?.length ? "官方预置模型" : "模型手动维护"}</Tag>
                )}
            </div>
            <OceanGlassCard as="section" variant="card" className={styles.detailFacts} data-ocean-channel-surface="detail-facts" aria-label="渠道信息">
                <OverviewValue label="Base URL" value={channel.baseUrl || "未配置"} />
                <OverviewValue label="凭据" value={channelRequiresApiKey(channel) ? (channel.apiKey || channel.hasApiKey ? "已安全保存" : "未配置") : "无需凭据"} />
                <OverviewValue label="协议" value={channelProtocolLabel(channel)} />
                <OverviewValue label="上游模型" value={`${channel.models.length} 个`} />
                <OverviewValue label="逻辑绑定" value={`${channelBindingCount(channel.id, settings)} 个`} />
                <OverviewValue label="验证方式" value="用户工作台真实调用" />
            </OceanGlassCard>
            <div>
                <div className={styles.sectionTitle}>逻辑模型绑定</div>
                <div className={styles.bindingList}>
                    {settings.logicalModels.flatMap((model) =>
                        model.bindings
                            .filter((binding) => binding.channelId === channel.id)
                            .map((binding) => (
                                <div key={binding.id} className="flex min-w-0 items-center justify-between gap-3 py-2.5 text-sm">
                                    <span className="font-medium text-stone-900 dark:text-stone-100">{model.name}</span>
                                    <span className="min-w-0 truncate text-stone-500 dark:text-stone-400">{binding.upstreamModel}</span>
                                </div>
                            )),
                    )}
                    {!channelBindingCount(channel.id, settings) ? <div className="py-8 text-center text-sm text-stone-500 dark:text-stone-400">尚未绑定逻辑模型</div> : null}
                </div>
            </div>
        </div>
    );
}

function ChannelModels({ channel }: { channel: SystemModelChannel }) {
    return (
        <div className={styles.modelList} data-ocean-channel-surface="detail-models">
            {channel.models.map((model) => (
                <div key={model} className="flex min-w-0 items-center justify-between gap-3 py-3">
                    <span className="min-w-0 truncate text-sm font-medium text-stone-950 dark:text-stone-100">{model}</span>
                    <Tag className="m-0">{capabilityLabel(channelModelCapability(channel, model))}</Tag>
                </div>
            ))}
            {!channel.models.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="还没有上游模型" /> : null}
        </div>
    );
}

function OverviewValue({ label, value }: { label: string; value: string }) {
    return (
        <div className="min-w-0 border-b border-stone-100 pb-3 dark:border-stone-900">
            <div className="text-xs text-stone-500 dark:text-stone-400">{label}</div>
            <div className="mt-1 break-all text-sm font-medium text-stone-950 dark:text-stone-100">{value}</div>
        </div>
    );
}
