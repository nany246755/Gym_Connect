import { router, usePathname, type Href } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Icons, type IconName } from '@/constants/icons';
import { SportFonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type MemberTab = 'home' | 'equipment' | 'spotter' | 'partners' | 'profile';

// Spotter has no symbol: it draws its own SpotterIcon. `path` is the screen each tab shows.
const TABS: { key: MemberTab; label: string; path: string; icon?: IconName }[] = [
  { key: 'home', label: 'Home', path: '/member/dashboard', icon: Icons.home },
  { key: 'equipment', label: 'Equipment', path: '/member/equipment', icon: Icons.equipment },
  { key: 'spotter', label: 'Spotter', path: '/member/spotting' },
  { key: 'partners', label: 'Partners', path: '/member/partners', icon: Icons.partners },
  { key: 'profile', label: 'Profile', path: '/member/profile', icon: Icons.profile },
];

const BAR = 70; // bar height above the safe area
const PILL_WIDTH = 52;
const PILL_HEIGHT = 32;
const SLIDE = { duration: 300, easing: Easing.out(Easing.cubic) };

// Outline shield with a plus.
function SpotterIcon({ color, size }: { color: string; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 3l7 2.6v5.6c0 4.4-3 7.9-7 9.3-4-1.4-7-4.9-7-9.3V5.6z"
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Path d="M12 8.5v6M9 11.5h6" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

// Where each tab goes. Home goes back to the dashboard instead of stacking a new one.
const OPEN: Record<MemberTab, () => void> = {
  home: () => router.dismissTo('/member/dashboard'),
  equipment: () => router.push('/member/equipment' as Href),
  spotter: () => router.push('/member/spotting'),
  partners: () => router.push('/member/partners'),
  profile: () => router.push('/member/profile'),
};

// Lets a screen hide the bar for a while (Profile's Save bar takes its place).
const HideContext = createContext<(hidden: boolean) => void>(() => { });

export function useHideMemberTabBar(hidden: boolean) {
  const setHidden = useContext(HideContext);
  useEffect(() => {
    setHidden(hidden);
    return () => setHidden(false);
  }, [hidden, setHidden]);
}

// Wraps the member screens and draws one shared bar over the tab screens, so the bar stays put
// (and its pill slides) while the screens change underneath it.
export function MemberTabLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const active = TABS.find((t) => t.path === pathname)?.key;
  return (
    <HideContext.Provider value={setHidden}>
      <View style={styles.flex}>
        {children}
        {active && !hidden && <MemberTabBar active={active} />}
      </View>
    </HideContext.Provider>
  );
}

// Member bottom navigation: a lime pill sits behind the active tab's icon and slides to a newly
// picked tab.
function MemberTabBar({ active }: { active: MemberTab }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, TABS.findIndex((t) => t.key === active));

  // Left edge of the pill. Jumps on first layout, slides on every tab change after that.
  const x = useSharedValue(0);
  const laidOutWidth = useRef(0);
  useEffect(() => {
    if (!width) return;
    const tabWidth = width / TABS.length;
    const target = index * tabWidth + (tabWidth - PILL_WIDTH) / 2;
    if (laidOutWidth.current !== width || reduceMotion) {
      laidOutWidth.current = width;
      x.value = target;
    } else {
      x.value = withTiming(target, SLIDE);
    }
  }, [index, width, reduceMotion, x]);

  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      style={[styles.container, {
        height: BAR + insets.bottom,
        paddingBottom: insets.bottom,
        backgroundColor: theme.sportNav,
        borderColor: theme.sportBorder,
      }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="tablist">
      {width > 0 && <Animated.View style={[styles.pill, { backgroundColor: theme.sportLime }, pill]} />}
      {TABS.map((t) => {
        const on = t.key === active;
        const color = on ? theme.sportOnLime : theme.sportNavText;
        return (
          <Pressable
            key={t.key}
            style={styles.tab}
            onPress={on ? undefined : OPEN[t.key]}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t.label}>
            <View style={styles.iconSlot}>
              {t.icon ? <SymbolView name={t.icon} size={24} tintColor={color} /> : <SpotterIcon color={color} size={24} />}
            </View>
            <Text
              style={[styles.label, {
                color: on ? theme.sportNavActiveText : theme.sportNavText,
                fontFamily: on ? SportFonts.bodyBold : SportFonts.body,
              }]}>
              {t.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// Space a scrolling screen leaves at the bottom so its last item clears the bar.
export const MEMBER_TAB_BAR_SPACE = BAR + Spacing.three;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    borderTopWidth: 1,
  },
  pill: {
    position: 'absolute',
    left: 0,
    top: 10,
    width: PILL_WIDTH,
    height: PILL_HEIGHT,
    borderRadius: PILL_HEIGHT / 2,
  },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', paddingTop: 14, gap: 6 },
  iconSlot: { height: 24, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 15, lineHeight: 18 },
});
