import { Ionicons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import { useId } from 'react';
import {
  ImageBackground,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Colors, Spacing } from '@/constants/theme';

const gymPhoto = require('../../assets/images/welcome2 (1).png');
const backdrop = '#051418';
const colors = Colors.dark;

export default function WelcomeScreen() {
  const { height, width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const fadeId = `welcome-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const pageInsets = {
    paddingHorizontal: Math.min(34, Math.max(24, width * 0.084)),
    paddingBottom: Math.max(Spacing.four, height * 0.135 - bottom),
  };

  return (
    <ImageBackground source={gymPhoto} resizeMode="cover" style={styles.background} imageStyle={styles.photo}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" />

      <View style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={fadeId} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={backdrop} stopOpacity={1} />
              <Stop offset="10%" stopColor={backdrop} stopOpacity={0.8} />
              <Stop offset="26%" stopColor={backdrop} stopOpacity={0.08} />
              <Stop offset="48%" stopColor={backdrop} stopOpacity={0.08} />
              <Stop offset="59%" stopColor={backdrop} stopOpacity={0.35} />
              <Stop offset="76%" stopColor={backdrop} stopOpacity={0.97} />
              <Stop offset="90%" stopColor={backdrop} stopOpacity={1} />
              <Stop offset="100%" stopColor={backdrop} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${fadeId})`} />
        </Svg>
      </View>

      <SafeAreaView style={styles.safeArea}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, pageInsets]}>
          <View style={styles.brand}>
            <View style={styles.brandMark} accessible={false}>
              <View style={[styles.stripe, { backgroundColor: colors.sportLime }]} />
              <View style={[styles.stripe, { backgroundColor: colors.sportRed }]} />
            </View>
            <Text style={styles.brandName}>Gym Connect</Text>
          </View>

          <Text accessibilityRole="header" style={styles.headline}>
            {'Better Workouts.\n'}
            <Text style={styles.highlight}>Together.</Text>
          </Text>

          <Text style={styles.description}>
            Find equipment, get a spot, meet training partners and make the most of your time at the gym.
          </Text>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/login')}
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          >
            <Text style={styles.buttonText}>Get Started</Text>
            <Ionicons name="arrow-forward" size={25} color={colors.sportOnLime} accessible={false} />
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: backdrop },
  photo: { opacity: 0.9 },
  safeArea: { flex: 1 },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingTop: Spacing.four,
  },
  brand: { alignItems: 'center', gap: 4, marginBottom: 28 },
  brandMark: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 43, gap: 12 },
  stripe: { width: 17, height: 51, borderRadius: 9, transform: [{ rotate: '42deg' }] },
  brandName: { color: colors.sportText, fontSize: 27, lineHeight: 32, fontWeight: '900', fontStyle: 'italic' },
  headline: { color: colors.sportText, fontSize: 34, lineHeight: 42, fontWeight: '800', textAlign: 'center' },
  highlight: { color: colors.sportLime, fontSize: 41 },
  description: {
    color: colors.sportTextSecondary,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    textAlign: 'center',
    maxWidth: 310,
    marginTop: 22,
    marginBottom: 26,
  },
  button: {
    width: '100%',
    minHeight: 55,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 30,
    backgroundColor: colors.sportLime,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  buttonPressed: { opacity: 0.86 },
  buttonText: { color: colors.sportOnLime, fontSize: 19, fontWeight: '800' },
});
