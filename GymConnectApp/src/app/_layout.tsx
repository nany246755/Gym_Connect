
import {
  BarlowCondensed_500Medium,
  BarlowCondensed_600SemiBold,
} from '@expo-google-fonts/barlow-condensed';

import {
  Oswald_600SemiBold,
  Oswald_700Bold,
  useFonts,
} from '@expo-google-fonts/oswald';

import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
} from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { loadAppearance } from '@/services/appearance-storage';
import { applyAppearance } from '@/logic/appearance';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuthSession } from '@/features/auth/useAuthSession';

// On web, Google sign-in returns to the app in a popup; this hands the result back to the page
// that asked and closes the popup. It does nothing on phones.
WebBrowser.maybeCompleteAuthSession();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const session = useAuthSession();

  // Load the custom gym fonts.
  useFonts({
    Oswald_600SemiBold,
    Oswald_700Bold,
    BarlowCondensed_500Medium,
    BarlowCondensed_600SemiBold,
  });

  // Restore the user's saved appearance preference.
  useEffect(() => {
    void loadAppearance()
      .then(applyAppearance)
      .catch(() => {});
  }, []);

  // Wait for Firebase authentication to initialize.
  if (!session.ready) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor:
            colorScheme === 'dark'
              ? DarkTheme.colors.background
              : DefaultTheme.colors.background,
        }}
      >
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <ThemeProvider
      value={
        colorScheme === 'dark'
          ? DarkTheme
          : DefaultTheme
      }
    >
      <Stack
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Protected guard={!session.role} redirectTo={session.role === 'admin' ? '/admin' : session.role === 'member' ? '/member/dashboard' : undefined}>
          <Stack.Screen name="index" />
          <Stack.Screen name="welcome" />
          <Stack.Screen name="login" />
          <Stack.Screen name="signup" />
        </Stack.Protected>

        <Stack.Protected
          guard={session.role === 'member'}
          redirectTo={session.role === null ? '/welcome' : undefined}
        >
          <Stack.Screen name="member" />
        </Stack.Protected>

        <Stack.Protected guard={session.role === 'admin'}>
          <Stack.Screen name="admin" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
