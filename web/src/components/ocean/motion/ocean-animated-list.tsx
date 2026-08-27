import { type CSSProperties, type HTMLAttributes, type Key, type ReactNode } from "react";

import styles from "./ocean-animated-list.module.css";

export type OceanAnimatedListProps<Item> = Omit<HTMLAttributes<HTMLUListElement>, "children"> & {
    items: readonly Item[];
    renderItem: (item: Item, index: number) => ReactNode;
    getKey?: (item: Item, index: number) => Key;
    staggerMs?: number;
    maxAnimatedItems?: number;
    disabled?: boolean;
};

/** Local-root list entrance inspired by React Bits AnimatedList; no global key handlers or observers. */
export function OceanAnimatedList<Item>({ items, renderItem, getKey = (_item, index) => index, staggerMs = 45, maxAnimatedItems = 12, disabled = false, className, ...props }: OceanAnimatedListProps<Item>) {
    const safeStagger = Number.isFinite(staggerMs) ? Math.max(0, Math.min(120, staggerMs)) : 45;
    const safeMaxAnimatedItems = Number.isFinite(maxAnimatedItems) ? Math.max(0, Math.floor(maxAnimatedItems)) : 12;
    return (
        <ul {...props} className={[styles.root, className].filter(Boolean).join(" ")} data-ocean-motion="animated-list" data-ocean-effect-disabled={disabled ? "true" : "false"}>
            {items.map((item, index) => {
                const animateItem = !disabled && index < safeMaxAnimatedItems;
                return (
                    <li
                        key={getKey(item, index)}
                        className={[styles.item, animateItem ? styles.itemAnimated : undefined].filter(Boolean).join(" ")}
                        style={{ "--ocean-list-delay": `${Math.min(600, safeStagger * Math.max(0, Math.min(index, Math.max(0, safeMaxAnimatedItems - 1))))}ms` } as CSSProperties}
                    >
                        {renderItem(item, index)}
                    </li>
                );
            })}
        </ul>
    );
}
