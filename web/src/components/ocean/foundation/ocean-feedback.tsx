"use client";

import { Check, CircleAlert, CircleCheck, Info, Minus, TriangleAlert, X } from "lucide-react";
import {
    cloneElement,
    forwardRef,
    isValidElement,
    useEffect,
    useId,
    useRef,
    useState,
    type ButtonHTMLAttributes,
    type ChangeEvent,
    type CSSProperties,
    type HTMLAttributes,
    type InputHTMLAttributes,
    type MouseEvent,
    type ReactElement,
    type ReactNode,
    type Ref,
} from "react";

import { cn } from "@/lib/utils";

import styles from "./ocean-feedback.module.css";

export type OceanNoticeTone = "neutral" | "info" | "success" | "warning" | "danger";

export type OceanNoticeProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
    tone?: OceanNoticeTone;
    title?: ReactNode;
    description?: ReactNode;
    icon?: ReactNode;
    action?: ReactNode;
    dismissible?: boolean;
    onDismiss?: () => void;
    role?: "status" | "alert";
};

const NOTICE_ICONS: Record<OceanNoticeTone, ReactNode> = {
    neutral: <Info aria-hidden="true" />,
    info: <Info aria-hidden="true" />,
    success: <CircleCheck aria-hidden="true" />,
    warning: <TriangleAlert aria-hidden="true" />,
    danger: <CircleAlert aria-hidden="true" />,
};

/**
 * A presentational inline notice for loading, permission and operation
 * summaries. It intentionally does not own a toast store or dismissal timer.
 */
export function OceanNotice({ tone = "neutral", title, description, icon, action, dismissible = false, onDismiss, role, className, children, ...props }: OceanNoticeProps) {
    const resolvedRole = role ?? (tone === "danger" || tone === "warning" ? "alert" : "status");
    return (
        <div {...props} className={cn(styles.notice, className)} data-ocean-component="notice" data-tone={tone} role={resolvedRole} aria-live={resolvedRole === "alert" ? "assertive" : "polite"}>
            <span className={styles.noticeIcon} aria-hidden="true">
                {icon ?? NOTICE_ICONS[tone]}
            </span>
            <span className={styles.noticeBody}>
                {title ? <strong className={styles.noticeTitle}>{title}</strong> : null}
                {description ? <span className={styles.noticeDescription}>{description}</span> : null}
                {children ? <span className={styles.noticeDescription}>{children}</span> : null}
                {action ? <span className={styles.noticeAction}>{action}</span> : null}
            </span>
            {dismissible && onDismiss ? (
                <button type="button" className={styles.dismiss} aria-label="关闭提示" onClick={onDismiss}>
                    <X aria-hidden="true" />
                </button>
            ) : null}
        </div>
    );
}

export type OceanTooltipSide = "top" | "right" | "bottom" | "left";

export type OceanTooltipProps = Omit<HTMLAttributes<HTMLSpanElement>, "content"> & {
    content: ReactNode;
    side?: OceanTooltipSide;
    delayMs?: number;
    disabled?: boolean;
    children: ReactNode;
};

/** CSS-first tooltip that keeps the trigger's native keyboard semantics. */
export function OceanTooltip({ content, side = "top", delayMs = 120, disabled = false, children, className, style, ...props }: OceanTooltipProps) {
    const tooltipId = `ocean-tooltip-${useId().replace(/:/g, "")}`;
    const trigger = renderTooltipTrigger(children, disabled ? undefined : tooltipId);
    const tooltipStyle = { ...style, "--ocean-tooltip-delay": `${Math.max(0, delayMs)}ms` } as CSSProperties;
    return (
        <span {...props} className={cn(styles.tooltipRoot, className)} data-ocean-component="tooltip" data-disabled={disabled ? "true" : "false"} style={tooltipStyle}>
            <span className={styles.tooltipTrigger}>{trigger}</span>
            {!disabled ? (
                <span id={tooltipId} className={styles.tooltipBubble} data-side={side} role="tooltip">
                    {content}
                </span>
            ) : null}
        </span>
    );
}

