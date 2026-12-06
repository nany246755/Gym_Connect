import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useId, type ReactNode } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSavedProfile } from '@/hooks/use-saved-profile';
import { initials } from '@/logic/profile';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';
import { memberHeaderStyles } from '@/components/member-header-styles';

export function MemberPageHeader({ title, subtitle }: { title: string; subtitle: string }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[memberHeaderStyles.hero, {
      backgroundColor: theme.hero,
      paddingTop: insets.top + Spacing.three
    }]}>
      <StatusBar style="light" />
      <View style={memberHeaderStyles.inner}>
        <ThemedText type="smallBold" style={[memberHeaderStyles.brand, {
          color: theme.accent
        }]}>GYM CONNECT</ThemedText>
        <ThemedText type="subtitle" style={[styles.title, {
          color: theme.heroText
        }]}>{title}</ThemedText>
        <ThemedText type="small" style={[styles.description, {
          color: theme.heroSubtext
        }]}>{subtitle}</ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    alignSelf: 'flex-start',
    fontSize: 26,
    lineHeight: 34
  },
  description: {
    alignSelf: 'flex-start',
    marginTop: Spacing.one,
    fontSize: 13,
    lineHeight: 19
  },
});

// Shared sport header. The existing MemberPageHeader remains compatible with
// teammates' screens until they opt in to the redesigned version.
export function SportMemberHeader({
  heading, highlight, subtitle, onBack, showProfile = false, decoration,
  tagline = 'TRAIN SMARTER, TOGETHER', backLabel = 'Back to dashboard',
}: {
  heading?: string;
  highlight?: string;
  tagline?: string;
  backLabel?: string;
  subtitle?: string;
  onBack?: () => void;
  showProfile?: boolean;
  decoration?: ReactNode;
}) {
  const colors = useTheme();
  const gradientId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <View style={sportStyles.wrapper}>
      <View style={sportStyles.header}>
        {onBack && <Pressable accessibilityRole="button" accessibilityLabel={backLabel} onPress={onBack}
          style={[sportStyles.backButton, { borderColor: colors.sportBorder }]}>
          <Ionicons name="chevron-back" size={22} color={colors.sportText} />
        </Pressable>}
        <View style={sportStyles.brand} accessibilityLabel="Gym Connect">
          <View style={sportStyles.brandStripes}>
            <View style={[sportStyles.brandStripe, { backgroundColor: colors.sportLime }]} />
            <View style={[sportStyles.brandStripe, { backgroundColor: colors.sportRed }]} />
          </View>
          <Text style={[sportStyles.brandText, { color: colors.sportText }]} numberOfLines={1} adjustsFontSizeToFit>Gym Connect</Text>
        </View>
        {showProfile && <SportProfileButton />}
      </View>
      <View style={sportStyles.redLine} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs><LinearGradient id={gradientId} x1="100%" y1="0%" x2="0%" y2="0%">
            <Stop offset="0%" stopColor={colors.sportRed} stopOpacity={1} />
            <Stop offset="100%" stopColor={colors.sportRed} stopOpacity={0} />
          </LinearGradient></Defs>
          <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
        </Svg>
      </View>
      <View style={sportStyles.intro}>
        <View style={sportStyles.taglineRow}>
          <View style={[sportStyles.taglineDash, { backgroundColor: colors.sportBranchSelectedBorder }]} />
          <Text style={[sportStyles.tagline, { color: colors.sportBranchMutedAccent }]}>{tagline}</Text>
        </View>
        {(heading || highlight || subtitle || decoration) ? <View style={sportStyles.heroRow}>
          <View style={sportStyles.heroCopy}>
            {(heading || highlight) ? <Text accessibilityRole="header" style={[sportStyles.heading, { color: colors.sportText }]}>
              {heading}{heading && highlight ? '\n' : null}<Text style={{ color: colors.sportBranchSelectedBorder }}>{highlight}</Text>
            </Text> : null}
            {subtitle ? <Text style={[sportStyles.subtitle, { color: colors.sportTextSecondary }]}>{subtitle}</Text> : null}
          </View>
          {decoration ? <View style={sportStyles.decoration} pointerEvents="none" accessible={false}>{decoration}</View> : null}
        </View> : null}
      </View>
    </View>
  );
}

function SportProfileButton() {
  const colors = useTheme();
  const profile = useSavedProfile();
  return <Pressable onPress={() => router.push('/member/profile')} accessibilityRole="button" accessibilityLabel="Open my profile"
    style={[sportStyles.avatar, { backgroundColor: colors.sportTeal }]}>
    <Text style={[sportStyles.avatarText, { color: colors.sportOnLime }]}>{profile?.fullName ? initials(profile.fullName) : '?'}</Text>
  </Pressable>;
}

const sportStyles = StyleSheet.create({
  wrapper: { gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  backButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  brand: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7 },
  brandStripes: { flexDirection: 'row', gap: 4, paddingHorizontal: 5 },
  brandStripe: { width: 9, height: 20, borderRadius: 2, transform: [{ skewX: '-32deg' }] },
  brandText: { flexShrink: 1, fontSize: 17, fontWeight: '900', fontStyle: 'italic', letterSpacing: -0.5 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 15, fontWeight: '800' },
  redLine: { alignSelf: 'flex-end', height: 3, width: '50%', marginTop: 6, overflow: 'hidden' },
  intro: { marginTop: Spacing.two, gap: 10 },
  taglineRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  taglineDash: { width: 24, height: 2, borderRadius: 1 },
  tagline: { flexShrink: 1, fontSize: 11, fontWeight: '800', letterSpacing: 1.4 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroCopy: { flex: 1, minWidth: 0, gap: 12 },
  heading: { fontSize: 48, lineHeight: 49, fontWeight: '800', letterSpacing: -1.8 },
  subtitle: { fontSize: 14, lineHeight: 21, maxWidth: 420 },
  decoration: { width: '25%', alignItems: 'center', justifyContent: 'center' },
});
