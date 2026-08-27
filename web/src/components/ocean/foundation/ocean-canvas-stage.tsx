import { type HTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import styles from "./ocean-canvas-stage.module.css";

export type OceanCanvasStageProps = Omit<HTMLAttributes<HTMLElement>, "children" | "title"> & {
    toolbar?: ReactNode;
    children?: ReactNode;
    emptyState?: ReactNode;
    label?: string;
};

/** Visual canvas viewport contract; geometry and persistence remain in Canvas domain code. */
export function OceanCanvasStage({ toolbar, children, emptyState = "选择一个节点或从左侧开始添加内容", label = "创作画布", className, ...props }: OceanCanvasStageProps) {
    const accessibleLabel = props["aria-label"];
    const accessibleLabelledBy = props["aria-labelledby"];
    return (
        <section {...props} className={cn(styles.root, className)} aria-label={accessibleLabel ?? (accessibleLabelledBy ? undefined : label)} data-ocean-component="canvas-stage">
            {toolbar ? (
                <div className={styles.toolbar} role="toolbar" aria-label="画布工具栏">
                    {toolbar}
                </div>
            ) : null}
            <div className={styles.viewport} data-ocean-canvas-viewport="true">
                <div className={styles.surface}>{children ?? <p className={styles.empty}>{emptyState}</p>}</div>
            </div>
        </section>
    );
}
