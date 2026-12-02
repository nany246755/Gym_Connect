import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useEffect } from 'react';
import { loadAppearance } from '@/services/appearance-storage';
import { applyAppearance } from '@/logic/appearance';
import { ActivityIndicator, View } from 'react-native';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuthSession } from '@/features/auth/useAuthSession';
export default function RootLayout() {
  const colorScheme = useColorScheme();
  const session = useAuthSession();
  useEffect(()=>{void loadAppearance().then(applyAppearance).catch(()=>{});},[]);
  if (!session.ready) return <View style={{flex:1,justifyContent:'center',alignItems:'center'}}><ActivityIndicator /></View>;
  return <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
    <Stack screenOptions={{headerShown:false}}>
      <Stack.Protected guard={!session.role}>
        <Stack.Screen name="index" />
        <Stack.Screen name="welcome" />
        <Stack.Screen name="login" />
      </Stack.Protected>
      <Stack.Protected guard={session.role === 'member'}>
        <Stack.Screen name="member" />
      </Stack.Protected>
      <Stack.Protected guard={session.role === 'admin'}>
        <Stack.Screen name="admin" />
      </Stack.Protected>
    </Stack>
  </ThemeProvider>;
}
