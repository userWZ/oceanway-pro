import type { ThemeConfig } from "antd";
import { theme as antdTheme } from "antd";

import { oceanAirPalette } from "./ocean-air-theme";

const oceanAir = {
    light: {
        primary: oceanAirPalette.light.primary,
        primaryHover: oceanAirPalette.light.primaryHover,
        primaryText: oceanAirPalette.light.primaryText,
        menuBg: oceanAirPalette.light.surfaceSoft,
        menuText: oceanAirPalette.light.deep,
        selectActiveBg: oceanAirPalette.light.surfaceSoft,
        selectSelectedBg: "transparent",
        selectText: oceanAirPalette.light.text,
        selectBorder: oceanAirPalette.light.borderStrong,
        selectOutline: "rgba(14, 165, 198, 0.12)",
        selectShadow: "0 8px 24px rgba(8, 126, 164, 0.10), 0 2px 6px rgba(8, 126, 164, 0.05)",
        tableSelectedBg: "rgba(8, 126, 164, 0.07)",
        tableSelectedHoverBg: "rgba(8, 126, 164, 0.11)",
        layoutBg: oceanAirPalette.light.background,
        containerBg: oceanAirPalette.light.surface,
        border: oceanAirPalette.light.border,
        text: oceanAirPalette.light.text,
        textSecondary: oceanAirPalette.light.textMuted,
    },
    dark: {
        primary: oceanAirPalette.dark.primary,
        primaryHover: oceanAirPalette.dark.primaryHover,
        primaryText: oceanAirPalette.dark.primaryText,
        menuBg: oceanAirPalette.dark.surfaceSoft,
        menuText: oceanAirPalette.dark.text,
        selectActiveBg: oceanAirPalette.dark.surfaceSoft,
        selectSelectedBg: "transparent",
        selectText: oceanAirPalette.dark.text,
        selectBorder: oceanAirPalette.dark.borderStrong,
        selectOutline: "rgba(103, 232, 249, 0.12)",
        selectShadow: "0 12px 28px rgba(0, 0, 0, 0.30), 0 2px 8px rgba(56, 189, 248, 0.08)",
        tableSelectedBg: "rgba(76, 201, 240, 0.10)",
        tableSelectedHoverBg: "rgba(76, 201, 240, 0.15)",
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
            colorLink: color.primary,
            colorLinkHover: color.primaryHover,
            colorLinkActive: color.primary,
            colorTextLightSolid: color.primaryText,
            colorBgLayout: color.layoutBg,
            colorBgContainer: color.containerBg,
            colorBorder: color.border,
            colorText: color.text,
            colorTextSecondary: color.textSecondary,
            borderRadius: 8,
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
                borderRadiusLG: 8,
                borderRadiusSM: 6,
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
                borderRadiusLG: 8,
                borderRadiusSM: 6,
                boxShadowSecondary: color.selectShadow,
                controlItemBgHover: color.selectActiveBg,
                optionPadding: "5px 10px",
                optionSelectedBg: color.selectSelectedBg,
                optionSelectedColor: color.selectText,
                optionSelectedFontWeight: 400,
            },
            TreeSelect: {
                borderRadiusLG: 8,
                borderRadiusSM: 6,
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
