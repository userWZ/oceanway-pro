import { redirect } from "next/navigation";

import { AuthUserHydrator } from "@/components/auth/auth-user-hydrator";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { parseAdminSection, resolveAdminSection } from "@/components/admin/admin-sections";
import { AdminReturnButton } from "@/components/admin/admin-return-button";
import { UserStatusActions } from "@/components/layout/user-status-actions";
import { OceanGlassCard, OceanReveal, OceanStatusCluster } from "@/components/ocean";
import { getFreshAuthSettings, getPublicUserSummary } from "@/lib/auth/store";
import { getAdminSetupSummary } from "@/lib/server/admin-setup-status";
import { serializeAdminSettingsForUser } from "@/lib/server/admin-channel-config";
import { getAuthenticatedPageAccess } from "@/lib/server/page-access";

import styles from "./admin-page.module.css";

type AdminPageProps = {
    searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminPage({ searchParams }: AdminPageProps) {
    const params = searchParams ? await searchParams : {};
    const requestedSection = parseAdminSection(params.section);
    const access = await getAuthenticatedPageAccess();
    if (!access.user) {
        if (!access.install.database.healthy || access.install.firstAdminRequired) redirect("/install");
        redirect("/login?next=/admin");
    }
    const currentUser = access.user;
    if (currentUser.role !== "admin") redirect("/");
    const initialSection = resolveAdminSection(currentUser, requestedSection);
    if (!initialSection) redirect("/");

    const [settings, userSummary] = await Promise.all([getFreshAuthSettings(), getPublicUserSummary()]);
    const setup = await getAdminSetupSummary({ settings, userSummary });

    return (
        <AuthUserHydrator
            user={{
                id: currentUser.id,
                accountId: currentUser.accountId,
                username: currentUser.username,
                email: currentUser.email,
                displayName: currentUser.displayName,
                bio: currentUser.bio,
                role: currentUser.role,
                adminPermissions: currentUser.adminPermissions,
                status: currentUser.status,
                planId: currentUser.planId,
                planName: currentUser.planName,
                hasActivePlan: currentUser.hasActivePlan,
                pointsBalance: currentUser.pointsBalance,
                mfaEnabled: currentUser.mfaEnabled,
            }}
        >
            <main className={`${styles.page} admin-console-page app-scroll-page relative`} data-ocean-page="admin">
                <AdminDashboard
                    initialUsers={[]}
                    initialUserSummary={userSummary}
                    initialSettings={serializeAdminSettingsForUser(settings, currentUser)}
                    initialPromptCount={0}
                    currentUser={currentUser}
                    initialSection={initialSection}
                    setupSummary={setup}
                    headerActions={
                        <>
                            <OceanReveal className={styles.statusReveal} delay={40} distance={8} scale={0.99}>
                                <OceanGlassCard as="div" variant="control" className={styles.statusSurface}>
                                    <OceanStatusCluster
                                        label="后台运行状态"
                                        items={[
                                            { id: "access", label: "管理员权限", detail: "已验证", tone: "success" },
                                            { id: "storage", label: "数据源", detail: setup.databaseProvider === "postgres" ? "PostgreSQL" : "文件模式", tone: "neutral" },
                                            { id: "setup", label: "初始化", detail: `${setup.percent}%`, tone: setup.percent === 100 ? "success" : "warning" },
                                        ]}
                                    />
                                </OceanGlassCard>
                            </OceanReveal>
                            <AdminReturnButton />
                            <UserStatusActions initialUser={currentUser} />
                        </>
                    }
                />
            </main>
        </AuthUserHydrator>
    );
}
