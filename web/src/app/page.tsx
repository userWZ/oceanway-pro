import { redirect } from "next/navigation";

import { AppWorkspaceShell } from "@/components/layout/app-workspace-shell";
import { getInstallStatus } from "@/lib/server/install-status";
import { getPublicSiteSettings } from "@/lib/server/site-metadata";
import { HomeActionsProvider } from "./home/home-actions";
import { HomeAgentHero } from "./home/home-agent-hero";
import { HomeCta, HomeFooter } from "./home/home-footer";
import { HomeGallery } from "./home/home-gallery";
import { HomeAdvantagesSection, HomeStepsSection } from "./home/home-static-sections";
import styles from "./home/home.module.css";

export const dynamic = "force-dynamic";

export default async function HomePage() {
    const [install, site] = await Promise.all([getInstallStatus(), getPublicSiteSettings()]);
    if (!install.ready) redirect("/install");

    return (
        <HomeActionsProvider initialSite={site}>
            <AppWorkspaceShell>
                <main className={`app-scroll-page ${styles.root}`}>
                    <HomeAgentHero />
                    <div className={styles.contentBand}>
                        <HomeStepsSection />
                        <HomeGallery />
                        <HomeAdvantagesSection />
                        <HomeCta />
                        <HomeFooter />
                    </div>
                </main>
            </AppWorkspaceShell>
        </HomeActionsProvider>
    );
}
