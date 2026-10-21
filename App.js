import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StatusBar, LogBox } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { initDB } from './src/database/db';
import { setupPlayer } from './src/services/AudioService';
import { usePlaybackEvents } from './src/services/PlaybackEventHandler';
import { useSleepTimer } from './src/services/SleepTimerService';
import AppNavigator from './src/navigation/AppNavigator';
import { useColors } from './src/store/themeStore';

LogBox.ignoreLogs(['new NativeEventEmitter']); // suppress known RN warning

function AppContent() {
  const colors = useColors();
  usePlaybackEvents();
  useSleepTimer();

  return (
    <>
      <StatusBar barStyle={colors.background === '#0D0D14' ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
      <AppNavigator />
    </>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function bootstrap() {
      await initDB();
      await setupPlayer();
      setReady(true);
    }
    bootstrap();
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0D0D14', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color="#7B5EA7" size="large" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppContent />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
