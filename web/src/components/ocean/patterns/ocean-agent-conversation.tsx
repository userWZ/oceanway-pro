"use client";

import { Bot, RefreshCw, UserRound } from "lucide-react";
import { type ReactNode } from "react";

import { Avatar, Button, StatusBadge } from "@/components/ui";
import { cn } from "@/lib/utils";

export type OceanConversationAttachment = {
    id: string;
    type: "image" | "video" | "audio";
    label: string;
    url?: string;
};

export type OceanConversationMessage = {
    id: string;
    role: "user" | "assistant";
    content: ReactNode;
    time?: string;
    status?: "ready" | "pending" | "failed";
    attachments?: readonly OceanConversationAttachment[];
};

export type OceanAgentConversationProps = {
    messages: readonly OceanConversationMessage[];
    onRetry?: (message: OceanConversationMessage) => void;
    busy?: boolean;
    className?: string;
};

/** Presentation-only conversation: run identity, billing and API calls stay in the page adapter. */
export function OceanAgentConversation({ messages, onRetry, busy = false, className }: OceanAgentConversationProps) {
    return (
        <div className={cn("grid min-w-0 gap-3", className)} data-ocean-pattern="agent-conversation" aria-busy={busy || undefined}>
            {messages.map((message) => {
                const assistant = message.role === "assistant";
                return (
                    <article key={message.id} className={cn("flex min-w-0 gap-2.5", assistant ? "items-start" : "items-start justify-end")} data-message-role={message.role} data-message-status={message.status ?? "ready"}>
                        {assistant ? (
                            <span className="grid size-8 shrink-0 place-items-center rounded-full border border-[var(--ocean-glass-control-edge)] bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-primary)]">
                                <Bot className="size-4" aria-hidden="true" />
                            </span>
                        ) : null}
                        <div className={cn("min-w-0 max-w-[min(86%,640px)]", assistant ? "order-2" : "order-1")}>
                            <div
                                className={cn(
                                    "rounded-[18px] border px-3.5 py-3 text-[13px] leading-5",
                                    assistant
                                        ? "border-[var(--ocean-glass-control-edge)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_44%,transparent)] text-[var(--ocean-air-text)]"
                                        : "border-transparent bg-[var(--ocean-air-deep)] text-[var(--ocean-air-on-primary)]",
                                )}
                            >
                                <div className="whitespace-pre-wrap break-words">{message.content}</div>
                                {message.attachments?.length ? (
                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                        {message.attachments.map((attachment) => (
                                            <span key={attachment.id} className="rounded-[9px] bg-[color-mix(in_srgb,var(--ocean-air-text)_5%,transparent)] px-2 py-1 text-[10px]">
                                                {attachment.type} · {attachment.label}
                                            </span>
                                        ))}
                                    </div>
                                ) : null}
                            </div>
                            <div className={cn("mt-1.5 flex items-center gap-2 text-[10px] text-[var(--ocean-air-text-quiet)]", assistant ? "justify-start" : "justify-end")}>
                                {message.time ? <span>{message.time}</span> : null}
                                {message.status === "pending" ? <StatusBadge tone="warning">处理中</StatusBadge> : null}
                                {message.status === "failed" ? (
                                    <>
                                        <StatusBadge tone="danger">失败</StatusBadge>
                                        {onRetry ? (
                                            <Button variant="ghost" size="sm" leadingIcon={<RefreshCw />} disabled={busy} onClick={() => onRetry(message)}>
                                                重试
                                            </Button>
                                        ) : null}
                                    </>
                                ) : null}
                            </div>
                        </div>
                        {!assistant ? <Avatar name="OceanWay" size="sm" label="用户头像" className="order-2" /> : null}
                    </article>
                );
            })}
            {!messages.length ? <div className="rounded-[18px] border border-dashed border-[var(--ocean-glass-control-edge)] px-4 py-8 text-center text-xs text-[var(--ocean-air-text-quiet)]">还没有对话内容</div> : null}
        </div>
    );
}
