import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

export function useSocialTheme() {
  const base = useTheme();
  const isDark = useColorScheme() === 'dark';

  return {
    ...base,

    isDark,

    // Brand colours
    black: '#131313',
    teal: base.sportTeal,
    lime: base.sportLime,
    red: base.sportRed,

    // Main surfaces
    background: isDark ? '#131313' : '#F2F4F0',
    backgroundElement: isDark ? '#1D221F' : '#FFFFFF',
    backgroundSelected: isDark ? '#242A27' : '#DFE7E3',

    // Typography
    text: isDark ? '#F5F5F2' : '#131313',
    textSecondary: isDark ? '#A3C0BE' : '#526764',

    // Main actions
    primary: '#DBFE01',
    onPrimary: '#131313',

    // Secondary actions
    accent: '#A3C0BE',
    onAccent: '#131313',
    accentText: isDark ? '#DBFE01' : '#526500',
    accentSoft: isDark ? '#293431' : '#E3EEEC',

    // Borders
    border: isDark ? '#3D4946' : '#D4DDDA',

    // Hero
    hero: isDark ? '#171C18' : '#E3EEEC',
    heroText: isDark ? '#F5F5F2' : '#131313',
    heroSubtext: isDark ? '#A3C0BE' : '#526764',
    heroChip: isDark ? '#293431' : '#D4E3DF',

    // Selected tabs
    tabSelected: '#A3C0BE',
    tabSelectedText: '#131313',

    // Errors and urgent states
    danger: isDark ? '#FF765D' : '#B82C14',
    dangerSoft: isDark ? '#38241D' : '#FFE5DC',
    onDanger: '#131313',

    // Successful states
    success: isDark ? '#DBFE01' : '#526500',
    successSoft: isDark ? '#292F19' : '#EDF5C9',

    // Modal
    backdrop: 'rgba(0, 0, 0, 0.72)',

    // Avatars
    avatar: '#A3C0BE',
    avatarText: '#131313',
  };
}

export type SocialTheme = ReturnType<typeof useSocialTheme>;