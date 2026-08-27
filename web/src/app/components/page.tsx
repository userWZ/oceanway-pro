import type { Metadata } from "next";

import { AppWorkspaceShell } from "@/components/layout/app-workspace-shell";
import { ComponentShowcase } from "./component-showcase";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
    title: "组件实验室",
    description: "OceanWay 可复用玻璃材质、动效与多模态组件展示。",
};

export default function ComponentsPage() {
    return (
        <AppWorkspaceShell>
            <ComponentShowcase />
        </AppWorkspaceShell>
    );
}
