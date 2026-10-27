import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { RootStackParamList, MainTabParamList } from '../../core/navigation/types';
import { AppTheme } from '../../core/theme';
import { BrandHeader } from '../../components/BrandHeader';
import { HeartRateChart } from '../../components/HeartRateChart';
import { useTelemetry } from '../../store/TelemetryContext';
import { useCustomModal } from '../../store/AlertModalContext';

type HomeScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'HomeTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const {
    patientProfile,
    currentHeartRate,
    currentSpo2,
    currentRiskPercentage,
    deviceStatus,
    syncTelemetryWithBackend,
    simulateCriticalRiskSpike,
  } = useTelemetry();
  const { showError } = useCustomModal();

  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await syncTelemetryWithBackend();
    setIsRefreshing(false);
  };

  const handleSimulateSpikePress = async () => {
    await simulateCriticalRiskSpike(148);
    showError(
      'RIESGO DETECTADO',
      'Lectura: 148 PPM\n\nEl modelo predictivo Voting Ensemble clasificó un riesgo cardiovascular crítico por taquicardia severa.\n\nRecomendación: Toma agua y descansa unos minutos.'
    );
  };

  const handleAlertsHistoryPress = () => {
    navigation.navigate('AlertsHistory');
  };

  const handleHistoryTabPress = () => {
    navigation.navigate('HistoryTab');
  };

  const handleDeviceTabPress = () => {
    navigation.navigate('DeviceTab');
  };

  return (
    <View style={styles.screenContainer}>
      <BrandHeader />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[AppTheme.colors.primary]}
            tintColor={AppTheme.colors.primary}
          />
        }
      >
        {/* Saludo al paciente */}
        <Text style={styles.greetingText}>¡Hola, {patientProfile.fullName || 'Usuario'}!</Text>

        {/* Tarjeta Nivel de Riesgo Actual */}
        <View style={styles.card}>
          <View style={styles.riskCardHeader}>
            <Text style={styles.cardHeaderTitle}>Nivel de Riesgo Cardiovascular</Text>
            <View
              style={[
                styles.riskStatusBadge,
                {
                  backgroundColor:
                    currentRiskPercentage > 0
                      ? currentRiskPercentage >= 50
                        ? AppTheme.colors.alert
                        : '#65A30D'
                      : '#94A3B8',
                },
              ]}
            >
              <Text style={styles.riskStatusBadgeText}>
                {currentRiskPercentage > 0
                  ? currentRiskPercentage >= 50
                    ? 'Elevado'
                    : 'Bajo'
                  : 'Sin evaluar'}
              </Text>
            </View>
          </View>

          <View style={styles.riskPercentageRow}>
            <Text style={styles.riskPercentageNumber}>
              {currentRiskPercentage > 0 ? `${currentRiskPercentage}%` : '--%'}
            </Text>
            <Text style={styles.riskLastUpdatedText}>
              {currentRiskPercentage > 0
                ? 'Evaluación predictiva activa con IA'
                : 'Conecta tu smartwatch para calcular tu riesgo'}
            </Text>
          </View>

          {/* Barra de progreso de riesgo */}
          <View style={styles.progressBarTrack}>
            <View style={[styles.progressBarFill, { width: `${currentRiskPercentage}%` }]} />
          </View>

          {/* Escalas 0% a 100% */}
          <View style={styles.progressScaleLabels}>
            <Text style={styles.scaleText}>0%</Text>
            <Text style={styles.scaleText}>25%</Text>
            <Text style={styles.scaleText}>50%</Text>
            <Text style={styles.scaleText}>75%</Text>
            <Text style={styles.scaleText}>100%</Text>
          </View>

          {/* Botón Ver más de riesgo */}
          <TouchableOpacity
            style={styles.primaryActionButton}
            onPress={handleAlertsHistoryPress}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryActionButtonText}>Ver alertas clínicas</Text>
          </TouchableOpacity>
        </View>

        {/* Fila de 3 Métricas Clave (Solo informativas en tiempo real, sin redirección) */}
        <View style={styles.metricsContainer}>
          {/* Métrica 1: FC */}
          <View style={styles.metricItem}>
            <View style={styles.metricIconCircle}>
              <Ionicons name="heart-outline" size={20} color={AppTheme.colors.primary} />
            </View>
            <Text style={styles.metricValue}>
              {currentHeartRate > 0 ? `${currentHeartRate} BPM` : '--'}
            </Text>
            <Text style={styles.metricLabel}>F. Cardíaca</Text>
          </View>

          {/* Métrica 2: SpO2 */}
          <View style={styles.metricItem}>
            <View style={styles.metricIconCircle}>
              <Ionicons name="water-outline" size={20} color={AppTheme.colors.primary} />
            </View>
            <Text style={styles.metricValue}>
              {currentSpo2 > 0 ? `${currentSpo2}%` : '--'}
            </Text>
            <Text style={styles.metricLabel}>SpO₂ Oxígeno</Text>
          </View>

          {/* Métrica 3: Dispositivo */}
          <View style={styles.metricItem}>
            <View style={styles.metricIconCircle}>
              <Ionicons
                name="bluetooth"
                size={20}
                color={
                  deviceStatus.connectionState === 'CONNECTED'
                    ? AppTheme.colors.success
                    : AppTheme.colors.primary
                }
              />
            </View>
            <Text style={styles.metricValue} numberOfLines={1}>
              {deviceStatus.connectionState === 'CONNECTED' ? 'Conectado' : 'Sin reloj'}
            </Text>
            <Text style={styles.metricLabel}>
              {deviceStatus.connectionState === 'CONNECTED'
                ? `${deviceStatus.batteryPercentage}% Batería`
                : 'Desconectado'}
            </Text>
          </View>
        </View>

        {/* Banner interactivo: Guía de transmisión si el reloj está conectado pero esperando datos */}
        {deviceStatus.connectionState === 'CONNECTED' && currentHeartRate === 0 && (
          <View style={styles.waitingBroadcastBanner}>
            <View style={styles.waitingBroadcastIconBadge}>
              <Ionicons name="pulse" size={20} color="#D97706" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.waitingBroadcastTitle}>Esperando transmisión de bioseñales</Text>
              <Text style={styles.waitingBroadcastText}>
                Tu reloj está conectado. En tu Huawei Band activa{' '}
                <Text style={{ fontWeight: '700', color: '#B45309' }}>
                  Ajustes ➔ Frecuencia cardíaca ➔ Transmitir datos
                </Text>{' '}
                (o inicia un entrenamiento) para ver tus PPM y SpO₂ en tiempo real.
              </Text>
            </View>
          </View>
        )}

        {/* Tarjeta Frecuencia Cardíaca Reciente */}
        <View style={styles.card}>
          <View style={styles.chartCardHeader}>
            <Text style={styles.chartCardTitle}>Frecuencia Cardíaca Reciente</Text>
            <TouchableOpacity
              onPress={handleHistoryTabPress}
              style={styles.seeMoreLink}
              activeOpacity={0.7}
            >
              <Text style={styles.seeMoreLinkText}>Historial</Text>
              <Ionicons name="chevron-forward" size={14} color={AppTheme.colors.primary} />
            </TouchableOpacity>
          </View>

          <View style={styles.chartSubHeader}>
            <Text style={styles.chartMinMaxText}>
              {currentHeartRate > 0
                ? `Lectura actual en vivo: ${currentHeartRate} BPM`
                : 'Sin lecturas registradas'}
            </Text>
            <View style={styles.bpmPill}>
              <Text style={styles.bpmPillText}>
                {currentHeartRate > 0 ? `${currentHeartRate} BPM` : '--'}
              </Text>
            </View>
          </View>

          {/* Gráfico de curva SVG o estado sin lecturas */}
          {currentHeartRate > 0 ? (
            <HeartRateChart
              dataPoints={[currentHeartRate - 2, currentHeartRate, currentHeartRate + 1, currentHeartRate]}
              height={120}
            />
          ) : (
            <View style={styles.emptyChartBox}>
              <Ionicons name="pulse-outline" size={38} color="#CBD5E1" style={{ marginBottom: 6 }} />
              <Text style={styles.emptyChartTitle}>Sin mediciones registradas</Text>
              <Text style={styles.emptyChartSubtitle}>
                Vincula tu smartwatch para monitorear tus pulsaciones en vivo
              </Text>
            </View>
          )}

          {/* Píldora de estado de reposo */}
          <View style={styles.statusPillContainer}>
            <View
              style={[
                styles.statusIndicatorDot,
                {
                  backgroundColor:
                    currentHeartRate > 0 ? AppTheme.colors.success : '#94A3B8',
                },
              ]}
            />
            {currentHeartRate > 0 ? (
              <>
                <Text style={styles.statusBpmBold}>{currentHeartRate} BPM</Text>
                <Text style={styles.statusDescription}>Sensor óptico activo</Text>
                <Text style={styles.statusTimestamp}>En vivo</Text>
              </>
            ) : (
              <Text style={styles.statusDescription}>Esperando conexión con smartwatch...</Text>
            )}
          </View>
        </View>

        {/* Tarjeta de Prueba: Simulación de Pico Predictivo de Riesgo */}
        <View style={styles.simulationCard}>
          <View style={styles.simulationHeaderRow}>
            <View style={styles.simulationIconBadge}>
              <Ionicons name="flash" size={20} color="#DC2626" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.simulationTitle}>Modo de Prueba de Alerta</Text>
              <Text style={styles.simulationSubtitle}>
                Simula un pico cardíaco (148 BPM) para comprobar el sonido, vibración y la notificación del modelo predictivo.
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.simulateSpikeButton}
            onPress={handleSimulateSpikePress}
            activeOpacity={0.85}
          >
            <Ionicons name="warning-outline" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
            <Text style={styles.simulateSpikeButtonText}>Simular pico de riesgo (148 BPM)</Text>
          </TouchableOpacity>
        </View>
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
  greetingText: {
    fontSize: 22,
    fontWeight: '700',
    color: AppTheme.colors.text,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  card: {
    backgroundColor: AppTheme.colors.card,
    borderRadius: AppTheme.borderRadius.large,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  riskCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardHeaderTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#475569',
  },
  riskStatusBadge: {
    backgroundColor: '#65A30D',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: AppTheme.borderRadius.full,
  },
  riskStatusBadgeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  riskPercentageRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 8,
    marginBottom: 12,
  },
  riskPercentageNumber: {
    fontSize: 42,
    fontWeight: '800',
    color: AppTheme.colors.primary,
    marginRight: 12,
  },
  riskLastUpdatedText: {
    fontSize: 12,
    color: AppTheme.colors.mutedText,
    flexShrink: 1,
  },
  progressBarTrack: {
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: AppTheme.colors.primary,
    borderRadius: 4,
  },
  progressScaleLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  scaleText: {
    fontSize: 11,
    color: AppTheme.colors.mutedText,
  },
  primaryActionButton: {
    backgroundColor: AppTheme.colors.primary,
    borderRadius: AppTheme.borderRadius.medium,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  metricsContainer: {
    flexDirection: 'row',
    backgroundColor: AppTheme.colors.card,
    borderRadius: AppTheme.borderRadius.large,
    paddingVertical: 16,
    paddingHorizontal: 8,
    justifyContent: 'space-between',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: AppTheme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  metricValue: {
    fontSize: 15,
    fontWeight: '700',
    color: AppTheme.colors.text,
    marginBottom: 3,
  },
  metricLabel: {
    fontSize: 11,
    color: AppTheme.colors.mutedText,
    fontWeight: '500',
  },
  chartCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  chartCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: AppTheme.colors.text,
  },
  seeMoreLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seeMoreLinkText: {
    fontSize: 13,
    fontWeight: '600',
    color: AppTheme.colors.primary,
    marginRight: 2,
  },
  chartSubHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  chartMinMaxText: {
    fontSize: 11,
    color: AppTheme.colors.mutedText,
  },
  bpmPill: {
    borderWidth: 1.2,
    borderColor: AppTheme.colors.primary,
    borderRadius: AppTheme.borderRadius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  bpmPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: AppTheme.colors.primary,
  },
  statusPillContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: AppTheme.borderRadius.medium,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statusIndicatorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: AppTheme.colors.success,
    marginRight: 8,
  },
  statusBpmBold: {
    fontSize: 13,
    fontWeight: '700',
    color: AppTheme.colors.text,
    marginRight: 8,
  },
  statusDescription: {
    fontSize: 12,
    color: AppTheme.colors.mutedText,
    flex: 1,
  },
  statusTimestamp: {
    fontSize: 11,
    color: AppTheme.colors.mutedText,
  },
  emptyChartBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: AppTheme.borderRadius.medium,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
  },
  emptyChartTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: AppTheme.colors.text,
    marginBottom: 4,
  },
  emptyChartSubtitle: {
    fontSize: 12,
    color: AppTheme.colors.mutedText,
    textAlign: 'center',
  },
  waitingBroadcastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: AppTheme.borderRadius.medium,
    padding: 12,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  waitingBroadcastIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  waitingBroadcastTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#92400E',
    marginBottom: 2,
  },
  waitingBroadcastText: {
    fontSize: 11.5,
    color: '#78350F',
    lineHeight: 16,
  },
  simulationCard: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: AppTheme.borderRadius.large,
    padding: 16,
    marginBottom: 20,
  },
  simulationHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  simulationIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFE4E6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  simulationTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#9F1239',
    marginBottom: 2,
  },
  simulationSubtitle: {
    fontSize: 11.5,
    color: '#881337',
    lineHeight: 16,
  },
  simulateSpikeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E11D48',
    borderRadius: AppTheme.borderRadius.medium,
    paddingVertical: 11,
    paddingHorizontal: 16,
    shadowColor: '#E11D48',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  simulateSpikeButtonText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
});
