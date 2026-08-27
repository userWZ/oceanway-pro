"use client";

import { Table, type TableProps } from "antd";
import { type ReactNode } from "react";

import { cn } from "@/lib/utils";

import styles from "./ocean-data-table.module.css";

export type OceanDataTableProps<RecordType extends object = Record<string, unknown>> = TableProps<RecordType> & {
    error?: ReactNode;
    emptyState?: ReactNode;
};

/** Thin Ant Table adapter: keeps sorting/pagination semantics in Ant, owns only Ocean tokens. */
export function OceanDataTable<RecordType extends object = Record<string, unknown>>({ error, emptyState, locale, className, ...props }: OceanDataTableProps<RecordType>) {
    const resolvedLocale = { ...locale, emptyText: error ?? emptyState ?? locale?.emptyText ?? "暂无数据" };
    const tableProps = error ? { ...props, loading: false } : props;
    return (
        <div
            className={cn(styles.root, className)}
            data-ocean-component="data-table"
            data-ocean-state={error ? "error" : props.loading ? "loading" : props.dataSource?.length ? "ready" : "empty"}
            aria-busy={error ? undefined : props.loading ? "true" : undefined}
        >
            <Table<RecordType> {...tableProps} locale={resolvedLocale} />
        </div>
    );
}
