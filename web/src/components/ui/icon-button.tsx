"use client";

import { forwardRef, type ReactNode } from "react";

import { Button, type ButtonProps } from "./button";

export type IconButtonProps = Omit<ButtonProps, "children" | "leadingIcon" | "trailingIcon" | "aria-label"> & {
    icon: ReactNode;
    label: string;
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton({ icon, label, size = "icon", ...props }, ref) {
    return (
        <Button {...props} ref={ref} size={size} aria-label={label} title={props.title ?? label}>
            {icon}
        </Button>
    );
});
