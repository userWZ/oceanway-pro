import type { ReactNode } from "react";

import { EmptyState } from "@/components/ui/empty-state";

export function CompactEmptyState({ title, description, icon, action, className }: { title: string; description?: string; icon?: ReactNode; action?: ReactNode; className?: string }) {
    return <EmptyState title={title} description={description} icon={icon} action={action} className={["min-h-16 rounded-lg px-3 py-2.5", className].filter(Boolean).join(" ")} />;
}
