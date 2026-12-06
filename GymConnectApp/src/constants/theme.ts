
/**
 * Shared application colours.
 *
 * Built on the two brand colours:
 * Midnight #14213D and Marigold #FCA311.
 *
 * Read them in screens through useTheme().
 *
 * Includes compatibility colours for all merged team screens.
 */

import '@/global.css';

import { Platform, type TextStyle } from 'react-native';

export const Colors = {
  light: {
    // ========================================
    // SCREEN AND SURFACE COLORS
    // ========================================

    text: '#14213D',
    background: '#F5F6FA',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#EEF1F6',
    textSecondary: '#64748B',

    // ========================================
    // GYM CONNECT BRAND COLORS
    // ========================================

    navy: '#14213D',
    marigold: '#FCA311',

    // ========================================
    // PRIMARY BUTTONS
    // ========================================

    primary: '#FCA311',
    onPrimary: '#14213D',

    // ========================================
    // CHECK OUT BUTTON
    // ========================================

    checkOutBackground: '#14213D',
    checkOutText: '#FFFFFF',

    // ========================================
    // SELECTED BRANCH
    // ========================================

    selectedBorder: '#FCA311',

    // ========================================
    // PREFERRED BRANCH BADGE
    // ========================================

    preferredBackground: '#14213D',
    preferredText: '#FCA311',

    // ========================================
    // STATUS COLORS
    // ========================================

    success: '#15803D',
    error: '#B91C1C',

    // ========================================
    // ADDITIONAL TEAM THEME COLORS
    // ========================================

    // Hero / header sections
    hero: '#14213D',
    heroText: '#FFFFFF',
    heroSubtext: '#C5CEDE',
    heroChip: '#233350',

    // Accent colors
    accent: '#FCA311',
    onAccent: '#14213D',
    accentText: '#945900',
    accentSoft: '#FFF1D6',

    // Borders
    border: '#D8DEE8',

    // Destructive actions and errors
    danger: '#B91C1C',
    onDanger: '#FFFFFF',
    dangerSoft: '#FEE2E2',

    // Modal / bottom sheet backdrop
    backdrop: 'rgba(0, 0, 0, 0.55)',

    //success
    successSoft: '#DCFCE7',

    // "Available soon" tile on the dashboard
    soonSoft: '#FFF1D6',

    // ========================================
    // SPORT PALETTE (#131313 · #A3C0BE · #DBFE01 · #FF2301)
    // Used by the redesigned member pages and nav bar only.
    // ========================================

    sportBackground: '#F4F2EE',
    sportSurface: '#FFFFFF',
    sportBorder: '#E2DED7',
    sportText: '#131313',
    sportTextSecondary: '#3F3F3F',
    sportLime: '#DBFE01',
    sportOnLime: '#131313',
    sportRed: '#FF2301',
    sportTeal: '#A3C0BE',
    sportIcon: '#131313', // outline icons on cards
    sportBrand: '#131313', // the "GYM CONNECT" wordmark
    sportCheckInBackground: '#E3EEEC',
    sportAvailableBackground: '#F3F9D6',
    sportAvailableBorder: '#DCEB9C',
    sportOccupiedBackground: '#FFE5DD',
    sportOccupiedBorder: '#FFC4B3',
    sportSoonBackground: '#DFEDEB',
    sportSoonBorder: '#B5D0CD',
    sportSoonIcon: '#4F8A85',
    sportMaintenanceBackground: '#ECEAE6',
    sportMaintenanceBorder: '#D4D0C9',
    sportMaintenanceIcon: '#6E6E6E',
    sportEquipmentAvailable: '#617500',
    sportEquipmentOccupied: '#B32111',
    sportEquipmentSoon: '#365E5B',
    sportEquipmentMaintenance: '#656565',
    sportPlate: '#8F918F', // weight plate metal
    sportPlateShade: '#5E605F',
    sportStripe: '#A3C0BE', // diagonal lines behind the plates
    sportNav: '#FFFFFF',
    sportNavText: '#131313',
    sportNavActiveText: '#131313',
    // Branch attendance UI: shared semantic colors, including light-mode contrast.
    sportBranchSearch: '#E8EDEB',
    sportBranchMutedAccent: '#365E5B',
    sportBranchSelectedBorder: '#617500',
    sportBranchOpen: '#3E6400',
    sportBranchClosed: '#B32111',
    sportBranchActive: '#DCECE8',
    sportBranchActiveText: '#234C48',
    sportBranchDangerSoft: '#FFE3DC',
    sportBranchCheckOut: '#FF3000',
    sportBranchOnCheckOut: '#131313',
    sportBranchHero: '#131313',
    sportBranchHeroText: '#FFFFFF',
    sportBranchHeroBorder: '#505653',
    sportBranchHeroIcon: '#29340A',
    sportBranchMapLocation: '#4285F4',
    sportBranchMapHalo: 'rgba(66,133,244,0.25)',
    sportBranchMapPin: '#AF5753',
    sportBranchMapSelectedPin: '#923E3B',
    sportBranchMapPinBorder: '#713C3A',
    sportBranchOverlay: 'rgba(0,0,0,0.68)',

  },

  dark: {
    // ========================================
    // SCREEN AND SURFACE COLORS
    // ========================================

    text: '#FFFFFF',
    background: '#0B1428',
    backgroundElement: '#14213D',
    backgroundSelected: '#233350',
    textSecondary: '#A8B2C5',

    // ========================================
    // GYM CONNECT BRAND COLORS
    // ========================================

    navy: '#14213D',
    marigold: '#FCA311',

    // ========================================
    // PRIMARY BUTTONS
    // ========================================

    primary: '#FCA311',
    onPrimary: '#14213D',

    // ========================================
    // CHECK OUT BUTTON
    // ========================================

    checkOutBackground: '#30466C',
    checkOutText: '#FFFFFF',

    // ========================================
    // SELECTED BRANCH
    // ========================================

    selectedBorder: '#FCA311',

    // ========================================
    // PREFERRED BRANCH BADGE
    // ========================================

    preferredBackground: '#FCA311',
    preferredText: '#14213D',

    // ========================================
    // STATUS COLORS
    // ========================================

    success: '#4ADE80',
    error: '#FCA5A5',

    // ========================================
    // ADDITIONAL TEAM THEME COLORS
    // ========================================

    // Hero / header sections
    hero: '#14213D',
    heroText: '#FFFFFF',
    heroSubtext: '#A8B2C5',
    heroChip: '#233350',

    // Accent colors
    accent: '#FCA311',
    onAccent: '#14213D',
    accentText: '#FCA311',
    accentSoft: '#30405B',

    // Borders
    border: '#30466C',

    // Destructive actions and errors
    danger: '#FCA5A5',
    onDanger: '#14213D',
    dangerSoft: '#4A2934',

    // Modal / bottom sheet backdrop
    backdrop: 'rgba(0, 0, 0, 0.65)',

    //success
    successSoft: '#1B3D35',

    // "Available soon" tile on the dashboard: a dark yellow, like successSoft and dangerSoft
    soonSoft: '#4A3A1A',

    // ========================================
    // SPORT PALETTE (#131313 · #A3C0BE · #DBFE01 · #FF2301)
    // Used by the redesigned member pages and nav bar only.
    // ========================================

    sportBackground: '#131313',
    sportSurface: '#1C1C1C',
    sportBorder: '#2E2E2E',
    sportText: '#FFFFFF',
    sportTextSecondary: '#D2D6D5',
    sportLime: '#DBFE01',
    sportOnLime: '#131313',
    sportRed: '#FF2301',
    sportTeal: '#A3C0BE',
    sportIcon: '#DBFE01',
    sportBrand: '#DBFE01',
    sportCheckInBackground: '#1A2322',
    sportAvailableBackground: '#22260F',
    sportAvailableBorder: '#353B19',
    sportOccupiedBackground: '#2B1712',
    sportOccupiedBorder: '#4A2219',
    sportSoonBackground: '#18211F',
    sportSoonBorder: '#2A3836',
    sportSoonIcon: '#A3C0BE',
    sportMaintenanceBackground: '#1E1E1E',
    sportMaintenanceBorder: '#343434',
    sportMaintenanceIcon: '#8C8C8C',
    sportEquipmentAvailable: '#DBFE01',
    sportEquipmentOccupied: '#FF2301',
    sportEquipmentSoon: '#A3C0BE',
    sportEquipmentMaintenance: '#A8A8A8',
    sportPlate: '#6B6D6B',
    sportPlateShade: '#2B2C2B',
    sportStripe: '#262626',
    sportNav: '#161616',
    sportNavText: '#FFFFFF',
    sportNavActiveText: '#DBFE01',
    // Branch attendance UI: shared semantic colors for the selected mockup.
    sportBranchSearch: '#272B2A',
    sportBranchMutedAccent: '#A3C0BE',
    sportBranchSelectedBorder: '#DBFE01',
    sportBranchOpen: '#DBFE01',
    sportBranchClosed: '#FF896F',
    sportBranchActive: '#25433E',
    sportBranchActiveText: '#E7F5F2',
    sportBranchDangerSoft: '#391B13',
    sportBranchCheckOut: '#FF3000',
    sportBranchOnCheckOut: '#131313',
    sportBranchHero: '#131313',
    sportBranchHeroText: '#FFFFFF',
    sportBranchHeroBorder: '#505653',
    sportBranchHeroIcon: '#29340A',
    sportBranchMapLocation: '#4285F4',
    sportBranchMapHalo: 'rgba(66,133,244,0.25)',
    sportBranchMapPin: '#AF5753',
    sportBranchMapSelectedPin: '#923E3B',
    sportBranchMapPinBorder: '#713C3A',
    sportBranchOverlay: 'rgba(0,0,0,0.68)',

  },
} as const;

