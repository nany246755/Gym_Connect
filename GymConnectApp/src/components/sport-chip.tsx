import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';

import { PressScale } from '@/components/press-scale';
import { Icons } from '@/constants/icons';
import { SportFonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SportChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  check?: boolean; // show a tick when selected (multi-select chips)
  dot?: string; // small status dot before the label
  disabled?: boolean;
  multiple?: boolean; // checkbox semantics instead of radio
  accessibilityLabel?: string;
  onLayout?: (e: LayoutChangeEvent) => void;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>; // layout in the parent, e.g. flex: 1
};

// Sport-style chip: lime and filled when selected, outlined otherwise.
export function SportChip({
  label,
  selected,
  onPress,
  check = false,
  dot,
  disabled,
  multiple,
  accessibilityLabel,
  onLayout,
  style,
  containerStyle,
}: SportChipProps) {
  const theme = useTheme();
  return (
    <PressScale
      containerStyle={containerStyle}
      onPress={onPress}
      disabled={disabled}
      onLayout={onLayout}
      accessibilityRole={multiple ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: selected, disabled }}
      aria-checked={selected} // web screen readers read this one, not accessibilityState
      accessibilityLabel={accessibilityLabel ?? label}
      style={[
        styles.chip,
        selected
          ? { backgroundColor: theme.sportLime, borderColor: theme.sportLime }
          : { backgroundColor: 'transparent', borderColor: theme.sportBorder },
        disabled && styles.disabled,
        style,
      ]}>
      {selected && check && <SymbolView name={Icons.check} size={16} tintColor={theme.sportOnLime} />}
      {dot && <View style={[styles.dot, { backgroundColor: dot, borderColor: selected ? theme.sportOnLime : 'transparent' }]} />}
      <Text style={[styles.label, { color: selected ? theme.sportOnLime : theme.sportText }]}>{label}</Text>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderRadius: 999,
  },
  label: { fontFamily: SportFonts.bodyBold, fontSize: 17 },
  disabled: { opacity: 0.38 },
  dot: { width: 9, height: 9, borderRadius: 5, borderWidth: 1 },
});
