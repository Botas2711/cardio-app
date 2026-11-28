import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useKeepAwake } from 'expo-keep-awake';
import { AlertModalProvider } from './src/store/AlertModalContext';
import { TelemetryProvider } from './src/store/TelemetryContext';
import { AppNavigator } from './src/core/navigation/AppNavigator';

export default function App() {
  // Mantiene la CPU despierta y el monitoreo BLE continuo activo incluso en segundo plano o pantalla bloqueada
  useKeepAwake();

  return (
    <SafeAreaProvider>
      <AlertModalProvider>
        <TelemetryProvider>
          <NavigationContainer>
            <StatusBar style="dark" />
            <AppNavigator />
          </NavigationContainer>
        </TelemetryProvider>
      </AlertModalProvider>
    </SafeAreaProvider>
  );
}
