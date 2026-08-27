import { useId, type HTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import styles from "./ocean-context-rail.module.css";

export type OceanContextRailProps = Omit<HTMLAttributes<HTMLElement>, "title" | "children"> & {
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
    children?: ReactNode;
    /** Use a non-landmark group when the rail is embedded inside another named region. */
    landmark?: boolean;
};

/** Bounded auxiliary rail for project, asset and notice context. */
export function OceanContextRail({ title, description, actions, children, landmark = true, className, ...props }: OceanContextRailProps) {
    const titleId = useId();
    const hasAccessibleName = Boolean(props["aria-label"] || props["aria-labelledby"]);
    const Root = landmark ? "aside" : "div";
    return (
        <Root
            {...props}
            role={landmark ? props.role : "group"}
            aria-label={hasAccessibleName ? props["aria-label"] : undefined}
            aria-labelledby={hasAccessibleName ? props["aria-labelledby"] : titleId}
            className={cn(styles.root, className)}
            data-ocean-component="context-rail"
        >
            <header className={styles.header}>
                <div>
                    <strong id={titleId} className={styles.title}>
                        {title}
                    </strong>
                    {description ? <p className={styles.description}>{description}</p> : null}
                </div>
                {actions ? <div className={styles.actions}>{actions}</div> : null}
            </header>
            <div className={styles.body}>{children}</div>
        </Root>
    );
}
