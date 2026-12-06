"use client";

import { App as AntdApp, ConfigProvider } from "antd";

import { ADMIN_TOKENS } from "@/components/admin/ui/adminTokens";

const { colors, layout, shadows } = ADMIN_TOKENS;

const ADMIN_FOCUS_SHADOW = shadows.focus;

const ELENZO_ADMIN_THEME = {
  token: {
    colorPrimary: colors.primary,
    colorPrimaryHover: colors.primaryHover,
    colorPrimaryActive: colors.primaryActive,
    colorInfo: colors.primary,
    colorSuccess: colors.success,
    colorWarning: colors.warning,
    colorError: colors.danger,
    colorText: colors.textPrimary,
    colorTextHeading: colors.textPrimary,
    colorTextSecondary: colors.textSecondary,
    colorBorder: colors.border,
    colorBorderSecondary: colors.border,
    colorBgLayout: colors.pageBg,
    colorBgContainer: colors.white,
    colorFillSecondary: colors.pageBg,
    colorPrimaryBg: colors.primaryLight,
    borderRadius: layout.controlRadius,
    borderRadiusLG: layout.cardRadius,
    borderRadiusSM: 8,
    fontFamily: "var(--font-family-sans)",
    fontSize: 14,
    controlHeight: layout.controlHeight,
    controlHeightSM: 32,
    controlHeightLG: layout.controlHeight,
    zIndexPopupBase: 1200,
  },
  components: {
    Layout: {
      siderBg: colors.white,
      headerBg: colors.white,
      bodyBg: colors.pageBg,
      headerPadding: "0 24px",
      headerHeight: layout.headerHeight,
    },
    Menu: {
      itemBg: colors.white,
      subMenuItemBg: colors.white,
      itemSelectedBg: colors.primaryLight,
      itemSelectedColor: colors.primary,
      itemHoverBg: colors.pageBg,
      itemHoverColor: colors.textPrimary,
      itemColor: "#475569",
      itemBorderRadius: 9,
      itemMarginInline: 10,
      itemMarginBlock: 2,
      itemHeight: 40,
      groupTitleColor: colors.textMuted,
      groupTitleFontSize: 10,
    },
    Card: {
      borderRadiusLG: layout.cardRadius,
      headerBg: colors.white,
      paddingLG: 20,
    },
    Table: {
      headerBg: colors.pageBg,
      headerColor: "#475569",
      headerSplitColor: "transparent",
      rowHoverBg: colors.pageBg,
      borderColor: colors.border,
      cellPaddingBlock: 13,
      cellPaddingInline: 16,
    },
    Button: {
      primaryShadow: "0 2px 6px rgba(7, 85, 233, 0.18)",
      defaultBorderColor: colors.border,
      defaultColor: colors.textPrimary,
      fontWeight: 600,
      borderRadius: layout.controlRadius,
    },
    Input: {
      hoverBorderColor: colors.borderHover,
      activeBorderColor: colors.primary,
      activeShadow: ADMIN_FOCUS_SHADOW,
    },
    InputNumber: {
      hoverBorderColor: colors.borderHover,
      activeBorderColor: colors.primary,
      activeShadow: ADMIN_FOCUS_SHADOW,
    },
    Select: {
      optionSelectedBg: colors.primaryLight,
      optionSelectedColor: colors.primary,
      optionSelectedFontWeight: 600,
      optionActiveBg: colors.pageBg,
      optionHeight: 38,
      optionPadding: "8px 12px",
      hoverBorderColor: colors.borderHover,
      activeBorderColor: colors.primary,
      activeOutlineColor: "rgba(7, 85, 233, 0.16)",
      zIndexPopup: 1200,
    },
    DatePicker: {
      hoverBorderColor: colors.borderHover,
      activeBorderColor: colors.primary,
      activeShadow: ADMIN_FOCUS_SHADOW,
      zIndexPopup: 1200,
    },
    Cascader: {
      optionSelectedBg: colors.primaryLight,
      optionSelectedColor: colors.primary,
      optionSelectedFontWeight: 600,
      controlItemWidth: 160,
    },
    Drawer: {
      colorBgElevated: colors.white,
    },
    Dropdown: {
      borderRadiusLG: 12,
      controlItemBgHover: colors.pageBg,
      zIndexPopup: 1200,
    },
    Pagination: {
      itemActiveBg: colors.primary,
      borderRadius: 8,
    },
    Tooltip: {
      colorBgSpotlight: colors.darkBlue,
      borderRadius: 8,
      zIndexPopup: 1250,
    },
    Segmented: {
      trackBg: "#F1F5F9",
      itemSelectedBg: "#FFFFFF",
      itemSelectedColor: colors.primary,
      itemColor: colors.textSecondary,
    },
    Tabs: {
      itemSelectedColor: colors.primary,
      inkBarColor: colors.primary,
      itemHoverColor: colors.primary,
    },
    Tag: {
      borderRadiusSM: 9999,
    },
    Modal: {
      borderRadiusLG: 16,
      titleFontSize: 16,
    },
    Form: {
      itemMarginBottom: 16,
      labelColor: "#475569",
      labelFontSize: 12,
    },
  },
};

export default function AdminThemeProvider({ children }) {
  return (
    <ConfigProvider theme={ELENZO_ADMIN_THEME}>
      <AntdApp>{children}</AntdApp>
    </ConfigProvider>
  );
}

