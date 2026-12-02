import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { PressScale } from '@/components/press-scale';
import type { IconName } from '@/constants/icons';
import { SportFonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SportButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'danger' | 'dangerOutline';
  icon?: IconName;
  disabled?: boolean;
  accessibilityLabel?: string;
  containerStyle?: StyleProp<ViewStyle>; // layout in the parent, e.g. flex: 1
};

// Sport-style button: lime (main action), outline (secondary) or red (destructive). Red uses dark
// text because white on #FF2301 is too low-contrast to read.
export function SportButton({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  accessibilityLabel,
  containerStyle,
}: SportButtonProps) {
  const theme = useTheme();
  const look = {
    primary: { bg: theme.sportLime, border: theme.sportLime, fg: theme.sportOnLime },
    outline: { bg: 'transparent', border: theme.sportBorder, fg: theme.sportText },
    danger: { bg: theme.sportRed, border: theme.sportRed, fg: '#131313' },
    dangerOutline: { bg: 'transparent', border: theme.sportRed, fg: theme.sportRed },
  }[variant];

  return (
    <PressScale
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled }}
      containerStyle={containerStyle}
      style={[styles.button, { backgroundColor: look.bg, borderColor: look.border }, disabled && styles.disabled]}>
      {icon && <SymbolView name={icon} size={18} tintColor={look.fg} />}
      <Text style={[styles.title, { color: look.fg }]} numberOfLines={1}>
        {title}
      </Text>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
    borderWidth: 1.5,
    borderRadius: 14,
  },
  title: { fontFamily: SportFonts.heading, fontSize: 18 },
  disabled: { opacity: 0.45 },
});
