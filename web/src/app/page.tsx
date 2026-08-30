import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AppWorkspaceShell } from "@/components/layout/app-workspace-shell";
import { getInstallStatus } from "@/lib/server/install-status";
import { getPublicSiteSettings } from "@/lib/server/site-metadata";
import { HomeActionsProvider } from "./home/home-actions";
import { HomeWorkspace } from "./home/home-workspace";

export const dynamic = "force-dynamic";

export default async function HomePage() {
    const [install, site] = await Promise.all([getInstallStatus(), getPublicSiteSettings()]);
    if (!install.ready) redirect("/install");

    return (
        <HomeActionsProvider initialSite={site}>
            <AppWorkspaceShell>
                <Suspense fallback={<div className="h-full min-h-0" aria-busy="true" />}>
                    <HomeWorkspace />
                </Suspense>
            </AppWorkspaceShell>
        </HomeActionsProvider>
    );
}
