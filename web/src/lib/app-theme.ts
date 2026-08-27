import type { ThemeConfig } from "antd";
import { theme as antdTheme } from "antd";

import { oceanAirPalette } from "./ocean-air-theme";

const oceanAir = {
    light: {
        primary: oceanAirPalette.light.primary,
        primaryHover: oceanAirPalette.light.primaryHover,
        primaryText: oceanAirPalette.light.onPrimary,
        success: oceanAirPalette.light.success,
        warning: oceanAirPalette.light.warning,
        danger: oceanAirPalette.light.danger,
        menuBg: oceanAirPalette.light.surfaceSoft,
        menuText: oceanAirPalette.light.deep,
        selectActiveBg: oceanAirPalette.light.surfaceSoft,
        selectSelectedBg: "transparent",
        selectText: oceanAirPalette.light.text,
        selectBorder: oceanAirPalette.light.borderStrong,
        selectOutline: "rgba(0, 122, 255, 0.14)",
        selectShadow: "0 12px 32px rgba(31, 46, 70, 0.10)",
        tableSelectedBg: "rgba(0, 122, 255, 0.07)",
        tableSelectedHoverBg: "rgba(0, 122, 255, 0.11)",
        layoutBg: oceanAirPalette.light.background,
        containerBg: oceanAirPalette.light.surface,
        border: oceanAirPalette.light.border,
        text: oceanAirPalette.light.text,
        textSecondary: oceanAirPalette.light.textMuted,
    },
    dark: {
        primary: oceanAirPalette.dark.primary,
        primaryHover: oceanAirPalette.dark.primaryHover,
        primaryText: oceanAirPalette.dark.onPrimary,
        success: oceanAirPalette.dark.success,
        warning: oceanAirPalette.dark.warning,
        danger: oceanAirPalette.dark.danger,
        menuBg: oceanAirPalette.dark.surfaceSoft,
        menuText: oceanAirPalette.dark.text,
        selectActiveBg: oceanAirPalette.dark.surfaceSoft,
        selectSelectedBg: "transparent",
        selectText: oceanAirPalette.dark.text,
        selectBorder: oceanAirPalette.dark.borderStrong,
        selectOutline: "rgba(10, 132, 255, 0.16)",
        selectShadow: "0 16px 34px rgba(0, 0, 0, 0.34)",
        tableSelectedBg: "rgba(10, 132, 255, 0.10)",
        tableSelectedHoverBg: "rgba(10, 132, 255, 0.15)",
        layoutBg: oceanAirPalette.dark.background,
        containerBg: oceanAirPalette.dark.surface,
        border: oceanAirPalette.dark.border,
        text: oceanAirPalette.dark.text,
        textSecondary: oceanAirPalette.dark.textMuted,
    },
};

export function getAntThemeConfig(dark: boolean): ThemeConfig {
    const color = dark ? oceanAir.dark : oceanAir.light;

    return {
        algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        cssVar: { key: dark ? "vozeb-pro-dark" : "vozeb-pro-light" },
        token: {
            colorPrimary: color.primary,
            colorInfo: color.primary,
            colorSuccess: color.success,
            colorWarning: color.warning,
            colorError: color.danger,
            // Links stay neutral in Ocean Air; action blue is reserved for
            // hover/focus and explicit controls rather than body copy.
            colorLink: color.text,
            colorLinkHover: color.primaryHover,
            colorLinkActive: color.text,
            colorTextLightSolid: color.primaryText,
            colorBgLayout: color.layoutBg,
            colorBgContainer: color.containerBg,
            colorBorder: color.border,
            colorText: color.text,
            colorTextSecondary: color.textSecondary,
            borderRadius: 14,
        },
        components: {
            Button: {
                primaryShadow: "none",
            },
            Menu: {
                itemActiveBg: color.menuBg,
                itemHoverBg: color.menuBg,
                itemSelectedBg: color.menuBg,
                itemSelectedColor: color.menuText,
                darkItemHoverBg: oceanAir.dark.menuBg,
                darkItemSelectedBg: oceanAir.dark.menuBg,
                darkItemSelectedColor: oceanAir.dark.menuText,
            },
            Select: {
                activeBorderColor: color.selectBorder,
                activeOutlineColor: color.selectOutline,
                borderRadiusLG: 14,
                borderRadiusSM: 10,
                boxShadowSecondary: color.selectShadow,
                controlItemBgActiveHover: color.selectSelectedBg,
                hoverBorderColor: color.selectBorder,
                optionActiveBg: color.selectActiveBg,
                optionHeight: 32,
                optionPadding: "5px 10px",
                optionSelectedBg: color.selectSelectedBg,
                optionSelectedColor: color.selectText,
                optionSelectedFontWeight: 400,
            },
            Cascader: {
                borderRadiusLG: 14,
                borderRadiusSM: 10,
                boxShadowSecondary: color.selectShadow,
                controlItemBgHover: color.selectActiveBg,
                optionPadding: "5px 10px",
                optionSelectedBg: color.selectSelectedBg,
                optionSelectedColor: color.selectText,
                optionSelectedFontWeight: 400,
            },
            TreeSelect: {
                borderRadiusLG: 14,
                borderRadiusSM: 10,
                boxShadowSecondary: color.selectShadow,
                nodeHoverBg: color.selectActiveBg,
                nodeHoverColor: color.selectText,
                nodeSelectedBg: color.selectSelectedBg,
                nodeSelectedColor: color.selectText,
            },
            Table: {
                rowSelectedBg: color.tableSelectedBg,
                rowSelectedHoverBg: color.tableSelectedHoverBg,
            },
        },
    };
}
