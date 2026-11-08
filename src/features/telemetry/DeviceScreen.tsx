import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { RootStackParamList } from '../../core/navigation/types';
import { AppTheme } from '../../core/theme';
import { BrandHeader } from '../../components/BrandHeader';
import { useTelemetry } from '../../store/TelemetryContext';
import { useCustomModal } from '../../store/AlertModalContext';

type DeviceScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export const DeviceScreen: React.FC = () => {
  const navigation = useNavigation<DeviceScreenNavigationProp>();
  const {
    deviceStatus,
    disconnectDevice,
    currentHeartRate,
    isRealDeviceConnected,
    isNativeBleSupported,
    checkBluetoothEnabled,
    enableBluetooth,
  } = useTelemetry();
  const { showConfirm, showWarning } = useCustomModal();
  const [isCheckingBluetooth, setIsCheckingBluetooth] = useState<boolean>(false);

  // Validación de contacto óptimo y detección de ausencia de pulso (0 BPM o señal débil)
  const isSensorOptimalContact =
    deviceStatus.connectionState === 'CONNECTED' &&
    currentHeartRate > 0 &&
    deviceStatus.isSensorOptimal;

  const isSensorErrorDetected =
    deviceStatus.connectionState === 'SENSOR_ERROR' ||
    (deviceStatus.connectionState === 'CONNECTED' &&
      (!deviceStatus.isSensorOptimal || currentHeartRate === 0));

  const handleUnpairDevicePress = () => {
    showConfirm(
      'Desvincular dispositivo',
      '¿Estás seguro de que deseas desvincular tu smartwatch?',
      async () => {
        await disconnectDevice();
      },
      undefined,
      'Desvincular',
      'Cancelar'
    );
  };

  const handlePairNewDevicePress = async () => {
    if (isCheckingBluetooth) {
      return;
    }

    // Si el entorno no soporta Bluetooth BLE nativo (ej. Expo Go o web)
    if (!isNativeBleSupported) {
      navigation.navigate('PairDevice');
      return;
    }

    setIsCheckingBluetooth(true);
    try {
      const isEnabled = await checkBluetoothEnabled();
      if (isEnabled) {
        // El Bluetooth ya está activo: ir directo a la pantalla de búsqueda
        navigation.navigate('PairDevice');
      } else {
        // El Bluetooth está apagado: Preguntar al usuario antes de proceder a escanear
        showConfirm(
          'Bluetooth desactivado',
          'Para buscar y vincular tu dispositivo inteligente, necesitas activar el Bluetooth de tu teléfono. ¿Deseas activarlo ahora?',
          async () => {
            const hasActivated = await enableBluetooth();
            if (hasActivated) {
              navigation.navigate('PairDevice');
            } else {
              showWarning(
                'Bluetooth requerido',
                'No se pudo activar el Bluetooth. Por favor, actívalo manualmente desde los ajustes de tu teléfono para vincular tu dispositivo.'
              );
            }
          },
          undefined,
          'Activar Bluetooth',
          'Cancelar'
        );
      }
    } catch (error) {
      console.warn('Error al verificar estado de Bluetooth:', error);
      navigation.navigate('PairDevice');
    } finally {
      setIsCheckingBluetooth(false);
    }
  };

  return (
    <View style={styles.screenContainer}>
      <BrandHeader />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Título con Icono de Reloj */}
        <View style={styles.titleRow}>
          <Ionicons name="watch-outline" size={24} color={AppTheme.colors.primary} />
          <Text style={styles.pageTitle}>Mi dispositivo</Text>
        </View>

        {/* Estado 1: Sin Dispositivo */}
        {deviceStatus.connectionState === 'DISCONNECTED' && (
          <View style={styles.disconnectedContainer}>
            {/* Tarjeta superior Sin dispositivos */}
            <View style={styles.deviceCard}>
              <View style={styles.grayWatchBadge}>
                <Ionicons name="watch-outline" size={32} color="#94A3B8" />
              </View>
              <Text style={styles.deviceCardTitle}>Sin Dispositivos</Text>
              <Text style={styles.deviceCardSubtitle}>Ningún dispositivo conectado</Text>
            </View>

            {/* Ilustración central */}
            <View style={styles.emptyStateCenter}>
              <View style={styles.emptyStateCircle}>
                <MaterialCommunityIcons name="bluetooth-off" size={40} color="#94A3B8" />
              </View>
              <Text style={styles.emptyStateTitle}>Ningún dispositivo conectado</Text>
              <Text style={styles.emptyStateDescription}>
                Vincula tu smartwatch para comenzar a registrar tus mediciones.
              </Text>
            </View>

            {/* Botón Vincular */}
            <TouchableOpacity
              style={[
                styles.primaryActionButton,
                isCheckingBluetooth && { opacity: 0.75 },
              ]}
              onPress={handlePairNewDevicePress}
              disabled={isCheckingBluetooth}
              activeOpacity={0.85}
            >
              {isCheckingBluetooth ? (
                <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
              ) : (
                <Ionicons name="add" size={20} color="#FFFFFF" style={{ marginRight: 6 }} />
              )}
              <Text style={styles.primaryActionButtonText}>
                {isCheckingBluetooth ? 'Verificando Bluetooth...' : 'Vincular nuevo dispositivo'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Estado 2: Conectado Óptimo */}
        {isSensorOptimalContact && (
          <View>
            {/* Tarjeta del dispositivo */}
            <View style={styles.deviceCard}>
              <View style={styles.pinkWatchBadge}>
                <Ionicons name="watch-outline" size={32} color={AppTheme.colors.primary} />
              </View>
              <Text style={styles.deviceCardTitle}>{deviceStatus.deviceName || 'Smartwatch'}</Text>
              <Text style={styles.deviceCardSubtitle}>
                {isRealDeviceConnected
                  ? 'Conexión Bluetooth GATT en vivo con reloj'
                  : 'Conectado y listo para monitorear actividad.'}
              </Text>

              {/* Fila con frecuencia cardíaca en vivo */}
              <View style={styles.livePulseContainer}>
                <Ionicons name="heart" size={24} color={AppTheme.colors.primary} />
                <Text style={styles.livePulseNumber}>{currentHeartRate}</Text>
                <Text style={styles.livePulseUnit}>BPM en tiempo real</Text>
              </View>

              {/* Badges de estado de conexión y batería */}
              <View style={styles.deviceStatusBadgesRow}>
                <View style={styles.deviceBadgeItem}>
                  <Ionicons name="bluetooth" size={18} color={AppTheme.colors.success} />
                  <Text style={styles.connectedBadgeText}>
                    {isRealDeviceConnected ? 'BLE Activo' : 'Conectado'}
                  </Text>
                </View>

                <View style={styles.deviceBadgeItem}>
                  <Ionicons name="battery-charging-outline" size={18} color={AppTheme.colors.primary} />
                  <Text style={styles.batteryBadgeText}>
                    {deviceStatus.batteryPercentage}% Batería
                  </Text>
                </View>
              </View>
            </View>

            {/* Tarjeta de Calibración Óptima */}
            <View style={styles.calibrationCard}>
              <View style={styles.calibrationHeaderRow}>
                <View style={styles.calibrationBadgeIcon}>
                  <Ionicons name="checkmark-circle-outline" size={22} color={AppTheme.colors.success} />
                </View>
                <Text style={styles.calibrationTitle}>Calibración</Text>
              </View>
              <Text style={styles.calibrationDescription}>
                Contacto óptimo: El sensor óptico está leyendo el pulso correctamente.
              </Text>
            </View>

            {/* Botón Desvincular */}
            <TouchableOpacity
              style={styles.unpairButton}
              onPress={handleUnpairDevicePress}
              activeOpacity={0.8}
            >
              <Ionicons
                name="sync-outline"
                size={18}
                color={AppTheme.colors.primary}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.unpairButtonText}>Desvincular dispositivo</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Estado 3: Error de sensor / Sin contacto (0 BPM o sensor sin contacto dérmico) */}
        {isSensorErrorDetected && (
          <View>
            {/* Tarjeta del dispositivo conectado */}
            <View style={styles.deviceCard}>
              <View style={styles.pinkWatchBadge}>
                <Ionicons name="watch-outline" size={32} color={AppTheme.colors.primary} />
              </View>
              <Text style={styles.deviceCardTitle}>{deviceStatus.deviceName || 'Smartwatch'}</Text>
              <Text style={styles.deviceCardSubtitle}>Conectado y listo para monitorear actividad.</Text>

              <View style={styles.deviceStatusBadgesRow}>
                <View style={styles.deviceBadgeItem}>
                  <Ionicons name="bluetooth" size={18} color={AppTheme.colors.success} />
                  <Text style={styles.connectedBadgeText}>Conectado</Text>
                </View>

                <View style={styles.deviceBadgeItem}>
                  <Ionicons name="battery-charging-outline" size={18} color={AppTheme.colors.primary} />
                  <Text style={styles.batteryBadgeText}>
                    {deviceStatus.batteryPercentage}% - Batería óptima
                  </Text>
                </View>
              </View>
            </View>

            {/* Tarjeta Sin Contacto */}
            <View style={styles.sensorErrorCard}>
              <View style={styles.calibrationHeaderRow}>
                <View style={styles.sensorErrorBadgeIcon}>
                  <Ionicons name="alert" size={20} color={AppTheme.colors.alert} />
                </View>
                <Text style={styles.sensorErrorTitle}>Sin contacto</Text>
              </View>
              <Text style={styles.sensorErrorDescription}>
                Señal débil: Ajuste la correa
              </Text>
            </View>

            {/* Caja de sugerencia */}
            <View style={styles.infoBox}>
              <Ionicons name="information-circle-outline" size={20} color="#64748B" />
              <Text style={styles.infoBoxText}>
                Coloca el sensor sobre la piel limpia y vuelve a intentar.
              </Text>
            </View>

            {/* Botón Desvincular */}
            <TouchableOpacity
              style={styles.unpairButton}
              onPress={handleUnpairDevicePress}
              activeOpacity={0.8}
            >
              <Ionicons
                name="sync-outline"
                size={18}
                color={AppTheme.colors.primary}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.unpairButtonText}>Desvincular dispositivo</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: AppTheme.colors.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  pageTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: AppTheme.colors.text,
    marginLeft: 8,
  },
  deviceCard: {
    backgroundColor: AppTheme.colors.card,
    borderRadius: AppTheme.borderRadius.large,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  pinkWatchBadge: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: AppTheme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  grayWatchBadge: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  deviceCardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: AppTheme.colors.text,
    marginBottom: 4,
  },
  deviceCardSubtitle: {
    fontSize: 13,
    color: AppTheme.colors.mutedText,
    textAlign: 'center',
    marginBottom: 12,
  },
  livePulseContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: '#FFF1F2',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 16,
  },
  livePulseNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: AppTheme.colors.primary,
    marginLeft: 6,
    marginRight: 4,
  },
  livePulseUnit: {
    fontSize: 12,
    fontWeight: '600',
    color: AppTheme.colors.primary,
  },
  deviceStatusBadgesRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
  },
  deviceBadgeItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: AppTheme.borderRadius.medium,
    paddingVertical: 12,
    paddingHorizontal: 8,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  connectedBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: AppTheme.colors.success,
    marginLeft: 6,
  },
  batteryBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: AppTheme.colors.text,
    marginLeft: 6,
  },
  calibrationCard: {
    backgroundColor: AppTheme.colors.card,
    borderRadius: AppTheme.borderRadius.large,
    padding: 18,
    marginBottom: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  calibrationHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  calibrationBadgeIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  calibrationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: AppTheme.colors.text,
  },
  calibrationDescription: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  sensorErrorCard: {
    backgroundColor: AppTheme.colors.card,
    borderRadius: AppTheme.borderRadius.large,
    padding: 18,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  sensorErrorBadgeIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFE4E6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  sensorErrorTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: AppTheme.colors.text,
  },
  sensorErrorDescription: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: AppTheme.borderRadius.large,
    padding: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  infoBoxText: {
    fontSize: 12,
    color: '#64748B',
    marginLeft: 8,
    flex: 1,
    lineHeight: 18,
  },
  testTelemetryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AppTheme.colors.primary,
    borderRadius: AppTheme.borderRadius.medium,
    paddingVertical: 14,
    marginBottom: 12,
  },
  testTelemetryButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  unpairButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF1F2',
    borderWidth: 1.5,
    borderColor: AppTheme.colors.primary,
    borderRadius: AppTheme.borderRadius.medium,
    paddingVertical: 14,
  },
  unpairButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: AppTheme.colors.primary,
  },
  disconnectedContainer: {
    alignItems: 'center',
  },
  emptyStateCenter: {
    alignItems: 'center',
    paddingVertical: 36,
    paddingHorizontal: 20,
  },
  emptyStateCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: AppTheme.colors.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateDescription: {
    fontSize: 13,
    color: AppTheme.colors.mutedText,
    textAlign: 'center',
    lineHeight: 18,
  },
  primaryActionButton: {
    width: '100%',
    flexDirection: 'row',
    backgroundColor: AppTheme.colors.primary,
    borderRadius: AppTheme.borderRadius.medium,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
