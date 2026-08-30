import { channelWorkspaceStatusLabel, type ChannelWorkspaceStatus } from "./admin-channel-workspace-model";
import styles from "./admin-channel-surfaces.module.css";

const statusTone: Record<ChannelWorkspaceStatus, "success" | "warning" | "neutral"> = {
    enabled: "success",
    draft: "warning",
    disabled: "neutral",
};

export function ChannelStatusBadge({ status }: { status: ChannelWorkspaceStatus }) {
    return (
        <span className={styles.statusBadge} data-ocean-tone={statusTone[status]} aria-label={`渠道状态：${channelWorkspaceStatusLabel(status)}`}>
            {channelWorkspaceStatusLabel(status)}
        </span>
    );
}
