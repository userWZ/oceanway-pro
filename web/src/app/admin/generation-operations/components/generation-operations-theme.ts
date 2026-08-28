export const generationOperationThemeClasses = {
    neutralTag: "generation-operation-tag generation-operation-tag-neutral m-0",
    reviewTag: "generation-operation-tag generation-operation-tag-review m-0",
    reviewPanel: "generation-operation-review-panel rounded-[18px] px-3 py-2.5 text-sm leading-6",
    selectedAction: "generation-operation-action generation-operation-action-selected",
    idleAction: "generation-operation-action generation-operation-action-idle",
    textarea: "generation-operation-textarea",
    primaryButton: "generation-operation-primary-button",
    secondaryButton: "generation-operation-secondary-button",
    mutedText: "generation-operation-muted-text",
    quietText: "generation-operation-quiet-text",
    titleText: "generation-operation-title-text",
    dangerIcon: "generation-operation-danger-icon",
    warningIcon: "generation-operation-warning-icon",
} as const;

const statusClasses: Record<string, string> = {
    running: "generation-operation-tag generation-operation-tag-running m-0",
    error: "generation-operation-tag generation-operation-tag-error m-0",
    success: "generation-operation-tag generation-operation-tag-success m-0",
};

export function generationOperationStatusTagClass(status: string) {
    return statusClasses[status] || generationOperationThemeClasses.neutralTag;
}
