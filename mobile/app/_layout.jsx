import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthProvider } from '../contexts/authContext';
import { CampagneProvider } from '../contexts/campagneContext';
import { ThemeProvider, useTheme } from '../contexts/themeContext';

function Navigation() {
  const { theme } = useTheme();
  const { top, bottom } = useSafeAreaInsets();

  return (
    <Stack screenOptions={{ contentStyle: { paddingBottom: bottom, backgroundColor: theme.fond } }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen
        name="connexion"
        options={{ headerShown: false, contentStyle: { paddingTop: top, paddingBottom: bottom, backgroundColor: theme.fond } }}
      />
      <Stack.Screen name="inscription" options={{ title: 'Créer un compte' }} />
      <Stack.Screen name="campagnes" options={{ title: 'Mes campagnes' }} />
      <Stack.Screen name="(onglets)" options={{ headerShown: false, contentStyle: { backgroundColor: theme.fond } }} />
      <Stack.Screen name="personnage/[id]" options={{ title: 'Personnage' }} />
      <Stack.Screen name="personnage/ajout" options={{ title: 'Nouveau personnage', presentation: 'modal' }} />
      <Stack.Screen name="personnage/journal/[id]" options={{ title: 'Nouvelle entrée de journal', presentation: 'modal' }} />
      <Stack.Screen name="campagne/nouvelle" options={{ title: 'Nouvelle campagne', presentation: 'modal' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <CampagneProvider>
              <Navigation />
            </CampagneProvider>
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}