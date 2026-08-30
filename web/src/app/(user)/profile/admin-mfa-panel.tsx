"use client";

import { useState } from "react";
import { App, Button, Input, Modal, QRCode, Tag, Tooltip } from "antd";
import { Copy, KeyRound, ShieldCheck, ShieldOff } from "lucide-react";

import { useCopyText } from "@/hooks/use-copy-text";
import { beginAdminMfaSetup, disableAdminMfa, enableAdminMfa, type AdminMfaSetup } from "@/services/api/admin-mfa";
import { useUserStore } from "@/stores/use-user-store";

import { profileDangerButtonClass, profilePrimaryButtonClass, profileSecondaryButtonClass } from "./profile-elements";
import styles from "./profile-page.module.css";

type Dialog = "setup" | "disable" | null;

export function AdminMfaPanel() {
    const { message } = App.useApp();
    const copyText = useCopyText();
    const user = useUserStore((state) => state.user);
    const setUser = useUserStore((state) => state.setUser);
    const [dialog, setDialog] = useState<Dialog>(null);
    const [currentPassword, setCurrentPassword] = useState("");
    const [token, setToken] = useState("");
    const [setup, setSetup] = useState<AdminMfaSetup | null>(null);
    const [submitting, setSubmitting] = useState(false);

    if (user?.role !== "admin") return null;

    const closeDialog = () => {
        if (submitting) return;
        setDialog(null);
        setCurrentPassword("");
        setToken("");
        setSetup(null);
    };

    const createSetup = async () => {
        setSubmitting(true);
        try {
            setSetup(await beginAdminMfaSetup(currentPassword));
            setCurrentPassword("");
        } catch (error) {
            message.error(error instanceof Error ? error.message : "创建 MFA 设置失败");
        } finally {
            setSubmitting(false);
        }
    };

    const confirmSetup = async () => {
        setSubmitting(true);
        try {
            setUser(await enableAdminMfa(token));
            message.success("管理员 MFA 已启用");
            closeAfterSuccess();
        } catch (error) {
            message.error(error instanceof Error ? error.message : "启用管理员 MFA 失败");
        } finally {
            setSubmitting(false);
        }
    };

    const confirmDisable = async () => {
        setSubmitting(true);
        try {
            setUser(await disableAdminMfa(currentPassword, token));
            message.success("管理员 MFA 已关闭");
            closeAfterSuccess();
        } catch (error) {
            message.error(error instanceof Error ? error.message : "关闭管理员 MFA 失败");
        } finally {
            setSubmitting(false);
        }
    };

    const closeAfterSuccess = () => {
        setDialog(null);
        setCurrentPassword("");
        setToken("");
        setSetup(null);
    };

    return (
        <div className={`${styles.innerSection} max-w-xl space-y-4`} data-profile-inner="admin-mfa">
            <div className={`${styles.innerHeading} sm:items-center`}>
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className={styles.innerTitle}>管理员 MFA</h3>
                        <Tag color={user.mfaEnabled ? "green" : "default"}>{user.mfaEnabled ? "已启用" : "未启用"}</Tag>
                    </div>
                    <p className={styles.innerDescription}>登录管理员账号时验证身份验证器动态码。</p>
                </div>
                {user.mfaEnabled ? (
                    <Button danger className={`${profileDangerButtonClass} shrink-0`} icon={<ShieldOff className="size-4" />} onClick={() => setDialog("disable")}>
                        关闭 MFA
                    </Button>
                ) : (
                    <Button type="primary" className={`${profilePrimaryButtonClass} shrink-0`} icon={<ShieldCheck className="size-4" />} onClick={() => setDialog("setup")}>
                        设置 MFA
                    </Button>
                )}
            </div>

            <Modal
                title={dialog === "disable" ? "关闭管理员 MFA" : "设置管理员 MFA"}
                open={dialog !== null}
                onCancel={closeDialog}
                mask={{ closable: false }}
                closable={{ "aria-label": "关闭" }}
                footer={
                    <div className="flex justify-end gap-2">
                        <Button className={profileSecondaryButtonClass} disabled={submitting} onClick={closeDialog}>
                            取消
                        </Button>
                        {dialog === "setup" && !setup ? (
                            <Button type="primary" className={profilePrimaryButtonClass} loading={submitting} icon={<KeyRound className="size-4" />} onClick={() => void createSetup()}>
                                生成设置
                            </Button>
                        ) : dialog === "setup" ? (
                            <Button type="primary" className={profilePrimaryButtonClass} loading={submitting} icon={<ShieldCheck className="size-4" />} onClick={() => void confirmSetup()}>
                                验证并启用
                            </Button>
                        ) : (
                            <Button danger className={profileDangerButtonClass} loading={submitting} icon={<ShieldOff className="size-4" />} onClick={() => void confirmDisable()}>
                                验证并关闭
                            </Button>
                        )}
                    </div>
                }
            >
                {dialog === "setup" ? (
                    setup ? (
                        <div className={`${styles.innerDialog} space-y-5`} data-profile-inner-dialog="admin-mfa-setup">
                            <div className="flex justify-center" aria-label="管理员 MFA 设置二维码">
                                <QRCode value={setup.uri} type="svg" />
                            </div>
                            <div className="space-y-2">
                                <span className={styles.innerFieldLabel}>手动设置密钥</span>
                                <div className={styles.innerCode}>
                                    <code className="min-w-0 flex-1 break-all text-sm">{setup.secret}</code>
                                    <Tooltip title="复制密钥">
                                        <Button type="text" aria-label="复制 MFA 密钥" icon={<Copy className="size-4" />} onClick={() => copyText(setup.secret, "MFA 密钥已复制")} />
                                    </Tooltip>
                                </div>
                            </div>
                            <TokenInput value={token} onChange={setToken} autoFocus />
                        </div>
                    ) : (
                        <PasswordInput value={currentPassword} onChange={setCurrentPassword} />
                    )
                ) : (
                    <div className={`${styles.innerDialog} space-y-4`} data-profile-inner-dialog="admin-mfa-disable">
                        <PasswordInput value={currentPassword} onChange={setCurrentPassword} />
                        <TokenInput value={token} onChange={setToken} />
                    </div>
                )}
            </Modal>
        </div>
    );
}

function PasswordInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    return (
        <label className="block space-y-2">
            <span className={styles.innerFieldLabel}>当前密码</span>
            <Input.Password value={value} autoComplete="current-password" onChange={(event) => onChange(event.target.value)} />
        </label>
    );
}

function TokenInput({ value, onChange, autoFocus = false }: { value: string; onChange: (value: string) => void; autoFocus?: boolean }) {
    return (
        <label className="block space-y-2">
            <span className={styles.innerFieldLabel}>动态验证码</span>
            <Input value={value} autoFocus={autoFocus} autoComplete="one-time-code" inputMode="numeric" placeholder="输入身份验证器动态码" onChange={(event) => onChange(event.target.value)} />
        </label>
    );
}
