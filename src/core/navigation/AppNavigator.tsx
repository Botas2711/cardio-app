import React from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';
import { LoginScreen } from '../../features/auth/LoginScreen';
import { ForgotPasswordScreen } from '../../features/auth/ForgotPasswordScreen';
import { MainTabNavigator } from './MainTabNavigator';
import { AlertsHistoryScreen } from '../../features/history/AlertsHistoryScreen';
import { PairDeviceScreen } from '../../features/telemetry/PairDeviceScreen';
import { PersonalDataScreen } from '../../features/profile/PersonalDataScreen';
import { EditContactScreen } from '../../features/profile/EditContactScreen';
import { useTelemetry } from '../../store/TelemetryContext';
import { AppTheme } from '../theme';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const AppNavigator: React.FC = () => {
  const { isAuthenticated, isInitializingSession } = useTelemetry();

  if (isInitializingSession) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={AppTheme.colors.primary} />
        <Text style={styles.loadingText}>Cargando PonteCorazonPe...</Text>
      </View>
    );
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      {isAuthenticated ? (
        <>
          <Stack.Screen name="MainTabs" component={MainTabNavigator} />
          <Stack.Screen name="AlertsHistory" component={AlertsHistoryScreen} />
          <Stack.Screen name="PairDevice" component={PairDeviceScreen} />
          <Stack.Screen name="PersonalData" component={PersonalDataScreen} />
          <Stack.Screen name="EditContact" component={EditContactScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        </>
      )}
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 15,
    fontWeight: '600',
    color: '#333333',
  },
});
