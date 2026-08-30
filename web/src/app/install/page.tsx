import { redirect } from "next/navigation";

import { getInstallStatus } from "@/lib/server/install-status";
import { getPublicSiteSettings } from "@/lib/server/site-metadata";
import { InstallScrollUnlock } from "./install-scroll-unlock";
import { InstallWizard } from "./install-wizard";

import styles from "./install-page.module.css";

export const dynamic = "force-dynamic";

export default async function InstallPage() {
    const [install, site] = await Promise.all([getInstallStatus(), getPublicSiteSettings()]);
    if (install.ready) redirect("/");

    return (
        <main className={`${styles.page} app-scroll-page`} data-ocean-page="install">
            <InstallScrollUnlock />
            <InstallWizard install={install} initialSite={site} />
        </main>
    );
}