// Shared color type for all components
export type ThemeColor =
  keyof typeof Colors.light &
  keyof typeof Colors.dark;

// ========================================
// FONTS
// ========================================

export const Fonts = Platform.select({
  ios: {
    /** iOS UIFontDescriptorSystemDesignDefault */
    sans: 'system-ui',

    /** iOS UIFontDescriptorSystemDesignSerif */
    serif: 'ui-serif',

    /** iOS UIFontDescriptorSystemDesignRounded */
    rounded: 'ui-rounded',

    /** iOS UIFontDescriptorSystemDesignMonospaced */
    mono: 'ui-monospace',
  },

  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },

  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

// Condensed gym fonts for the redesigned pages, loaded once in src/app/_layout.tsx.
// Until they load, text falls back to the system font.
export const SportFonts = {
  heading: 'Oswald_600SemiBold',
  headingBold: 'Oswald_700Bold',
  body: 'BarlowCondensed_500Medium',
  bodyBold: 'BarlowCondensed_600SemiBold',
} as const;

// ========================================
// SPACING
// ========================================

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

// ========================================
// LAYOUT CONSTANTS
// ========================================

export const BottomTabInset =
  Platform.select({
    ios: 50,
    android: 80,
  }) ?? 0;

export const MaxContentWidth = 800;

// ========================================
// WEB INPUT OUTLINE
// ========================================

/**
 * Web only:
 * Hides the browser's own focus ring on text inputs.
 * Screens show focus with the border instead.
 *
 * React Native's types don't list 'none',
 * but react-native-web supports it.
 */
export const NoWebOutline = (
  Platform.OS === 'web'
    ? {
      outlineStyle: 'none'
    }
    : {}
) as unknown as TextStyle;
