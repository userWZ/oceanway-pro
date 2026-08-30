"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Button, Pagination, Skeleton, Tag } from "antd";
import { History, MonitorSmartphone, RefreshCw, Wifi } from "lucide-react";

import type { UserLoginEvent } from "@/lib/login-security";
import { listUserLoginEvents } from "@/services/api/login-security";

import { RECORD_PAGE_SIZE, profileSecondaryButtonClass } from "./profile-elements";
import styles from "./profile-page.module.css";

export function LoginSecurityPanel() {
    const { message } = App.useApp();
    const [items, setItems] = useState<UserLoginEvent[]>([]);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);

    const load = useCallback(
        async (targetPage: number) => {
            setLoading(true);
            try {
                const result = await listUserLoginEvents({ page: targetPage, pageSize: RECORD_PAGE_SIZE });
                setItems(result.items);
                setTotal(result.total);
                setPage(result.page);
            } catch (error) {
                message.error(error instanceof Error ? error.message : "登录记录加载失败");
            } finally {
                setLoading(false);
            }
        },
        [message],
    );

    useEffect(() => {
        void load(1);
    }, [load]);

    return (
        <div className={`${styles.innerSection} max-w-xl space-y-4`} data-profile-inner="login-security">
            <div className={styles.innerHeading}>
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <History className={`${styles.innerIcon} size-4`} />
                        <h3 className={styles.innerTitle}>登录记录</h3>
                    </div>
                    <p className={styles.innerDescription}>查看账号最近的成功登录环境。</p>
                </div>
                <Button className={profileSecondaryButtonClass} size="small" icon={<RefreshCw className="size-3.5" />} loading={loading} onClick={() => void load(page)}>
                    刷新
                </Button>
            </div>

            {loading && !items.length ? (
                <Skeleton active paragraph={{ rows: 3 }} />
            ) : items.length ? (
                <div className={styles.innerList}>
                    {items.map((item, index) => (
                        <div key={item.id} className={styles.innerListItem}>
                            <div className="flex min-w-0 items-center justify-between gap-3">
                                <div className={`flex min-w-0 items-center gap-2 ${styles.innerItemTitle}`}>
                                    <Wifi className={`${styles.innerIcon} size-4 shrink-0`} />
                                    <span className="truncate">{item.ip || "网络地址不可用"}</span>
                                </div>
                                {page === 1 && index === 0 ? <Tag color="green">最近登录</Tag> : <span className={styles.innerMeta}>{formatLoginTime(item.createdAt)}</span>}
                            </div>
                            <div className={`mt-2 flex min-w-0 items-start gap-2 ${styles.innerMeta}`}>
                                <MonitorSmartphone className={`${styles.innerIcon} mt-0.5 size-3.5 shrink-0`} />
                                <span className="min-w-0 break-words" title={item.userAgent}>
                                    {item.userAgent || "浏览器标识不可用"}
                                </span>
                            </div>
                            {page === 1 && index === 0 ? <div className={`${styles.innerMeta} mt-1 text-right`}>{formatLoginTime(item.createdAt)}</div> : null}
                        </div>
                    ))}
                </div>
            ) : (
                <div className={styles.innerEmpty}>暂无登录记录</div>
            )}

            {total > RECORD_PAGE_SIZE ? <Pagination size="small" current={page} pageSize={RECORD_PAGE_SIZE} total={total} showSizeChanger={false} onChange={(nextPage) => void load(nextPage)} /> : null}
        </div>
    );
}

function formatLoginTime(value: string) {
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? date.toLocaleString("zh-CN", { hour12: false }) : "-";
}
