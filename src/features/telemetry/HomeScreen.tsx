import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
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
    currentRiskLevel,
    deviceStatus,
    syncTelemetryWithBackend,
    sendTelemetrySample,
  } = useTelemetry();
  const { showError } = useCustomModal();

  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isInferring, setIsInferring] = useState<boolean>(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await syncTelemetryWithBackend();
    setIsRefreshing(false);
  };

  const handleAlertsHistoryPress = () => {
    navigation.navigate('AlertsHistory');
  };

  const handleHistoryTabPress = () => {
    navigation.navigate('HistoryTab');
  };

  // Simulación de alerta anómala crítica (145 BPM) con inferencia AI, sonido, registro en base de datos y envío de auxilio Green API
  const handleSimulateCriticalAlert = async () => {
    setIsInferring(true);
    try {
      // 1. Transmitir bioseñal de 145 BPM al microservicio Spring Boot + FastAPI
      const res = await sendTelemetrySample(145, true);
      setIsInferring(false);

      if (res.success && res.data) {
        showError(
          'ALERTA CLÍNICA EMITIDA (145 BPM)',
          'El modelo Voting Ensemble y el umbral de frecuencia cardíaca detectaron un episodio crítico (145 BPM).\n\nSe ha registrado la alerta clínica en la base de datos y despachado el mensaje de auxilio vía WhatsApp al contacto familiar de emergencia.'
        );
      } else {
        showError(
          'Aviso de Alerta',
          res.message || 'No se pudo comunicar con el servidor para registrar la alerta.'
        );
      }
    } catch (err: any) {
      setIsInferring(false);
      showError('Error en Alerta', err?.message || 'Error al comunicarse con el servidor.');
    }
  };

  // Verificación de conexión o telemetría activa (incluye simulación clínica de 145 BPM)
  const isTelemetryActive =
    (deviceStatus.connectionState === 'CONNECTED' && currentHeartRate > 0) || currentHeartRate > 0;

  // Cálculo de estado y visualización según si el smartwatch o la señal está activa
  const isCritical =
    isTelemetryActive && (currentRiskLevel === 'CRITICO' || currentRiskPercentage >= 75 || currentHeartRate >= 135);
  const isModerate =
    isTelemetryActive && !isCritical && (currentRiskLevel === 'MODERADO' || currentRiskPercentage >= 50);

  const riskStatusText = !isTelemetryActive
    ? '--'
    : isCritical
    ? 'CRÍTICO'
    : isModerate
    ? 'MODERADO'
    : 'ESTABLE';

  const riskBadgeColor = !isTelemetryActive
    ? '#94A3B8'
    : isCritical
    ? '#DC2626'
    : isModerate
    ? '#D97706'
    : '#16A34A';

  const riskProgressColor = !isTelemetryActive
    ? '#94A3B8'
    : isCritical
    ? '#DC2626'
    : isModerate
    ? '#D97706'
    : '#16A34A';

  const riskPercentageDisplay = isTelemetryActive ? `${currentRiskPercentage}%` : '--';

  const riskEvaluationSummary = !isTelemetryActive
    ? 'Sin smartwatch conectado. Vincula tu dispositivo para monitorear bioseñales en tiempo real.'
    : isCritical
    ? 'Alerta médica: Inferencia Voting Ensemble detectó riesgo cardiovascular elevado.'
    : isModerate
    ? 'Atención: Inferencia detectó riesgo moderado. Mantenga reposo preventivo.'
    : 'Condición hemodinámica estable calculada por el modelo predictivo de IA.';

  const riskBarWidth = isTelemetryActive
    ? `${Math.min(100, Math.max(0, currentRiskPercentage))}%`
    : '0%';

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

        {/* Tarjeta Nivel de Riesgo Cardiovascular */}
        <View style={styles.card}>
          <View style={styles.riskCardHeader}>
            <Text style={styles.cardHeaderTitle}>Nivel de Riesgo Cardiovascular</Text>
            <View style={[styles.riskStatusBadge, { backgroundColor: riskBadgeColor }]}>
              <Text style={styles.riskStatusBadgeText}>{riskStatusText}</Text>
            </View>
          </View>

          <View style={styles.riskPercentageRow}>
            <Text style={[styles.riskPercentageNumber, { color: riskProgressColor }]}>
              {riskPercentageDisplay}
            </Text>
            <Text style={styles.riskLastUpdatedText}>{riskEvaluationSummary}</Text>
          </View>

          {/* Barra de progreso de riesgo */}
          <View style={styles.progressBarTrack}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: riskBarWidth,
                  backgroundColor: riskProgressColor,
                },
              ]}
            />
          </View>

          {/* Escalas 0% a 100% */}
          <View style={styles.progressScaleLabels}>
            <Text style={styles.scaleText}>0% Normal</Text>
            <Text style={styles.scaleText}>50% Moderado</Text>
            <Text style={styles.scaleText}>75% Crítico</Text>
            <Text style={styles.scaleText}>100%</Text>
          </View>

          {/* Botón único: Ver más (conduce a las alertas clínicas) */}
          <TouchableOpacity
            style={styles.singleActionButton}
            onPress={handleAlertsHistoryPress}
            activeOpacity={0.85}
          >
            <Text style={styles.singleActionButtonText}>Ver más</Text>
            <Ionicons name="chevron-forward" size={16} color="#FFFFFF" style={{ marginLeft: 6 }} />
          </TouchableOpacity>
        </View>

        {/* Fila de 3 Métricas Clave */}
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
            <Text style={styles.metricLabel}>SpO2</Text>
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

          {/* Gráfico de curva SVG */}
          {currentHeartRate > 0 ? (
            <HeartRateChart
              dataPoints={[
                Math.max(40, currentHeartRate - 2),
                currentHeartRate,
                currentHeartRate + 1,
                currentHeartRate,
              ]}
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

          {/* Estado de conexión */}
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

        {/* Panel de Simulación de Alerta (Botón Único de Prueba 145 BPM) */}
        <View style={styles.realTestCard}>
          <View style={styles.realTestHeaderRow}>
            <View style={styles.realTestIconBadge}>
              <Ionicons name="warning" size={20} color="#DC2626" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.realTestTitle}>Simulación de Alerta Clínica</Text>
              <Text style={styles.realTestSubtitle}>
                Prueba el protocolo de emergencia cardiovascular: emite sonido acústico, genera alerta en base de datos y despacha WhatsApp de auxilio.
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.testInferenceButtonCritical, isInferring && { opacity: 0.6 }]}
            onPress={handleSimulateCriticalAlert}
            disabled={isInferring}
            activeOpacity={0.85}
          >
            {isInferring ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="alert-circle" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.testInferenceButtonCriticalText}>Simular alerta (145 BPM)</Text>
              </>
            )}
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
    fontWeight: '700',
    color: '#334155',
  },
  riskStatusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: AppTheme.borderRadius.full,
  },
  riskStatusBadgeText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11.5,
    letterSpacing: 0.5,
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
    marginRight: 12,
  },
  riskLastUpdatedText: {
    fontSize: 12,
    color: AppTheme.colors.mutedText,
    flexShrink: 1,
    lineHeight: 16,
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
    borderRadius: 4,
  },
  progressScaleLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  scaleText: {
    fontSize: 11,
    color: AppTheme.colors.mutedText,
  },
  singleActionButton: {
    flexDirection: 'row',
    backgroundColor: AppTheme.colors.primary,
    borderRadius: AppTheme.borderRadius.medium,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: AppTheme.colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  singleActionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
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
  realTestCard: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: AppTheme.borderRadius.large,
    padding: 16,
    marginBottom: 20,
  },
  realTestHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  realTestIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  realTestTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#991B1B',
    marginBottom: 2,
  },
  realTestSubtitle: {
    fontSize: 11.5,
    color: '#B91C1C',
    lineHeight: 16,
  },
  testInferenceButtonCritical: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DC2626',
    borderRadius: AppTheme.borderRadius.medium,
    paddingVertical: 12,
    paddingHorizontal: 16,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  testInferenceButtonCriticalText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
