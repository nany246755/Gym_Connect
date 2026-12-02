import { BarlowCondensed_500Medium, BarlowCondensed_600SemiBold } from '@expo-google-fonts/barlow-condensed';
import { Oswald_600SemiBold, Oswald_700Bold, useFonts } from '@expo-google-fonts/oswald';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
} from 'expo-router';

// Our hook: stays 'light' until the web page has loaded, so the server and browser match.
import { useColorScheme } from '@/hooks/use-color-scheme';

import {
  GymConnectProviders,
} from '../context/GymConnectProviders';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  // The condensed gym fonts (SportFonts) for every screen. Screens render straight away with the
  // system font and switch over once these load, so a slow or failed load never blocks the app.
  useFonts({ Oswald_600SemiBold, Oswald_700Bold, BarlowCondensed_500Medium, BarlowCondensed_600SemiBold });

  return (
    <ThemeProvider
      value={
        colorScheme === 'dark'
          ? DarkTheme
          : DefaultTheme
      }
    >
      <GymConnectProviders>
        <Stack screenOptions={{
          headerShown: false
        }} />
      </GymConnectProviders>
    </ThemeProvider>
  );
}