function renderTooltipTrigger(children: ReactNode, tooltipId?: string) {
    if (!tooltipId || !isValidElement(children)) return children;
    const element = children as ReactElement<{ "aria-describedby"?: string }>;
    const previous = element.props["aria-describedby"];
    const describedBy = [previous, tooltipId].filter(Boolean).join(" ");
    return cloneElement(element, { "aria-describedby": describedBy });
}

export type OceanSwitchProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "onChange"> & {
    label: ReactNode;
    description?: ReactNode;
    checked?: boolean;
    defaultChecked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    size?: "sm" | "md";
};

export function OceanSwitch({ label, description, checked, defaultChecked = false, onCheckedChange, size = "sm", className, disabled = false, onClick, ...props }: OceanSwitchProps) {
    const [internalChecked, setInternalChecked] = useState(defaultChecked);
    const labelId = `ocean-switch-label-${useId().replace(/:/g, "")}`;
    const descriptionId = description ? `${labelId}-description` : undefined;
    const isChecked = checked ?? internalChecked;
    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
        if (!disabled) {
            const next = !isChecked;
            if (checked === undefined) setInternalChecked(next);
            onCheckedChange?.(next);
        }
        onClick?.(event);
    };

    return (
        <button
            {...props}
            type="button"
            disabled={disabled}
            className={cn(styles.switch, className)}
            data-ocean-component="switch"
            data-size={size}
            data-checked={isChecked ? "true" : "false"}
            data-state={isChecked ? "checked" : "unchecked"}
            data-disabled={disabled ? "true" : "false"}
            role="switch"
            aria-checked={isChecked}
            aria-labelledby={labelId}
            aria-describedby={descriptionId}
            onClick={handleClick}
        >
            <span className={styles.switchTrack} aria-hidden="true">
                <span className={styles.switchThumb} />
            </span>
            <span className={styles.switchCopy}>
                <span id={labelId} className={styles.switchLabel}>
                    {label}
                </span>
                {description ? (
                    <span id={descriptionId} className={styles.switchDescription}>
                        {description}
                    </span>
                ) : null}
            </span>
        </button>
    );
}

export type OceanCheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children" | "onChange"> & {
    label: ReactNode;
    description?: ReactNode;
    indeterminate?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
};

export const OceanCheckbox = forwardRef<HTMLInputElement, OceanCheckboxProps>(function OceanCheckbox({ label, description, indeterminate = false, checked, defaultChecked, onCheckedChange, onChange, disabled = false, className, ...props }, forwardedRef) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [internalChecked, setInternalChecked] = useState(Boolean(defaultChecked));
    const labelId = `ocean-checkbox-label-${useId().replace(/:/g, "")}`;
    const descriptionId = description ? `${labelId}-description` : undefined;
    useEffect(() => {
        if (inputRef.current) inputRef.current.indeterminate = indeterminate;
    }, [indeterminate]);

    const setRefs = (node: HTMLInputElement | null) => {
        inputRef.current = node;
        assignRef(forwardedRef, node);
    };

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        if (checked === undefined) setInternalChecked(event.target.checked);
        onCheckedChange?.(event.target.checked);
        onChange?.(event);
    };

    return (
        <label className={cn(styles.checkbox, className)} data-ocean-component="checkbox" data-disabled={disabled ? "true" : "false"} data-indeterminate={indeterminate ? "true" : "false"}>
            <input
                {...props}
                ref={setRefs}
                type="checkbox"
                disabled={disabled}
                className={styles.checkboxInput}
                onChange={handleChange}
                aria-describedby={descriptionId}
                aria-labelledby={labelId}
                {...(checked === undefined ? { defaultChecked } : { checked })}
            />
            <span className={styles.checkboxBox} aria-hidden="true">
                {indeterminate ? <Minus /> : <Check />}
            </span>
            <span className={styles.checkboxCopy}>
                <span id={labelId} className={styles.checkboxLabel}>
                    {label}
                </span>
                {description ? (
                    <span id={descriptionId} className={styles.checkboxDescription}>
                        {description}
                    </span>
                ) : null}
            </span>
        </label>
    );
});

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
    if (typeof ref === "function") ref(value);
    else if (ref) ref.current = value;
}
