import { type HTMLAttributes, type MouseEvent, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import styles from "./ocean-content-card.module.css";

export type OceanContentCardProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
    title: ReactNode;
    description?: ReactNode;
    meta?: ReactNode;
    media?: ReactNode;
    action?: ReactNode;
    selected?: boolean;
    interactive?: boolean;
    onOpen?: () => void;
};

/** Content-first card for recent canvases, projects and media previews. */
export function OceanContentCard({ title, description, meta, media, action, selected = false, interactive, onOpen, className, onClick, onKeyDown, ...props }: OceanContentCardProps) {
    const isInteractive = Boolean(onOpen) && interactive !== false;
    const handleClick = (event: MouseEvent<HTMLElement>) => {
        onClick?.(event);
    };

    const body = (
        <>
            {media ? <div className={styles.media}>{media}</div> : null}
            <div className={styles.copy}>
                <strong className={styles.title}>{title}</strong>
                {description ? <p className={styles.description}>{description}</p> : null}
                {meta ? <span className={styles.meta}>{meta}</span> : null}
            </div>
        </>
    );

    return (
        <article
            {...props}
            className={cn(styles.root, isInteractive && styles.interactive, selected && styles.selected, className)}
            data-ocean-component="content-card"
            data-ocean-interactive={isInteractive ? "true" : "false"}
            onClick={handleClick}
            onKeyDown={onKeyDown}
        >
            {isInteractive ? (
                <button type="button" className={styles.body} onClick={() => onOpen?.()}>
                    {body}
                </button>
            ) : (
                body
            )}
            {action ? (
                <div className={styles.action} onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
                    {action}
                </div>
            ) : null}
        </article>
    );
}
