"use client";

import { useState, type ImgHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export type AvatarProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "alt"> & {
    name?: string;
    label?: string;
    size?: "sm" | "md" | "lg";
};

const avatarSizes = { sm: "size-7 text-[10px]", md: "size-9 text-xs", lg: "size-12 text-sm" } as const;

export function Avatar({ src, name = "", label, size = "md", className, onError, ...props }: AvatarProps) {
    const [failed, setFailed] = useState(false);
    const initials =
        name
            .trim()
            .split(/\s+/)
            .map((part) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase() || "OW";
    if (!src || failed)
        return (
            <span
                className={cn("grid shrink-0 place-items-center rounded-full bg-[var(--ocean-air-deep)] font-medium text-[var(--ocean-air-on-primary)]", avatarSizes[size], className)}
                role="img"
                aria-label={label || name || "头像"}
                data-ui="avatar-fallback"
            >
                {initials}
            </span>
        );
    return (
        <img
            {...props}
            src={src}
            alt={label || name || "头像"}
            onError={(event) => {
                setFailed(true);
                onError?.(event);
            }}
            className={cn("shrink-0 rounded-full object-cover", avatarSizes[size], className)}
            data-ui="avatar"
        />
    );
}
