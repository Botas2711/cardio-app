import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AppTheme } from '../../core/theme';
import { BrandHeader } from '../../components/BrandHeader';
import { useTelemetry } from '../../store/TelemetryContext';
import { useCustomModal } from '../../store/AlertModalContext';
import { BleScannedDeviceModel } from '../../core/models';

export const PairDeviceScreen: React.FC = () => {
  const navigation = useNavigation();
  const {
    scannedDevicesList,
    isScanning,
    isNativeBleSupported,
    isBluetoothOn,
    checkBluetoothEnabled,
    enableBluetooth,
    startBleScan,
    stopBleScan,
    connectToBleDevice,
  } = useTelemetry();
  const { showSuccess, showError, showConfirm, showWarning } = useCustomModal();

  const [connectingDeviceId, setConnectingDeviceId] = useState<string | null>(null);

  const startScanWithBluetoothCheck = async () => {
    if (!isNativeBleSupported) {
      return;
    }

    const isEnabled = await checkBluetoothEnabled();
    if (!isEnabled) {
      showConfirm(
        'Bluetooth desactivado',
        'Para escanear y encontrar tu smartwatch Huawei Band, necesitas activar el Bluetooth de tu teléfono. ¿Deseas activarlo ahora?',
        async () => {
          const hasActivated = await enableBluetooth();
          if (hasActivated) {
            await startBleScan();
          } else {
            showWarning(
              'Bluetooth requerido',
              'No se pudo activar el Bluetooth. Por favor, actívalo en los ajustes de tu teléfono para buscar dispositivos.'
            );
          }
        },
        undefined,
        'Activar Bluetooth',
        'Cancelar'
      );
      return;
    }

    await startBleScan();
  };

  useEffect(() => {
    startScanWithBluetoothCheck();
    return () => {
      stopBleScan();
    };
  }, []);

  // Iniciar escaneo automáticamente si el usuario enciende el Bluetooth desde el panel de control o barra de estado
  useEffect(() => {
    if (isBluetoothOn && !isScanning && scannedDevicesList.length === 0) {
      startBleScan();
    }
  }, [isBluetoothOn]);

  const handleBackPress = () => {
    stopBleScan();
    navigation.goBack();
  };

  const handleConnectDevicePress = async (device: BleScannedDeviceModel) => {
    setConnectingDeviceId(device.id);
    try {
      const connected = await connectToBleDevice(device);
      if (connected) {
        showSuccess(
          '¡Dispositivo Conectado!',
          `Se estableció conexión exitosa con ${device.name}.\n\nPara mantener el monitoreo continuo de PPM y SpO₂:\nMantén activa la "Transmisión de frecuencia cardíaca" o un entrenamiento en tu Huawei Band mientras usas PonteCorazonPe.`,
          () => navigation.goBack()
        );
      }
    } catch (error: any) {
      console.log('Error conectando dispositivo:', error);
      showError(
        'Fallo de vinculación',
        `No se pudo conectar con "${device.name}".\n\nRecomendaciones:\n1. Mantén la pulsera cerca del teléfono.\n2. Si fue enlazado antes por Android, ve a los Ajustes de Bluetooth del teléfono y pulsa "Desvincular".`
      );
    } finally {
      setConnectingDeviceId(null);
    }
  };

  const formatSignalStrength = (rssi: number | null): { text: string; color: string } => {
    if (rssi === null) return { text: 'Señal óptima detectada', color: AppTheme.colors.success };
    if (rssi >= -70) return { text: `Señal óptima (${rssi} dBm)`, color: AppTheme.colors.success };
    if (rssi >= -80) return { text: `Señal regular (${rssi} dBm)`, color: '#0284C7' };
    return { text: `Señal débil (${rssi} dBm)`, color: '#D97706' };
  };

  // Filtrar estrictamente solo dispositivos con conexión óptima (en verde, RSSI >= -70 dBm)
  const optimalDevicesList = scannedDevicesList.filter((device) => {
    if (device.rssi === null || device.rssi === undefined) return true;
    return device.rssi >= -70;
  });

  return (
    <View style={styles.screenContainer}>
      <BrandHeader />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Encabezado con flecha de retorno */}
        <View style={styles.topNavigationRow}>
          <TouchableOpacity
            onPress={handleBackPress}
            style={styles.backButton}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={24} color={AppTheme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Vincular dispositivo</Text>
        </View>

        {/* Círculos concéntricos de radar/búsqueda Bluetooth */}
        <View style={styles.radarContainer}>
          <View
            style={[
              styles.outerRadarCircle,
              !isBluetoothOn && { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
            ]}
          >
            <View
              style={[
                styles.middleRadarCircle,
                !isBluetoothOn && { backgroundColor: '#FEE2E2', borderColor: '#FCA5A5' },
              ]}
            >
              <View
                style={[
                  styles.innerRadarCircle,
                  !isBluetoothOn && { backgroundColor: '#FEF2F2' },
                ]}
              >
                <MaterialCommunityIcons
                  name={isBluetoothOn ? 'bluetooth' : 'bluetooth-off'}
                  size={36}
                  color={
                    !isBluetoothOn
                      ? AppTheme.colors.alert
                      : isScanning
                      ? AppTheme.colors.primary
                      : '#94A3B8'
                  }
                />
              </View>
            </View>
          </View>
        </View>

        <Text style={styles.searchingTitle}>
          {!isBluetoothOn
            ? 'Bluetooth desactivado'
            : isScanning
            ? 'Buscando dispositivos cercanos...'
            : 'Escaneo pausado'}
        </Text>
        <Text style={styles.searchingSubtitle}>
          {!isBluetoothOn
            ? 'Activa el Bluetooth para buscar y conectar tu Huawei Band.'
            : 'Acerca tu Huawei Band para establecer un enlace estable en tiempo real.'}
        </Text>

        {/* Tarjeta de Guía Interactiva Paso a Paso */}
        <View style={styles.guideCard}>
          <View style={styles.guideHeader}>
            <View style={styles.guideIconBadge}>
              <Ionicons name="pulse" size={20} color={AppTheme.colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.guideTitle}>Paso previo para monitoreo continuo</Text>
              <Text style={styles.guideSubtitle}>Sigue estos 3 pasos en tu Huawei Band:</Text>
            </View>
          </View>

          <View style={styles.guideStepItem}>
            <View style={styles.stepCircle}>
              <Text style={styles.stepCircleText}>1</Text>
            </View>
            <Text style={styles.stepText}>
              En tu Huawei Band abre <Text style={styles.boldText}>Ajustes ➔ Frecuencia cardíaca</Text> y activa <Text style={styles.boldText}>"Transmitir datos de frecuencia cardíaca"</Text> (o inicia un entrenamiento).
            </Text>
          </View>

          <View style={styles.guideStepItem}>
            <View style={styles.stepCircle}>
              <Text style={styles.stepCircleText}>2</Text>
            </View>
            <Text style={styles.stepText}>
              Acerca la pulsera a menos de 1 metro para que aparezca con <Text style={[styles.boldText, { color: AppTheme.colors.success }]}>Señal óptima (Verde)</Text>.
            </Text>
          </View>

          <View style={styles.guideStepItem}>
            <View style={styles.stepCircle}>
              <Text style={styles.stepCircleText}>3</Text>
            </View>
            <Text style={styles.stepText}>
              Presiona <Text style={styles.boldText}>"Conectar"</Text> en la lista de abajo para recibir PPM y SpO₂ en tiempo real.
            </Text>
          </View>
        </View>

        {!isNativeBleSupported && (
          <View style={styles.expoGoNoticeBox}>
            <Ionicons name="information-circle" size={20} color="#0284C7" style={{ marginRight: 8 }} />
            <Text style={styles.expoGoNoticeText}>
              <Text style={{ fontWeight: '700' }}>Modo Expo Go detectado:</Text> Expo Go no incluye binarios Bluetooth nativos. Para vincular físicamente tu reloj inteligente Huawei Band 11, compila e instala la app nativa ejecutando <Text style={{ fontWeight: '700' }}>npm run android</Text>.
            </Text>
          </View>
        )}

        {/* Botón para reiniciar escaneo o activar Bluetooth */}
        {!isBluetoothOn ? (
          <View style={styles.enableBluetoothActionContainer}>
            <TouchableOpacity
              style={styles.enableBluetoothButton}
              onPress={startScanWithBluetoothCheck}
              activeOpacity={0.85}
            >
              <MaterialCommunityIcons name="bluetooth" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.enableBluetoothButtonText}>Activar Bluetooth</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.scanActionRow}>
            <TouchableOpacity
              style={styles.refreshScanButton}
              onPress={startScanWithBluetoothCheck}
              disabled={isScanning}
              activeOpacity={0.8}
            >
              {isScanning ? (
                <ActivityIndicator size="small" color={AppTheme.colors.primary} style={{ marginRight: 6 }} />
              ) : (
                <Ionicons name="refresh" size={16} color={AppTheme.colors.primary} style={{ marginRight: 6 }} />
              )}
              <Text style={styles.refreshScanButtonText}>
                {isScanning ? 'Escaneando dispositivos...' : 'Volver a buscar'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Sección Dispositivos Cercanos */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeaderTitle}>
            Dispositivos cercanos ({optimalDevicesList.length})
          </Text>
        </View>

        {/* Lista dinámica de dispositivos escaneados o estado vacío */}
        {optimalDevicesList.length === 0 ? (
          <View style={styles.emptyScanBox}>
            <MaterialCommunityIcons
              name={!isBluetoothOn ? 'bluetooth-off' : isScanning ? 'radio' : 'bluetooth'}
              size={44}
              color={!isBluetoothOn ? AppTheme.colors.alert : AppTheme.colors.primary}
              style={{ marginBottom: 12 }}
            />
            <Text style={styles.emptyScanTitle}>
              {!isBluetoothOn
                ? 'Bluetooth desactivado'
                : isScanning
                ? 'Buscando dispositivos cercanos...'
                : 'No se detectaron dispositivos cercanos'}
            </Text>
            <Text style={styles.emptyScanSubtitle}>
              {!isBluetoothOn
                ? 'Presiona "Activar Bluetooth" para permitir la detección y conexión con tu reloj inteligente Huawei Band.'
                : isScanning
                ? 'Buscando tu Huawei Band. Asegúrate de tener el Bluetooth activado y la pulsera cerca.'
                : 'Pulsa "Volver a buscar" para reiniciar el escaneo. Acerca tu reloj al celular.'}
            </Text>
          </View>
        ) : (
          optimalDevicesList.map((device) => {
            const signal = formatSignalStrength(device.rssi);
            const isCurrentlyConnecting = connectingDeviceId === device.id;

            return (
              <View key={device.id} style={styles.foundDeviceCard}>
                <View style={styles.foundDeviceLeft}>
                  <View style={styles.watchIconBadge}>
                    <Ionicons name="watch-outline" size={22} color={AppTheme.colors.primary} />
                  </View>
                  <View style={styles.deviceInfoContainer}>
                    <Text style={styles.deviceNameText} numberOfLines={1}>
                      {device.name}
                    </Text>
                    <Text style={[styles.signalStrengthText, { color: signal.color }]}>
                      {signal.text}
                    </Text>
                    <Text style={styles.deviceIdText} numberOfLines={1}>
                      ID: {device.id}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.connectButton}
                  onPress={() => handleConnectDevicePress(device)}
                  disabled={connectingDeviceId !== null}
                  activeOpacity={0.85}
                >
                  {isCurrentlyConnecting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.connectButtonText}>Conectar</Text>
                  )}
                </TouchableOpacity>
              </View>
            );
          })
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
  topNavigationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  backButton: {
    paddingRight: 8,
    paddingVertical: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: AppTheme.colors.text,
  },
  radarContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  outerRadarCircle: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 1.5,
    borderColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
  },
  middleRadarCircle: {
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 1.5,
    borderColor: '#FECDD3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerRadarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFE4E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchingTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: AppTheme.colors.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  searchingSubtitle: {
    fontSize: 13,
    color: AppTheme.colors.mutedText,
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 18,
    marginBottom: 16,
  },
  expoGoNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
    borderColor: '#BAE6FD',
    borderWidth: 1,
    borderRadius: AppTheme.borderRadius.medium,
    padding: 12,
    marginHorizontal: 8,
    marginBottom: 20,
  },
  expoGoNoticeText: {
    flex: 1,
    fontSize: 12,
    color: '#0369A1',
    lineHeight: 17,
  },
  scanActionRow: {
    alignItems: 'center',
    marginBottom: 24,
  },
  refreshScanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: AppTheme.colors.primaryLight,
  },
  refreshScanButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: AppTheme.colors.primary,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionHeaderTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  foundDeviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: AppTheme.colors.card,
    borderRadius: AppTheme.borderRadius.large,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  foundDeviceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  watchIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: AppTheme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  deviceInfoContainer: {
    flex: 1,
  },
  deviceNameText: {
    fontSize: 15,
    fontWeight: '700',
    color: AppTheme.colors.text,
    marginBottom: 2,
  },
  signalStrengthText: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  deviceIdText: {
    fontSize: 10,
    color: '#94A3B8',
  },
  connectButton: {
    backgroundColor: AppTheme.colors.primary,
    borderRadius: AppTheme.borderRadius.medium,
    paddingHorizontal: 18,
    paddingVertical: 10,
    minWidth: 90,
    alignItems: 'center',
  },
  connectButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyScanBox: {
    backgroundColor: AppTheme.colors.card,
    borderRadius: AppTheme.borderRadius.large,
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
  },
  emptyScanTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: AppTheme.colors.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  emptyScanSubtitle: {
    fontSize: 13,
    color: AppTheme.colors.mutedText,
    textAlign: 'center',
    lineHeight: 18,
  },
  guideCard: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
    borderRadius: AppTheme.borderRadius.large,
    padding: 16,
    marginBottom: 20,
  },
  guideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  guideIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  guideTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#166534',
  },
  guideSubtitle: {
    fontSize: 12,
    color: '#15803D',
    marginTop: 2,
  },
  guideStepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  stepCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: AppTheme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
  },
  stepCircleText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  stepText: {
    flex: 1,
    fontSize: 12.5,
    color: '#1F2937',
    lineHeight: 18,
  },
  boldText: {
    fontWeight: '700',
    color: '#111827',
  },
  optimalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  optimalGreenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: AppTheme.colors.success,
    marginRight: 5,
  },
  optimalBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#166534',
  },
  enableBluetoothActionContainer: {
    alignItems: 'center',
    marginVertical: 14,
  },
  enableBluetoothButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AppTheme.colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: AppTheme.borderRadius.medium,
    shadowColor: AppTheme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  enableBluetoothButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
