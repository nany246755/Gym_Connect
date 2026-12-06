import { router, usePathname, type Href } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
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
const CIRCLE = 58; // the floating circle behind the active tab's icon
const LIFT = 28; // how far the circle rises above the bar (its centre sits about on the top edge)
const NOTCH_GAP = 7; // even gap between the circle and the notch all the way round
const FILLET = 16; // radius of the smooth curves where the notch meets the top edge
const CORNER = 22; // rounded top corners of the bar
const SLIDE = { duration: 300, easing: Easing.out(Easing.cubic) };

const AnimatedPath = Animated.createAnimatedComponent(Path);

// The bar's outline with a round notch under the circle centred at cx: a fillet curve down from the
// top edge, an arc that keeps the same gap around the circle, and a fillet back up. Runs on the UI
// thread every frame of the slide, so it's a worklet.
function barPath(cx: number, width: number, height: number) {
  'worklet';
  const cy = CIRCLE / 2 - LIFT; // circle centre, measured down from the bar's top edge
  const r = CIRCLE / 2 + NOTCH_GAP; // notch radius
  // Each fillet circle touches the top edge and the notch circle; dx is how far its centre sits from cx.
  const dx = Math.sqrt((r + FILLET) ** 2 - (FILLET - cy) ** 2);
  const k = r / (r + FILLET); // where fillet and notch meet, along the line between their centres
  const px = dx * k;
  const py = cy + (FILLET - cy) * k;
  const left = cx - dx;
  const right = cx + dx;
  // At the first and last tab the notch runs off the screen edge (like the reference) and that
  // corner goes square; the SVG clips whatever lies outside.
  const x0 = Math.min(0, left);
  const x1 = Math.max(width, right);
  const lc = Math.min(CORNER, Math.max(0, left));
  const rc = Math.min(CORNER, Math.max(0, width - right));
  return [
    `M${x0},${height}`,
    `L${x0},${lc}`,
    `Q${x0},0 ${x0 + lc},0`,
    `L${left},0`,
    `A${FILLET},${FILLET} 0 0 1 ${cx - px},${py}`,
    `A${r},${r} 0 0 0 ${cx + px},${py}`,
    `A${FILLET},${FILLET} 0 0 1 ${right},0`,
    `L${x1 - rc},0`,
    `Q${x1},0 ${x1},${rc}`,
    `L${x1},${height}`,
    'Z',
  ].join(' ');
}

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

// Member bottom navigation: the active tab's icon floats above the bar in a lime circle, with a
// curved notch cut into the bar beneath it. Circle and notch slide together to a newly picked tab.
function MemberTabBar({ active }: { active: MemberTab }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, TABS.findIndex((t) => t.key === active));

  // Centre of the circle and notch. Jumps on first layout, slides on every tab change after that.
  const x = useSharedValue(0);
  const laidOutWidth = useRef(0);
  useEffect(() => {
    if (!width) return;
    const tabWidth = width / TABS.length;
    const target = index * tabWidth + tabWidth / 2;
    if (laidOutWidth.current !== width || reduceMotion) {
      laidOutWidth.current = width;
      x.value = target;
    } else {
      x.value = withTiming(target, SLIDE);
    }
  }, [index, width, reduceMotion, x]);

  const height = BAR + insets.bottom;
  const circle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - CIRCLE / 2 }] }));
  const outline = useAnimatedProps(() => ({ d: barPath(x.value, width, height) }));
  const activeTab = TABS[index];

  return (
    <View
      style={[styles.container, { height, paddingBottom: insets.bottom }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="tablist">
      {width > 0 && (
        <>
          {/* The bar itself, drawn as one shape so the notch can move. */}
          <Svg style={StyleSheet.absoluteFill} width={width} height={height} pointerEvents="none">
            <AnimatedPath animatedProps={outline} fill={theme.sportNav} stroke={theme.sportBorder} strokeWidth={1} />
          </Svg>
          <Animated.View
            pointerEvents="none"
            style={[styles.circle, { backgroundColor: theme.sportLime, borderColor: theme.sportBackground }, circle]}>
            {activeTab.icon ? (
              <SymbolView name={activeTab.icon} size={26} tintColor={theme.sportOnLime} />
            ) : (
              <SpotterIcon color={theme.sportOnLime} size={26} />
            )}
          </Animated.View>
        </>
      )}
      {TABS.map((t) => {
        const on = t.key === active;
        const color = theme.sportNavText;
        return (
          <Pressable
            key={t.key}
            style={styles.tab}
            onPress={on ? undefined : OPEN[t.key]}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t.label}>
            {/* The active tab's icon lives in the floating circle; its slot stays empty to keep labels aligned. */}
            <View style={styles.iconSlot}>
              {!on && (t.icon ? <SymbolView name={t.icon} size={24} tintColor={color} /> : <SpotterIcon color={color} size={24} />)}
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

// Space a scrolling screen leaves at the bottom so its last item clears the bar and the circle.
export const MEMBER_TAB_BAR_SPACE = BAR + LIFT + Spacing.three;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  circle: {
    position: 'absolute',
    left: 0,
    top: -LIFT,
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    borderWidth: 3, // a thin ring in the page colour separates the circle from the bar
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', paddingTop: 14, gap: 6 },
  iconSlot: { height: 24, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 15, lineHeight: 18 },
});
